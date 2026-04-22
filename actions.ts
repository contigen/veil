'use server'

import {
    createPublicClient,
    createWalletClient,
    http,
    type Hash,
    type Hex,
    parseGwei,
} from 'viem'
import { bscTestnet } from 'viem/chains'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from './auth'
import { decryptPrivateKey, encryptPrivateKey } from './lib/cipher'
import {
    createEphemeralIntent as dbCreateEphemeralIntent,
    getEphemeralIntentById,
    type Intent,
    updateEphemeralIntentClaimed,
    updateEphemeralIntentPaid,
} from './lib/db-queries'


function createClient() {
    return createPublicClient({
        chain: bscTestnet,
        transport: http(process.env.BNB_RPC_URL ?? 'https://data-seed-prebsc-1-s1.binance.org:8545'),
    })
}

async function waitForTransactionConfirmation(
    client: ReturnType<typeof createClient>,
    hash: Hash,
    timeoutMs = 60_000,
    pollIntervalMs = 2_000,
) {
    const startTime = Date.now()

    while (Date.now() - startTime < timeoutMs) {
        try {
            const receipt = await client.getTransactionReceipt({ hash })

            if (receipt) {
                if (receipt.status === 'reverted') {
                    throw new Error('Transaction reverted on-chain')
                }
                console.log(
                    `[waitForTransactionConfirmation] Confirmed in block ${receipt.blockNumber}`,
                )
                return receipt
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : ''
            if (!message.includes('could not be found')) {
                console.error('[waitForTransactionConfirmation] Unexpected error:', error)
            }
        }

        await new Promise(resolve => setTimeout(resolve, pollIntervalMs))
    }

    throw new Error(`Transaction confirmation timeout after ${timeoutMs}ms`)
}

export async function getUserSession() {
    const session = await auth()
    if (!session) redirect('/connect')
    return session
}

export async function getUserId() {
    const session = await getUserSession()
    return session.user.id!
}

async function getBaseUrl() {
    const headersList = await headers()
    const host = headersList.get('host')
    const protocol = headersList.get('x-forwarded-proto') ?? 'http'
    return `${protocol}://${host}`
}

export async function createEphemeralAccount() {
    try {
        const privateKey = generatePrivateKey()
        const account = privateKeyToAccount(privateKey)
        const encryptedKey = encryptPrivateKey(privateKey)

        return {
            address: account.address,
            privateKey: encryptedKey,
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        throw new Error(`Failed to create ephemeral account: ${message}`)
    }
}

export async function createEphemeralIntent(
    expectedWei: bigint,
    ttlMinutes = 15,
    note?: string,
) {
    const userId = await getUserId()

    const { address: ephemeralAddress, privateKey } = await createEphemeralAccount()

    const intent = await dbCreateEphemeralIntent(userId, {
        ephemeralAddress,
        encryptedSecret: privateKey,
        expectedAmount: expectedWei,
        expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
        note,
    })

    if (!intent) throw new Error('Failed to create payment intent')
    return intent
}

export async function createPaymentLink(intentId: string) {
    const baseUrl = await getBaseUrl()
    return `${baseUrl}/pay/${intentId}`
}


export async function getEphemeralIntent(intentId: string) {
    const intent = await getEphemeralIntentById(intentId)

    if (!intent) {
        return { success: false, error: 'Payment link not found or has expired' }
    }
    if (!intent.expiresAt || intent.expiresAt < new Date()) {
        return { success: false, error: 'Payment link has expired' }
    }

    return {
        success: true,
        id: intent.id,
        error: null,
        ephemeralAddress: intent.ephemeralAddress,
        expectedWei: intent.expectedAmount,
        expiresAt: intent.expiresAt,
        claimed: intent.claimed,
        note: intent.note,
    }
}

export async function buildPaymentTransaction(intentId: string) {
    const intent = await getEphemeralIntentById(intentId)

    if (!intent) throw new Error('Invalid payment link')
    if (intent.claimed) throw new Error('Already claimed')
    if (!intent.expiresAt || intent.expiresAt < new Date()) throw new Error('Link expired')

    return {
        success: true,
        intentId,
        recipientAddress: intent.ephemeralAddress,
        wei: intent.expectedAmount,
        chainId: bscTestnet.id,
    }
}

export async function submitPaymentTransaction(
    intentId: string,
    txHash: Hash,
) {
    const client = createClient()
    const intent = await getEphemeralIntentById(intentId)

    if (!intent) throw new Error('Intent not found')
    if (intent.claimed) throw new Error('Already claimed')
    if (!intent?.expiresAt || intent.expiresAt < new Date()) throw new Error('Link expired')

    try {
        await waitForTransactionConfirmation(client, txHash)
        console.log('[submitPaymentTransaction] Transaction confirmed on-chain')

        await updateEphemeralIntentPaid(intentId)
        try {
            const drainHash = await drainEphemeralAccount(intent)
            console.log('[submitPaymentTransaction] Drain tx:', drainHash)
        } catch (drainError) {
            console.error('[submitPaymentTransaction] Drain failed:', drainError)
        }

        await updateEphemeralIntentClaimed(intentId)
        return txHash
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        throw new Error(`Failed to submit transaction: ${message}`)
    }
}

async function drainEphemeralAccount(intent: Intent): Promise<Hash> {
    const client = createClient()

    const decryptedPrivateKey = decryptPrivateKey(intent.encryptedSecret) as Hex
    const ephemeralAccount = privateKeyToAccount(decryptedPrivateKey)

    const walletClient = createWalletClient({
        account: ephemeralAccount,
        chain: bscTestnet,
        transport: http(process.env.BNB_RPC_URL ?? 'https://data-seed-prebsc-1-s1.binance.org:8545'),
    })

    const balance = await client.getBalance({ address: ephemeralAccount.address })
    if (balance === 0n) throw new Error('No funds to drain')

    // Estimate gas for a plain BNB transfer (21 000 units is the standard)
    const gasPrice = parseGwei('10') // BSC Testnet gas price is often higher than mainnet (10 gwei is safe)
    const gasLimit = 21_000n
    const gasCost = gasPrice * gasLimit

    const transferAmount = balance - gasCost
    if (transferAmount <= 0n) {
        throw new Error('Balance too low to cover gas')
    }

    const hash = await walletClient.sendTransaction({
        to: intent.user.walletAddress as Hex,
        value: transferAmount,
        gas: gasLimit,
        gasPrice,
    })

    console.log('[drainEphemeralAccount] Drain tx hash:', hash)
    return hash
}

export async function getPaymentStatus(intentId: string) {
    const intent = await getEphemeralIntentById(intentId)

    if (!intent) throw new Error('Payment not found')

    const receiptHash = `0x${Buffer.from(
        `${intentId}-${intent.createdAt.getTime()}`,
    )
        .toString('hex')
        .slice(0, 64)}`

    return {
        receiptId: intentId,
        receiptHash,
        createdAt: intent.createdAt,
        paidAt: intent.paidAt,
        claimed: intent.claimed,
        note: intent.note,
    }
}

export async function pollForEphemeralPayment(
    intentId: string,
    pollIntervalMs = 3_000,
) {
    const client = createClient()
    const intent = await getEphemeralIntentById(intentId)

    if (!intent) throw new Error('Intent not found')
    if (intent.claimed) return
    if (!intent.expiresAt || intent.expiresAt < new Date()) return

    const ephemeralAddress = intent.ephemeralAddress as Hex

    while (intent.expiresAt && new Date() < intent.expiresAt) {
        const balance = await client.getBalance({ address: ephemeralAddress })

        if (balance >= intent.expectedAmount) {
            const fresh = await getEphemeralIntentById(intentId)
            if (fresh?.paidAt) break

            await updateEphemeralIntentPaid(intentId)
            console.log(
                `[pollForEphemeralPayment] Payment detected for intent ${intentId}`,
            )
            break
        }

        await new Promise(resolve => setTimeout(resolve, pollIntervalMs))
    }
}
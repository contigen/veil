import crypto from 'crypto'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import type { PrivateKeyAccount } from 'viem/accounts'

const KEY = process.env.ENCRYPTION_KEY!

const getEncryptionKey = () =>
    crypto.createHash('sha256').update(String(KEY)).digest()

export function encryptSeed(text: string): string {
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv('aes-256-cbc', getEncryptionKey(), iv)
    const encrypted = Buffer.concat([cipher.update(text), cipher.final()])
    return iv.toString('hex') + ':' + encrypted.toString('hex')
}

export function decryptSeed(text: string): string {
    const [ivHex, ...rest] = text.split(':')
    const iv = Buffer.from(ivHex, 'hex')
    const encryptedText = Buffer.from(rest.join(':'), 'hex')
    const decipher = crypto.createDecipheriv('aes-256-cbc', getEncryptionKey(), iv)
    return Buffer.concat([decipher.update(encryptedText), decipher.final()]).toString()
}


export function encryptWallet(): { address: string; encryptedJson: string } {
    const privateKey = generatePrivateKey()
    const account = privateKeyToAccount(privateKey)

    return {
        address: account.address,
        encryptedJson: encryptSeed(privateKey),
    }
}

export function decryptWallet(encryptedJson: string): PrivateKeyAccount {
    const privateKey = decryptSeed(encryptedJson) as `0x${string}`
    return privateKeyToAccount(privateKey)
}

export const encryptPrivateKey = encryptSeed
export const decryptPrivateKey = decryptSeed
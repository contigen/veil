import { createWalletClient, custom, createPublicClient, http } from "viem"
import type { MetaMaskInpageProvider } from '@metamask/providers'
import { bscTestnet } from 'viem/chains'

declare global {
    interface Window {
        ethereum?: MetaMaskInpageProvider
    }
}

export const walletClient =
    typeof window !== 'undefined' && window.ethereum
        ? createWalletClient({
            transport: custom(window.ethereum),
        })
        : (null as unknown as ReturnType<typeof createWalletClient>)

export const publicClient = createPublicClient({
    chain: bscTestnet,
    transport: http(),
})

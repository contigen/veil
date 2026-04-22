'use client'

import { use, useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Shield,
  Zap,
  Wallet,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { getEphemeralIntent, buildPaymentTransaction, submitPaymentTransaction } from '@/actions'
import { formatEther, createWalletClient, custom } from 'viem'
import { bscTestnet } from 'viem/chains'
import { toast } from 'sonner'

type State = 'loading' | 'view' | 'connected' | 'processing' | 'success' | 'error'

export default function PayLinkPage({ params }: PageProps<'/pay/[id]'>) {
  const { id } = use(params)
  const [state, setState] = useState<State>('loading')
  const [intentData, setIntentData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [payerAddress, setPayerAddress] = useState<string | null>(null)

  useEffect(() => {
    getEphemeralIntent(id)
      .then(result => {
        if (result.success) {
          setIntentData(result)
          setState('view')
        } else {
          setError(result.error || 'Failed to load payment link')
          setState('error')
        }
      })
      .catch(() => {
        setError('An unexpected error occurred')
        setState('error')
      })
  }, [id])

  const switchToBscTestnet = async () => {
    const BSC_TESTNET_CHAIN_ID = '0x61' // 97
    try {
      await window.ethereum!.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: BSC_TESTNET_CHAIN_ID }],
      })
    } catch (err: any) {
      if (err.code === 4902) {
        await window.ethereum!.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: BSC_TESTNET_CHAIN_ID,
            chainName: 'BNB Smart Chain Testnet',
            nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
            rpcUrls: ['https://data-seed-prebsc-1-s1.binance.org:8545'],
            blockExplorerUrls: ['https://testnet.bscscan.com'],
          }],
        })
      } else {
        throw err
      }
    }
  }

  const handleConnect = async () => {
    if (!window.ethereum) {
      toast.error('MetaMask not found. Please install it.')
      return
    }
    try {
      await switchToBscTestnet()
      const walletClient = createWalletClient({ chain: bscTestnet, transport: custom(window.ethereum) })
      const [address] = await walletClient.requestAddresses()
      setPayerAddress(address)
      setState('connected')
      toast.success('Wallet connected · BSC Testnet')
    } catch {
      toast.error('Failed to connect wallet')
    }
  }

  const handlePay = async () => {
    if (!intentData) return
    setState('processing')
    try {
      const txData = await buildPaymentTransaction(id)
      await switchToBscTestnet()
      const walletClient = createWalletClient({ chain: bscTestnet, transport: custom(window.ethereum!) })
      const hash = await walletClient.sendTransaction({
        account: payerAddress as `0x${string}`,
        to: txData.recipientAddress as `0x${string}`,
        value: txData.wei,
      })
      setTxHash(hash)
      await submitPaymentTransaction(id, hash)
      setState('success')
    } catch (err) {
      console.error('Payment error:', err)
      setError(err instanceof Error ? err.message : 'Payment failed')
      setState('error')
    }
  }

  const amountBNB = intentData ? formatEther(intentData.expectedWei ?? intentData.expectedAmount ?? 0n) : '0'

  if (state === 'loading') {
    return (
      <div className='min-h-screen flex flex-col items-center justify-center gap-3 text-muted-foreground'>
        <div className='w-6 h-6 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin' />
        <p className='text-xs font-mono uppercase tracking-widest'>Loading</p>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className='min-h-screen flex items-center justify-center px-4'>
        <Card className='p-8 text-center space-y-4 max-w-sm w-full'>
          <AlertCircle className='w-10 h-10 text-destructive mx-auto' />
          <h2 className='text-lg font-semibold text-foreground'>Link Unavailable</h2>
          <p className='text-sm text-muted-foreground'>{error}</p>
          <Button variant='outline' onClick={() => window.location.reload()} className='w-full'>
            Try Again
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className='min-h-screen bg-background flex items-center justify-center px-4 py-12 font-mono'>
      <div className='w-full max-w-sm space-y-4'>
        <div className='text-center'>
          <p className='text-[10px] text-muted-foreground uppercase tracking-[0.2em]'>
            Veil · BSC Testnet
          </p>
        </div>
        {state === 'view' && (
          <Card className='border border-border bg-card p-6 space-y-5'>
            <div className='text-center space-y-1'>
              <p className='text-xs text-muted-foreground uppercase tracking-wider font-semibold'>
                Stealth Payment Request
              </p>
              <p className='text-4xl font-bold text-foreground tracking-tight'>
                {amountBNB} <span className='text-2xl text-muted-foreground'>BNB</span>
              </p>
              {intentData?.note && (
                <p className='text-xs text-muted-foreground pt-1 italic'>"{intentData.note}"</p>
              )}
            </div>

            <div className='space-y-2.5 rounded-xl border border-border bg-muted/30 p-4'>
              <div className='flex items-start gap-3'>
                <Shield className='w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0' />
                <div>
                  <p className='text-[11px] font-semibold text-foreground uppercase tracking-wide'>Stealth Address</p>
                  <p className='text-[11px] text-muted-foreground'>Receiver's real address stays hidden</p>
                </div>
              </div>
              <div className='flex items-start gap-3'>
                <Zap className='w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0' />
                <div>
                  <p className='text-[11px] font-semibold text-foreground uppercase tracking-wide'>One-Time Link</p>
                  <p className='text-[11px] text-muted-foreground'>Self-destructs after payment</p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleConnect}
              className='w-full bg-foreground hover:bg-foreground/90 text-background font-semibold h-11 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform'
            >
              <Wallet className='w-4 h-4' />
              Connect Wallet
            </Button>
          </Card>
        )}

        {state === 'connected' && (
          <Card className='border border-border bg-card p-6 space-y-5'>
            <div className='text-center space-y-0.5'>
              <p className='text-[10px] text-muted-foreground font-mono'>
                {payerAddress?.slice(0, 8)}…{payerAddress?.slice(-6)}
              </p>
              <h2 className='text-xl font-bold text-foreground'>Review & Confirm</h2>
            </div>

            <div className='rounded-xl border border-border bg-background p-4 space-y-3'>
              <div className='flex items-center justify-between'>
                <p className='text-xs text-muted-foreground uppercase tracking-wide'>Amount</p>
                <p className='font-bold text-foreground text-lg'>{amountBNB} BNB</p>
              </div>
              <div className='h-px bg-border' />
              <div className='flex items-center justify-between'>
                <p className='text-xs text-muted-foreground uppercase tracking-wide'>Network</p>
                <p className='text-xs font-semibold text-foreground'>BSC Testnet</p>
              </div>
              <div className='flex items-center justify-between'>
                <p className='text-xs text-muted-foreground uppercase tracking-wide'>Privacy</p>
                <span className='text-[10px] border border-border rounded px-1.5 py-0.5 font-mono text-foreground'>STEALTH</span>
              </div>
            </div>

            <Button
              onClick={handlePay}
              className='w-full bg-foreground hover:bg-foreground/90 text-background font-semibold h-11 rounded-xl active:scale-[0.98] transition-transform'
            >
              Authorize Payment
            </Button>
          </Card>
        )}

        {state === 'processing' && (
          <Card className='border border-border bg-card p-8'>
            <div className='text-center space-y-4 py-6'>
              <div className='w-10 h-10 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin mx-auto' />
              <div>
                <h2 className='font-semibold text-foreground'>Finalizing</h2>
                <p className='text-xs text-muted-foreground mt-1'>
                  Executing stealth transaction…
                </p>
              </div>
              {txHash && (
                <p className='text-[10px] text-muted-foreground font-mono break-all bg-muted p-2 rounded-lg'>
                  {txHash}
                </p>
              )}
            </div>
          </Card>
        )}

        {state === 'success' && (
          <Card className='border border-border bg-card p-6 space-y-5'>
            <div className='text-center space-y-2'>
              <CheckCircle2 className='w-10 h-10 text-foreground mx-auto' />
              <h2 className='text-xl font-bold text-foreground'>Payment Sent</h2>
              <p className='text-3xl font-bold text-foreground'>{amountBNB} <span className='text-xl text-muted-foreground'>BNB</span></p>
            </div>

            {txHash && (
              <a
                href={`https://testnet.bscscan.com/tx/${txHash}`}
                target='_blank'
                rel='noopener noreferrer'
                className='flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors font-mono'
              >
                View on BSCScan
                <ExternalLink className='w-3 h-3' />
              </a>
            )}

            <p className='text-center text-[10px] text-muted-foreground leading-relaxed uppercase tracking-wide'>
              Stealth address used · Destination drained · Link invalidated
            </p>

            <Button
              variant='outline'
              onClick={() => (window.location.href = '/')}
              className='w-full h-10 rounded-xl'
            >
              Return to Veil
            </Button>
          </Card>
        )}
      </div>
    </div>
  )
}

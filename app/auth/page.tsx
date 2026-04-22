'use client'

import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { use, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { toast } from 'sonner'
import { connectWallet } from '@/lib/wallet'
import { Spinner } from '@/components/ui/spinner'

type WalletProvider = {
  id: 'metamask' | 'walletconnect' | 'coinbase'
  name: string
  icon: string
  description: string
}

const providers: WalletProvider[] = [
  {
    id: 'metamask',
    name: 'MetaMask',
    icon: '🦊',
    description: 'Browser extension wallet',
  }
]

export default function AuthPage({ searchParams }: PageProps<'/auth'>) {
  const errorParam = use(searchParams).error as string | undefined

  const [isConnecting, setIsConnecting] = useState(false)
  const router = useRouter()

  async function handleConnect() {
    setIsConnecting(true)
    const result = await connectWallet()
    setIsConnecting(false)
    if (result) {
      const { address } = result
      await signIn('credentials', {
        walletAddress: address,
      })
      toast.success('Wallet Connected', {
        description: 'Successfully connected Wallet',
      })
      router.refresh()
    } else {
      toast.error('Failed to connect wallet')
    }
  }

  return (
    <div className='min-h-screen bg-background dark:bg-background flex flex-col'>
      <header className='border-b border-border bg-background/98 backdrop-blur-sm'>
        <div className='max-w-7xl mx-auto px-6 py-5 flex items-center justify-between'>
          <Link
            href='/'
            className='flex items-center gap-2.5 hover:opacity-70 transition-opacity'
          >
            <div className='size-5 bg-[#1a1a1a] rounded-lg border border-black' />
            <span className='text-lg font-semibold text-foreground'>Veil</span>
          </Link>
          <Link
            href='/'
            className='text-sm text-foreground/70 hover:text-foreground transition-colors'
          >
            Back
          </Link>
        </div>
      </header>
      <main className='flex-1 flex items-center justify-center px-4 py-12'>
        <div className='w-full max-w-md'>
          <Card className='border border-border bg-card p-8 space-y-8'>
            <div className='text-center space-y-2'>
              <p className={`text-xs font-semibold text-muted-foreground uppercase tracking-wide ${errorParam ? 'text-destructive' : ''}`}>
                {errorParam
                  ? 'Authentication failed. Please try again.' :
                  'Connect Your Wallet'}
              </p>
              <h1 className='text-2xl font-bold text-foreground'>
                Get Started with Veil
              </h1>
              <p className='text-sm text-foreground/70 mt-2'>
                Connect a wallet to create and manage your private payment
                links.
              </p>
            </div>
            <div className='space-y-3'>
              {providers.map(provider => (
                <button
                  key={provider.id}
                  onClick={() => handleConnect()}
                  disabled={isConnecting}
                  className='w-full border border-border rounded-lg p-4 bg-background hover:border-foreground/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left group'
                >
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-3'>
                      <span className='text-2xl'>{provider.icon}</span>
                      <div>
                        <h3 className='font-semibold text-foreground group-hover:text-foreground'>
                          {provider.name}
                        </h3>
                        <p className='text-xs text-foreground/60'>
                          {provider.description}
                        </p>
                      </div>
                    </div>
                    {isConnecting && (
                      <Spinner />
                    )}
                  </div>
                </button>
              ))}
            </div>
            <div className='bg-background border border-border rounded-lg p-4 space-y-2'>
              <p className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
                What happens next
              </p>
              <ul className='space-y-1.5 text-sm text-foreground/70'>
                <li className='flex gap-2'>
                  <span className='shrink-0'>•</span>
                  <span>
                    Your wallet address will be used to create and manage
                    payment links
                  </span>
                </li>
                <li className='flex gap-2'>
                  <span className='shrink-0'>•</span>
                  <span>No private keys or seed phrases are required</span>
                </li>
              </ul>
            </div>
            <div className='h-px bg-border' />
          </Card>
        </div>
      </main>
    </div>
  )
}

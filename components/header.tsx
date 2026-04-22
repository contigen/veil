'use client'

import Link from 'next/link'
import { LogOut } from 'lucide-react'
import { signOut, useSession } from 'next-auth/react'
import { Button } from './ui/button'

export function Header() {
  const { data: session } = useSession()
  const user = session?.user
  const isAuthenticated = !!session?.user
  return (
    <header className='border-b border-border sticky top-0 z-50 bg-background/98 backdrop-blur-sm'>
      <div className='max-w-7xl mx-auto px-6 py-5 flex items-center justify-between'>
        <Link
          href='/'
          className='flex items-center gap-2.5 hover:opacity-70 transition-opacity'
        >
          <span className='size-5 bg-[#1a1a1a] rounded-lg border border-black' />
          <span className='text-lg font-semibold text-foreground'>Veil</span>
        </Link>
        <div className='flex items-center gap-6'>
          {isAuthenticated ? (
            <div className='flex items-center gap-4'>
              <div className='text-xs font-mono text-foreground/60'>
                {user?.walletAddress?.slice(0, 6)}...{user?.walletAddress?.slice(-4)}
              </div>
              <Button className='flex items-center gap-2 text-sm  transition-colors' onClick={() => signOut()}>
                <LogOut className='w-4 h-4' />
                <span className='hidden sm:inline'>Disconnect</span>
              </Button>
            </div>
          ) : (
            <Link
              href='/auth'
              className='text-sm font-medium text-foreground/70 hover:text-foreground transition-colors'
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

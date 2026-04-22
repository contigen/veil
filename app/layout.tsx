import React from 'react'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { SessionProvider } from 'next-auth/react'
import { auth } from '@/auth'

const _geist = Geist({ subsets: ['latin'] })
const _geistMono = Geist_Mono({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Veil - Privacy-First Payment Links',
  description:
    'Create programmable payment links with selective visibility and stealth addresses. Control how payment information is revealed while maintaining blockchain transparency.',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await auth()
  return (
    <html lang='en' data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={`font-mono antialiased`} suppressHydrationWarning>
        <SessionProvider session={session}>{children}</SessionProvider>
        <Toaster closeButton />
      </body>
    </html>
  )
}

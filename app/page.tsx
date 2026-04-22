import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Shield, Lock, Eye, ArrowRight } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className='min-h-screen bg-background text-foreground flex flex-col'>
      <header className='border-b border-border sticky top-0 z-50 bg-background/95 backdrop-blur-sm'>
        <div className='max-w-7xl mx-auto px-6 py-4 flex items-center justify-between'>
          <Link
            href='/'
            className='flex items-center gap-2.5 hover:opacity-70 transition-opacity'
          >
            <span className='size-5 bg-foreground rounded-md' />
            <span className='text-base font-semibold tracking-tight text-foreground'>Veil</span>
          </Link>
          <div className='flex items-center gap-6'>
            <a
              href='#features'
              className='text-sm text-muted-foreground hover:text-foreground transition-colors'
            >
              Features
            </a>
            <Link
              href='/app'
              className='px-4 py-2 rounded-md bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-colors'
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section className='max-w-7xl mx-auto px-6 py-28 md:py-40 flex-1'>
        <div className='max-w-2xl space-y-8'>
          <div className='inline-flex items-center gap-2 text-xs font-mono text-muted-foreground border border-border rounded-full px-3 py-1'>
            <span className='w-1.5 h-1.5 rounded-full bg-foreground/60 inline-block' />
            BSC Testnet · Ephemeral Stealth Addresses
          </div>
          <div className='space-y-5'>
            <h1 className='text-5xl md:text-6xl font-bold text-foreground leading-[1.1] tracking-tight text-balance'>
              Privacy-first<br />payment links
            </h1>
            <p className='text-lg text-muted-foreground leading-relaxed max-w-lg text-balance'>
              Create one-time payment requests with stealth addresses on BNB Chain. AI-powered intent parsing. On-chain transparency, off-chain privacy.
            </p>
          </div>
          <div className='flex flex-col sm:flex-row gap-3 pt-2'>
            <Link href='/app'>
              <Button className='w-full sm:w-auto bg-foreground hover:bg-foreground/90 text-background font-semibold px-6 h-11 rounded-lg flex items-center gap-2'>
                Start Creating Links
                <ArrowRight className='w-4 h-4' />
              </Button>
            </Link>
            <a href='#features'>
              <Button
                variant='outline'
                className='w-full sm:w-auto border-border hover:bg-muted text-foreground font-medium h-11 px-6 rounded-lg'
              >
                Learn More
              </Button>
            </a>
          </div>
        </div>
      </section>

      <section id='features' className='border-t border-border'>
        <div className='max-w-7xl mx-auto px-6 py-24'>
          <div className='text-center space-y-3 mb-16'>
            <h2 className='text-3xl md:text-4xl font-bold tracking-tight text-foreground'>
              Built for privacy-aware payments
            </h2>
            <p className='text-muted-foreground max-w-md mx-auto'>
              Control information disclosure while leveraging blockchain transparency
            </p>
          </div>

          <div className='grid md:grid-cols-3 gap-6'>
            {[
              {
                icon: Lock,
                title: 'Selective Visibility',
                body: 'Choose who sees the amount: public, receiver only, or obfuscated ranges. Payment information is revealed based on your rules.',
              },
              {
                icon: Shield,
                title: 'Stealth Addresses',
                body: 'One-time ephemeral addresses reduce on-chain traceability. Funds are swept to your wallet after confirmation.',
              },
              {
                icon: Eye,
                title: 'One-Time Links',
                body: 'Payment requests self-destruct after use. Expired links cannot be reused or traced to future activity.',
              },
            ].map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className='border border-border rounded-xl p-8 bg-card hover:border-foreground/20 transition-colors group'
              >
                <div className='w-10 h-10 bg-muted rounded-lg flex items-center justify-center mb-5 group-hover:bg-foreground/10 transition-colors'>
                  <Icon className='w-5 h-5 text-foreground' />
                </div>
                <h3 className='text-lg font-semibold text-foreground mb-2'>{title}</h3>
                <p className='text-sm text-muted-foreground leading-relaxed'>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className='border-t border-border'>
        <div className='max-w-7xl mx-auto px-6 py-24'>
          <div className='text-center mb-16'>
            <h2 className='text-3xl md:text-4xl font-bold tracking-tight text-foreground'>
              How it works
            </h2>
          </div>

          <div className='max-w-2xl mx-auto space-y-10'>
            {[
              {
                n: '1',
                title: 'Describe your payment',
                body: 'Type a natural language request. The AI extracts amount, currency, and privacy settings automatically.',
              },
              {
                n: '2',
                title: 'A stealth link is generated',
                body: 'An ephemeral one-time address is created on BSC Testnet. Your real address stays private.',
              },
              {
                n: '3',
                title: 'Share and get paid',
                body: 'The payer connects their wallet and sends BNB. Funds are swept to you automatically after confirmation.',
              },
            ].map(({ n, title, body }) => (
              <div key={n} className='flex gap-6 items-start'>
                <div className='shrink-0 w-10 h-10 rounded-full bg-foreground text-background font-bold text-sm flex items-center justify-center'>
                  {n}
                </div>
                <div className='pt-1'>
                  <h3 className='font-semibold text-foreground mb-1'>{title}</h3>
                  <p className='text-sm text-muted-foreground leading-relaxed'>{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className='border-t border-border'>
        <div className='max-w-7xl mx-auto px-6 py-24 text-center space-y-6'>
          <h2 className='text-4xl md:text-5xl font-bold tracking-tight text-foreground'>
            Ready to take control?
          </h2>
          <p className='text-muted-foreground max-w-sm mx-auto'>
            Create your first privacy-aware payment link in seconds.
          </p>
          <Link href='/app'>
            <Button className='bg-foreground hover:bg-foreground/90 text-background font-semibold h-11 px-8 rounded-lg mt-2'>
              Get Started
            </Button>
          </Link>
        </div>
      </section>

  
      <footer className='border-t border-border'>
        <div className='max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground'>
          <p>© {new Date().getFullYear()} Veil · Privacy-first payments on BNB Chain</p>
        </div>
      </footer>
    </div>
  )
}

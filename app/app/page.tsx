'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Send, Copy, Check, ArrowRight, RefreshCw } from 'lucide-react'
import {
  PaymentBuilder,
  type PaymentConfig,
} from '@/components/payment-builder'
import { createEphemeralIntent } from '@/actions'
import { parseEther } from 'viem'
import { toast } from 'sonner'
import { Header } from '@/components/header'

// Split entry: a PaymentConfig with a required label and optional generated slug
type SplitEntry = PaymentConfig & { label: string; slug?: string }

export default function App() {
  const router = useRouter()
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Single mode
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null)

  // Split mode
  const [splitPurpose, setSplitPurpose] = useState<string | null>(null)
  const [splitEntries, setSplitEntries] = useState<SplitEntry[] | null>(null)

  const [messages, setMessages] = useState<
    Array<{ role: 'user' | 'assistant'; content: string }>
  >([])

  const resetBuilders = () => {
    setPaymentConfig(null)
    setSplitEntries(null)
    setSplitPurpose(null)
  }

  const handleSubmitIntent = async (e: React.FormEvent) => {
    e.preventDefault()
    const msg = input.trim()
    if (!msg) return

    setMessages(prev => [...prev, { role: 'user', content: msg }])
    setInput('')
    setIsLoading(true)
    resetBuilders()

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: msg }] }),
      })

      if (!response.ok) throw new Error('Failed to parse intent')

      const parsed = await response.json()

      if (parsed.type === 'split') {
        // Multi-recipient mode
        const entries: SplitEntry[] = parsed.splits.map((s: any) => ({
          label: s.label,
          amount: s.amount.toString(),
          currency: s.currency || 'BNB',
          visibility: s.visibility || 'receiver',
          note: s.note || '',
          purpose: parsed.purpose,
          stealthAddress: true,
          oneTimeLink: true,
          expiryHours: 24,
          suggestion: parsed.suggestion,
        }))
        setSplitPurpose(parsed.purpose)
        setSplitEntries(entries)

        const total = entries.reduce((acc, e) => acc + parseFloat(e.amount), 0)
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: `Split for "${parsed.purpose}" — ${entries.length} recipients, ${total.toFixed(4)} BNB total. ${parsed.suggestion}`,
          },
        ])
      } else {
        // Single mode
        const newConfig: PaymentConfig = {
          amount: parsed.amount.toString(),
          currency: parsed.currency || 'BNB',
          visibility: parsed.visibility || 'receiver',
          note: parsed.note || '',
          purpose: parsed.purpose || '',
          stealthAddress: true,
          oneTimeLink: true,
          expiryHours: 24,
          suggestion: parsed.suggestion || 'Visibility and privacy settings configured.',
        }
        setPaymentConfig(newConfig)
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: `Prepared a ${newConfig.amount} ${newConfig.currency} request for "${newConfig.purpose}". ${newConfig.suggestion}`,
          },
        ])
      }
    } catch (error) {
      console.error('Chat error:', error)
      toast.error('Failed to process request. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Single link generation
  const handleGenerateLink = async () => {
    if (!paymentConfig) return
    setIsLoading(true)
    try {
      const wei = parseEther(paymentConfig.amount)
      const intent = await createEphemeralIntent(wei, 60, paymentConfig.note || undefined)
      if (intent) {
        toast.success('Payment link generated!')
        router.push(`/pay/${intent.slug}`)
      }
    } catch (error) {
      console.error('Generation error:', error)
      toast.error('Failed to generate link')
    } finally {
      setIsLoading(false)
    }
  }

  // Generate all split links in parallel
  const handleGenerateAll = async () => {
    if (!splitEntries) return
    setIsLoading(true)
    try {
      const results = await Promise.all(
        splitEntries.map(entry =>
          createEphemeralIntent(
            parseEther(entry.amount),
            60,
            entry.note || undefined,
          ).then(intent => ({ ...entry, slug: intent?.slug }))
        )
      )
      setSplitEntries(results)
      toast.success(`${results.length} payment links generated!`)
    } catch (error) {
      console.error('Generation error:', error)
      toast.error('Failed to generate links')
    } finally {
      setIsLoading(false)
    }
  }

  const allGenerated = splitEntries?.every(e => e.slug)

  return (
    <div className='min-h-screen bg-background flex flex-col'>
      <Header />

      <main className='flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 flex flex-col gap-6'>
        {/* Messages */}
        <div className='flex-1 space-y-4 overflow-y-auto min-h-[160px]'>
          {messages.length === 0 ? (
            <div className='flex flex-col items-center justify-center h-40 text-center select-none'>
              <p className='text-xs font-mono text-muted-foreground uppercase tracking-widest'>
                AI Stealth Payment Assistant
              </p>
              <p className='text-xs text-muted-foreground/50 mt-2 max-w-xs'>
                Describe a payment — or a split, e.g. &ldquo;dinner for 4, split the bill&rdquo;
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-sm px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-foreground text-background font-medium rounded-br-sm'
                      : 'bg-muted text-foreground border border-border rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Single mode */}
        {paymentConfig && !splitEntries && (
          <div className='animate-in fade-in slide-in-from-bottom-4 duration-300'>
            <PaymentBuilder
              config={paymentConfig}
              onChange={setPaymentConfig}
              onGenerate={handleGenerateLink}
              onRefine={() => setInput(`Update payment: ${paymentConfig.purpose}`)}
              isLoading={isLoading}
            />
          </div>
        )}

        {/* Split mode */}
        {splitEntries && (
          <div className='space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300'>
            {/* Header */}
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-[10px] font-mono text-muted-foreground uppercase tracking-widest'>
                  Split Payment
                </p>
                <p className='text-base font-semibold text-foreground capitalize'>
                  {splitPurpose}
                </p>
              </div>
              <span className='text-xs text-muted-foreground border border-border rounded-full px-2.5 py-1 font-mono'>
                {splitEntries.length} recipients
              </span>
            </div>

            {/* Generated links view */}
            {allGenerated ? (
              <div className='space-y-2'>
                {splitEntries.map((entry, i) => (
                  <GeneratedLinkRow
                    key={i}
                    label={entry.label}
                    amount={entry.amount}
                    currency={entry.currency}
                    slug={entry.slug!}
                  />
                ))}
                <button
                  onClick={resetBuilders}
                  className='w-full mt-2 py-2 text-xs text-muted-foreground hover:text-foreground transition-colors'
                >
                  Start a new request
                </button>
              </div>
            ) : (
              <>
                {/* Cards grid */}
                <div className='grid gap-4 sm:grid-cols-2'>
                  {splitEntries.map((entry, i) => (
                    <PaymentBuilder
                      key={i}
                      config={entry}
                      onChange={updated =>
                        setSplitEntries(prev =>
                          prev!.map((e, j) =>
                            j === i ? { ...updated, label: e.label, slug: e.slug } : e
                          )
                        )
                      }
                      onGenerate={() => {}}
                      onRefine={() =>
                        setInput(`Update ${entry.label}'s share for ${splitPurpose}`)
                      }
                      isLoading={isLoading}
                      hideActions
                    />
                  ))}
                </div>

                {/* Generate all button */}
                <button
                  onClick={handleGenerateAll}
                  disabled={isLoading}
                  className='w-full py-3 rounded-xl bg-foreground hover:bg-foreground/90 disabled:opacity-50 text-background font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99]'
                >
                  {isLoading ? (
                    <div className='w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin' />
                  ) : (
                    <ArrowRight className='w-4 h-4' />
                  )}
                  Generate {splitEntries.length} Links
                </button>
              </>
            )}
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSubmitIntent} className='sticky bottom-6'>
          <div className='flex gap-2 bg-card/80 backdrop-blur-md border border-border rounded-2xl p-1.5 shadow-lg shadow-black/5'>
            <Input
              type='text'
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder='What are we charging for?'
              disabled={isLoading}
              className='flex-1 bg-transparent border-0 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 px-3 h-9'
            />
            <Button
              type='submit'
              disabled={isLoading || !input.trim()}
              size='icon'
              className='h-9 w-9 rounded-xl bg-foreground hover:bg-foreground/90 text-background shrink-0 active:scale-95 transition-transform'
            >
              {isLoading ? (
                <div className='w-3.5 h-3.5 border-2 border-background border-t-transparent rounded-full animate-spin' />
              ) : (
                <Send className='w-3.5 h-3.5' />
              )}
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}

// Small inline component for the generated links list
function GeneratedLinkRow({
  label,
  amount,
  currency,
  slug,
}: {
  label: string
  amount: string
  currency: string
  slug: string
}) {
  const [copied, setCopied] = useState(false)
  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/pay/${slug}`

  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className='flex items-center justify-between gap-3 border border-border rounded-xl px-4 py-3 bg-card'>
      <div className='min-w-0'>
        <p className='text-sm font-semibold text-foreground'>{label}</p>
        <p className='text-xs text-muted-foreground font-mono truncate'>/pay/{slug}</p>
      </div>
      <div className='flex items-center gap-3 shrink-0'>
        <span className='text-sm font-mono font-semibold text-foreground'>
          {amount} {currency}
        </span>
        <button
          onClick={copy}
          className='flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-muted text-xs font-medium text-foreground transition-colors'
        >
          {copied ? <Check className='w-3.5 h-3.5' /> : <Copy className='w-3.5 h-3.5' />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

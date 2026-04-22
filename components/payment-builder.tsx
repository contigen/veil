'use client'

import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { RefreshCw, ArrowRight } from 'lucide-react'

export type PaymentConfig = {
  label?: string
  amount: string
  currency: string
  visibility: 'public' | 'receiver' | 'obfuscated'
  note: string
  purpose: string
  stealthAddress: boolean
  oneTimeLink: boolean
  expiryHours: number
  suggestion: string
}

type PaymentBuilderProps = {
  config: PaymentConfig
  onChange: (config: PaymentConfig) => void
  onGenerate: () => void
  onRefine: () => void
  isLoading?: boolean
  /** Set true in split mode — hides the individual Generate button */
  hideActions?: boolean
}

export function PaymentBuilder({
  config,
  onChange,
  onGenerate,
  onRefine,
  isLoading = false,
  hideActions = false,
}: PaymentBuilderProps) {
  return (
    <Card className='border border-border bg-card p-6 space-y-5'>
      <div className='flex items-center justify-between pb-4 border-b border-border'>
        <div>
          {config.label && (
            <p className='text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-0.5'>
              {config.label}
            </p>
          )}
          <h2 className='text-base font-semibold text-foreground'>
            {config.label ? config.purpose || 'Payment' : 'Payment Builder'}
          </h2>
        </div>
      </div>

      {/* Amount */}
      <div className='space-y-1.5'>
        <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
          Amount
        </label>
        <div className='flex gap-2'>
          <Input
            type='text'
            value={config.amount}
            onChange={e => onChange({ ...config, amount: e.target.value })}
            placeholder='0.00'
            className='font-mono'
          />
          <select
            value={config.currency}
            onChange={e => onChange({ ...config, currency: e.target.value })}
            className='px-3 py-2 bg-background border border-border rounded-md text-sm font-mono text-foreground'
          >
            <option>BNB</option>
            <option>USD</option>
          </select>
        </div>
      </div>

      {/* Visibility */}
      <div className='space-y-1.5'>
        <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
          Who can see the amount?
        </label>
        <div className='space-y-1.5'>
          {(['public', 'receiver', 'obfuscated'] as const).map(option => (
            <button
              key={option}
              onClick={() => onChange({ ...config, visibility: option })}
              className={`w-full text-left px-4 py-3 rounded-lg border transition-all ${
                config.visibility === option
                  ? 'border-foreground bg-foreground/5'
                  : 'border-border hover:border-foreground/50'
              }`}
            >
              <p className='font-semibold text-sm text-foreground capitalize'>
                {option === 'receiver' ? 'Receiver Only' : option}
              </p>
              <p className='text-xs text-muted-foreground mt-0.5'>
                {option === 'public' && 'Anyone with the link can view the exact amount'}
                {option === 'receiver' && 'Amount is revealed only after payment'}
                {option === 'obfuscated' && 'Amount is shown as a range (e.g. 0.02–0.05 BNB)'}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Context */}
      <div className='space-y-3'>
        {!config.label && (
          <div className='space-y-1.5'>
            <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
              Purpose
            </label>
            <Input
              type='text'
              value={config.purpose}
              onChange={e => onChange({ ...config, purpose: e.target.value })}
              placeholder='e.g., Design work, freelance project'
              className='text-sm'
            />
          </div>
        )}
        <div className='space-y-1.5'>
          <label className='text-xs font-semibold text-muted-foreground uppercase tracking-wide'>
            Note
          </label>
          <textarea
            value={config.note}
            onChange={e => onChange({ ...config, note: e.target.value })}
            placeholder='Add context for the payer (stored encrypted)'
            className='w-full px-3 py-2 bg-background border border-border rounded-md text-sm text-foreground resize-none'
            rows={2}
          />
        </div>
      </div>

      {/* AI Suggestion */}
      <div className='bg-background border border-border rounded-lg p-3'>
        <p className='text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-1'>
          AI Suggestion
        </p>
        <p className='text-xs text-foreground font-mono leading-relaxed'>
          {config.suggestion}
        </p>
      </div>

      {!hideActions && (
        <div className='flex gap-2 pt-2 border-t border-border'>
          <button
            onClick={onRefine}
            disabled={isLoading}
            className='flex-1 px-3 py-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50 text-sm font-medium text-foreground transition-colors flex items-center justify-center gap-2'
          >
            <RefreshCw className='w-3.5 h-3.5' />
            Refine
          </button>
          <button
            onClick={onGenerate}
            disabled={isLoading}
            className='flex-1 px-3 py-3 rounded-lg bg-foreground hover:bg-foreground/90 disabled:opacity-50 text-background font-semibold text-sm flex items-center justify-center gap-2 transition-colors'
          >
            <ArrowRight className='w-3.5 h-3.5' />
            Generate Link
          </button>
        </div>
      )}
    </Card>
  )
}

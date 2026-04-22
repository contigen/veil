import { google } from '@ai-sdk/google';
import { generateText, Output, NoObjectGeneratedError } from 'ai';
import { z } from 'zod';

export const maxDuration = 30;

const splitEntry = z.object({
  label: z.string().describe('Name or label for this recipient, e.g. "Alice", "Person 1".'),
  amount: z.number().describe('Amount this person owes.'),
  currency: z.string().describe('Currency code. Default BNB.'),
  visibility: z
    .enum(['public', 'receiver', 'obfuscated'])
    .describe('Visibility for this recipient. Default "receiver" for splits.'),
  note: z.string().describe('Private note for this recipient. Empty string if none.'),
});

/**
 * Single flat schema — avoids discriminated union which causes LLMs to tag
 * individual items with the discriminator instead of the wrapper object.
 */
const paymentSchema = z.object({
  type: z
    .enum(['single', 'split'])
    .describe(
      'Use "split" when multiple people each owe money. Use "single" for one payment to one recipient.',
    ),
  purpose: z.string().describe('Short label for the payment or shared purpose.'),
  suggestion: z.string().describe('One sentence explaining the privacy settings chosen.'),
  // Single-only fields (omit / set to 0 for splits)
  amount: z
    .number()
    .describe('Amount for a single payment. Set to 0 for split type.'),
  currency: z.string().describe('Currency code. Default BNB.'),
  visibility: z
    .enum(['public', 'receiver', 'obfuscated'])
    .describe('Visibility for a single payment. Ignored for split type.'),
  note: z.string().describe('Note for a single payment. Empty string for split type.'),
  // Split-only field (empty array for single type)
  splits: z
    .array(splitEntry)
    .describe(
      'Recipients for a split payment. Each has their own amount and visibility. Empty array for single type.',
    ),
});


export async function POST(req: Request) {
  const { messages } = await req.json();

  const history = messages
    .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  try {
    const { output } = await generateText({
      model: google('gemini-3-flash-preview'),
      output: Output.object({ schema: paymentSchema }),
      providerOptions: {
        google: {
          thinkingConfig: { thinkingLevel: 'minimal' },
        },
      },
      system: `You are a payment intent parser for Veil, a private stealth payment platform on BNB blockchain.

Classify every request as either "single" or "split":
- "single": one payment, one amount, one recipient.
- "split": multiple people each owe money (e.g. splitting a bill, group payment, dinner for N).

For splits:
- Create one entry per person. If names are given, use them as labels; otherwise use "Person 1", "Person 2", etc.
- If one person owes more (e.g. they had extras), reflect that in their amount.
- Default visibility to "receiver" so amounts stay private between individuals.

For single payments:
- Default currency to BNB unless explicitly specified otherwise.
- Choose visibility based on privacy preference: "receiver" if private, "obfuscated" if a range is mentioned, "public" otherwise.

Stealth addresses are always enabled — never mention them.`,
      prompt: history,
    });

    return Response.json(output);
  } catch (error) {
    if (NoObjectGeneratedError.isInstance(error)) {
      console.error('[chat] NoObjectGeneratedError:', error.text);
      return Response.json(
        { error: 'Could not parse your payment request. Please be more specific.' },
        { status: 422 },
      );
    }
    console.error('[chat] Unexpected error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

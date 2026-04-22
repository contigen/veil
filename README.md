# Veil

**Privacy-first, one-time payment links on BNB Chain — powered by AI intent parsing and ephemeral stealth addresses.**

## What it does

Veil lets you describe a payment request in plain English. The AI parses your intent, you configure the privacy settings, and a one-time stealth payment link is generated. The payer sends BNB to an ephemeral address; the funds are automatically swept to your wallet after confirmation. The link then self-destructs.

## App Flow

```mermaid
flowchart TD
    A([Merchant signs in\nvia MetaMask]) --> B[Chat: describe\nthe payment]
    B --> C{Gemini AI\nparses intent}
    C --> D[Payment Builder\npre-filled with\namount · visibility · note]
    D -->|Merchant adjusts| D
    D -->|Generate Link| E[Server creates\nephemeral keypair]
    E --> F[(PayLink stored\nin Postgres\nencrypted secret)]
    F --> G[One-time /pay/slug URL]

    G --> H([Payer opens link])
    H --> I[MetaMask prompts:\nSwitch to BSC Testnet]
    I --> J[Payer reviews amount\nand confirms]
    J --> K[BNB sent to\nephemeral address]
    K --> L[Server confirms\ntx on-chain]
    L --> M[Funds swept to\nmerchant wallet]
    M --> N[Link invalidated\nStatus: REDEEMED]
```

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Blockchain | BNB Smart Chain Testnet (viem) |
| AI | Gemini 3 Flash via AI SDK v6 |
| Database | PostgreSQL + Prisma 7 |
| Auth | NextAuth v5 (wallet-based credentials) |
| Styling | Tailwind CSS v4|

## How it works

### 1 — Chat → Intent

The merchant types a natural language request into the chat interface. The message is sent to `/api/chat`, where `generateText` with `Output.object()` from the AI SDK instructs Gemini 3 Flash to extract a structured payment intent:

```ts
{ amount, currency, visibility, note, purpose, suggestion }
```

### 2 — Intent → Payment Builder

The extracted fields pre-fill the Payment Builder UI. The merchant can adjust the amount, currency, visibility (`public` / `receiver only` / `obfuscated`), purpose, and note before generating the link.

### 3 — Generate → Stealth address

When the merchant clicks **Generate Link**, `createEphemeralIntent` on the server:

- Generates a one-time EVM private key via `viem`
- Derives the corresponding public address (the _stealth address_)
- Encrypts the private key with AES-256-GCM using `ENCRYPTION_KEY`
- Stores the encrypted key and stealth address in the `PayLink` table
- Returns a unique slug (`/pay/<slug>`)

### 4 — Payer flow

The payer opens the link. They connect MetaMask — the app automatically switches their network to BSC Testnet — and confirm the transaction. BNB is sent to the ephemeral address, not the merchant's real wallet.

### 5 — Drain

Once the transaction is confirmed on-chain, the server:

1. Decrypts the ephemeral private key
2. Signs a transfer from the stealth address → merchant's real wallet
3. Deducts gas (21,000 units × 10 Gwei) from the swept amount
4. Marks the `PayLink` as `REDEEMED` — the link is now invalid

The merchant's real wallet address is never exposed to the payer.

## Getting started

```bash
# Install dependencies
bun install

# Set up environment
cp .env.example .env.local
# Fill in: DATABASE_URL, GOOGLE_GENERATIVE_AI_API_KEY, ENCRYPTION_KEY, AUTH_SECRET

# Run database migrations
bunx prisma migrate dev

# Start the dev server
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Prisma PostgreSQL connection string |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini API key (Google AI Studio) |
| `ENCRYPTION_KEY` | 32-byte hex key for AES-256 ephemeral key encryption |
| `AUTH_SECRET` | NextAuth session secret |

## Privacy model

- **Stealth address** — each payment link has a unique, purpose-generated address. The merchant's real address is only used in the server-side drain sweep, never exposed to the payer.
- **Encrypted secrets** — ephemeral private keys are encrypted at rest and decrypted only on the server, only once, at drain time.
- **One-time links** — each link can only be redeemed once. After redemption or expiry, the link is invalidated.
- **Selective visibility** — the merchant chooses whether the payer can see the requested amount before payment, only after, or not at all.

## Limitations (testnet demo)

- Drain is server-side (custodial). A production build should use a non-custodial ZK-based sweep.
- BSC Testnet only — tBNB has no real value.
- MetaMask is the only supported wallet at present.

---

*Built on BNB Smart Chain Testnet.*

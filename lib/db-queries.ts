import 'server-only'
import { prisma } from './prisma'
import { withTryCatch } from './utils'
import type { PayLink, User } from '@/generated/prisma/client'
export type Intent = PayLink & {
  user: User
  expectedAmount: bigint
  encryptedSecret: string
  paidAt: Date | null
  claimed: boolean
  note: string | null
}


export async function createOrGetUser(address: string) {
  return withTryCatch(async () => {
    return prisma.user.upsert({
      where: { walletAddress: address },
      update: {},
      create: { walletAddress: address },
    })
  })
}

export async function createPaymentIntent(
  userId: string,
  data: {
    input?: string
    parsedAmount?: number
    visibility?: string
    note?: string
  }
) {
  return withTryCatch(async () => {
    return prisma.paymentIntent.create({
      data: {
        userId,
        input: data.input ?? '',
        parsedAmount: data.parsedAmount,
        note: data.note,
      },
    })
  })
}

export async function createEphemeralIntent(
  userId: string,
  data: {
    ephemeralAddress: string
    encryptedSecret: string
    expectedAmount: bigint
    expiresAt: Date
    note?: string
  }
) {
  return withTryCatch(async () => {
    const slug = Math.random().toString(36).substring(7)

    return prisma.payLink.create({
      data: {
        slug,
        creatorId: userId,
        recipientAddress: '',
        ephemeralAddress: data.ephemeralAddress,
        ephemeralSecret: data.encryptedSecret,
        expectedAmount: data.expectedAmount,
        expiresAt: data.expiresAt,
        noteEncrypted: data.note,
        visibility: 'RECEIVER_ONLY',
        status: 'ACTIVE',
      },
      include: {
        creator: true,
      },
    })
  })
}

export async function getEphemeralIntentById(id: string) {
  return withTryCatch(async () => {
    const link = await prisma.payLink.findFirst({
      where: {
        OR: [{ id: id }, { slug: id }],
      },
      include: {
        creator: true,
      },
    })

    if (!link) return null

    return {
      ...link,
      user: link.creator,
      expectedAmount: link.expectedAmount ?? 0n,
      encryptedSecret: link.ephemeralSecret ?? '',
      paidAt: link.status === 'REDEEMED' ? link.updatedAt : null,
      claimed: link.status === 'REDEEMED',
      note: link.noteEncrypted,
    }
  })
}

export async function updateEphemeralIntentPaid(id: string) {
  return withTryCatch(async () => {
    return prisma.payLink.update({
      where: { id },
      data: {
        status: 'REDEEMED',
      },
    })
  })
}

export async function updateEphemeralIntentClaimed(id: string) {
  return withTryCatch(async () => {
    return prisma.payLink.update({
      where: { id },
      data: {
        status: 'REDEEMED',
      },
    })
  })
}

import { NextRequest } from 'next/server'
import { proxyAuth } from '../../../../auth/_proxy'

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ orgId: string; userId: string }> }) {
  const { orgId, userId } = await ctx.params
  return proxyAuth(`/orgs/${orgId}/members/${userId}`, req)
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ orgId: string; userId: string }> }) {
  const { orgId, userId } = await ctx.params
  return proxyAuth(`/orgs/${orgId}/members/${userId}`, req)
}

export const dynamic = 'force-dynamic'



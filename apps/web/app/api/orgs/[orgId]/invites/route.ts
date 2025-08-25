import { NextRequest } from 'next/server'
import { proxyAuth } from '../../../auth/_proxy'

export async function POST(req: NextRequest, ctx: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await ctx.params
  return proxyAuth(`/orgs/${orgId}/invites`, req)
}

export const dynamic = 'force-dynamic'



import { NextRequest } from 'next/server'
import { proxyAuth } from '../../auth/_proxy'

export async function POST(req: NextRequest) {
  return proxyAuth(`/invites/accept`, req)
}

export const dynamic = 'force-dynamic'



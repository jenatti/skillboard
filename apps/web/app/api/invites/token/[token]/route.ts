import { NextRequest } from 'next/server'
import { proxyAuth } from '../../../auth/_proxy'

export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  return proxyAuth(`/invites/${params.token}`, req)
}

export const dynamic = 'force-dynamic'



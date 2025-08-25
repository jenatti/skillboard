import type { NextRequest } from 'next/server'
import { proxyAuth } from '../_proxy'

export async function POST(req: NextRequest) {
  return proxyAuth('/auth/request-reset', req, 'POST')
}



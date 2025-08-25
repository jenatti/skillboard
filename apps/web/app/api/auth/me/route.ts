import type { NextRequest } from 'next/server'
import { proxyAuth } from '../_proxy'

export async function GET(req: NextRequest) {
  return proxyAuth('/auth/me', req, 'GET')
}



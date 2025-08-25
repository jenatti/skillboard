import type { NextRequest } from 'next/server'
import { proxyAuth } from '../_proxy'

export async function POST(req: NextRequest) {
  return proxyAuth('/auth/register', req, 'POST')
}



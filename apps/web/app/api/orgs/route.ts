import type { NextRequest } from 'next/server'
import { proxyAuth } from '../auth/_proxy'

export async function GET(req: NextRequest) {
  return proxyAuth('/orgs', req, 'GET')
}

export type Role = 'OWNER' | 'ADMIN' | 'MEMBER'

export type MemberRow = {
  userId: string
  email: string
  role: Role
  joinedAt?: string
}

export type Me = {
  id: string
  email: string
  role?: Role
  memberships?: Array<{ orgId: string; role: Role }>
}



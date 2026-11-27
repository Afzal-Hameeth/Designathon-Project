import { useState } from 'react'
import { seedUsers } from '../data/seed'

// Mocked: there is no user-management API yet, so changes last for the browser session.
export function useUsers() {
  const [users, setUsers] = useState(seedUsers)
  return { users, setUsers }
}

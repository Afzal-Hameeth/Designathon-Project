import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'
import { toOwner } from '../api/mappers/owner'

// Owners from the company graph, who can be assigned remediation actions.
export function useOwners() {
  return useQuery({
    queryKey: queryKeys.owners,
    queryFn: () => api.get(endpoints.owners()),
    select: list => list.map(toOwner),
    staleTime: 5 * 60 * 1000,
  })
}

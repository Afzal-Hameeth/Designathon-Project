import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'
import { toFinding } from '../api/mappers/finding'

// Every assessed, applicable obligation across all circulars: the review queue.
export function useFindings({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.findings,
    queryFn: () => api.get(endpoints.findings()),
    select: list => list.map(toFinding),
    enabled,
  })
}

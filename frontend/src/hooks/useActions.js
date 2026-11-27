import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'
import { toAction } from '../api/mappers/action'

// Remediation actions that an officer has approved, i.e. assigned work. Drafts awaiting review and
// cancelled actions are left out.
export function useActions({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.actions,
    queryFn: () => api.get(endpoints.actions()),
    select: list => list.map(toAction).filter(a => a.approved && a.stage !== 'cancelled'),
    enabled,
  })
}

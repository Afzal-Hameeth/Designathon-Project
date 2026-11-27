import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'

// Earlier questions and answers, newest first.
export function useAssistantHistory({ askedBy, limit = 20, enabled = true } = {}) {
  return useQuery({
    queryKey: [...queryKeys.assistantHistory, askedBy ?? 'all', limit],
    queryFn: () => api.get(endpoints.assistantHistory(), { asked_by: askedBy, limit }),
    enabled,
  })
}

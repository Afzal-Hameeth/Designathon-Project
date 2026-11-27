import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'

// Records a user action the backend does not see itself, such as changes to mocked admin settings.
export function useLogAudit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ actor, action, target, detail, circularId }) => api.post(
      endpoints.audit(),
      { actor, action, target, detail: detail || null, circular_id: circularId ?? null },
    ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.audit }),
  })
}

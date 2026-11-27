import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { invalidateAll } from './invalidate'

// Officer sign-off on a finding. Leave `decision` empty to only save edits; 'rejected' needs a comment.
export function useReviewFinding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, actor, decision = null, comment = null, draftText, actionText }) => api.patch(
      endpoints.findingReview(id),
      { actor, decision, comment, draft_text: draftText ?? null, action_text: actionText ?? null },
    ),
    onSuccess: () => invalidateAll(queryClient),
  })
}

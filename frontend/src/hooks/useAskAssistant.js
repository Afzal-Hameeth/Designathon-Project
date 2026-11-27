import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { endpoints } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'

// Asks the policy assistant a question. The backend embeds it, searches approved policy sections,
// controls and systems in Neo4j, and has Gemini answer only from what it found, with verified citations.
export function useAskAssistant() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ question, askedBy }) => api.post(endpoints.assistantAsk(), { question, asked_by: askedBy || null }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.assistantHistory }),
  })
}

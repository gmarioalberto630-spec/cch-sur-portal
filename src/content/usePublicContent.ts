import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { PublicContentResponse } from './types'

export function usePublicContent() {
  return useQuery({
    queryKey: ['public-content'],
    queryFn: () => api<PublicContentResponse>('/api/v1/public/content'),
    retry: false,
    staleTime: 15_000,
  })
}

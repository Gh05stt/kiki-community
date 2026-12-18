import { QueryClient, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import {
  getMemberProfile,
  getMemberReviews,
  getVouchedMembers,
  getVoucherMember,
  getVouchPath,
  isValidUuid,
  NetworkIntegrityError,
  type Member,
} from './community'
import { DEMO_USER_ID } from './config'
import { SupabaseConfigError } from './supabase'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 300_000,
      retry: (count, error) =>
        count < 1 &&
        !(error instanceof NetworkIntegrityError) &&
        !(error instanceof SupabaseConfigError),
    },
  },
})

export function useVouchedMembers(id: string) {
  return useInfiniteQuery({
    queryKey: ['vouched', id],
    initialPageParam: undefined as Parameters<typeof getVouchedMembers>[1],
    queryFn: ({ pageParam }) => getVouchedMembers(id, pageParam),
    getNextPageParam: (last) => last.next,
    enabled: isValidUuid(id),
  })
}

export function useMemberProfile(id: string) {
  return useQuery({
    queryKey: ['profile', id],
    queryFn: () => getMemberProfile(id),
    enabled: isValidUuid(id),
  })
}

export function useVoucherMember(id: string) {
  return useQuery({
    queryKey: ['voucher', id],
    queryFn: () => getVoucherMember(id),
    enabled: isValidUuid(id),
  })
}

export function useMemberReviews(id: string) {
  return useQuery({
    queryKey: ['reviews', id],
    queryFn: () => getMemberReviews(id),
    enabled: isValidUuid(id),
  })
}

export function useVouchPath(viewerId: string, targetId: string, enabled = true) {
  return useQuery({
    queryKey: ['vouch-path', viewerId, targetId],
    queryFn: () => getVouchPath(viewerId, targetId),
    enabled: enabled && isValidUuid(viewerId) && isValidUuid(targetId) && viewerId !== targetId,
  })
}

export function useOutgoingNetwork(id: string) {
  const query = useVouchedMembers(id)
  const members = useMemo(() => {
    const map = new Map(
      query.data?.pages.flatMap((page) => page.items.map((item) => [item.id, item] as const)),
    )
    return [...map.values()]
  }, [query.data])
  return { query, members }
}

export interface ExtendedMember {
  member: Member
  vouchedBy: string[]
}

export function useExtendedNetwork(
  connections: Member[],
  isConnectionsPending = false,
  viewerId = DEMO_USER_ID,
) {
  const combined = useQueries({
    queries: connections.map((connection) => ({
      queryKey: ['vouched-preview', connection.id],
      queryFn: () => getVouchedMembers(connection.id),
    })),
    combine: (results) => {
      const directIds = new Set([viewerId, ...connections.map((c) => c.id)])
      const byId = new Map<string, ExtendedMember>()

      results.forEach((result, index) => {
        const voucher = connections[index]
        if (!voucher || !result.data) return
        const firstName = voucher.firstName
        for (const item of result.data.items) {
          if (directIds.has(item.id)) continue
          const existing = byId.get(item.id)
          if (existing) {
            if (!existing.vouchedBy.includes(firstName)) existing.vouchedBy.push(firstName)
          } else {
            byId.set(item.id, { member: item, vouchedBy: [firstName] })
          }
        }
      })

      return {
        items: [...byId.values()],
        isPending:
          isConnectionsPending || (connections.length > 0 && results.some((r) => r.isPending)),
        isError: results.some((r) => r.isError),
        error: results.find((r) => r.error)?.error ?? null,
        refetch: () => {
          for (const r of results) {
            if (r.isError) void r.refetch()
          }
        },
      }
    },
  })

  return combined
}

export function useDirectConnections(userId = DEMO_USER_ID) {
  const voucher = useVoucherMember(userId)
  const { members, query } = useOutgoingNetwork(userId)
  const directConnections = useMemo(
    () => [...(voucher.data ? [voucher.data] : []), ...members],
    [voucher.data, members],
  )
  return { voucher, members, query, directConnections }
}

export function useMyNetwork(viewerId = DEMO_USER_ID) {
  const { voucher, members, query, directConnections } = useDirectConnections(viewerId)
  const extended = useExtendedNetwork(
    directConnections,
    voucher.isPending || query.isPending,
    viewerId,
  )
  const isReady = !voucher.isPending && !query.isPending
  return { voucher, members, query, extended, isReady }
}

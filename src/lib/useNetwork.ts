import { QueryClient, useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import {
  getMemberProfile,
  getMemberReviews,
  getVouchedMembers,
  getVoucherMember,
  getVouchPath,
  isSameMemberId,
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
    queryKey: ['vouched', id.toLowerCase()],
    initialPageParam: undefined as Parameters<typeof getVouchedMembers>[1],
    queryFn: ({ pageParam }) => getVouchedMembers(id, pageParam),
    getNextPageParam: (last) => last.next,
    enabled: isValidUuid(id),
  })
}

export function useMemberProfile(id: string) {
  return useQuery({
    queryKey: ['profile', id.toLowerCase()],
    queryFn: () => getMemberProfile(id),
    enabled: isValidUuid(id),
  })
}

export function useVoucherMember(id: string) {
  return useQuery({
    queryKey: ['voucher', id.toLowerCase()],
    queryFn: () => getVoucherMember(id),
    enabled: isValidUuid(id),
  })
}

export function useMemberReviews(id: string) {
  return useQuery({
    queryKey: ['reviews', id.toLowerCase()],
    queryFn: () => getMemberReviews(id),
    enabled: isValidUuid(id),
  })
}

export function useVouchPath(viewerId: string, targetId: string, enabled = true) {
  return useQuery({
    queryKey: ['vouch-path', viewerId.toLowerCase(), targetId.toLowerCase()],
    queryFn: () => getVouchPath(viewerId, targetId),
    enabled:
      enabled &&
      isValidUuid(viewerId) &&
      isValidUuid(targetId) &&
      !isSameMemberId(viewerId, targetId),
  })
}

export function useOutgoingNetwork(id: string) {
  const query = useVouchedMembers(id)
  const members = useMemo(() => {
    const map = new Map(
      query.data?.pages.flatMap((page) =>
        page.items.map((item) => [item.id.toLowerCase(), item] as const),
      ),
    )
    return [...map.values()]
  }, [query.data])
  return { query, members }
}

export interface ExtendedMember {
  member: Member
  vouchedBy: string
}

export function useExtendedNetwork(
  connections: Member[],
  isConnectionsPending = false,
  viewerId = DEMO_USER_ID,
  viewerVoucherId?: string | null,
) {
  const combined = useQueries({
    queries: connections.map((connection) => ({
      queryKey: ['vouched-preview', connection.id.toLowerCase()],
      queryFn: () => getVouchedMembers(connection.id),
    })),
    combine: (results) => {
      const directIds = new Set(connections.map((c) => c.id.toLowerCase()))
      const byId = new Map<string, ExtendedMember>()
      let integrityError: NetworkIntegrityError | null = null

      results.forEach((result, index) => {
        const voucher = connections[index]
        if (!voucher || !result.data) return
        const isViewerVoucher = Boolean(
          viewerVoucherId && isSameMemberId(voucher.id, viewerVoucherId),
        )
        for (const item of result.data.items) {
          if (isSameMemberId(item.id, viewerId)) {
            if (!isViewerVoucher) integrityError = new NetworkIntegrityError()
            continue
          }
          const itemKey = item.id.toLowerCase()
          if (directIds.has(itemKey) || byId.has(itemKey)) {
            integrityError = new NetworkIntegrityError()
            continue
          }
          byId.set(itemKey, { member: item, vouchedBy: voucher.firstName })
        }
      })

      const queryError = results.find((r) => r.error)?.error ?? null
      const error = integrityError ?? queryError

      return {
        items: [...byId.values()],
        isPending:
          isConnectionsPending || (connections.length > 0 && results.some((r) => r.isPending)),
        isError: Boolean(integrityError) || results.some((r) => r.isError),
        error,
        refetch: () => {
          for (const r of results) {
            if (r.isError || integrityError) void r.refetch()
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
  const directConnections = useMemo(() => {
    const map = new Map<string, Member>()
    if (voucher.data) map.set(voucher.data.id.toLowerCase(), voucher.data)
    for (const member of members) {
      map.set(member.id.toLowerCase(), member)
    }
    return [...map.values()]
  }, [voucher.data, members])
  return { voucher, members, query, directConnections }
}

export function useMyNetwork(viewerId = DEMO_USER_ID) {
  const { voucher, members, query, directConnections } = useDirectConnections(viewerId)
  const extended = useExtendedNetwork(
    directConnections,
    voucher.isPending || query.isPending,
    viewerId,
    voucher.data?.id ?? null,
  )
  const isReady = !voucher.isPending && !query.isPending
  return { voucher, members, query, extended, isReady }
}

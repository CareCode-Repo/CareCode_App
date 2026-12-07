import { createQueryKeys } from '@lukemorales/query-key-factory'
import {
  useMutation,
  UseMutationResult,
  useQuery,
  useQueryClient,
  UseQueryResult,
} from '@tanstack/react-query'
import {
  getMfaStatus,
  postMfaDisable,
  postMfaEnable,
  postMfaRecoveryCodes,
  postMfaSetup,
  postMfaVerify,
} from '@/apis/mfa'
import { MfaEnableResponse, MfaSetup, MfaStatus } from '@/types/apis/mfa'

export const mfaKeys = createQueryKeys('mfa', {
  status: null,
})

export const useMfaStatus = (enabled = true): UseQueryResult<MfaStatus> =>
  useQuery({ ...mfaKeys.status, queryFn: getMfaStatus, enabled })

export const useMfaSetup = (): UseMutationResult<MfaSetup, Error, void> =>
  useMutation({ mutationFn: () => postMfaSetup() })

/** 켜거나 코드를 확인하면 토큰이 바뀐다. 이전 토큰으로 받아 둔 응답(403 포함)을 버린다. */
export const useMfaEnable = (): UseMutationResult<MfaEnableResponse, Error, string> => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: postMfaEnable,
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

export const useMfaVerify = (): UseMutationResult<void, Error, string> => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: postMfaVerify,
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

export const useMfaRecoveryCodes = (): UseMutationResult<MfaEnableResponse, Error, string> => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: postMfaRecoveryCodes,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mfaKeys.status.queryKey }),
  })
}

export const useMfaDisable = (): UseMutationResult<void, Error, string> =>
  useMutation({ mutationFn: postMfaDisable })

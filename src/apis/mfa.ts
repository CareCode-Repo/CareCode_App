import { AxiosError } from 'axios'
import { getAccessToken, setTokens } from './auth'
import { CareCode } from './interceptor'
import { saveRefreshToken } from './session'
import {
  MfaEnableResponse,
  MfaSetup,
  MfaStatus,
  MfaTokens,
  mfaEnableResponseSchema,
  mfaSetupSchema,
  mfaStatusSchema,
  mfaTokensSchema,
} from '@/types/apis/mfa'

/**
 * 관리자 2단계 인증.
 *
 * 등록한 관리자가 로그인하면 서버는 `mfa=pending` 토큰을 준다. 그 토큰으로는 일반 기능만 되고
 * 관리자 API 는 403(`MfaRequired`)이다. 코드를 확인하면 관리자 권한이 있는 새 토큰을 받는다.
 */

const decodePayload = (token: string): Record<string, unknown> | null => {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>
  } catch {
    return null
  }
}

/**
 * 지금 토큰이 2단계 인증을 기다리는 중인지. 화면 분기용일 뿐이다 — 서명은 확인하지 않고,
 * 실제 통제는 서버가 한다.
 */
export const isMfaPending = (): boolean => {
  const token = getAccessToken()
  return token ? decodePayload(token)?.mfa === 'pending' : false
}

/** 관리자 API 가 2단계 인증 때문에 막혔는지(권한 부족과 구분). */
export const isMfaRequiredError = (error: unknown): boolean =>
  error instanceof AxiosError &&
  error.response?.status === 403 &&
  (error.response.data as { error?: unknown } | undefined)?.error === 'MfaRequired'

/** 새 토큰을 로그인과 같은 방식으로 반영한다(앱은 리프레시 토큰을 직접 보관). */
const applyTokens = async (tokens: MfaTokens): Promise<void> => {
  setTokens(tokens.accessToken, tokens.user.userId, tokens.expiresIn)
  await saveRefreshToken(tokens.refreshToken)
}

const normalize = (code: string): string => code.replace(/\s/g, '')

export const getMfaStatus = async (): Promise<MfaStatus> => {
  const res = await CareCode.get('/auth/mfa/status')
  return mfaStatusSchema.parse(res.data)
}

export const postMfaSetup = async (): Promise<MfaSetup> => {
  const res = await CareCode.post('/auth/mfa/setup')
  return mfaSetupSchema.parse(res.data)
}

export const postMfaEnable = async (code: string): Promise<MfaEnableResponse> => {
  const res = await CareCode.post('/auth/mfa/enable', { code: normalize(code) })
  const parsed = mfaEnableResponseSchema.parse(res.data)
  if (parsed.tokens) await applyTokens(parsed.tokens)
  return parsed
}

export const postMfaVerify = async (code: string): Promise<void> => {
  const res = await CareCode.post('/auth/mfa/verify', { code: normalize(code) })
  await applyTokens(mfaTokensSchema.parse(res.data))
}

export const postMfaRecoveryCodes = async (code: string): Promise<MfaEnableResponse> => {
  const res = await CareCode.post('/auth/mfa/recovery-codes', { code: normalize(code) })
  return mfaEnableResponseSchema.parse(res.data)
}

/** 끄면 서버가 모든 세션을 끊는다. 호출부는 로그아웃 처리해야 한다. */
export const postMfaDisable = async (code: string): Promise<void> => {
  await CareCode.post('/auth/mfa/disable', { code: normalize(code) })
}

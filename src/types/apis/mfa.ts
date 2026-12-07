import { z } from 'zod'
import { userSchema } from './user'

/** 서버 MfaService.Status */
export const mfaStatusSchema = z.object({
  enabled: z.boolean(),
  required: z.boolean(),
  recoveryCodesRemaining: z.number(),
})
export type MfaStatus = z.infer<typeof mfaStatusSchema>

/** 등록 시작. otpauthUri 를 열면 휴대폰의 인증 앱이 바로 등록 화면을 띄운다. */
export const mfaSetupSchema = z.object({
  secret: z.string(),
  otpauthUri: z.string(),
})
export type MfaSetup = z.infer<typeof mfaSetupSchema>

/** 인증을 마친 새 토큰(TokenDto 중 쓰는 값만) */
export const mfaTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number(),
  user: userSchema,
})
export type MfaTokens = z.infer<typeof mfaTokensSchema>

/** 켜기·복구 코드 재발급. 복구 코드는 이 응답에서만 볼 수 있다. */
export const mfaEnableResponseSchema = z.object({
  tokens: mfaTokensSchema.nullish(),
  recoveryCodes: z.array(z.string()),
})
export type MfaEnableResponse = z.infer<typeof mfaEnableResponseSchema>

/** 인증 앱의 6자리 숫자, 또는 복구 코드(xxxxx-xxxxx) */
export const mfaCodeSchema = z
  .string()
  .trim()
  .regex(
    /^(\d{3}\s?\d{3}|[A-Za-z0-9]{5}-?[A-Za-z0-9]{5})$/,
    '6자리 숫자나 복구 코드를 입력해주세요',
  )

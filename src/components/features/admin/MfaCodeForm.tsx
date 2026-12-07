'use client'
import { FormEvent, ReactElement, useState } from 'react'
import { getErrorMessage } from '@/apis/errors'
import Button from '@/components/common/Button'
import Input from '@/components/common/input'
import { mfaCodeSchema } from '@/types/apis/mfa'

interface MfaCodeFormProps {
  /** 확인 버튼 문구 */
  submitLabel: string
  /** 복구 코드도 받는지. 등록 직후(켜기)에는 아직 복구 코드가 없다. */
  allowRecoveryCode?: boolean
  pending: boolean
  error: unknown
  buttonColor?: 'green' | 'red'
  onSubmit: (code: string) => void
}

/** 인증 앱 코드(또는 복구 코드) 한 칸짜리 입력. */
const MfaCodeForm = ({
  submitLabel,
  allowRecoveryCode = true,
  pending,
  error,
  buttonColor = 'green',
  onSubmit,
}: MfaCodeFormProps): ReactElement => {
  const [code, setCode] = useState('')
  const parsed = mfaCodeSchema.safeParse(code)
  const isTotp = /^\d{3}\s?\d{3}$/.test(code.trim())
  const valid = parsed.success && (allowRecoveryCode || isTotp)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (valid && !pending) onSubmit(code)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Input
        value={code}
        onChange={setCode}
        label={allowRecoveryCode ? '인증 앱 코드 또는 복구 코드' : '인증 앱 코드'}
        placeholder={allowRecoveryCode ? '123456 또는 abcde-fghjk' : '6자리 숫자'}
        inputMode={allowRecoveryCode ? 'text' : 'numeric'}
        autoComplete="one-time-code"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={12}
      />
      {Boolean(error) && (
        <p className="text-red text-b2-regular" role="alert">
          {getErrorMessage(error, '코드를 확인하지 못했어요. 잠시 후 다시 시도해주세요.')}
        </p>
      )}
      <Button type="submit" color={buttonColor} size="small" disabled={!valid || pending}>
        {pending ? '확인 중...' : submitLabel}
      </Button>
    </form>
  )
}

export default MfaCodeForm

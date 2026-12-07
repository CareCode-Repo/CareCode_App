'use client'
import { useRouter } from 'next/navigation'
import { ReactElement } from 'react'
import MfaCodeForm from './MfaCodeForm'
import { useMfaVerify } from '@/queries/mfa'

/**
 * 2단계 인증을 기다리는 관리자에게 관리자 화면 대신 보여 준다.
 * 코드가 맞으면 토큰이 바뀌고 onVerified 로 원래 화면을 다시 그린다.
 */
const MfaGate = ({
  enrolled,
  onVerified,
}: {
  /** false 면 강제 설정인데 아직 등록하지 않은 관리자다. 등록 화면으로 보낸다. */
  enrolled: boolean
  onVerified: () => void
}): ReactElement => {
  const router = useRouter()
  const verify = useMfaVerify()

  if (!enrolled) {
    return (
      <div className="flex flex-col gap-4 px-6 py-12 text-center">
        <p className="text-t2-semibold text-gray-800">2단계 인증 등록이 필요해요</p>
        <p className="text-b1-regular text-gray-600">
          관리자 기능은 인증 앱을 등록한 뒤에 쓸 수 있어요.
        </p>
        <button
          type="button"
          className="text-t2-semibold text-green-900 underline"
          onClick={() => router.push('/admin/security')}
        >
          등록하러 가기
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 px-2 py-8">
      <div className="flex flex-col gap-2">
        <p className="text-t1-semibold text-gray-900">2단계 인증</p>
        <p className="text-b1-regular text-gray-600">
          인증 앱에 표시된 6자리 코드를 입력해주세요. 휴대폰을 잃었다면 복구 코드를 쓸 수 있어요.
        </p>
      </div>
      <MfaCodeForm
        submitLabel="확인"
        pending={verify.isPending}
        error={verify.error}
        onSubmit={(code) => verify.mutate(code, { onSuccess: onVerified })}
      />
    </div>
  )
}

export default MfaGate

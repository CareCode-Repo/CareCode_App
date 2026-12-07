'use client'
import { usePathname, useRouter } from 'next/navigation'
import { ReactElement, ReactNode, useState } from 'react'
import { getAccessToken } from '@/apis/auth'
import { isMfaPending } from '@/apis/mfa'
import Button from '@/components/common/Button'
import EmptyState from '@/components/common/EmptyState'
import MfaGate from '@/components/features/admin/MfaGate'
import { useMfaStatus } from '@/queries/mfa'
import { useUserProfile } from '@/queries/user'

/**
 * 관리자 화면 가드.
 *
 * 실제 통제는 서버(`/api/admin/**` → ROLE_ADMIN)가 하고, 여기서는 권한 없는 사용자가
 * 빈 화면과 403 더미를 보지 않도록 안내만 한다.
 *
 * 2단계 인증을 기다리는 토큰(`mfa=pending`)이면 관리자 화면 대신 코드 입력을 띄운다.
 * 보안 설정 화면(/admin/security)은 등록하러 들어와야 하므로 막지 않는다.
 */
const AdminGuard = ({ children }: { children: ReactNode }): ReactElement => {
  const router = useRouter()
  const pathname = usePathname()
  const { data: user, isLoading } = useUserProfile()
  // 코드를 확인하면 토큰이 바뀐다. 토큰은 리액트 상태가 아니라 다시 그리게 한다.
  const [, setVersion] = useState(0)
  const pending = isMfaPending()
  const { data: mfa, isLoading: mfaLoading } = useMfaStatus(pending)

  if (!getAccessToken()) {
    return (
      <EmptyState
        title="로그인이 필요해요"
        description="관리자 계정으로 로그인해주세요."
        actionLabel="로그인하기"
        onAction={() => router.replace('/')}
      />
    )
  }

  // 프로필을 받아야 역할을 알 수 있다. 그 전에 "권한 없음" 을 띄우면 오해를 준다.
  if (isLoading) {
    return <div className="h-40 animate-pulse bg-gray-100" aria-busy="true" />
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <p className="text-t2-semibold text-gray-800">접근 권한이 없어요</p>
        <p className="text-b1-regular text-gray-600">관리자만 볼 수 있는 화면입니다.</p>
        <Button
          color="gray"
          size="small"
          className="w-auto px-6"
          onClick={() => router.replace('/home')}
        >
          홈으로 가기
        </Button>
      </div>
    )
  }

  if (pending && pathname !== '/admin/security') {
    if (mfaLoading) return <div className="h-40 animate-pulse bg-gray-100" aria-busy="true" />
    return <MfaGate enrolled={mfa?.enabled ?? true} onVerified={() => setVersion((v) => v + 1)} />
  }

  return <>{children}</>
}

export default AdminGuard

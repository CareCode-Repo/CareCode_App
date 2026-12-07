'use client'
import { useRouter } from 'next/navigation'
import { ReactElement, useState } from 'react'
import { clearTokens } from '@/apis/auth'
import { getErrorMessage } from '@/apis/errors'
import Button from '@/components/common/Button'
import ErrorView from '@/components/common/Error'
import Separator from '@/components/common/Separator'
import MfaCodeForm from '@/components/features/admin/MfaCodeForm'
import OtpauthQr from '@/components/features/admin/OtpauthQr'
import {
  useMfaDisable,
  useMfaEnable,
  useMfaRecoveryCodes,
  useMfaSetup,
  useMfaStatus,
} from '@/queries/mfa'

/** 복구 코드는 이 화면에서 한 번만 보인다. 닫기 전에 적어 두게 한다. */
const RecoveryCodes = ({
  codes,
  onDone,
}: {
  codes: string[]
  onDone: () => void
}): ReactElement => {
  const [copied, setCopied] = useState(false)

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4">
      <p className="text-t2-semibold text-gray-900">복구 코드</p>
      <p className="text-b2-regular text-gray-600">
        휴대폰을 잃으면 6자리 코드 대신 쓸 수 있어요. 코드마다 한 번씩만 쓸 수 있고,{' '}
        <b>지금이 아니면 다시 볼 수 없어요.</b> 안전한 곳에 적어 두세요.
      </p>
      <ul className="text-b1-regular grid grid-cols-2 gap-2 font-mono text-gray-900">
        {codes.map((code) => (
          <li key={code} className="rounded-md bg-gray-100 px-2 py-1.5 text-center">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button
          type="button"
          color="gray"
          size="small"
          onClick={async () => {
            await navigator.clipboard?.writeText(codes.join('\n'))
            setCopied(true)
          }}
        >
          {copied ? '복사했어요' : '복사하기'}
        </Button>
        <Button type="button" size="small" onClick={onDone}>
          적어 두었어요
        </Button>
      </div>
    </section>
  )
}

const AdminSecurityPage = (): ReactElement => {
  const router = useRouter()
  const status = useMfaStatus()
  const setup = useMfaSetup()
  const enable = useMfaEnable()
  const regenerate = useMfaRecoveryCodes()
  const disable = useMfaDisable()
  const [shownCodes, setShownCodes] = useState<string[] | null>(null)

  if (status.isLoading) return <div className="h-40 animate-pulse bg-gray-100" aria-busy="true" />
  if (status.isError || !status.data) {
    return <ErrorView content="보안 설정을 불러오지 못했어요." onRetry={() => status.refetch()} />
  }

  if (shownCodes) {
    return (
      <RecoveryCodes
        codes={shownCodes}
        onDone={() => {
          setShownCodes(null)
          setup.reset()
          router.push('/admin')
        }}
      />
    )
  }

  const { enabled, recoveryCodesRemaining } = status.data

  if (!enabled) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-t1-semibold text-gray-900">2단계 인증</p>
          <p className="text-b1-regular text-gray-600">
            비밀번호가 새어 나가도 관리자 기능은 지킬 수 있도록, 로그인할 때 인증 앱(Google
            Authenticator 등)의 6자리 코드를 한 번 더 받아요.
          </p>
        </div>

        {!setup.data ? (
          <>
            {setup.isError && (
              <p className="text-red text-b2-regular" role="alert">
                {getErrorMessage(setup.error, '등록을 시작하지 못했어요.')}
              </p>
            )}
            <Button type="button" disabled={setup.isPending} onClick={() => setup.mutate()}>
              {setup.isPending ? '준비 중...' : '등록 시작'}
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <ol className="text-b1-regular flex list-decimal flex-col gap-2 pl-5 text-gray-800">
              <li>휴대폰의 인증 앱(Google Authenticator 등)으로 아래 QR 코드를 찍으세요.</li>
              <li>
                이 기기에 인증 앱이 있다면{' '}
                <a className="text-green-900 underline" href={setup.data.otpauthUri}>
                  인증 앱에서 열기
                </a>
                를 누르세요.
              </li>
              <li>
                둘 다 안 되면 인증 앱에서 &lsquo;설정 키 입력&rsquo;을 고르고 아래 키를 넣으세요.
              </li>
            </ol>
            <OtpauthQr uri={setup.data.otpauthUri} />
            <code className="text-b1-regular rounded-md bg-gray-100 px-3 py-2 text-center font-mono break-all text-gray-900 select-all">
              {setup.data.secret.match(/.{1,4}/g)?.join(' ')}
            </code>
            <p className="text-b2-regular text-gray-600">
              등록되면 인증 앱에 표시된 코드를 입력해 마무리하세요. 마치면 다른 기기는 로그아웃돼요.
            </p>
            <MfaCodeForm
              submitLabel="켜기"
              allowRecoveryCode={false}
              pending={enable.isPending}
              error={enable.error}
              onSubmit={(code) =>
                enable.mutate(code, { onSuccess: (res) => setShownCodes(res.recoveryCodes) })
              }
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-t1-semibold text-gray-900">2단계 인증 켜짐</p>
        <p className="text-b1-regular text-gray-600">
          남은 복구 코드 {recoveryCodesRemaining}개
          {recoveryCodesRemaining <= 2 && ' — 곧 떨어져요. 새로 받아 두세요.'}
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <p className="text-t2-semibold text-gray-900">복구 코드 새로 받기</p>
        <p className="text-b2-regular text-gray-600">새로 받으면 이전 복구 코드는 모두 못 써요.</p>
        <MfaCodeForm
          submitLabel="새로 받기"
          pending={regenerate.isPending}
          error={regenerate.error}
          onSubmit={(code) =>
            regenerate.mutate(code, { onSuccess: (res) => setShownCodes(res.recoveryCodes) })
          }
        />
      </section>

      <Separator />

      <section className="flex flex-col gap-3">
        <p className="text-t2-semibold text-gray-900">끄기</p>
        <p className="text-b2-regular text-gray-600">
          끄면 모든 기기에서 로그아웃되고, 비밀번호만으로 관리자 기능을 쓸 수 있게 돼요.
        </p>
        <MfaCodeForm
          submitLabel="2단계 인증 끄기"
          buttonColor="red"
          pending={disable.isPending}
          error={disable.error}
          onSubmit={(code) =>
            disable.mutate(code, {
              onSuccess: () => {
                clearTokens()
                router.replace('/')
              },
            })
          }
        />
      </section>
    </div>
  )
}

export default AdminSecurityPage

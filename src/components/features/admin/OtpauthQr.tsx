'use client'
import { ReactElement, useEffect, useState } from 'react'

/**
 * 인증 앱 등록용 QR. 다른 기기(휴대폰)의 인증 앱으로 찍으면 바로 등록된다.
 *
 * 이 화면에서만 쓰는 라이브러리라 필요할 때 불러온다(다른 화면 번들에 싣지 않는다).
 * PNG 데이터 URL 을 img 로 그려 HTML 을 직접 꽂지 않는다.
 */
const OtpauthQr = ({ uri }: { uri: string }): ReactElement => {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    import('qrcode')
      .then((QRCode) => QRCode.toDataURL(uri, { width: 200, margin: 2, errorCorrectionLevel: 'M' }))
      .then((url) => {
        if (!cancelled) setSrc(url)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [uri])

  // QR 을 못 그려도 아래의 설정 키로 등록할 수 있다.
  if (failed) return <></>
  if (!src) return <div className="mx-auto size-50 animate-pulse rounded-md bg-gray-100" />

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 데이터 URL 이라 next/image 최적화 대상이 아니다
    <img
      src={src}
      alt="인증 앱 등록 QR 코드"
      width={200}
      height={200}
      className="mx-auto rounded-md border border-gray-200"
    />
  )
}

export default OtpauthQr

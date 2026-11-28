'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'

declare global {
  interface Window {
    google?: any
  }
}

interface GoogleAuthButtonProps {
  onSuccess: (credential: string) => void
  onError?: (error: string) => void
  text?: 'signin_with' | 'signup_with' | 'continue_with'
  disabled?: boolean
}

// Client ID mặc định từ env hoặc cấu hình Google OAuth của hệ thống
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '275736693360-bvq70uusgs4mvu7n7chttjomjkrv0osa.apps.googleusercontent.com'

export function GoogleAuthButton({
  onSuccess,
  onError,
  text = 'signin_with',
  disabled = false,
}: GoogleAuthButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const tokenClientRef = useRef<any>(null)
  const onSuccessRef = useRef(onSuccess)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onSuccessRef.current = onSuccess
    onErrorRef.current = onError
  }, [onSuccess, onError])

  // Khởi tạo Google Token Client
  const initClient = () => {
    if (!window.google?.accounts?.oauth2) return false
    try {
      tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'email profile openid',
        callback: (response: any) => {
          setIsLoading(false)
          if (response?.access_token) {
            onSuccessRef.current(response.access_token)
          } else if (response?.error) {
            onErrorRef.current?.(response.error_description || 'Đăng nhập Google bị hủy.')
          }
        },
        error_callback: (err: any) => {
          setIsLoading(false)
          onErrorRef.current?.(err?.message || 'Không thể mở cửa sổ đăng nhập Google.')
        },
      })
      return true
    } catch (err: any) {
      console.warn('Không thể khởi tạo tokenClient:', err)
      return false
    }
  }

  // Tải script Google GSI và khởi tạo sẵn Token Client ngay khi script sẵn sàng
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (window.google?.accounts?.oauth2) {
      setScriptLoaded(true)
      initClient()
      return
    }

    const scriptId = 'google-gsi-client'
    let script = document.getElementById(scriptId) as HTMLScriptElement

    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }

    script.onload = () => {
      setScriptLoaded(true)
      initClient()
    }
  }, [])

  // Xử lý click: Kích hoạt Popup Google NGAY LẬP TỨC mà không cần đợi timeout
  const handleGoogleClick = () => {
    if (disabled || isLoading) return

    // Cảnh báo nếu chạy trên 127.0.0.1 thay vì localhost
    if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
      console.warn(
        'Google OAuth yêu cầu Authorized JavaScript origins. Nếu gặp lỗi 403, hãy đổi URL sang http://localhost:3000'
      )
    }

    // Nếu tokenClient chưa có, thử khởi tạo lại
    if (!tokenClientRef.current) {
      const initialized = initClient()
      if (!initialized) {
        setIsLoading(true)
        // Nếu script chưa kịp tải xong, tải và mở popup ngay khi xong
        const scriptId = 'google-gsi-client'
        let script = document.getElementById(scriptId) as HTMLScriptElement
        if (!script) {
          script = document.createElement('script')
          script.id = scriptId
          script.src = 'https://accounts.google.com/gsi/client'
          script.async = true
          document.head.appendChild(script)
        }
        script.onload = () => {
          setIsLoading(false)
          if (initClient() && tokenClientRef.current) {
            tokenClientRef.current.requestAccessToken({ prompt: 'select_account' })
          }
        }
        return
      }
    }

    try {
      setIsLoading(true)
      // Gọi trực tiếp popup Google - Không độ trễ
      tokenClientRef.current.requestAccessToken({ prompt: 'select_account' })
    } catch (err: any) {
      setIsLoading(false)
      onError?.(err?.message || 'Có lỗi khi mở đăng nhập Google.')
    }
  }

  const getButtonText = () => {
    if (text === 'signup_with') return 'Đăng ký bằng Google'
    if (text === 'continue_with') return 'Tiếp tục với Google'
    return 'Đăng nhập bằng Google'
  }

  return (
    <button
      type="button"
      onClick={handleGoogleClick}
      disabled={disabled || isLoading}
      className={`w-full h-11 px-4 rounded-xl font-medium text-xs sm:text-sm flex items-center justify-center gap-3 transition-all border shadow-xs select-none ${
        disabled || isLoading
          ? 'opacity-60 bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500 border-slate-200 dark:border-neutral-700 cursor-not-allowed'
          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:text-neutral-100 dark:border-neutral-700 cursor-pointer active:scale-[0.99]'
      }`}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
      ) : (
        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 flex-shrink-0">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
          <path fill="none" d="M0 0h48v48H0z" />
        </svg>
      )}
      <span>{isLoading ? 'Đang mở đăng nhập Google...' : getButtonText()}</span>
    </button>
  )
}

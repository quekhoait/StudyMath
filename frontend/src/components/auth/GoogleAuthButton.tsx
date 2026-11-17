'use client'

import { useEffect, useRef, useState } from 'react'

declare global {
  interface Window {
    google: any
    handleGoogleCredential: (response: { credential: string }) => void
  }
}

interface GoogleAuthButtonProps {
  onSuccess: (credential: string) => void
  onError?: (error: string) => void
  text?: 'signin_with' | 'signup_with' | 'continue_with'
  disabled?: boolean
}

export function GoogleAuthButton({
  onSuccess,
  onError,
  text = 'signin_with',
  disabled = false,
}: GoogleAuthButtonProps) {
  const [scriptLoaded, setScriptLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const buttonRef = useRef<HTMLDivElement>(null)
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (!clientId) return // Bỏ qua load script nếu không có ID

    window.handleGoogleCredential = (response: { credential: string }) => {
      setIsLoading(true)
      onSuccess(response.credential)
    }

    const scriptId = 'google-gsi-client'
    const existingScript = document.getElementById(scriptId)

    if (existingScript) {
      setScriptLoaded(true)
      return
    }

    const script = document.createElement('script')
    script.id = scriptId
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => setScriptLoaded(true)
    script.onerror = () => {
      onError?.('Không thể tải Google Sign-In. Vui lòng kiểm tra mạng.')
    }
    document.head.appendChild(script)

    return () => {}
  }, [clientId, onSuccess, onError])

  useEffect(() => {
    if (!scriptLoaded || !buttonRef.current || !clientId || !window.google) return

    const width = buttonRef.current.clientWidth > 0 ? buttonRef.current.clientWidth : 400

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: window.handleGoogleCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
    })

    window.google.accounts.id.renderButton(buttonRef.current, {
      type: 'standard',
      shape: 'rectangular',
      theme: 'outline',
      text,
      size: 'large',
      width: width,
      logo_alignment: 'left',
    })
  }, [scriptLoaded, clientId, text])

  const getButtonText = () => {
    if (text === 'signup_with') return 'Đăng ký bằng Google'
    if (text === 'continue_with') return 'Tiếp tục với Google'
    return 'Đăng nhập bằng Google'
  }

  // NẾU CHƯA CẤU HÌNH CLIENT ID -> HIỂN THỊ NÚT GIẢ (FALLBACK) GIỮ NGUYÊN GIAO DIỆN
  if (!clientId) {
    return (
      <button
        type="button"
        onClick={() => onError?.('Tính năng này đang bảo trì do thiếu cấu hình Google.')}
        disabled={disabled}
        style={{ height: '40px' }}
        className={`w-full flex items-center justify-center bg-white border border-[#dadce0] rounded hover:bg-gray-50 transition-colors ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <div className="flex items-center justify-center w-full px-3">
          <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center bg-white rounded">
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-[18px] h-[18px]">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
          </div>
          <span className="flex-grow text-center text-[14px] text-[#3c4043] font-medium leading-[normal] pr-5">
            {getButtonText()}
          </span>
        </div>
      </button>
    )
  }

  return (
    <div className="w-full relative min-h-[40px] flex items-center justify-center">
      {!scriptLoaded && (
        <div className="absolute inset-0 w-full h-[40px] bg-gray-100 animate-pulse rounded border border-gray-200 flex items-center justify-center">
          <span className="text-sm text-gray-400">Đang tải...</span>
        </div>
      )}

      <div
        ref={buttonRef}
        className={`w-full flex justify-center transition-opacity duration-300 ${
          disabled || isLoading || !scriptLoaded ? 'opacity-50 pointer-events-none' : 'opacity-100'
        }`}
      />
    </div>
  )
}
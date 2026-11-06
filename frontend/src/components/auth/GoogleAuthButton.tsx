'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'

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
    if (!clientId) {
      console.error('NEXT_PUBLIC_GOOGLE_CLIENT_ID chưa được cấu hình')
      return
    }

    // Đăng ký callback toàn cục
    window.handleGoogleCredential = (response: { credential: string }) => {
      setIsLoading(true)
      onSuccess(response.credential)
    }

    // Tải Google Identity Services script
    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
    if (existingScript) {
      setScriptLoaded(true)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => setScriptLoaded(true)
    script.onerror = () => {
      onError?.('Không thể tải Google Sign-In. Vui lòng kiểm tra kết nối mạng.')
    }
    document.head.appendChild(script)

    return () => {
      window.handleGoogleCredential = () => {}
    }
  }, [clientId, onSuccess, onError])

  useEffect(() => {
    if (!scriptLoaded || !buttonRef.current || !clientId) return

    // Khởi tạo Google Identity Services
    window.google?.accounts.id.initialize({
      client_id: clientId,
      callback: window.handleGoogleCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
    })

    // Render nút Google chuẩn
    window.google?.accounts.id.renderButton(buttonRef.current, {
      type: 'standard',
      shape: 'rectangular',
      theme: 'outline',
      text,
      size: 'large',
      width: buttonRef.current.offsetWidth || 400,
      logo_alignment: 'left',
    })
  }, [scriptLoaded, clientId, text])

  if (!clientId) {
    return (
      <div className="text-sm text-red-500 text-center py-2">
        Google Client ID chưa được cấu hình
      </div>
    )
  }

  return (
    <div className="w-full">
      {/* Nút Google chuẩn (được Google render) */}
      <div
        ref={buttonRef}
        className={`w-full flex justify-center ${(disabled || isLoading) ? 'opacity-50 pointer-events-none' : ''}`}
        style={{ minHeight: 44 }}
      />

      {/* Loading state */}
      {!scriptLoaded && (
        <div className="w-full h-11 bg-gray-100 animate-pulse rounded-md flex items-center justify-center">
          <span className="text-sm text-gray-400">Đang tải Google Sign-In...</span>
        </div>
      )}
    </div>
  )
}


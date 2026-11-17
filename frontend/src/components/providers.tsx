"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "sonner"
import { useState, type ReactNode } from "react"
import { ThemeProvider } from "@/components/theme-provider"
import { MathKeyboardProvider } from "@/components/math/MathKeyboardContext"
import { MathVirtualKeyboard } from "@/components/math/MathVirtualKeyboard"

interface ProvidersProps {
  children: ReactNode
}

/**
 * Providers bao bọc toàn bộ ứng dụng:
 * - QueryClientProvider: quản lý server state
 * - Toaster: hiển thị toast notifications
 */
export function Providers({ children }: ProvidersProps) {
  // Khởi tạo QueryClient bên trong component để tránh shared state giữa requests
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Cache data 5 phút trước khi coi là "stale"
            staleTime: 5 * 60 * 1000,
            // Chỉ retry 1 lần khi lỗi
            retry: 1,
            // Không refetch khi focus lại window (tránh spam API)
            refetchOnWindowFocus: false,
          },
          mutations: {
            // Không retry mutation khi lỗi
            retry: 0,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <MathKeyboardProvider>
          {children}

          {/* Bàn phím ảo công thức Toán học (iMathEQ style) */}
          <MathVirtualKeyboard />

          {/* Toast notifications - hiển thị ở góc dưới bên phải */}
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            duration={4000}
            toastOptions={{
              classNames: {
                toast: "font-sans",
                title: "font-semibold",
                description: "text-sm",
              },
            }}
          />
        </MathKeyboardProvider>
      </ThemeProvider>

      {/* React Query DevTools - chỉ hiển thị trong development */}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  )
}

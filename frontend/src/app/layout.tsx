import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers"

// Font Inter - font chính của ứng dụng
const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
})

// Metadata cho SEO
export const metadata: Metadata = {
  title: {
    default: "MathMaster - Nền tảng học Toán THCS",
    template: "%s | MathMaster",
  },
  description:
    "Nền tảng học Toán THCS thông minh với AI trợ lý, ngân hàng câu hỏi phong phú và thống kê học tập chi tiết cho học sinh lớp 6-9.",
  keywords: ["toán học", "THCS", "học trực tuyến", "luyện thi", "toán lớp 6", "toán lớp 7", "toán lớp 8", "toán lớp 9"],
  authors: [{ name: "MathMaster Team" }],
  creator: "MathMaster",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "https://mathmaster.edu.vn",
    title: "MathMaster - Nền tảng học Toán THCS",
    description: "Nền tảng học Toán THCS thông minh với AI trợ lý",
    siteName: "MathMaster",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        {/* Preconnect cho performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}

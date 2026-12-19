import type { Metadata } from "next"
import "katex/dist/katex.min.css"
import "./globals.css"
import { Providers } from "@/components/providers"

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
    <html lang="vi" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Preconnect cho Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}

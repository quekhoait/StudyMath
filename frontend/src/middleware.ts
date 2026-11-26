import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Các route cần đăng nhập
const PROTECTED_ROUTES = [
  "/dashboard",
  "/exams",
  "/shared-exams",
  "/assignments",
  "/statistics",
  "/ai-tutor",
  "/spatial-3d",
  "/practice",
  "/profile",
]

// Các route dành cho admin hoặc teacher
const ADMIN_ROUTES = ["/admin"]

// Các route CHỈ dành riêng cho quản trị viên tối cao (admin), giáo viên không được phép truy cập
const STRICT_ADMIN_ROUTES = [
  "/admin/users",
  "/admin/students",
  "/admin/questions",
  "/admin/ai-import",
]

// Các route chỉ dành cho khách (chưa đăng nhập)
const GUEST_ONLY_ROUTES = ["/login", "/register"]

/**
 * Kiểm tra xem pathname có bắt đầu bằng một trong các prefix không
 */
function matchesAny(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Lấy token từ cookie 'auth-token'
  const token = request.cookies.get("auth-token")?.value

  // Lấy role từ cookie 'auth-role' (được set sau khi đăng nhập)
  const role = request.cookies.get("auth-role")?.value

  const isAuthenticated = !!token

  // Chuyển hướng người dùng đã đăng nhập khỏi trang guest-only
  if (isAuthenticated && matchesAny(pathname, GUEST_ONLY_ROUTES)) {
    // Chuyển hướng dựa trên role
    if (role === "admin" || role === "teacher") {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url))
    }
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  // Bảo vệ route admin - yêu cầu đăng nhập và role admin/teacher
  if (matchesAny(pathname, ADMIN_ROUTES)) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url)
      loginUrl.searchParams.set("redirect", pathname)
      return NextResponse.redirect(loginUrl)
    }

    // Kiểm tra role
    if (role !== "admin" && role !== "teacher") {
      // Student cố truy cập admin → redirect về dashboard student
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }

    // Chặn Teacher truy cập các trang đặc quyền riêng của Admin
    if (role === "teacher" && matchesAny(pathname, STRICT_ADMIN_ROUTES)) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url))
    }
  }

  // Bảo vệ route student - yêu cầu đăng nhập
  if (matchesAny(pathname, PROTECTED_ROUTES)) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url)
      loginUrl.searchParams.set("redirect", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match tất cả các path ngoại trừ:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - api routes
     * - public files
     */
    "/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)).*)",
  ],
}

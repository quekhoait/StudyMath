import { api } from "./client"
import type { ApiResponse, User } from "@/types"

// Interface cho request đăng nhập
interface LoginRequest {
  email: string
  password: string
}

// Interface cho request đăng ký
interface RegisterRequest {
  name: string
  email: string
  password: string
  otp?: string
  password_confirmation?: string
  role?: string
}

// Interface cho response auth
interface AuthResponse {
  token?: string
  user?: User
  message?: string
  requires_role?: boolean
  email?: string
  name?: string
  avatar?: string
  credential?: string
}

// Interface cho cập nhật profile
interface UpdateProfileRequest {
  name?: string
  email?: string
  avatar?: string
  current_password?: string
  password?: string
  password_confirmation?: string
}

/**
 * Đăng nhập bằng email và mật khẩu
 */
export async function login(email: string, password: string): Promise<AuthResponse> {
  const data: LoginRequest = { email, password }
  const res = await api.post<any>("/auth/login", data)
  // Support both { token, user } and { data: { token, user } }
  return {
    token: res.token || res.data?.token,
    user: res.user || res.data?.user,
    message: res.message
  }
}

/**
 * Gửi mã OTP xác thực email
 */
export async function sendOtp(email: string): Promise<{ message: string }> {
  return api.post<{ message: string }>("/auth/send-otp", { email })
}

/**
 * Xác thực mã OTP của email
 */
export async function verifyOtp(email: string, otp: string): Promise<{ verified: boolean; message: string }> {
  return api.post<{ verified: boolean; message: string }>("/auth/verify-otp", { email, otp })
}

/**
 * Đăng ký tài khoản mới (hỗ trợ kèm mã xác thực OTP)
 */
export async function register(
  name: string,
  email: string,
  password: string,
  password_confirmation?: string,
  role?: string,
  otp?: string
): Promise<AuthResponse> {
  const data: RegisterRequest = { name, email, password, password_confirmation, role, otp }
  const res = await api.post<any>("/auth/register", data)
  return {
    token: res.token || res.data?.token,
    user: res.user || res.data?.user,
    message: res.message
  }
}

/**
 * Đăng nhập bằng Google OAuth
 * @param credential - ID token từ Google Identity Services
 * @param role - Vai trò tùy chọn ('student' | 'teacher') nếu tạo tài khoản mới
 */
export async function loginWithGoogle(credential: string, role?: string): Promise<AuthResponse> {
  const res = await api.post<any>("/auth/google", { credential, role })
  return {
    token: res.token || res.data?.token,
    user: res.user || res.data?.user,
    message: res.message,
    requires_role: res.requires_role ?? res.data?.requires_role,
    name: res.name ?? res.data?.name,
    email: res.email ?? res.data?.email,
    avatar: res.avatar ?? res.data?.avatar,
    credential: res.credential ?? res.data?.credential ?? credential,
  }
}

/**
 * Đăng xuất
 */
export async function logout(): Promise<void> {
  try {
    await api.post<void>("/auth/logout")
  } catch {
    // Vẫn xóa token local dù API có lỗi
  } finally {
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth-token")
      localStorage.removeItem("auth-storage")
    }
  }
}

/**
 * Lấy thông tin người dùng hiện tại
 */
export async function getMe(): Promise<User> {
  const response = await api.get<any>("/auth/me")
  return response.user || response.data?.user || response.data
}

/**
 * Cập nhật thông tin profile
 */
export async function updateProfile(data: UpdateProfileRequest): Promise<User> {
  const response = await api.put<any>("/auth/profile", data)
  return response.user || response.data?.user || response.data
}

/**
 * Làm mới access token
 */
export async function refreshToken(): Promise<{ token: string }> {
  return api.post<{ token: string }>("/auth/refresh")
}

/**
 * Kiểm tra email đã tồn tại chưa
 */
export async function checkEmail(email: string): Promise<{ exists: boolean }> {
  return api.post<{ exists: boolean }>("/auth/check-email", { email })
}

/**
 * Export object authApi tương thích với toàn bộ các trang frontend
 */
export const authApi = {
  login,
  register,
  sendOtp,
  verifyOtp,
  loginWithGoogle,
  logout,
  getMe,
  updateProfile,
  refreshToken,
  checkEmail,
}

export default authApi

import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios"
import type { ApiError } from "@/types"

export const PDF_SCAN_TIMEOUT_MS = 300_000

// Chuẩn hóa Base URL: tự động thêm /api nếu cấu hình biến môi trường chỉ có domain
const getApiBaseUrl = () => {
  const envUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").trim()
  const cleanUrl = envUrl.replace(/\/+$/, "")
  return cleanUrl.endsWith("/api") ? cleanUrl : `${cleanUrl}/api`
}

// Tạo axios instance với cấu hình mặc định
export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 30000, // 30 giây timeout
})

// Request interceptor: thêm Authorization token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Khi gửi FormData (upload file), xóa Content-Type mặc định để trình duyệt tự gắn boundary multipart/form-data
    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      if (config.headers && typeof (config.headers as any).delete === "function") {
        ;(config.headers as any).delete("Content-Type")
      } else if (config.headers) {
        delete config.headers["Content-Type"]
      }
    }

    // Lấy token từ localStorage (chỉ chạy ở client-side)
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("auth-token")
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor: xử lý lỗi toàn cục
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response
  },
  (error: AxiosError<ApiError>) => {
    if (error.config?.url === "/ai/scan-pdf") {
      if (error.response?.status === 504) return Promise.reject(error)
      if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        return Promise.reject(new Error("Quá thời gian chờ quét PDF. Vui lòng thử lại hoặc chia PDF thành các file nhỏ hơn."))
      }
    }

    if (!error.response) {
      // Lỗi mạng - không có phản hồi từ server
      const networkError = new Error(
        "Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng."
      )
      return Promise.reject(networkError)
    }

    const { status, data } = error.response

    switch (status) {
      case 401:
        // Unauthorized - token hết hạn hoặc không hợp lệ
        if (typeof window !== "undefined") {
          // Xóa token khỏi localStorage và cookies để middleware Next.js không bị loop
          localStorage.removeItem("auth-token")
          localStorage.removeItem("auth-storage")
          document.cookie = "auth-token=; path=/; max-age=0"
          document.cookie = "auth-role=; path=/; max-age=0"

          // Chuyển hướng đến trang login (tránh vòng lặp)
          const currentPath = window.location.pathname
          if (currentPath !== "/login" && currentPath !== "/register") {
            window.location.href = `/login?redirect=${encodeURIComponent(currentPath)}`
          }
        }
        break

      case 403:
        // Forbidden - không có quyền truy cập
        console.error("Truy cập bị từ chối:", data?.message)
        break

      case 402:
      case 422:
        // Component hiển thị thông báo lỗi cụ thể.
        break

      case 500:
        // Server error
        console.error("Lỗi server:", data?.message)
        break

      default:
        console.error(
          `Lỗi HTTP ${status} [${error.config?.method?.toUpperCase()} ${error.config?.baseURL}/${error.config?.url?.replace(/^\/+/, '')}]:`,
          data?.message || data || error.message
        )
    }

    return Promise.reject(error)
  }
)

// Generic typed request wrapper
export async function apiRequest<T>(
  method: "get" | "post" | "put" | "patch" | "delete",
  url: string,
  data?: unknown,
  params?: Record<string, unknown>
): Promise<T> {
  const response = await apiClient.request<T>({
    method,
    url,
    data,
    params,
  })
  return response.data
}

// Helper methods
export const api = {
  get: <T>(url: string, params?: Record<string, unknown>) =>
    apiRequest<T>("get", url, undefined, params),

  post: <T>(url: string, data?: unknown) => apiRequest<T>("post", url, data),

  put: <T>(url: string, data?: unknown) => apiRequest<T>("put", url, data),

  patch: <T>(url: string, data?: unknown) => apiRequest<T>("patch", url, data),

  delete: <T>(url: string) => apiRequest<T>("delete", url),
}

export default apiClient

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, formatDistanceToNow, isValid, parseISO } from "date-fns"
import { vi } from "date-fns/locale"

/**
 * Kết hợp class names với tailwind-merge và clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Định dạng ngày tháng sang tiếng Việt
 */
export function formatDate(date: string | Date, formatStr = "dd/MM/yyyy"): string {
  try {
    const dateObj = typeof date === "string" ? parseISO(date) : date
    if (!isValid(dateObj)) return "Ngày không hợp lệ"
    return format(dateObj, formatStr, { locale: vi })
  } catch {
    return "Ngày không hợp lệ"
  }
}

/**
 * Định dạng ngày giờ
 */
export function formatDateTime(date: string | Date): string {
  return formatDate(date, "HH:mm dd/MM/yyyy")
}

/**
 * Hiển thị khoảng thời gian tương đối (vd: "3 ngày trước")
 */
export function formatRelativeTime(date: string | Date): string {
  try {
    const dateObj = typeof date === "string" ? parseISO(date) : date
    if (!isValid(dateObj)) return ""
    return formatDistanceToNow(dateObj, { addSuffix: true, locale: vi })
  } catch {
    return ""
  }
}

/**
 * Định dạng điểm số (ví dụ: 8.5 → "8.5/10")
 */
export function formatScore(score: number, total = 10): string {
  const rounded = Math.round(score * 10) / 10
  return `${rounded}/${total}`
}

/**
 * Định dạng phần trăm
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`
}

/**
 * Lấy nhãn tiếng Việt cho độ khó
 */
export function getDifficultyLabel(difficulty: string): string {
  const labels: Record<string, string> = {
    easy: "Dễ",
    medium: "Trung bình",
    hard: "Khó",
    very_hard: "Rất khó",
  }
  return labels[difficulty] ?? difficulty
}

/**
 * Lấy màu Tailwind cho độ khó
 */
export function getDifficultyColor(difficulty: string): string {
  const colors: Record<string, string> = {
    easy: "text-green-600 bg-green-50 border-green-200",
    medium: "text-yellow-600 bg-yellow-50 border-yellow-200",
    hard: "text-orange-600 bg-orange-50 border-orange-200",
    very_hard: "text-red-600 bg-red-50 border-red-200",
  }
  return colors[difficulty] ?? "text-gray-600 bg-gray-50 border-gray-200"
}

/**
 * Lấy màu badge cho độ khó
 */
export function getDifficultyBadgeVariant(
  difficulty: string
): "default" | "secondary" | "destructive" | "outline" {
  const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
    easy: "default",
    medium: "secondary",
    hard: "outline",
    very_hard: "destructive",
  }
  return variants[difficulty] ?? "outline"
}

/**
 * Lấy nhãn tiếng Việt cho vai trò người dùng
 */
export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    admin: "Quản trị viên",
    teacher: "Giáo viên",
    student: "Học sinh",
  }
  return labels[role] ?? role
}

/**
 * Lấy màu badge cho vai trò
 */
export function getRoleColor(role: string): string {
  const colors: Record<string, string> = {
    admin: "text-red-600 bg-red-50",
    teacher: "text-blue-600 bg-blue-50",
    student: "text-green-600 bg-green-50",
  }
  return colors[role] ?? "text-gray-600 bg-gray-50"
}

/**
 * Lấy nhãn lớp học (ví dụ: 6 → "Lớp 6")
 */
export function getGradeLabel(grade: number): string {
  return `Lớp ${grade}`
}

/**
 * Lấy nhãn loại đề thi
 */
export function getExamTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    practice: "Luyện tập",
    test: "Kiểm tra",
    assignment: "Bài tập",
  }
  return labels[type] ?? type
}

/**
 * Lấy nhãn trạng thái bài nộp
 */
export function getSubmissionStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    in_progress: "Đang làm",
    submitted: "Đã nộp",
    graded: "Đã chấm",
  }
  return labels[status] ?? status
}

/**
 * Lấy màu trạng thái bài nộp
 */
export function getSubmissionStatusColor(status: string): string {
  const colors: Record<string, string> = {
    in_progress: "text-blue-600 bg-blue-50",
    submitted: "text-yellow-600 bg-yellow-50",
    graded: "text-green-600 bg-green-50",
  }
  return colors[status] ?? "text-gray-600 bg-gray-50"
}

/**
 * Lấy nhãn loại câu hỏi
 */
export function getQuestionTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    single: "Một đáp án",
    multiple: "Nhiều đáp án",
    true_false: "Đúng/Sai từng câu",
    true_false_group: "Đúng/Sai (4 nhận định)",
    short_answer: "Trả lời ngắn",
    fill: "Điền vào chỗ trống",
    essay: "Tự luận",
  }
  return labels[type] ?? type
}

/**
 * Lấy initials từ tên (ví dụ: "Nguyen Van A" → "NA")
 */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .slice(0, 2)
    .join("")
}

/**
 * Định dạng thời gian làm bài (phút → "X giờ Y phút")
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (mins === 0) return `${hours} giờ`
  return `${hours} giờ ${mins} phút`
}

/**
 * Tạo màu avatar từ tên
 */
export function getAvatarColor(name: string): string {
  const colors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-green-500",
    "bg-teal-500",
    "bg-blue-500",
    "bg-indigo-500",
    "bg-purple-500",
    "bg-pink-500",
  ]
  const index = name.charCodeAt(0) % colors.length
  return colors[index]
}

/**
 * Kiểm tra xem chuỗi có phải là URL hợp lệ không
 */
export function isValidUrl(str: string): boolean {
  try {
    new URL(str)
    return true
  } catch {
    return false
  }
}

/**
 * Truncate văn bản
 */
export function truncate(text: string, length: number): string {
  if (text.length <= length) return text
  return text.slice(0, length) + "..."
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>
  return function (...args: Parameters<T>) {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

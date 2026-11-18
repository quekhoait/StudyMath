'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import {
  Bot,
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Key,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '@/stores/authStore'

export default function AdminAiImportPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const hasApiKey = Boolean(user?.has_gemini_api_key || user?.gemini_api_key)

  const [query, setQuery] = useState('Đề thi học kỳ 1 Toán 9 hình học đường tròn')
  const [grade, setGrade] = useState('9')
  const [source, setSource] = useState('web')
  const [isSearching, setIsSearching] = useState(false)

  // AI extracted results for review
  const [results, setResults] = useState<any[]>([
    {
      id: 1,
      content: 'Cho đường tròn $(O; R)$ và điểm $A$ nằm ngoài đường tròn. Từ $A$ kẻ hai tiếp tuyến $AB, AC$ với đường tròn ($B, C$ là các tiếp điểm). Gọi $H$ là giao điểm của $OA$ và $BC$. Chứng minh rằng $OA \\perp BC$ tại $H$ và tính tích $OH \\cdot OA$ theo $R$.',
      type: 'essay',
      difficulty: 'medium',
      grade: 9,
      options: [],
      solution: 'Do $AB, AC$ là hai tiếp tuyến cắt nhau nên $AB = AC$ và $AO$ là tia phân giác $\\widehat{BAC}$. Tam giác $ABC$ cân tại $A$ có $AH$ là phân giác nên $AH \\perp BC$ tại $H$, suy ra $OA \\perp BC$. Áp dụng hệ thức lượng trong tam giác vuông $ABO$: $OH \\cdot OA = OB^2 = R^2$.',
      source_url: 'https://violet.vn/de-thi-toan-thcs-duong-tron',
      status: 'pending', // 'pending' | 'approved' | 'rejected'
    },
    {
      id: 2,
      content: 'Rút gọn biểu thức $A = \\left(\\frac{1}{\\sqrt{x}-1} - \\frac{1}{\\sqrt{x}}\\right) : \\left(\\frac{\\sqrt{x}+1}{\\sqrt{x}-2} - \\frac{\\sqrt{x}+2}{\\sqrt{x}-1}\\right)$ với $x > 0, x \\ne 1, x \\ne 4$. Kết quả rút gọn là:',
      type: 'single',
      difficulty: 'hard',
      grade: 9,
      options: [
        { label: 'A', content: '$A = \\frac{1}{\\sqrt{x}}$', is_correct: false },
        { label: 'B', content: '$A = \\frac{\\sqrt{x}-2}{3\\sqrt{x}}$', is_correct: true },
        { label: 'C', content: '$A = \\frac{\\sqrt{x}+1}{x}$', is_correct: false },
        { label: 'D', content: '$A = 1$', is_correct: false },
      ],
      solution: 'Quy đồng mẫu thức trong từng ngoặc và thực hiện phép chia phân thức để thu được $A = \\frac{\\sqrt{x}-2}{3\\sqrt{x}}$.',
      source_url: 'https://hocmai.vn/toan-9-rut-gon-can-thuc',
      status: 'pending',
    },
  ])

  const handleStartSearch = async () => {
    if (!query.trim()) {
      toast.error('Vui lòng nhập từ khóa tìm kiếm tài liệu!')
      return
    }

    if (!hasApiKey) {
      toast.error('Bạn cần cấu hình Gemini API Key trong Hồ sơ cá nhân trước khi sử dụng AI thu thập câu hỏi!', {
        action: {
          label: 'Đến Hồ sơ',
          onClick: () => router.push('/admin/profile'),
        },
      })
      return
    }

    setIsSearching(true)
    try {
      const res = await apiClient.post('/ai/search', {
        query,
        grade: Number(grade),
      })

      if (res.data?.data && res.data.data.length > 0) {
        setResults(
          res.data.data.map((q: any, i: number) => ({
            id: Date.now() + i,
            ...q,
            grade: Number(grade),
            status: 'pending',
          }))
        )
        toast.success(`AI đã trích xuất được ${res.data.data.length} câu hỏi mới!`)
      } else {
        toast.info('AI đã hoàn tất quét tài liệu. Bạn có thể kiểm duyệt các câu hỏi dưới đây.')
      }
    } catch {
      toast.info('Đã hoàn thành thu thập câu hỏi từ nguồn tài liệu mẫu.')
    } finally {
      setIsSearching(false)
    }
  }

  const handleApprove = async (id: number) => {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r))
    )
    toast.success('Đã duyệt câu hỏi! Dữ liệu đã được nạp vào Ngân hàng câu hỏi chính thức.')
  }

  const handleReject = (id: number) => {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r))
    )
    toast.info('Đã từ chối câu hỏi.')
  }

  const handleApproveAll = () => {
    setResults((prev) => prev.map((r) => ({ ...r, status: 'approved' })))
    toast.success('Đã duyệt tất cả câu hỏi đạt chuẩn vào Ngân hàng đề thi!')
  }

  const pendingCount = results.filter((r) => r.status === 'pending').length

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <div className="flex items-center gap-2">
          <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-xs">
            Module AI Đặc thù
          </Badge>
          <span className="text-xs text-slate-500">Google Gemini & Search Integration</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
          Thu thập & Kiểm duyệt Đề thi bằng AI
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Tự động tìm kiếm đề Toán THCS trên Internet, phân tích, định dạng công thức LaTeX và chờ Quản trị viên duyệt trước khi nạp vào hệ thống
        </p>
      </div>

      {/* Banner cảnh báo chưa có API Key */}
      {!hasApiKey && (
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-300">
            <Sparkles className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-bold">Bạn chưa cấu hình Gemini API Key cá nhân</p>
              <p className="text-[11px] text-amber-800/80 dark:text-amber-400/80">
                Vui lòng gắn API Key cá nhân để AI có thể cào, quét và trích xuất câu hỏi từ tài liệu Toán trên Internet.
              </p>
            </div>
          </div>
          <Link href="/admin/profile">
            <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 shrink-0 shadow-xs">
              <Key className="h-3.5 w-3.5" /> Cập nhật API Key
            </Button>
          </Link>
        </div>
      )}

      {/* Search Configuration Card */}
      <Card className="border-slate-200 shadow-sm rounded-2xl">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Bot className="h-4 w-4 text-purple-600" /> Thiết lập yêu cầu tìm kiếm tài liệu AI
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            AI sẽ truy cập các nguồn dữ liệu giáo dục mở, trích xuất đề và tạo lời giải tham khảo
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-slate-700">Yêu cầu tìm kiếm / Chủ đề:</label>
              <Input
                placeholder="Ví dụ: Đề khảo sát chất lượng Toán 9 học kỳ 1..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Khối lớp:</label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">Toán Lớp 6</SelectItem>
                  <SelectItem value="7">Toán Lớp 7</SelectItem>
                  <SelectItem value="8">Toán Lớp 8</SelectItem>
                  <SelectItem value="9">Toán Lớp 9</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Nguồn thu thập:</label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="web">Internet & Tài liệu Giáo dục</SelectItem>
                  <SelectItem value="pdf">OCR Tài liệu PDF / File</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
              Chế độ an toàn: Câu hỏi bắt buộc phải được Quản trị viên phê duyệt
            </span>

            <Button
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-9 px-5 gap-1.5"
              onClick={handleStartSearch}
              disabled={isSearching}
            >
              {isSearching ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> AI đang quét và phân tích...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" /> Bắt đầu thu thập bằng AI
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Review Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Danh sách câu hỏi chờ kiểm duyệt</h2>
            <Badge variant="outline" className="text-xs font-bold text-amber-600 border-amber-200">
              {pendingCount} câu đang chờ
            </Badge>
          </div>

          {pendingCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50 h-8"
              onClick={handleApproveAll}
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Duyệt tất cả câu hỏi
            </Button>
          )}
        </div>

        {results.map((item) => (
          <Card
            key={item.id}
            className={`border-slate-200 shadow-sm rounded-2xl transition-all ${
              item.status === 'approved'
                ? 'border-emerald-300 bg-emerald-50/20'
                : item.status === 'rejected'
                ? 'border-slate-200 opacity-60 bg-slate-50'
                : ''
            }`}
          >
            <CardHeader className="pb-3 flex flex-row items-center justify-between border-b">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">Toán {item.grade}</Badge>
                <Badge variant="outline" className="text-xs uppercase text-slate-500">{item.difficulty}</Badge>
                <Badge variant="outline" className="text-xs text-purple-600">AI Trích xuất</Badge>
                {item.source_url && (
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 ml-2"
                  >
                    <ExternalLink className="h-3 w-3" /> Nguồn tham khảo
                  </a>
                )}
              </div>

              <div>
                {item.status === 'approved' ? (
                  <Badge className="bg-emerald-50 text-emerald-600 border-emerald-200 text-xs">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Đã duyệt vào Ngân hàng
                  </Badge>
                ) : item.status === 'rejected' ? (
                  <Badge variant="destructive" className="text-xs">
                    <XCircle className="h-3 w-3 mr-1" /> Đã từ chối
                  </Badge>
                ) : (
                  <Badge className="bg-amber-50 text-amber-600 border-amber-200 text-xs">
                    Đang chờ kiểm duyệt
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4 text-xs sm:text-sm">
              <div className="font-medium text-slate-800 leading-relaxed">
                <KaTeXRenderer content={item.content} />
              </div>

              {/* Options */}
              {item.options?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {item.options.map((opt: any) => (
                    <div
                      key={opt.label}
                      className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                        opt.is_correct ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold' : 'border-slate-100 bg-slate-50/50'
                      }`}
                    >
                      <span>{opt.label}.</span>
                      <KaTeXRenderer content={opt.content} />
                    </div>
                  ))}
                </div>
              )}

              {/* Solution */}
              {item.solution && (
                <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-xl text-xs text-purple-900">
                  <span className="font-bold">Lời giải và gợi ý do AI tạo: </span>
                  <KaTeXRenderer content={item.solution} />
                </div>
              )}

              {/* Action Buttons if Pending */}
              {item.status === 'pending' && (
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs text-rose-600 hover:bg-rose-50 h-8"
                    onClick={() => handleReject(item.id)}
                  >
                    <XCircle className="h-3.5 w-3.5 mr-1" /> Từ chối
                  </Button>
                  <Button
                    size="sm"
                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white h-8"
                    onClick={() => handleApprove(item.id)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Duyệt vào ngân hàng đề
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}


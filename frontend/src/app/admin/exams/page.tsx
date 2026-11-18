'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Plus,
  Trash2,
  Clock,
  BookOpen,
  Award,
  Eye,
  EyeOff,
  Sparkles,
  Wand2,
  FileCheck,
  Layers,
  Lock,
  Globe,
  CheckCircle,
  Share2,
  Mail,
  UserCheck,
  FileText,
  HelpCircle,
  Check,
  X,
  FileSignature,
  ListChecks,
  AlertCircle,
  FileUp,
  ImageIcon,
  ExternalLink,
  Loader2,
  Edit3,
  Key
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { MathTextarea } from '@/components/math/MathTextarea'
import { MathInput } from '@/components/math/MathInput'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { useAuthStore } from '@/stores/authStore'

export default function AdminExamsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'admin'
  const isTeacher = user?.role === 'teacher'

  const [exams, setExams] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  // Dialog Xem chi tiết đề thi
  const [examDetailModalOpen, setExamDetailModalOpen] = useState(false)
  const [selectedExamDetail, setSelectedExamDetail] = useState<any>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  // Dialog Tạo đề thi mới (Trắc nghiệm, Tự luận, Hỗn hợp hoặc Upload PDF)
  const [createExamDialogOpen, setCreateExamDialogOpen] = useState(false)
  const [examFormat, setExamFormat] = useState<'mcq' | 'essay' | 'pdf' | 'hybrid'>('mcq')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploadingSolutionImg, setIsUploadingSolutionImg] = useState(false)
  const [editingExamId, setEditingExamId] = useState<number | null>(null)

  // Form State chung
  const [title, setTitle] = useState('')
  const [grade, setGrade] = useState('9')
  const [duration, setDuration] = useState('45')
  const [totalScore, setTotalScore] = useState('10')
  const [difficulty, setDifficulty] = useState('medium')
  const [visibility, setVisibility] = useState('public')
  const [sharedEmails, setSharedEmails] = useState('')

  // State File PDF đính kèm khi tạo đề
  const [pdfFile, setPdfFile] = useState<{ name: string; size: string; dataUrl: string } | null>(null)
  const [isPdfUploading, setIsPdfUploading] = useState(false)
  const [isScanningAi, setIsScanningAi] = useState(false)
  const [pdfBase64, setPdfBase64] = useState<string | null>(null)

  // Form State cho Đề Trắc nghiệm (Tự động tạo hoặc Thủ công)
  const [mcqMode, setMcqMode] = useState<'auto' | 'manual'>('auto')
  const [questionCount, setQuestionCount] = useState('10')
  const [showSolutionMode, setShowSolutionMode] = useState<'during' | 'after_submit' | 'never'>('after_submit')

  // Danh sách câu hỏi Trắc nghiệm khi soạn Thủ công (bắt đầu trống)
  const [mcqQuestions, setMcqQuestions] = useState<any[]>([])

  // Form State cho Đề Tự luận (Danh sách các câu hỏi tự luận, bắt đầu trống)
  const [essayQuestions, setEssayQuestions] = useState<any[]>([])

  // Dialog Quản lý chia sẻ email học sinh cho đề Private
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [selectedExamForShare, setSelectedExamForShare] = useState<any>(null)
  const [newShareEmails, setNewShareEmails] = useState('')

  // Dialog Yêu cầu cấu hình Gemini API Key
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false)
  const hasApiKey = Boolean(user?.has_gemini_api_key || user?.gemini_api_key)

  const fetchExams = async () => {
    try {
      setLoading(true)
      const res = await apiClient.get('/exams', { params: { per_page: 50 } })
      if (res.data?.data?.items) {
        setExams(res.data.data.items)
      } else if (Array.isArray(res.data?.data)) {
        setExams(res.data.data)
      }
    } catch {
      toast.error('Không thể tải danh sách đề thi.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExams()
  }, [])

  // Xem chi tiết đề thi
  const handleOpenExamDetail = async (examId: number) => {
    try {
      setLoadingDetail(true)
      setExamDetailModalOpen(true)
      const res = await apiClient.get(`/exams/${examId}`)
      if (res.data?.data) {
        setSelectedExamDetail(res.data.data)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tải chi tiết đề thi.')
      setExamDetailModalOpen(false)
    } finally {
      setLoadingDetail(false)
    }
  }

  // Thêm câu hỏi tự luận mới
  const handleAddEssayQuestion = () => {
    const nextIndex = essayQuestions.length + 1
    setEssayQuestions((prev) => [
      ...prev,
      {
        content: `Bài ${nextIndex} (2.0 điểm): Nhập nội dung câu hỏi tự luận tại đây...`,
        score: 2.0,
        solution: 'Hướng dẫn giải và biểu điểm chi tiết...',
      }
    ])
  }

  // Xóa câu hỏi tự luận
  const handleRemoveEssayQuestion = (index: number) => {
    setEssayQuestions((prev) => prev.filter((_, i) => i !== index))
  }

  // Cập nhật câu hỏi tự luận
  const handleUpdateEssayQuestion = (index: number, field: string, value: any) => {
    setEssayQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: value } : q))
    )
  }

  // Thêm/Xóa/Sửa câu hỏi Trắc nghiệm Thủ công
  const handleAddMcqQuestion = () => {
    const nextIdx = mcqQuestions.length + 1
    setMcqQuestions((prev) => [
      ...prev,
      {
        content: `Câu ${nextIdx}: Nhập nội dung câu hỏi trắc nghiệm...`,
        score: 1.0,
        solution: '',
        options: [
          { label: 'A', content: '', is_correct: true },
          { label: 'B', content: '', is_correct: false },
          { label: 'C', content: '', is_correct: false },
          { label: 'D', content: '', is_correct: false },
        ],
      },
    ])
  }

  const handleRemoveMcqQuestion = (index: number) => {
    setMcqQuestions((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpdateMcqField = (index: number, field: string, value: any) => {
    setMcqQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: value } : q))
    )
  }

  const handleUpdateMcqOption = (qIndex: number, optIndex: number, content: string) => {
    setMcqQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const updatedOpts = q.options.map((opt: any, oi: number) =>
          oi === optIndex ? { ...opt, content } : opt
        )
        return { ...q, options: updatedOpts }
      })
    )
  }

  const handleSetCorrectMcqOption = (qIndex: number, optIndex: number) => {
    setMcqQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const updatedOpts = q.options.map((opt: any, oi: number) => ({
          ...opt,
          is_correct: oi === optIndex,
        }))
        return { ...q, options: updatedOpts }
      })
    )
  }

  // Xử lý tải lên file PDF đề thi đẩy thẳng lên Cloudinary
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Vui lòng chọn đúng tệp định dạng PDF (.pdf)!')
      return
    }

    // Giới hạn 25MB
    if (file.size > 25 * 1024 * 1024) {
      toast.error('Kích thước file PDF không được vượt quá 25MB!')
      return
    }

    // Đọc base64 lưu vào state
    const reader = new FileReader()
    reader.onload = () => {
      setPdfBase64(reader.result as string)
    }
    reader.readAsDataURL(file)

    try {
      setIsPdfUploading(true)
      toast.info(`Đang tải tệp PDF "${file.name}" lên Cloudinary...`)

      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/exams')
      formData.append('resource_type', 'auto')

      const res = await apiClient.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 120000,
      })

      const cloudUrl = res.data?.data?.url
      if (!cloudUrl) {
        throw new Error('Không nhận được liên kết từ Cloudinary.')
      }

      const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
      setPdfFile({
        name: file.name,
        size: `${sizeMb} MB (Đã lưu Cloudinary)`,
        dataUrl: cloudUrl,
      })
      toast.success(`Đã lưu file PDF lên đám mây Cloudinary thành công!`)
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Tải file PDF lên Cloudinary thất bại.')
    } finally {
      setIsPdfUploading(false)
    }
  }

  // Quét đề thi PDF bằng AI Gemini và tự động điền vào Form
  const handleScanPdfWithAi = async (fileToScan?: File) => {
    if (!hasApiKey) {
      setApiKeyModalOpen(true)
      return
    }

    const file = fileToScan
    if (!file && !pdfBase64) {
      toast.error('Vui lòng chọn file PDF để quét bằng AI!')
      return
    }

    try {
      setIsScanningAi(true)
      const modeLabel = examFormat === 'mcq' ? 'trắc nghiệm' : examFormat === 'essay' ? 'tự luận' : 'toàn bộ đề thi'
      toast.info(`Trí tuệ nhân tạo Gemini đang quét file PDF, trích xuất ${modeLabel}... Vui lòng đợi trong giây lát!`)

      let res: any
      if (file) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('mode', examFormat)
        if (examFormat === 'pdf') {
          formData.append('save_pdf_to_cloud', 'true')
        }
        res = await apiClient.post('/ai/scan-pdf', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 120000,
        })
      } else {
        res = await apiClient.post(
          '/ai/scan-pdf',
          {
            pdf_base64: pdfBase64,
            mode: examFormat,
            save_pdf_to_cloud: examFormat === 'pdf',
          },
          {
            timeout: 120000,
          }
        )
      }

      const data = res.data?.data
      if (!data) {
        throw new Error(res.data?.message || 'Không nhận được dữ liệu trích xuất từ AI.')
      }

      // 1. Điền tự động các trường thông tin chung
      if (data.title) setTitle(data.title)
      if (data.grade) setGrade(String(data.grade))
      if (data.duration_minutes) setDuration(String(data.duration_minutes))
      if (data.total_score) setTotalScore(String(data.total_score))
      if (data.difficulty) setDifficulty(data.difficulty)

      // 2. Chỉ lưu liên kết PDF khi tạo đề ở tab "Chỉ file PDF"
      if (examFormat === 'pdf' && data.pdf_url) {
        setPdfFile({
          name: file?.name || 'De_thi_PDF.pdf',
          size: 'Đã lưu Cloudinary',
          dataUrl: data.pdf_url,
        })
      } else if (examFormat !== 'pdf') {
        // Các hình thức Trắc nghiệm / Tự luận tuyệt đối KHÔNG lưu file PDF về cloud
        setPdfFile(null)
      }

      // 3. Phân tách danh sách câu hỏi Trắc nghiệm và Tự luận theo tab hiện tại
      const mcqList = Array.isArray(data.mcq_questions) ? data.mcq_questions : []
      const essayList = Array.isArray(data.essay_questions) ? data.essay_questions : []

      if (examFormat === 'mcq') {
        if (mcqList.length > 0) {
          setMcqQuestions(mcqList)
          setMcqMode('manual')
          toast.success(`AI đã trích xuất thành công ${mcqList.length} câu hỏi trắc nghiệm!`)
        } else {
          toast.warning('AI không tìm thấy câu hỏi trắc nghiệm nào trong file.')
        }
      } else if (examFormat === 'essay') {
        if (essayList.length > 0) {
          setEssayQuestions(essayList)
          toast.success(`AI đã trích xuất thành công ${essayList.length} bài toán tự luận!`)
        } else {
          toast.warning('AI không tìm thấy bài toán tự luận nào trong file.')
        }
      } else if (examFormat === 'hybrid') {
        if (mcqList.length > 0) {
          setMcqQuestions(mcqList)
          setMcqMode('manual')
        }
        if (essayList.length > 0) {
          setEssayQuestions(essayList)
        }
        toast.success(`AI đã quét xong: ${mcqList.length} câu trắc nghiệm & ${essayList.length} câu tự luận!`)
      } else if (examFormat === 'pdf') {
        toast.success('Đã tải lên và đọc thông tin đề thi PDF thành công!')
      }
    } catch (err: any) {
      console.error('Lỗi quét PDF AI:', err)
      const serverMsg = err.response?.data?.message || err.message
      if (err.response?.data?.data?.requires_api_key || serverMsg?.includes('Gemini API Key')) {
        setApiKeyModalOpen(true)
        return
      }
      toast.error(serverMsg || 'Quét đề bằng AI thất bại. Vui lòng thử lại.')
    } finally {
      setIsScanningAi(false)
    }
  }

  // Chọn file PDF và kích hoạt quét AI ngay lập tức
  const handleAiPdfFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hasApiKey) {
      setApiKeyModalOpen(true)
      e.target.value = ''
      return
    }

    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Vui lòng chọn đúng tệp định dạng PDF (.pdf)!')
      return
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('Kích thước file PDF không được vượt quá 25MB!')
      return
    }

    // Đọc base64 lưu vào state
    const reader = new FileReader()
    reader.onload = () => {
      setPdfBase64(reader.result as string)
      if (examFormat === 'pdf') {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
        setPdfFile({
          name: file.name,
          size: `${sizeMb} MB`,
          dataUrl: reader.result as string,
        })
      }
    }
    reader.readAsDataURL(file)

    handleScanPdfWithAi(file)
    e.target.value = ''
  }

  // Tải lên ảnh đáp án cho câu hỏi tự luận lên Cloudinary
  const handleUploadSolutionImage = async (qIndex: number, file: File, isEssay: boolean = true) => {
    try {
      setIsUploadingSolutionImg(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'studymath/solutions')
      toast.info('Đang tải ảnh đáp án lên Cloudinary...')

      const res = await apiClient.post('/upload', formData)
      const uploadedUrl = res.data?.data?.url
      if (uploadedUrl) {
        if (isEssay) {
          setEssayQuestions((prev) =>
            prev.map((q, i) => (i === qIndex ? { ...q, solution_image_url: uploadedUrl } : q))
          )
        } else {
          setMcqQuestions((prev) =>
            prev.map((q, i) => (i === qIndex ? { ...q, solution_image_url: uploadedUrl } : q))
          )
        }
        toast.success('Đã tải lên ảnh đáp án thành công!')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tải ảnh đáp án lên Cloudinary thất bại.')
    } finally {
      setIsUploadingSolutionImg(false)
    }
  }

  // Reset form tạo đề
  const handleOpenCreateDialog = (format: 'mcq' | 'essay' | 'pdf' | 'hybrid') => {
    setEditingExamId(null)
    setExamFormat(format)
    setTitle('')
    setGrade('9')
    setDuration('45')
    setTotalScore('10')
    setDifficulty('medium')
    setVisibility('public')
    setSharedEmails('')
    setQuestionCount('10')
    setPdfFile(null)
    setPdfBase64(null)
    setIsScanningAi(false)
    setShowSolutionMode('after_submit')
    setMcqQuestions([])
    setEssayQuestions([])
    setCreateExamDialogOpen(true)
  }

  // Mở Dialog Chỉnh sửa đề thi (Chỉ khi đề ở chế độ Riêng tư và chưa chia sẻ tới email nào)
  const handleOpenEditExam = async (exam: any) => {
    const isPrivate = exam.status === 'private' || !exam.is_public
    const hasShared = exam.shared_emails && exam.shared_emails.length > 0
    if (!isPrivate || hasShared) {
      toast.warning('Chỉ được phép chỉnh sửa đề khi còn ở chế độ riêng tư (Private) và chưa gửi cho email nào.')
      return
    }

    try {
      let detail = exam
      const res = await apiClient.get(`/exams/${exam.id}`)
      if (res.data?.data) {
        detail = res.data.data
      }

      setEditingExamId(detail.id)
      setTitle(detail.title || '')
      setGrade(String(detail.grade || '9'))
      setDuration(String(detail.duration_minutes || '45'))
      setTotalScore(String(detail.total_score || '10'))
      setDifficulty(detail.difficulty || 'medium')
      setVisibility('private')
      setSharedEmails('')
      setShowSolutionMode(detail.show_solution_mode || 'after_submit')

      if (detail.type === 'pdf' || (detail.pdf_url && (!detail.questions || detail.questions.length === 0))) {
        setExamFormat('pdf')
        setPdfFile({
          name: 'De_thi_PDF.pdf',
          size: 'File hiện tại',
          dataUrl: detail.pdf_url,
        })
        setMcqQuestions([])
        setEssayQuestions([])
      } else {
        const allQuestions = Array.isArray(detail.questions) ? detail.questions : []
        const mcqs = allQuestions.filter((q: any) => q.type !== 'essay' && q.options && q.options.length > 0)
        const essays = allQuestions.filter((q: any) => q.type === 'essay' || !q.options || q.options.length === 0)

        setMcqQuestions(
          mcqs.map((q: any) => ({
            id: q.id,
            content: q.content || '',
            score: q.score || 1.0,
            solution: q.solution || '',
            solution_image_url: q.solution_image_url || undefined,
            options: (q.options || []).map((o: any) => ({
              id: o.id,
              label: o.label || 'A',
              content: o.content || '',
              is_correct: Boolean(o.is_correct),
            })),
          }))
        )

        setEssayQuestions(
          essays.map((q: any) => ({
            id: q.id,
            content: q.content || '',
            score: q.score || 2.0,
            solution: q.solution || '',
            solution_image_url: q.solution_image_url || undefined,
          }))
        )

        if (mcqs.length > 0 && essays.length > 0) {
          setExamFormat('hybrid')
        } else if (essays.length > 0) {
          setExamFormat('essay')
        } else {
          setExamFormat('mcq')
          setMcqMode('manual')
        }
      }

      setCreateExamDialogOpen(true)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tải chi tiết đề thi để chỉnh sửa.')
    }
  }

  // Lưu Đề thi mới hoặc Cập nhật đề thi đã có
  const handleSaveExam = async () => {
    if (!title.trim()) {
      toast.error('Vui lòng nhập tên đề thi!')
      return
    }

    try {
      setIsSubmitting(true)

      // NẾU ĐANG CHỈNH SỬA ĐỀ THI ĐÃ CÓ
      if (editingExamId) {
        let payload: any = {
          title: title.trim(),
          grade: Number(grade),
          duration_minutes: Number(duration),
          total_score: Number(totalScore),
          difficulty,
          show_solution_mode: showSolutionMode,
        }

        if (examFormat === 'pdf') {
          payload.type = 'pdf'
          payload.pdf_url = pdfFile?.dataUrl || ''
        } else if (examFormat === 'hybrid') {
          if (mcqQuestions.length === 0 && essayQuestions.length === 0) {
            toast.error('Đề thi hỗn hợp phải có ít nhất một câu hỏi!')
            setIsSubmitting(false)
            return
          }
          payload.type = 'test'
          payload.mcq_questions = mcqQuestions
          payload.essay_questions = essayQuestions
        } else if (examFormat === 'mcq') {
          if (mcqQuestions.length === 0) {
            toast.error('Đề thi trắc nghiệm phải có ít nhất một câu hỏi!')
            setIsSubmitting(false)
            return
          }
          for (let i = 0; i < mcqQuestions.length; i++) {
            const q = mcqQuestions[i]
            if (!q.content?.trim()) {
              toast.error(`Vui lòng nhập nội dung cho Câu hỏi ${i + 1}!`)
              setIsSubmitting(false)
              return
            }
            const hasCorrect = q.options?.some((o: any) => o.is_correct)
            if (!hasCorrect) {
              toast.error(`Vui lòng chọn một đáp án đúng cho Câu hỏi ${i + 1}!`)
              setIsSubmitting(false)
              return
            }
          }
          payload.type = 'test'
          payload.questions = mcqQuestions
        } else if (examFormat === 'essay') {
          if (essayQuestions.length === 0) {
            toast.error('Đề thi tự luận phải có ít nhất một câu hỏi tự luận!')
            setIsSubmitting(false)
            return
          }
          payload.type = 'test'
          payload.essay_questions = essayQuestions
        }

        const res = await apiClient.put(`/exams/${editingExamId}`, payload)
        toast.success(res.data?.message || 'Đã cập nhật đề thi thành công!')
        setCreateExamDialogOpen(false)
        setEditingExamId(null)
        fetchExams()
        return
      }

      let res: any

      if (examFormat === 'pdf') {
        // TẠO ĐỀ THI TỪ FILE PDF RIÊNG BIỆT (Chỉ chế độ này mới lưu PDF về Cloud)
        if (!pdfFile?.dataUrl) {
          toast.error('Vui lòng tải lên file PDF đề thi từ máy tính!')
          setIsSubmitting(false)
          return
        }

        res = await apiClient.post('/exams', {
          title: title.trim(),
          grade: Number(grade),
          duration_minutes: Number(duration),
          total_score: Number(totalScore),
          difficulty,
          type: 'pdf',
          visibility,
          shared_emails: visibility === 'private' ? sharedEmails : undefined,
          pdf_url: pdfFile.dataUrl,
        })
      } else if (examFormat === 'hybrid') {
        // Đề HỖN HỢP: Cả Trắc nghiệm lẫn Tự luận (KHÔNG lưu file PDF)
        if (mcqQuestions.length === 0 && essayQuestions.length === 0) {
          toast.error('Đề thi hỗn hợp phải có ít nhất một câu hỏi!')
          setIsSubmitting(false)
          return
        }

        res = await apiClient.post('/exams', {
          title: title.trim(),
          grade: Number(grade),
          duration_minutes: Number(duration),
          total_score: Number(totalScore),
          difficulty,
          type: 'test',
          visibility,
          shared_emails: visibility === 'private' ? sharedEmails : undefined,
          show_solution_mode: showSolutionMode,
          questions: mcqQuestions,
          essay_questions: essayQuestions,
        })
      } else if (examFormat === 'mcq' && mcqMode === 'auto') {
        // Tự động sinh trắc nghiệm theo số lượng câu từ ngân hàng (KHÔNG lưu file PDF)
        res = await apiClient.post('/exams/generate', {
          title: title.trim(),
          grade: Number(grade),
          question_count: Number(questionCount),
          duration_minutes: Number(duration),
          difficulty,
          total_score: Number(totalScore),
          visibility,
          shared_emails: visibility === 'private' ? sharedEmails : undefined,
          show_solution_mode: showSolutionMode,
        })
      } else if (examFormat === 'mcq' && mcqMode === 'manual') {
        // Trắc nghiệm nhập thủ công (KHÔNG lưu file PDF)
        if (mcqQuestions.length === 0) {
          toast.error('Đề thi trắc nghiệm thủ công phải có ít nhất một câu hỏi!')
          setIsSubmitting(false)
          return
        }

        // Kiểm tra nội dung câu hỏi và đáp án đúng
        for (let i = 0; i < mcqQuestions.length; i++) {
          const q = mcqQuestions[i]
          if (!q.content?.trim()) {
            toast.error(`Vui lòng nhập nội dung cho Câu hỏi ${i + 1}!`)
            setIsSubmitting(false)
            return
          }
          const hasCorrect = q.options?.some((o: any) => o.is_correct)
          if (!hasCorrect) {
            toast.error(`Vui lòng chọn một đáp án đúng cho Câu hỏi ${i + 1}!`)
            setIsSubmitting(false)
            return
          }
        }

        res = await apiClient.post('/exams', {
          title: title.trim(),
          grade: Number(grade),
          duration_minutes: Number(duration),
          total_score: Number(totalScore),
          difficulty,
          type: 'test',
          visibility,
          shared_emails: visibility === 'private' ? sharedEmails : undefined,
          show_solution_mode: showSolutionMode,
          questions: mcqQuestions,
        })
      } else if (examFormat === 'essay') {
        // Tạo đề tự luận (KHÔNG lưu file PDF)
        if (essayQuestions.length === 0) {
          toast.error('Đề thi tự luận phải có ít nhất một câu hỏi tự luận!')
          setIsSubmitting(false)
          return
        }

        res = await apiClient.post('/exams', {
          title: title.trim(),
          grade: Number(grade),
          duration_minutes: Number(duration),
          total_score: Number(totalScore),
          difficulty,
          type: 'test',
          visibility,
          shared_emails: visibility === 'private' ? sharedEmails : undefined,
          show_solution_mode: showSolutionMode,
          essay_questions: essayQuestions,
        })
      }

      toast.success(res.data?.message || 'Đã tạo đề thi thành công!')
      setCreateExamDialogOpen(false)
      fetchExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tạo đề thi thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Chuyển đổi trạng thái Public <-> Private
  const handleChangeVisibility = async (exam: any, newVisibility: 'public' | 'private') => {
    try {
      const res = await apiClient.patch(`/exams/${exam.id}/visibility`, {
        visibility: newVisibility,
      })
      toast.success(
        newVisibility === 'public'
          ? (isTeacher ? 'Đã gửi đề thi lên hệ thống (Chờ Admin duyệt công khai)!' : 'Đã công khai đề thi!')
          : 'Đã chuyển đề thi sang chế độ Riêng tư (Private)!'
      )
      // Cập nhật local
      setExams((prev) =>
        prev.map((e) => (e.id === exam.id ? { ...e, ...res.data?.data } : e))
      )
      if (selectedExamDetail?.id === exam.id) {
        setSelectedExamDetail((prev: any) => ({ ...prev, ...res.data?.data }))
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Đổi trạng thái thất bại.')
    }
  }

  // Admin duyệt đề thi
  const handleApproveExam = async (exam: any) => {
    try {
      const res = await apiClient.patch(`/exams/${exam.id}/approve`)
      toast.success(res.data?.message || `Đã duyệt xuất bản đề thi "${exam.title}"!`)
      fetchExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Duyệt đề thi thất bại.')
    }
  }

  // Admin từ chối duyệt đề thi
  const handleRejectExam = async (exam: any) => {
    try {
      const res = await apiClient.patch(`/exams/${exam.id}/reject`, { reason: 'Chưa đạt chuẩn nội dung' })
      toast.success(res.data?.message || `Đã từ chối duyệt đề thi "${exam.title}"!`)
      fetchExams()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Từ chối đề thi thất bại.')
    }
  }

  // Mở Dialog chia sẻ đề Private
  const handleOpenShareDialog = (exam: any) => {
    setSelectedExamForShare(exam)
    setNewShareEmails('')
    setShareDialogOpen(true)
  }

  // Chia sẻ thêm email học sinh
  const handleShareWithEmails = async () => {
    if (!newShareEmails.trim()) {
      toast.error('Vui lòng nhập ít nhất một địa chỉ email.')
      return
    }

    try {
      setIsSubmitting(true)
      const res = await apiClient.post(`/exams/${selectedExamForShare.id}/share`, {
        shared_emails: newShareEmails,
      })
      toast.success(res.data?.message || 'Đã chia sẻ quyền làm bài cho học sinh!')
      
      const updatedList = res.data?.data?.shared_emails || []
      // Cập nhật state
      setExams((prev) =>
        prev.map((e) => (e.id === selectedExamForShare.id ? { ...e, shared_emails: updatedList } : e))
      )
      if (selectedExamDetail?.id === selectedExamForShare.id) {
        setSelectedExamDetail((prev: any) => ({ ...prev, shared_emails: updatedList }))
      }
      setSelectedExamForShare((prev: any) => ({ ...prev, shared_emails: updatedList }))
      setNewShareEmails('')
      setShareDialogOpen(false)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Chia sẻ đề thi thất bại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Xóa email khỏi quyền truy cập Private
  const handleRemoveSharedEmail = async (email: string) => {
    if (!confirm(`Bạn có chắc muốn hủy quyền làm bài của email ${email}?`)) return

    try {
      const res = await apiClient.delete(`/exams/${selectedExamForShare.id}/share`, {
        data: { email },
      })
      toast.success(`Đã xóa email ${email} khỏi quyền truy cập.`)
      const updatedList = res.data?.data?.shared_emails || []
      setSelectedExamForShare((prev: any) => ({ ...prev, shared_emails: updatedList }))
      setExams((prev) =>
        prev.map((e) => (e.id === selectedExamForShare.id ? { ...e, shared_emails: updatedList } : e))
      )
      if (selectedExamDetail?.id === selectedExamForShare.id) {
        setSelectedExamDetail((prev: any) => ({ ...prev, shared_emails: updatedList }))
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa email thất bại.')
    }
  }

  const handleDeleteExam = async (exam: any) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn đề thi "${exam.title}"?`)) return

    try {
      await apiClient.delete(`/exams/${exam.id}`)
      setExams((prev) => prev.filter((e) => e.id !== exam.id))
      toast.success('Đã xóa đề thi thành công.')
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Xóa đề thi thất bại.')
    }
  }

  const filteredExams = exams.filter((e) => {
    if (activeTab === 'public') return e.is_public && e.status === 'published'
    if (activeTab === 'pending') return e.status === 'pending_review'
    if (activeTab === 'rejected') return e.status === 'rejected'
    if (activeTab === 'private') return e.status === 'private'
    return true
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <FileCheck className="h-7 w-7 text-indigo-600" />
            {isTeacher ? 'Quản lý Đề thi của tôi' : 'Quản lý Đề thi Hệ thống'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isTeacher
              ? 'Quản lý toàn bộ các đề thi do bạn biên soạn, tạo đề Trắc nghiệm & Tự luận, chuyển đổi Public / Private và chia sẻ cho học sinh'
              : 'Quản lý và duyệt xuất bản các đề thi giáo viên gửi yêu cầu công khai (Public) lên hệ thống'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Nút Tạo đề Trắc nghiệm */}
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-10 shadow-sm"
            onClick={() => handleOpenCreateDialog('mcq')}
          >
            <ListChecks className="h-4 w-4" /> Tạo đề Trắc nghiệm
          </Button>

          {/* Nút Tạo đề Tự luận */}
          <Button
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 h-10 shadow-sm"
            onClick={() => handleOpenCreateDialog('essay')}
          >
            <FileSignature className="h-4 w-4" /> Tạo đề Tự luận
          </Button>

          {/* Nút Tải lên đề PDF riêng biệt */}
          <Button
            className="bg-rose-600 hover:bg-rose-700 text-white text-xs gap-1.5 h-10 shadow-sm shadow-rose-600/20"
            onClick={() => handleOpenCreateDialog('pdf')}
          >
            <FileUp className="h-4 w-4" /> Tải lên đề PDF
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b pb-3">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          {isAdmin ? (
            <TabsList className="grid grid-cols-4 w-[520px]">
              <TabsTrigger value="all" className="text-xs">Tất cả ({exams.length})</TabsTrigger>
              <TabsTrigger value="pending" className="text-xs font-semibold text-amber-700 data-[state=active]:text-amber-800">
                ⏳ Chờ duyệt ({exams.filter((e) => e.status === 'pending_review').length})
              </TabsTrigger>
              <TabsTrigger value="public" className="text-xs">
                🌐 Công khai ({exams.filter((e) => e.is_public && e.status === 'published').length})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="text-xs text-rose-600 data-[state=active]:text-rose-700">
                ❌ Bị từ chối ({exams.filter((e) => e.status === 'rejected').length})
              </TabsTrigger>
            </TabsList>
          ) : (
            <TabsList className="grid grid-cols-4 w-[480px]">
              <TabsTrigger value="all" className="text-xs">Tất cả ({exams.length})</TabsTrigger>
              <TabsTrigger value="public" className="text-xs">🌐 Công khai ({exams.filter((e) => e.is_public && e.status === 'published').length})</TabsTrigger>
              <TabsTrigger value="pending" className="text-xs">⏳ Chờ duyệt ({exams.filter((e) => e.status === 'pending_review').length})</TabsTrigger>
              <TabsTrigger value="private" className="text-xs">🔒 Riêng tư ({exams.filter((e) => e.status === 'private').length})</TabsTrigger>
            </TabsList>
          )}
        </Tabs>
      </div>

      {/* Danh sách đề thi */}
      {loading ? (
        <div className="text-center py-16 text-xs text-slate-400">Đang tải danh sách đề thi...</div>
      ) : filteredExams.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-300 p-12 text-center">
          <BookOpen className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 text-sm">Chưa có đề thi nào trong mục này</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Hãy bắt đầu bằng cách tạo đề thi trắc nghiệm hoặc đề thi tự luận mới.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
              onClick={() => handleOpenCreateDialog('mcq')}
            >
              <ListChecks className="h-4 w-4 mr-1.5" /> Tạo đề Trắc nghiệm
            </Button>
            <Button
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
              onClick={() => handleOpenCreateDialog('essay')}
            >
              <FileSignature className="h-4 w-4 mr-1.5" /> Tạo đề Tự luận
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => (
            <Card
              key={exam.id}
              className={`border shadow-xs rounded-2xl flex flex-col justify-between hover:shadow-md transition-shadow ${
                exam.status === 'pending_review' ? 'border-amber-300 bg-amber-50/15' : 'border-slate-200'
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="text-xs font-semibold bg-indigo-50 text-indigo-700">
                      Toán {exam.grade}
                    </Badge>
                    {exam.pdf_url && (
                      <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200 flex items-center gap-1">
                        <FileText className="h-2.5 w-2.5 text-red-500" /> PDF
                      </Badge>
                    )}
                  </div>

                  {exam.status === 'pending_review' ? (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[11px] font-semibold flex items-center gap-1">
                      ⏳ Chờ duyệt
                    </Badge>
                  ) : exam.status === 'rejected' ? (
                    <Badge className="bg-rose-100 text-rose-800 border-rose-300 text-[11px] font-semibold flex items-center gap-1">
                      ❌ Bị từ chối
                    </Badge>
                  ) : exam.status === 'private' ? (
                    <Badge className="bg-purple-100 text-purple-800 border-purple-300 text-[11px] font-semibold flex items-center gap-1">
                      <Lock className="h-3 w-3" /> Riêng tư (Private)
                    </Badge>
                  ) : exam.is_public ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold flex items-center gap-1">
                      <Globe className="h-3 w-3" /> Công khai
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[11px] text-slate-400">
                      Bản nháp
                    </Badge>
                  )}
                </div>

                <CardTitle className="text-sm font-bold text-slate-900 leading-snug">
                  {exam.title}
                </CardTitle>
                <CardDescription className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                  {exam.author_name ? `Người tạo: ${exam.author_name}` : `Đề thi Toán THCS lớp ${exam.grade}`}
                </CardDescription>

                {/* Phần chia sẻ cho đề Private */}
                {exam.status === 'private' && (
                  <div className="mt-2 text-[11px] text-purple-700 bg-purple-50 p-2 rounded-lg flex items-center justify-between">
                    <span>Đã chia sẻ: <strong>{exam.shared_emails?.length ?? 0} email</strong></span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-1.5 text-[10px] text-purple-700 hover:bg-purple-100"
                      onClick={() => handleOpenShareDialog(exam)}
                    >
                      <Share2 className="h-3 w-3 mr-0.5" /> Quản lý email
                    </Button>
                  </div>
                )}
              </CardHeader>

              <CardContent className="pt-0 space-y-4">
                <div className="grid grid-cols-3 text-center py-2.5 px-2 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600">
                  <div>
                    <div className="text-[10px] text-slate-400 font-medium">Số câu</div>
                    <div className="font-bold text-indigo-600 mt-0.5 flex items-center justify-center gap-1">
                      <Layers className="h-3 w-3" /> {exam.questions_count ?? 0} câu
                    </div>
                  </div>
                  <div className="border-x border-slate-200">
                    <div className="text-[10px] text-slate-400 font-medium">Thời gian</div>
                    <div className="font-bold text-slate-700 mt-0.5 flex items-center justify-center gap-1">
                      <Clock className="h-3 w-3" /> {exam.duration_minutes}p
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-medium">Thang điểm</div>
                    <div className="font-bold text-emerald-600 mt-0.5 flex items-center justify-center gap-1">
                      <Award className="h-3 w-3" /> {exam.total_score}đ
                    </div>
                  </div>
                </div>

                {/* Các nút hành động */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2">
                    {/* Nút Xem chi tiết đề */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs h-8 text-indigo-600 hover:text-indigo-700 border-indigo-200 hover:bg-indigo-50 gap-1 font-semibold"
                      onClick={() => handleOpenExamDetail(exam.id)}
                    >
                      <Eye className="h-3.5 w-3.5" /> Xem chi tiết đề
                    </Button>

                    {/* Nút Chỉnh sửa: Chỉ khi đề ở trạng thái Riêng tư và chưa chia sẻ tới bất kỳ email nào */}
                    {exam.status === 'private' && (!exam.shared_emails || exam.shared_emails.length === 0) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8 text-amber-700 hover:text-amber-800 border-amber-300 hover:bg-amber-50 gap-1 font-semibold"
                        onClick={() => handleOpenEditExam(exam)}
                        title="Chỉnh sửa đề thi (Riêng tư & chưa chia sẻ email)"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Sửa
                      </Button>
                    )}

                    {/* Nút Admin duyệt hoặc từ chối nếu đang chờ duyệt */}
                    {isAdmin && exam.status === 'pending_review' ? (
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          className="text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                          onClick={() => handleApproveExam(exam)}
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Duyệt
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-8 text-rose-600 hover:bg-rose-50 border-rose-200 gap-1"
                          onClick={() => handleRejectExam(exam)}
                        >
                          <X className="h-3.5 w-3.5" /> Từ chối
                        </Button>
                      </div>
                    ) : null}

                    {/* Nút xóa */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-400 hover:text-red-600 hover:bg-red-50 h-8 px-2"
                      onClick={() => handleDeleteExam(exam)}
                      title="Xóa đề thi"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Chuyển đổi trạng thái Public <-> Private */}
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 text-slate-500">
                    <span>Chế độ:</span>
                    {exam.status === 'private' ? (
                      <button
                        onClick={() => handleChangeVisibility(exam, 'public')}
                        className="text-indigo-600 hover:underline font-semibold flex items-center gap-1"
                      >
                        <Globe className="h-3 w-3" /> Chuyển sang Công khai (Public)
                      </button>
                    ) : (
                      <button
                        onClick={() => handleChangeVisibility(exam, 'private')}
                        className="text-purple-600 hover:underline font-semibold flex items-center gap-1"
                      >
                        <Lock className="h-3 w-3" /> Chuyển sang Riêng tư (Private)
                      </button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* DIALOG 1: XEM CHI TIẾT ĐỀ THI ĐÃ TẠO */}
      {/* ========================================================================= */}
      <Dialog open={examDetailModalOpen} onOpenChange={setExamDetailModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-indigo-600" />
                  {selectedExamDetail?.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Khối {selectedExamDetail?.grade} • Thời gian: {selectedExamDetail?.duration_minutes} phút • Thang điểm: {selectedExamDetail?.total_score}đ
                </DialogDescription>
              </div>

              <div className="flex items-center gap-2">
                {selectedExamDetail?.status === 'private' ? (
                  <Badge className="bg-purple-100 text-purple-800 border-purple-300 text-xs">
                    <Lock className="h-3 w-3 mr-1" /> Riêng tư (Private)
                  </Badge>
                ) : selectedExamDetail?.is_public ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">
                    <Globe className="h-3 w-3 mr-1" /> Công khai (Public)
                  </Badge>
                ) : (
                  <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                    Chờ duyệt / Bản nháp
                  </Badge>
                )}
              </div>
            </div>
          </DialogHeader>

          {loadingDetail ? (
            <div className="text-center py-16 text-xs text-slate-400">Đang tải chi tiết đề thi...</div>
          ) : !selectedExamDetail ? (
            <div className="text-center py-12 text-xs text-slate-400">Không tìm thấy thông tin đề thi.</div>
          ) : (
            <div className="space-y-6 pt-2">
              {/* Thống kê nhanh */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Tác giả</span>
                  <span className="font-semibold text-slate-800">{selectedExamDetail.author_name || 'Giáo viên'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Độ khó</span>
                  <span className="font-semibold text-slate-800 uppercase">{selectedExamDetail.difficulty}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Số lượng câu hỏi</span>
                  <span className="font-semibold text-indigo-600">{selectedExamDetail.questions?.length || 0} câu</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Chế độ</span>
                  <span className="font-semibold text-slate-800">
                    {selectedExamDetail.status === 'private' ? 'Chia sẻ riêng' : 'Mở công khai'}
                  </span>
                </div>
              </div>

              {/* Nếu đề thi có đính kèm file PDF */}
              {selectedExamDetail.pdf_url && (
                <div className="space-y-3 p-4 bg-rose-50/60 rounded-2xl border border-rose-200 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                        PDF
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          Tài liệu / Đề thi PDF (Lưu trên Cloudinary)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Bạn có thể xem toàn bộ đề thi trực tiếp ngay bên dưới mà không cần tải về máy
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={selectedExamDetail.pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-rose-700 bg-white hover:bg-rose-50 border border-rose-300 px-3 py-1.5 rounded-lg font-semibold shadow-2xs transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Mở tab riêng
                      </a>
                    </div>
                  </div>

                  {/* KHUNG XEM TRỰC TIẾP FILE PDF TRÊN WEB */}
                  <div className="w-full h-[650px] rounded-xl overflow-hidden border border-slate-300 bg-slate-100 shadow-inner">
                    <iframe
                      src={selectedExamDetail.pdf_url}
                      className="w-full h-full border-none"
                      title="Nội dung đề thi PDF"
                    />
                  </div>
                </div>
              )}

              {/* Nếu là đề Private: Hiển thị danh sách email được chia sẻ */}
              {selectedExamDetail.status === 'private' && (
                <div className="border border-purple-200 bg-purple-50/40 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                      <Share2 className="h-4 w-4 text-purple-600" />
                      Danh sách email học sinh được quyền làm bài ({selectedExamDetail.shared_emails?.length || 0}):
                    </span>
                    <Button
                      size="sm"
                      onClick={() => handleOpenShareDialog(selectedExamDetail)}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5"
                    >
                      <Plus className="h-3 w-3 mr-1" /> Thêm email
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedExamDetail.shared_emails && selectedExamDetail.shared_emails.length > 0 ? (
                      selectedExamDetail.shared_emails.map((email: string) => (
                        <Badge key={email} variant="outline" className="text-xs bg-white text-purple-800 border-purple-200 py-1 px-2 gap-1.5">
                          <Mail className="h-3 w-3 text-purple-500" />
                          <span className="font-mono">{email}</span>
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 italic">Chưa chia sẻ cho học sinh nào.</span>
                    )}
                  </div>
                </div>
              )}

              {/* Danh sách các câu hỏi trong đề */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-indigo-600" />
                  Nội dung chi tiết các câu hỏi ({selectedExamDetail.questions?.length || 0} câu):
                </h3>

                {selectedExamDetail.questions && selectedExamDetail.questions.length > 0 ? (
                  selectedExamDetail.questions.map((q: any, idx: number) => {
                    const isEssay = q.type === 'essay'
                    return (
                      <div key={q.id || idx} className="border border-slate-200 rounded-xl p-4 bg-white space-y-3 shadow-xs">
                        {/* Header câu hỏi */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">
                              Câu {q.order_index || idx + 1}:
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {isEssay ? 'Tự luận' : 'Trắc nghiệm'}
                            </Badge>
                          </div>
                          <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-xs font-bold">
                            {q.score || 1.0} điểm
                          </Badge>
                        </div>

                        {/* Nội dung đề bài */}
                        <div className="text-xs text-slate-800 font-medium leading-relaxed">
                          <KaTeXRenderer content={q.content} />
                        </div>

                        {/* Ảnh đính kèm câu hỏi nếu có */}
                        {q.image_url && (
                          <img src={q.image_url} alt="Hình ảnh câu hỏi" className="max-h-48 object-contain rounded border" />
                        )}

                        {/* Các phương án trắc nghiệm A, B, C, D */}
                        {!isEssay && q.options && q.options.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {q.options.map((opt: any) => (
                              <div
                                key={opt.id}
                                className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                                  opt.is_correct
                                    ? 'border-emerald-500 bg-emerald-50/80 text-emerald-900 font-semibold'
                                    : 'border-slate-200 bg-slate-50/50 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-full bg-slate-200/80 flex items-center justify-center font-bold text-[10px] shrink-0">
                                    {opt.label}
                                  </span>
                                  <div className="text-xs">
                                    <KaTeXRenderer content={opt.content} />
                                  </div>
                                </div>
                                {opt.is_correct && (
                                  <span className="text-[10px] text-emerald-700 font-bold shrink-0">
                                    ✓ Đáp án đúng
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Lời giải chi tiết / Barem chấm */}
                        {q.solution && (
                          <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-lg text-xs space-y-1">
                            <span className="font-bold text-amber-900 flex items-center gap-1">
                              <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
                              {isEssay ? 'Hướng dẫn giải & Barem biểu điểm:' : 'Lời giải chi tiết:'}
                            </span>
                            <div className="text-amber-800 leading-relaxed whitespace-pre-line">
                              <KaTeXRenderer content={q.solution} />
                            </div>
                          </div>
                        )}

                        {/* Ảnh đáp án / Barem chấm đính kèm nếu có */}
                        {q.solution_image_url && (
                          <div className="p-3 bg-emerald-50/80 border border-emerald-200/80 rounded-lg text-xs space-y-2">
                            <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                              <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
                              Ảnh đáp án & Barem chấm mẫu:
                            </span>
                            <div className="relative group max-w-sm rounded-lg overflow-hidden border border-emerald-200 bg-white p-1">
                              <img
                                src={q.solution_image_url}
                                alt="Ảnh đáp án"
                                className="w-full max-h-56 object-contain rounded-md"
                              />
                              <div className="pt-1.5 px-1 flex items-center justify-between">
                                <span className="text-[10px] text-slate-500 font-medium">Barem ảnh Cloudinary</span>
                                <a
                                  href={q.solution_image_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:text-emerald-900 font-semibold"
                                >
                                  <ExternalLink className="h-3 w-3" /> Xem ảnh gốc
                                </a>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })
                ) : selectedExamDetail.pdf_url ? (
                  <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                    <FileText className="h-4 w-4 text-rose-500" />
                    Đề thi này được biên soạn dưới dạng tệp PDF nguyên bản. Bạn có thể theo dõi và xem chi tiết toàn bộ nội dung ở khung tài liệu phía trên.
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Đề thi hiện chưa có câu hỏi nào.
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="border-t pt-3 flex items-center justify-between">
            <div>
              {selectedExamDetail?.status === 'private' && (!selectedExamDetail.shared_emails || selectedExamDetail.shared_emails.length === 0) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs text-amber-700 hover:text-amber-800 border-amber-300 hover:bg-amber-50 gap-1.5 font-semibold"
                  onClick={() => {
                    const examToEdit = selectedExamDetail
                    setExamDetailModalOpen(false)
                    handleOpenEditExam(examToEdit)
                  }}
                  title="Chỉnh sửa đề thi này"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Chỉnh sửa đề thi
                </Button>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={() => setExamDetailModalOpen(false)} className="text-xs">
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* DIALOG 2: TẠO HOẶC CHỈNH SỬA ĐỀ THI */}
      {/* ========================================================================= */}
      <Dialog
        open={createExamDialogOpen}
        onOpenChange={(open) => {
          setCreateExamDialogOpen(open)
          if (!open) setEditingExamId(null)
        }}
      >
        <DialogContent
          className="sm:max-w-3xl max-h-[92vh] overflow-y-auto"
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              {editingExamId ? (
                <><Edit3 className="h-5 w-5 text-amber-600" /> Chỉnh sửa đề thi</>
              ) : examFormat === 'mcq' ? (
                <><ListChecks className="h-5 w-5 text-indigo-600" /> Tạo đề thi Trắc nghiệm</>
              ) : examFormat === 'essay' ? (
                <><FileSignature className="h-5 w-5 text-purple-600" /> Tạo đề thi Tự luận</>
              ) : examFormat === 'hybrid' ? (
                <><Sparkles className="h-5 w-5 text-indigo-600" /> Đề thi Hỗn hợp (Trắc nghiệm & Tự luận)</>
              ) : (
                <><FileUp className="h-5 w-5 text-rose-600" /> Tạo đề thi từ File PDF</>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {editingExamId
                ? 'Cập nhật lại thông tin đề thi, nội dung câu hỏi, đáp án và biểu điểm chi tiết (Đang ở chế độ Riêng tư)'
                : examFormat === 'hybrid'
                ? 'Đề thi tích hợp cả câu hỏi Trắc nghiệm và Tự luận (do Gemini AI quét hoặc bạn tự cấu hình)'
                : examFormat === 'mcq'
                ? 'Thiết lập đề thi trắc nghiệm (tự động sinh theo số câu từ ngân hàng hoặc thủ công)'
                : examFormat === 'essay'
                ? 'Nhập danh sách câu hỏi tự luận, thang điểm từng câu và tải lên ảnh đáp án mẫu'
                : 'Tải file đề thi PDF từ máy tính lên hệ thống để học sinh xem đề và làm bài'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* BANNER QUÉT ĐỀ THI TỰ ĐỘNG BẰNG AI TỪ FILE PDF */}
            <div className="border border-purple-200 bg-gradient-to-r from-purple-50 via-indigo-50 to-pink-50 p-3.5 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-purple-600/30">
                  {isScanningAi ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Sparkles className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                    Quét đề tự động bằng AI
                    <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-[10px] font-semibold py-0 px-1.5">
                      {examFormat === 'mcq'
                        ? 'Chỉ cào Trắc nghiệm'
                        : examFormat === 'essay'
                        ? 'Chỉ cào Tự luận'
                        : examFormat === 'pdf'
                        ? 'Đọc đề PDF'
                        : 'Trắc nghiệm & Tự luận'}
                    </Badge>
                  </h4>
                  <p className="text-[11px] text-purple-800/80 mt-0.5">
                    {examFormat === 'mcq'
                      ? 'Chọn file PDF đề thi, AI chỉ cào phần trắc nghiệm điền vào form (không lưu PDF về cloud).'
                      : examFormat === 'essay'
                      ? 'Chọn file PDF đề thi, AI chỉ cào phần tự luận điền vào form (không lưu PDF về cloud).'
                      : examFormat === 'pdf'
                      ? ''
                      : 'Chọn file PDF đề thi, AI sẽ trích xuất cả trắc nghiệm & tự luận vào form.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                {!hasApiKey ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setApiKeyModalOpen(true)}
                    className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 px-3.5 rounded-lg flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Key className="h-3.5 w-3.5" /> Chưa có API Key (Cài đặt ngay)
                  </Button>
                ) : (
                  <>
                    <input
                      type="file"
                      id="exam-modal-ai-scan-pdf"
                      accept="application/pdf,.pdf"
                      onChange={handleAiPdfFileSelect}
                      className="hidden"
                      disabled={isScanningAi}
                    />
                    <label
                      htmlFor="exam-modal-ai-scan-pdf"
                      className={`w-full sm:w-auto text-xs font-bold py-2 px-3.5 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs ${
                        isScanningAi
                          ? 'bg-purple-300 text-white pointer-events-none'
                          : 'bg-purple-600 hover:bg-purple-700 text-white active:scale-95'
                      }`}
                    >
                      {isScanningAi ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang quét đề...
                        </>
                      ) : (
                        <>
                          <FileUp className="h-3.5 w-3.5" /> Chọn PDF & Quét ngay
                        </>
                      )}
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Chuyển đổi định dạng đề: Trắc nghiệm / Tự luận / Hỗn hợp / Đề PDF */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setExamFormat('mcq')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  examFormat === 'mcq' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <ListChecks className="h-4 w-4" /> Đề Trắc nghiệm
              </button>
              <button
                type="button"
                onClick={() => setExamFormat('essay')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  examFormat === 'essay' ? 'bg-white text-purple-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <FileSignature className="h-4 w-4" /> Đề Tự luận
              </button>
              <button
                type="button"
                onClick={() => setExamFormat('hybrid')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  examFormat === 'hybrid' ? 'bg-white text-indigo-800 shadow-xs ring-1 ring-indigo-400' : 'text-slate-600'
                }`}
              >
                <Sparkles className="h-4 w-4 text-purple-600" /> Hỗn hợp (TN & TL)
              </button>
              <button
                type="button"
                onClick={() => setExamFormat('pdf')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  examFormat === 'pdf' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <FileUp className="h-4 w-4 text-rose-600" /> Chỉ file PDF
              </button>
            </div>

            {/* Tiêu đề đề thi */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Tên đề thi *</label>
              <Input
                placeholder={
                  examFormat === 'mcq'
                    ? 'Ví dụ: Đề kiểm tra 45 phút Trắc nghiệm Toán 9 - Chương 1'
                    : 'Ví dụ: Đề thi khảo sát Tự luận Toán 9 - Học kỳ 1'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            {/* Khối lớp, Thời gian, Thang điểm */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Khối lớp *</label>
                <Select value={grade} onValueChange={setGrade}>
                  <SelectTrigger className="text-xs h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">Toán 6</SelectItem>
                    <SelectItem value="7">Toán 7</SelectItem>
                    <SelectItem value="8">Toán 8</SelectItem>
                    <SelectItem value="9">Toán 9</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Thời gian (phút)</label>
                <Input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Thang điểm</label>
                <Input
                  type="number"
                  value={totalScore}
                  onChange={(e) => setTotalScore(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>

            {/* Cấu hình hiển thị đáp án cho đề Trắc nghiệm hoặc Hỗn hợp */}
            {(examFormat === 'mcq' || examFormat === 'hybrid') && (
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>⚙️ Cấu hình hiển thị đáp án:</span>
                  </label>
                  <Badge variant="outline" className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border-indigo-200">
                    {showSolutionMode === 'during' ? 'Xem lời giải lúc làm' : showSolutionMode === 'after_submit' ? 'Xem sau khi nộp' : 'Không lộ đáp án'}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowSolutionMode('during')}
                    className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                      showSolutionMode === 'during'
                        ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold ring-1 ring-blue-500 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60'
                    }`}
                  >
                    <p className="font-semibold text-slate-900">1. Lúc làm bài</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Biết đúng/sai và xem lời giải ngay khi chọn</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSolutionMode('after_submit')}
                    className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                      showSolutionMode === 'after_submit'
                        ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold ring-1 ring-blue-500 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60'
                    }`}
                  >
                    <p className="font-semibold text-slate-900">2. Sau khi nộp bài</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Chỉ xem đáp án & lời giải sau khi nộp (Mặc định)</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSolutionMode('never')}
                    className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                      showSolutionMode === 'never'
                        ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold ring-1 ring-blue-500 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60'
                    }`}
                  >
                    <p className="font-semibold text-slate-900">3. Không hiển thị đáp án</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Chỉ biết điểm số, tuyệt đối giấu đáp án</p>
                  </button>
                </div>
              </div>
            )}

            {/* ĐỐI VỚI ĐỀ TRẮC NGHIỆM HOẶC HỖN HỢP */}
            {(examFormat === 'mcq' || examFormat === 'hybrid') && (
              <div className="border border-indigo-100 bg-indigo-50/30 p-3.5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-950">⚙️ Cấu hình sinh đề trắc nghiệm:</span>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setMcqMode('auto')}
                      className={`px-2.5 py-1 rounded-md font-semibold text-[11px] ${
                        mcqMode === 'auto' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      Tự động từ ngân hàng
                    </button>
                    <button
                      type="button"
                      onClick={() => setMcqMode('manual')}
                      className={`px-2.5 py-1 rounded-md font-semibold text-[11px] ${
                        mcqMode === 'manual' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      Thủ công
                    </button>
                  </div>
                </div>

                {mcqMode === 'auto' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Số lượng câu hỏi *</label>
                      <Select value={questionCount} onValueChange={setQuestionCount}>
                        <SelectTrigger className="text-xs h-9 bg-white"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5 câu (Kiểm tra 15p)</SelectItem>
                          <SelectItem value="10">10 câu (Chuẩn 45p)</SelectItem>
                          <SelectItem value="15">15 câu</SelectItem>
                          <SelectItem value="20">20 câu (Học kỳ)</SelectItem>
                          <SelectItem value="40">40 câu (Thi thử vào 10)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Độ khó câu hỏi</label>
                      <Select value={difficulty} onValueChange={setDifficulty}>
                        <SelectTrigger className="text-xs h-9 bg-white"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mixed">Hỗn hợp (40% dễ, 40% vừa, 20% khó)</SelectItem>
                          <SelectItem value="easy">Cơ bản (Dễ)</SelectItem>
                          <SelectItem value="medium">Trung bình</SelectItem>
                          <SelectItem value="hard">Nâng cao (Khó)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Chế độ nhập câu hỏi trắc nghiệm Thủ công */}
                {mcqMode === 'manual' && (
                  <div className="space-y-3.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <ListChecks className="h-4 w-4 text-indigo-600" />
                        Danh sách câu hỏi trắc nghiệm ({mcqQuestions.length} câu):
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddMcqQuestion}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-7 px-3 gap-1 shadow-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> Thêm câu hỏi
                      </Button>
                    </div>

                    {mcqQuestions.length === 0 ? (
                      <div className="text-center py-8 border border-dashed border-slate-300 rounded-xl bg-white p-4">
                        <p className="text-xs text-slate-500 mb-2">Chưa có câu hỏi nào trong đề thi.</p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleAddMcqQuestion}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-7"
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" /> Thêm câu hỏi đầu tiên
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                        {mcqQuestions.map((q, qIdx) => (
                          <div
                            key={qIdx}
                            className="border border-slate-200 bg-white rounded-xl p-3.5 space-y-3 shadow-xs hover:border-indigo-200 transition-colors"
                          >
                            {/* Tiêu đề câu hỏi & Điểm */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                                <span className="bg-indigo-100 text-indigo-700 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                                  {qIdx + 1}
                                </span>
                                Câu hỏi {qIdx + 1}
                              </span>

                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                  <span className="text-slate-500 text-[11px]">Điểm:</span>
                                  <Input
                                    type="number"
                                    step="0.25"
                                    min="0.25"
                                    max="10"
                                    value={q.score}
                                    onChange={(e) => handleUpdateMcqField(qIdx, 'score', Number(e.target.value))}
                                    className="w-16 h-7 text-xs font-bold text-indigo-700 text-center"
                                  />
                                </div>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveMcqQuestion(qIdx)}
                                  className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                                  title="Xóa câu hỏi này"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>

                            {/* Nội dung câu hỏi với Bàn phím ảo iMathEQ */}
                            <div className="space-y-1">
                              <MathTextarea
                                label="Nội dung câu hỏi *"
                                rows={2}
                                value={q.content}
                                onChange={(e) => handleUpdateMcqField(qIdx, 'content', e.target.value)}
                                className="text-xs"
                                placeholder={`Nhập nội dung câu hỏi ${qIdx + 1} (nhấn vào đây để hiện Bàn phím Toán học)...`}
                              />
                            </div>

                            {/* 4 Phương án lựa chọn */}
                            <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                                <span>Các phương án lựa chọn (Click vào khung để chọn đáp án ĐÚNG, click vào ô để gõ công thức):</span>
                                <span className="text-[10px] text-indigo-600 font-semibold">
                                  Đáp án đúng: <strong>{q.options.find((o: any) => o.is_correct)?.label || 'Chưa chọn'}</strong>
                                </span>
                              </label>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {q.options.map((opt: any, optIdx: number) => {
                                  const isCorrect = opt.is_correct
                                  return (
                                    <div
                                      key={optIdx}
                                      onClick={() => handleSetCorrectMcqOption(qIdx, optIdx)}
                                      className={`p-2 rounded-xl border text-xs flex items-center gap-2 cursor-pointer transition-all ${
                                        isCorrect
                                          ? 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-400'
                                          : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
                                      }`}
                                    >
                                      {/* Indicator */}
                                      <div
                                        className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 transition-colors ${
                                          isCorrect
                                            ? 'bg-emerald-600 text-white shadow-xs'
                                            : 'bg-white text-slate-500 border border-slate-300'
                                        }`}
                                      >
                                        {opt.label}
                                      </div>

                                      <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                                        <MathInput
                                          value={opt.content}
                                          onChange={(e) => handleUpdateMcqOption(qIdx, optIdx, e.target.value)}
                                          placeholder={`Phương án ${opt.label}...`}
                                          className="h-7 text-xs bg-white"
                                        />
                                      </div>

                                      {isCorrect && (
                                        <Badge className="bg-emerald-600 text-white text-[9px] py-0 px-1.5 shrink-0">
                                          Đúng
                                        </Badge>
                                      )}
                                    </div>
                                  )
                                })}
                              </div>
                            </div>

                            {/* Lời giải / Giải thích */}
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-slate-500">
                                Lời giải chi tiết (Tùy chọn):
                              </label>
                              <Textarea
                                rows={1}
                                value={q.solution || ''}
                                onChange={(e) => handleUpdateMcqField(qIdx, 'solution', e.target.value)}
                                className="text-xs"
                                placeholder="Nhập lời giải hoặc công thức áp dụng..."
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ĐỐI VỚI ĐỀ TẢI FILE PDF */}
            {examFormat === 'pdf' && (
              <div className="border border-rose-200 bg-rose-50/40 p-4 rounded-xl space-y-3">
                <span className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                  <FileUp className="h-4 w-4 text-rose-600" />
                  Tải lên tài liệu / Đề thi định dạng PDF *
                </span>

                {!pdfFile ? (
                  <div className="border-2 border-dashed border-rose-300 hover:border-rose-500 rounded-xl p-6 bg-white text-center transition-colors">
                    <input
                      type="file"
                      id="exam-pdf-upload-primary"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="exam-pdf-upload-primary"
                      className="cursor-pointer flex flex-col items-center justify-center gap-2"
                    >
                      <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shadow-xs">
                        <FileUp className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-bold text-rose-600 hover:underline">
                        {isPdfUploading ? 'Đang đọc file PDF...' : 'Bấm để chọn file PDF đề thi từ máy tính'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Chấp nhận file định dạng .pdf dung lượng tối đa 25MB
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-rose-300 shadow-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          PDF
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{pdfFile.name}</p>
                          <p className="text-[11px] text-slate-400 font-medium">{pdfFile.size} • Đã lưu Cloudinary</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleScanPdfWithAi()}
                          disabled={isScanningAi}
                          className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-8 gap-1.5 font-bold shadow-xs"
                        >
                          {isScanningAi ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang quét đề...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" /> Quét đề bằng AI
                            </>
                          )}
                        </Button>
                        <a
                          href={pdfFile.dataUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Mở tab riêng
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setPdfFile(null)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                          title="Xóa file PDF này"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Khung xem trước trực tiếp trên web */}
                    <div className="w-full h-80 rounded-xl overflow-hidden border border-slate-300 bg-slate-100 shadow-inner">
                      <iframe
                        src={pdfFile.dataUrl}
                        className="w-full h-full border-none"
                        title="Xem trước PDF"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ĐỐI VỚI ĐỀ TỰ LUẬN HOẶC HỖN HỢP: DANH SÁCH CÂU HỎI TỰ LUẬN */}
            {(examFormat === 'essay' || examFormat === 'hybrid') && (
              <div className="border border-purple-100 bg-purple-50/30 p-3.5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                    <FileSignature className="h-4 w-4 text-purple-600" />
                    Danh sách các câu hỏi tự luận ({essayQuestions.length} câu):
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddEssayQuestion}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5 gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Thêm câu tự luận
                  </Button>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {essayQuestions.map((eq, idx) => (
                    <div key={idx} className="border border-slate-200 bg-white rounded-lg p-3 space-y-2.5 text-xs shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">Câu tự luận {idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <span className="text-slate-500 text-[11px]">Điểm:</span>
                            <Input
                              type="number"
                              step="0.5"
                              value={eq.score}
                              onChange={(e) => handleUpdateEssayQuestion(idx, 'score', Number(e.target.value))}
                              className="w-16 h-7 text-xs font-bold text-purple-700 text-center"
                            />
                          </div>
                          {essayQuestions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveEssayQuestion(idx)}
                              className="text-red-500 hover:text-red-700 p-1"
                              title="Xóa câu này"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <MathTextarea
                          label="Đề bài câu hỏi tự luận *"
                          rows={2}
                          value={eq.content}
                          onChange={(e) => handleUpdateEssayQuestion(idx, 'content', e.target.value)}
                          className="text-xs"
                          placeholder="Nhập nội dung đề bài (nhấn vào đây để hiện Bàn phím Toán học)..."
                        />
                      </div>

                      <div className="space-y-1">
                        <MathTextarea
                          label="Hướng dẫn giải & Barem chấm điểm:"
                          rows={2}
                          value={eq.solution}
                          onChange={(e) => handleUpdateEssayQuestion(idx, 'solution', e.target.value)}
                          className="text-xs"
                          placeholder="Nhập barem chấm điểm và các bước giải (hỗ trợ công thức LaTeX)..."
                        />
                      </div>

                      {/* TẢI LÊN ẢNH ĐÁP ÁN CHO CÂU TỰ LUẬN */}
                      <div className="space-y-1.5 pt-1 border-t border-slate-100">
                        <label className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                            Ảnh đáp án / Sơ đồ hình vẽ / Barem chấm (Cloudinary):
                          </span>
                          {eq.solution_image_url && (
                            <button
                              type="button"
                              onClick={() => handleUpdateEssayQuestion(idx, 'solution_image_url', null)}
                              className="text-[10px] text-red-500 hover:underline flex items-center gap-0.5"
                            >
                              <Trash2 className="h-3 w-3" /> Xóa ảnh
                            </button>
                          )}
                        </label>

                        {eq.solution_image_url ? (
                          <div className="flex items-center gap-3 p-2 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                            <img
                              src={eq.solution_image_url}
                              alt={`Đáp án câu ${idx + 1}`}
                              className="w-16 h-16 object-contain rounded border bg-white cursor-pointer"
                              onClick={() => window.open(eq.solution_image_url, '_blank')}
                              title="Nhấn để xem kích thước đầy đủ"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-emerald-800">Đã đính kèm ảnh đáp án</p>
                              <a
                                href={eq.solution_image_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-emerald-700 hover:underline inline-flex items-center gap-1 mt-0.5 font-semibold"
                              >
                                <ExternalLink className="h-3 w-3" /> Xem ảnh gốc
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <input
                              type="file"
                              id={`essay-sol-img-${idx}`}
                              accept="image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0]
                                if (f) handleUploadSolutionImage(idx, f, true)
                              }}
                              className="hidden"
                              disabled={isUploadingSolutionImg}
                            />
                            <label
                              htmlFor={`essay-sol-img-${idx}`}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors shadow-2xs ${
                                isUploadingSolutionImg ? 'opacity-60 pointer-events-none' : ''
                              }`}
                            >
                              <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
                              Tải lên ảnh đáp án
                            </label>
                            <span className="text-[10px] text-slate-400">Hỗ trợ PNG, JPG, JPEG</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CHẾ ĐỘ HIỂN THỊ: CÔNG KHAI (PUBLIC) HOẶC RIÊNG TƯ (PRIVATE) */}
            <div className="space-y-2 pt-1 border-t border-slate-200">
              <label className="text-xs font-semibold text-slate-700 block">Quyền hiển thị đề thi:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`p-2.5 rounded-lg border text-xs font-semibold transition-all text-left flex items-center justify-between ${
                    visibility === 'public'
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <span className="block font-bold">🌐 Công khai (Public)</span>
                    <span className="text-[10px] opacity-80">
                      {isTeacher ? 'Gửi Quản trị viên duyệt công khai' : 'Công khai ngay lập tức'}
                    </span>
                  </div>
                  {visibility === 'public' && <Check className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`p-2.5 rounded-lg border text-xs font-semibold transition-all text-left flex items-center justify-between ${
                    visibility === 'private'
                      ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <span className="block font-bold">🔒 Riêng tư (Private)</span>
                    <span className="text-[10px] opacity-80">Chỉ chia sẻ riêng theo email học sinh</span>
                  </div>
                  {visibility === 'private' && <Check className="h-4 w-4" />}
                </button>
              </div>

              {/* Ô nhập email học sinh nếu chọn Private */}
              {visibility === 'private' && (
                <div className="space-y-1 pt-2">
                  <label className="text-xs font-semibold text-purple-900">
                    Email học sinh được chia sẻ quyền làm bài:
                  </label>
                  <Input
                    placeholder="student1@mathmaster.vn, hocsinh2@gmail.com..."
                    value={sharedEmails}
                    onChange={(e) => setSharedEmails(e.target.value)}
                    className="text-xs h-9 font-mono"
                  />
                  <p className="text-[10px] text-slate-400">Phân tách nhiều email bằng dấu phẩy (,)</p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="pt-3 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCreateExamDialogOpen(false)
                setEditingExamId(null)
              }}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleSaveExam}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
            >
              <Check className="h-4 w-4" />
              {isSubmitting
                ? (editingExamId ? 'Đang lưu...' : 'Đang tạo...')
                : (editingExamId ? 'Lưu thay đổi' : 'Tạo đề thi')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* DIALOG 3: QUẢN LÝ CHIA SẺ EMAIL HỌC SINH CHO ĐỀ THI PRIVATE */}
      {/* ========================================================================= */}
      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Share2 className="h-5 w-5 text-purple-600" /> Chia sẻ đề thi cho học sinh
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Đề thi: <strong>{selectedExamForShare?.title}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Danh sách email đã được chia sẻ hiện tại */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Email hiện đang có quyền ({selectedExamForShare?.shared_emails?.length || 0}):
              </label>

              <div className="max-h-36 overflow-y-auto border rounded-lg p-2 bg-slate-50 space-y-1 divide-y divide-slate-100">
                {selectedExamForShare?.shared_emails && selectedExamForShare.shared_emails.length > 0 ? (
                  selectedExamForShare.shared_emails.map((email: string) => (
                    <div key={email} className="flex items-center justify-between pt-1 text-xs">
                      <span className="font-mono text-purple-900">{email}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSharedEmail(email)}
                        className="text-red-500 hover:text-red-700 text-[11px] hover:underline"
                      >
                        Hủy quyền
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-2 text-xs text-slate-400">
                    Chưa có học sinh nào được cấp quyền.
                  </div>
                )}
              </div>
            </div>

            {/* Ô nhập thêm email */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Thêm email học sinh:</label>
              <Input
                placeholder="an.nguyen@gmail.com, student2@mathmaster.vn..."
                value={newShareEmails}
                onChange={(e) => setNewShareEmails(e.target.value)}
                className="text-xs h-9 font-mono"
              />
              <p className="text-[10px] text-slate-400">Có thể nhập nhiều email, phân tách bằng dấu phẩy (,)</p>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setShareDialogOpen(false)} className="text-xs">
              Đóng
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleShareWithEmails}
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5"
            >
              <Check className="h-3.5 w-3.5" />
              {isSubmitting ? 'Đang lưu...' : 'Thêm quyền cho học sinh'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* DIALOG 4: CẢNH BÁO YÊU CẦU CẤU HÌNH GEMINI API KEY */}
      {/* ========================================================================= */}
      <Dialog open={apiKeyModalOpen} onOpenChange={setApiKeyModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-purple-950 dark:text-purple-200">
              <Sparkles className="h-5 w-5 text-purple-600" />
              Yêu cầu cấu hình Gemini API Key
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Để sử dụng tính năng quét đề tự động bằng AI, bạn cần cấu hình khóa Gemini API của riêng mình (hoàn toàn miễn phí).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-300 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                Tài khoản chưa được thiết lập API Key
              </p>
              <p className="text-[11px] text-amber-800/90 dark:text-amber-400/90">
                Hãy đến trang <strong>Hồ sơ cá nhân (Profile)</strong> để gắn Gemini API Key của bạn. Sau khi lưu, bạn có thể quét đề thi PDF không giới hạn.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
            <Button variant="outline" size="sm" onClick={() => setApiKeyModalOpen(false)} className="text-xs">
              Đóng
            </Button>
            <Button
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5"
              onClick={() => {
                setApiKeyModalOpen(false)
                router.push('/admin/profile')
              }}
            >
              <Key className="h-4 w-4" /> Đến trang Hồ sơ & Cài đặt Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

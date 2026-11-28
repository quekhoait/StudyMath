'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BookOpen,
  ListChecks,
  FileSignature,
  FileCheck,
  FileUp,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '@/stores/authStore'
import { ExamCard } from '@/components/admin/exams/ExamCard'
import { ExamDetailDialog } from '@/components/admin/exams/ExamDetailDialog'
import { CreateEditExamDialog } from '@/components/admin/exams/CreateEditExamDialog'
import { ExamShareDialog } from '@/components/admin/exams/ExamShareDialog'
import { ApiKeyNoticeDialog } from '@/components/admin/exams/ApiKeyNoticeDialog'
import { useHighlightParam } from '@/hooks/useHighlightParam'

export function ExamManagementView({ mode = 'exams' }: { mode?: 'exams' | 'bank' }) {
  const router = useRouter()
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'admin'
  const isTeacher = user?.role === 'teacher'
  const isBankMode = mode === 'bank'
  const canCreateExam = isTeacher || (isAdmin && isBankMode)

  const [exams, setExams] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const highlightId = useHighlightParam(!loading)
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
      const params: any = { per_page: 100 }
      if (isBankMode) {
        params.scope = 'public'
      } else if (!isTeacher) {
        params.scope = 'all'
      }
      const res = await apiClient.get('/exams', { params })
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
  }, [isTeacher, isBankMode])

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

  // Helper tải file ảnh lên Cloudinary
  const uploadImageToCloud = async (file: File, folder: string): Promise<string | null> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', folder)
    const res = await apiClient.post('/upload', formData)
    return res.data?.data?.url || null
  }

  // Tải lên nhiều ảnh đề bài / hình vẽ minh họa cho câu hỏi
  const handleUploadQuestionImage = async (
    qIndex: number,
    filesInput: File | FileList | File[],
    isEssay: boolean = false
  ) => {
    const files = filesInput instanceof File ? [filesInput] : Array.from(filesInput)
    if (files.length === 0) return

    try {
      setIsUploadingSolutionImg(true)
      toast.info(`Đang tải ${files.length} hình minh họa câu hỏi lên...`)

      const uploadedUrls: string[] = []
      for (const file of files) {
        const url = await uploadImageToCloud(file, 'studymath/questions')
        if (url) uploadedUrls.push(url)
      }

      if (uploadedUrls.length > 0) {
        const appendImages = (q: any) => {
          const existing = Array.isArray(q.images)
            ? q.images
            : q.image_url
            ? [{ url: q.image_url, caption: '' }]
            : []
          const nextImages = [...existing, ...uploadedUrls.map((url) => ({ url, caption: '' }))]
          return {
            ...q,
            images: nextImages,
            image_url: nextImages[0]?.url,
          }
        }

        if (isEssay) {
          setEssayQuestions((prev) => prev.map((q, i) => (i === qIndex ? appendImages(q) : q)))
        } else {
          setMcqQuestions((prev) => prev.map((q, i) => (i === qIndex ? appendImages(q) : q)))
        }
        toast.success(`Đã thêm ${uploadedUrls.length} hình minh họa câu hỏi!`)
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tải ảnh câu hỏi thất bại.')
    } finally {
      setIsUploadingSolutionImg(false)
    }
  }

  // Tải lên ảnh minh họa cho từng phương án đáp án (A, B, C, D)
  const handleUploadOptionImage = async (qIndex: number, optIndex: number, file: File) => {
    try {
      setIsUploadingSolutionImg(true)
      toast.info('Đang tải ảnh đáp án lên...')
      const uploadedUrl = await uploadImageToCloud(file, 'studymath/options')
      if (uploadedUrl) {
        handleUpdateMcqOptionImage(qIndex, optIndex, uploadedUrl)
        toast.success('Đã thêm ảnh cho phương án đáp án!')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Tải ảnh phương án thất bại.')
    } finally {
      setIsUploadingSolutionImg(false)
    }
  }

  const handleUpdateMcqOptionImage = (qIndex: number, optIndex: number, imageUrl?: string) => {
    setMcqQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const updatedOpts = q.options.map((opt: any, oi: number) =>
          oi === optIndex ? { ...opt, image_url: imageUrl || undefined } : opt
        )
        return { ...q, options: updatedOpts }
      })
    )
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
            image_url: q.image_url || undefined,
            images:
              Array.isArray(q.images) && q.images.length > 0
                ? q.images
                : q.image_url
                ? [{ url: q.image_url, caption: '' }]
                : [],
            solution: q.solution || '',
            solution_image_url: q.solution_image_url || undefined,
            options: (q.options || []).map((o: any) => ({
              id: o.id,
              label: o.label || 'A',
              content: o.content || '',
              image_url: o.image_url || undefined,
              is_correct: Boolean(o.is_correct),
            })),
          }))
        )

        setEssayQuestions(
          essays.map((q: any) => ({
            id: q.id,
            content: q.content || '',
            score: q.score || 2.0,
            image_url: q.image_url || undefined,
            images:
              Array.isArray(q.images) && q.images.length > 0
                ? q.images
                : q.image_url
                ? [{ url: q.image_url, caption: '' }]
                : [],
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
    if (!duration || Number(duration) <= 0) {
      toast.error('Thời gian làm bài phải lớn hơn 0 phút!')
      return
    }
    if (!totalScore || Number(totalScore) <= 0) {
      toast.error('Thang điểm phải lớn hơn 0!')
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

  // Lọc chỉ lấy đề do chính giáo viên đó tạo, loại bỏ toàn bộ đề hệ thống và đề giao riêng cho bài tập lớp
  const teacherExams = useMemo(() => {
    if (!isTeacher) return exams
    return exams.filter((e) => {
      if (user?.id && e.created_by && e.created_by !== user.id) return false
      if (e.type === 'assignment') return false
      return true
    })
  }, [exams, isTeacher, user?.id])

  const publishedBankExams = useMemo(
    () => exams.filter((e) => e.is_public && e.status === 'published'),
    [exams]
  )

  const filteredExams = (isBankMode ? publishedBankExams : isTeacher ? teacherExams : exams).filter((e) => {
    if (isBankMode) {
      if (activeTab === 'grade_6') return Number(e.grade) === 6
      if (activeTab === 'grade_7') return Number(e.grade) === 7
      if (activeTab === 'grade_8') return Number(e.grade) === 8
      if (activeTab === 'grade_9') return Number(e.grade) === 9
      return true
    }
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-neutral-50 flex items-center gap-2">
            <FileCheck className="h-7 w-7 text-indigo-600 dark:text-orange-500" />
            {isBankMode
              ? 'Ngân hàng Câu hỏi & Đề thi Công khai'
              : isTeacher
              ? 'Quản lý Đề thi của tôi'
              : 'Quản lý Đề thi Hệ thống'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
            {isBankMode
              ? 'Danh sách các đề thi đã được Admin duyệt xuất bản'
              : isTeacher
              ? 'Quản lý toàn bộ các đề thi do bạn biên soạn, tạo đề Trắc nghiệm & Tự luận, chuyển đổi Public / Private và chia sẻ cho học sinh'
              : 'Kiểm duyệt và quản lý các đề thi giáo viên gửi yêu cầu công khai (Public) lên hệ thống'}
          </p>
        </div>

        {canCreateExam && (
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
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b pb-3">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          {isBankMode ? (
            <TabsList className="grid grid-cols-5 w-[520px] max-w-full">
              <TabsTrigger value="all" className="text-xs">Tất cả ({publishedBankExams.length})</TabsTrigger>
              <TabsTrigger value="grade_6" className="text-xs">Toán 6 ({publishedBankExams.filter((e) => Number(e.grade) === 6).length})</TabsTrigger>
              <TabsTrigger value="grade_7" className="text-xs">Toán 7 ({publishedBankExams.filter((e) => Number(e.grade) === 7).length})</TabsTrigger>
              <TabsTrigger value="grade_8" className="text-xs">Toán 8 ({publishedBankExams.filter((e) => Number(e.grade) === 8).length})</TabsTrigger>
              <TabsTrigger value="grade_9" className="text-xs">Toán 9 ({publishedBankExams.filter((e) => Number(e.grade) === 9).length})</TabsTrigger>
            </TabsList>
          ) : isAdmin ? (
            <TabsList className="grid grid-cols-5 w-[640px]">
              <TabsTrigger value="all" className="text-xs">Tất cả ({exams.length})</TabsTrigger>
              <TabsTrigger value="pending" className="text-xs font-semibold text-amber-700 data-[state=active]:text-amber-800">
                ⏳ Chờ duyệt ({exams.filter((e) => e.status === 'pending_review').length})
              </TabsTrigger>
              <TabsTrigger value="public" className="text-xs">
                🌐 Công khai ({exams.filter((e) => e.is_public && e.status === 'published').length})
              </TabsTrigger>
              <TabsTrigger value="private" className="text-xs font-semibold text-purple-700 data-[state=active]:text-purple-800">
                🔒 Riêng tư ({exams.filter((e) => e.status === 'private').length})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="text-xs text-rose-600 data-[state=active]:text-rose-700">
                ❌ Bị từ chối ({exams.filter((e) => e.status === 'rejected').length})
              </TabsTrigger>
            </TabsList>
          ) : (
            <TabsList className="grid grid-cols-5 w-[640px]">
              <TabsTrigger value="all" className="text-xs">Tất cả ({teacherExams.length})</TabsTrigger>
              <TabsTrigger value="private" className="text-xs font-semibold text-purple-700 data-[state=active]:text-purple-800">
                🔒 Riêng tư ({teacherExams.filter((e) => e.status === 'private').length})
              </TabsTrigger>
              <TabsTrigger value="public" className="text-xs">
                🌐 Công khai ({teacherExams.filter((e) => e.is_public && e.status === 'published').length})
              </TabsTrigger>
              <TabsTrigger value="pending" className="text-xs">
                ⏳ Chờ duyệt ({teacherExams.filter((e) => e.status === 'pending_review').length})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="text-xs text-rose-600 data-[state=active]:text-rose-700">
                ❌ Bị từ chối ({teacherExams.filter((e) => e.status === 'rejected').length})
              </TabsTrigger>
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
            {canCreateExam
              ? 'Hãy bắt đầu bằng cách tạo đề thi trắc nghiệm hoặc đề thi tự luận mới.'
              : 'Chưa có đề thi nào từ giáo viên trong mục này.'}
          </p>
          {canCreateExam && (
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
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => (
            <ExamCard
              key={exam.id}
              exam={exam}
              isAdmin={isAdmin}
              isHighlighted={highlightId === exam.id}
              onOpenDetail={handleOpenExamDetail}
              onOpenEdit={handleOpenEditExam}
              onOpenShare={handleOpenShareDialog}
              onApprove={handleApproveExam}
              onReject={handleRejectExam}
              onDelete={handleDeleteExam}
              onChangeVisibility={handleChangeVisibility}
            />
          ))}
        </div>
      )}

      {/* DIALOG 1: XEM CHI TIẾT ĐỀ THI */}
      <ExamDetailDialog
        open={examDetailModalOpen}
        onOpenChange={setExamDetailModalOpen}
        examDetail={selectedExamDetail}
        loading={loadingDetail}
        onOpenShare={handleOpenShareDialog}
        onOpenEdit={handleOpenEditExam}
      />

      {/* DIALOG 2: TẠO HOẶC CHỈNH SỬA ĐỀ THI */}
      <CreateEditExamDialog
        open={createExamDialogOpen}
        onOpenChange={(open) => {
          setCreateExamDialogOpen(open)
          if (!open) setEditingExamId(null)
        }}
        editingExamId={editingExamId}
        examFormat={examFormat}
        setExamFormat={setExamFormat}
        title={title}
        setTitle={setTitle}
        grade={grade}
        setGrade={setGrade}
        duration={duration}
        setDuration={setDuration}
        totalScore={totalScore}
        setTotalScore={setTotalScore}
        difficulty={difficulty}
        setDifficulty={setDifficulty}
        visibility={visibility}
        setVisibility={setVisibility}
        sharedEmails={sharedEmails}
        setSharedEmails={setSharedEmails}
        pdfFile={pdfFile}
        setPdfFile={setPdfFile}
        isPdfUploading={isPdfUploading}
        isScanningAi={isScanningAi}
        hasApiKey={hasApiKey}
        mcqMode={mcqMode}
        setMcqMode={setMcqMode}
        questionCount={questionCount}
        setQuestionCount={setQuestionCount}
        showSolutionMode={showSolutionMode}
        setShowSolutionMode={setShowSolutionMode}
        mcqQuestions={mcqQuestions}
        essayQuestions={essayQuestions}
        isSubmitting={isSubmitting}
        isUploadingSolutionImg={isUploadingSolutionImg}
        isTeacher={isTeacher}
        onApiKeyModalOpen={() => setApiKeyModalOpen(true)}
        onAiPdfFileSelect={handleAiPdfFileSelect}
        onPdfUpload={handlePdfUpload}
        onScanPdfWithAi={handleScanPdfWithAi}
        onAddMcqQuestion={handleAddMcqQuestion}
        onRemoveMcqQuestion={handleRemoveMcqQuestion}
        onUpdateMcqField={handleUpdateMcqField}
        onUpdateMcqOption={handleUpdateMcqOption}
        onSetCorrectMcqOption={handleSetCorrectMcqOption}
        onAddEssayQuestion={handleAddEssayQuestion}
        onRemoveEssayQuestion={handleRemoveEssayQuestion}
        onUpdateEssayQuestion={handleUpdateEssayQuestion}
        onUploadSolutionImage={handleUploadSolutionImage}
        onUploadQuestionImage={handleUploadQuestionImage}
        onUploadOptionImage={handleUploadOptionImage}
        onUpdateMcqOptionImage={handleUpdateMcqOptionImage}
        onSaveExam={handleSaveExam}
      />

      {/* DIALOG 3: QUẢN LÝ EMAIL CHIA SẺ */}
      <ExamShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        exam={selectedExamForShare}
        newShareEmails={newShareEmails}
        setNewShareEmails={setNewShareEmails}
        isSubmitting={isSubmitting}
        onShare={handleShareWithEmails}
        onRemoveSharedEmail={handleRemoveSharedEmail}
      />

      {/* DIALOG 4: CẢNH BÁO GEMINI API KEY */}
      <ApiKeyNoticeDialog
        open={apiKeyModalOpen}
        onOpenChange={setApiKeyModalOpen}
      />
    </div>
  )
}

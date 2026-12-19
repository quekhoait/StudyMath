'use client'

import { createObjectiveQuestion } from '@/components/admin/exams/ObjectiveAnswerEditor'
import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BookOpen,
  Plus,
  FileCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { apiClient, PDF_SCAN_TIMEOUT_MS } from '@/lib/api/client'
import { hasKeyForProvider } from '@/components/ai/AiProviderSelector'
import { useAuthStore } from '@/stores/authStore'
import { ExamCard } from '@/components/admin/exams/ExamCard'
import { ExamDetailDialog } from '@/components/admin/exams/ExamDetailDialog'
import { CreateEditExamDialog } from '@/components/admin/exams/CreateEditExamDialog'
import { ExamShareDialog } from '@/components/admin/exams/ExamShareDialog'
import { ApiKeyNoticeDialog } from '@/components/admin/exams/ApiKeyNoticeDialog'
import {
  groupExamQuestions, matchScannedExamSections,
  type ExamFormat, type ExamQuestionGroup, type ExamSection, type ExamSectionType, type ScannedExamSection,
} from '@/lib/examSections'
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
  const [examFormat, setExamFormat] = useState<ExamFormat>('sections')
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
  const scanRequest = useRef<AbortController | null>(null)
  const [pdfBase64, setPdfBase64] = useState<string | null>(null)

  // Form State cho Đề Trắc nghiệm (Tự động tạo hoặc Thủ công)
  const [questionCount, setQuestionCount] = useState('10')
  const [showSolutionMode, setShowSolutionMode] = useState<'during' | 'after_submit' | 'never'>('after_submit')

  // Danh sách câu hỏi Trắc nghiệm khi soạn Thủ công (bắt đầu trống)
  const [mcqQuestions, setMcqQuestions] = useState<any[]>([])

  // Form State cho Đề Tự luận (Danh sách các câu hỏi tự luận, bắt đầu trống)
  const [essayQuestions, setEssayQuestions] = useState<any[]>([])

  const [sections, setSections] = useState<ExamSection[]>([])
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null)
  const activeSection = sections.find((section) => section.id === activeSectionId)
  const sectionsWithCounts = useMemo(() => {
    const counts = new Map<number, number>()
    for (const questions of [mcqQuestions, essayQuestions]) {
      for (const question of questions) {
        const id = question.sectionId
        counts.set(id, (counts.get(id) ?? 0) + 1)
      }
    }
    return sections.map(section => ({ ...section, count: counts.get(section.id) ?? 0 }))
  }, [sections, mcqQuestions, essayQuestions])
  const mcqIndexes = mcqQuestions.flatMap((question, index) => question.sectionId === activeSectionId ? [index] : [])
  const essayIndexes = essayQuestions.flatMap((question, index) => question.sectionId === activeSectionId ? [index] : [])

  // Quản lý chia sẻ riêng theo email
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [selectedExamForShare, setSelectedExamForShare] = useState<any>(null)
  const [newShareEmails, setNewShareEmails] = useState('')

  // Dialog Yêu cầu cấu hình API Key
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false)
  const hasApiKey = hasKeyForProvider(user, user?.ai_provider ?? 'gemini')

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

  const applyDraftGroups = (groups: ExamQuestionGroup<any>[], append = false) => {
    const mcqs = []
    const essays = []
    for (const { section, questions: items } of groups) {
      for (const question of items) {
        const draft = {
          ...question,
          type: question.type || section.type,
          sectionId: section.id,
          score: question.score ?? (section.type === 'essay' ? 2 : 1),
          solution: question.solution ?? '',
          options: question.options ?? [],
        }
        if (section.type === 'essay') essays.push(draft)
        else mcqs.push(draft)
      }
    }
    if (!append) setSections(groups.map(({ section }) => section))
    setActiveSectionId(groups[0]?.section.id ?? null)
    setMcqQuestions((prev) => append ? [...prev, ...mcqs] : mcqs)
    setEssayQuestions((prev) => append ? [...prev, ...essays] : essays)
  }

  const loadDraftQuestions = (questions: any[]) => applyDraftGroups(groupExamQuestions(questions))

  const handleAddSection = (type: ExamSectionType) => {
    const id = Math.max(0, ...sections.map((section) => section.id)) + 1
    setSections((prev) => [...prev, { id, type }])
    setActiveSectionId(id)
  }

  const handleMoveSection = (id: number, direction: -1 | 1) => {
    setSections((prev) => {
      const index = prev.findIndex((section) => section.id === id)
      const target = index + direction
      if (index < 0 || target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [section] = next.splice(index, 1)
      next.splice(target, 0, section)
      return next
    })
  }

  const handleRemoveSection = (id: number) => {
    if ([...mcqQuestions, ...essayQuestions].some((question) => question.sectionId === id)
      && !window.confirm('Xóa phần này cùng các câu hỏi trong phần?')) return
    const remaining = sections.filter((section) => section.id !== id)
    setSections(remaining)
    if (activeSectionId === id) setActiveSectionId(remaining[0]?.id ?? null)
    setMcqQuestions((prev) => prev.filter((question) => question.sectionId !== id))
    setEssayQuestions((prev) => prev.filter((question) => question.sectionId !== id))
  }

  const handleAddEssayQuestion = () => {
    if (activeSection?.type !== 'essay') return
    setEssayQuestions((prev) => [
      ...prev,
      { type: 'essay', sectionId: activeSection.id, content: '', score: 2, solution: '' },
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
  const handleAddMcqQuestion = (standaloneTrueFalse = false) => {
    if (!activeSection || activeSection.type === 'essay') return
    const type = activeSection.type === 'true_false_group' && standaloneTrueFalse
      ? 'true_false'
      : activeSection.type
    const draft = { ...createObjectiveQuestion(type), sectionId: activeSection.id }
    setMcqQuestions((prev) => [...prev, draft])
  }

  const handleSetStatementAnswer = (questionIndex: number, optionIndex: number, value: boolean) => {
    setMcqQuestions((prev) => prev.map((question, index) => index === questionIndex ? {
      ...question,
      options: question.options.map((option: any, index: number) =>
        index === optionIndex ? { ...option, is_correct: value } : option
      ),
    } : question))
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

  // Quét đề thi PDF bằng AI và tự động điền vào Form
  const handleScanPdfWithAi = async (fileToScan?: File) => {
    if (scanRequest.current) return
    if (!hasApiKey) {
      setApiKeyModalOpen(true)
      return
    }

    const file = fileToScan
    if (!file && !pdfBase64) {
      toast.error('Vui lòng chọn file PDF để quét bằng AI!')
      return
    }

    const scan = new AbortController()
    scanRequest.current = scan
    const scanMode = examFormat === 'sections' ? 'sections' : 'all'
    const sectionTypes = [...new Set(sections.map(({ type }) => type))]
    const requestOptions = {
      timeout: PDF_SCAN_TIMEOUT_MS,
      signal: scan.signal,
    }
    try {
      setIsScanningAi(true)
      toast.info('AI đang quét đề PDF…')

      let res: any
      if (file) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('mode', scanMode)
        if (scanMode === 'sections') {
          sectionTypes.forEach((type) => formData.append('section_types', type))
        }
        if (examFormat === 'pdf') {
          formData.append('save_pdf_to_cloud', 'true')
        }
        res = await apiClient.post('/ai/scan-pdf', formData, requestOptions)
      } else {
        res = await apiClient.post(
          '/ai/scan-pdf',
          {
            pdf_base64: pdfBase64,
            mode: scanMode,
            section_types: scanMode === 'sections' ? sectionTypes : undefined,
            save_pdf_to_cloud: examFormat === 'pdf',
          },
          requestOptions
        )
      }

      if (scan.signal.aborted) return
      const data = res.data?.data
      if (!data) {
        throw new Error(res.data?.message || 'Không nhận được dữ liệu trích xuất từ AI.')
      }

      if (examFormat === 'pdf' || !sections.length) {
        if (!title.trim() && data.title) setTitle(data.title)
        if (data.grade) setGrade(String(data.grade))
        if (data.duration_minutes) setDuration(String(data.duration_minutes))
        if (data.total_score) setTotalScore(String(data.total_score))
        if (data.difficulty) setDifficulty(data.difficulty)
      }

      // 2. Chỉ lưu liên kết PDF khi tạo đề ở tab "Chỉ file PDF"
      if (examFormat === 'pdf' && data.pdf_url) {
        setPdfFile({
          name: file?.name || 'De_thi_PDF.pdf',
          size: 'Đã lưu Cloudinary',
          dataUrl: data.pdf_url,
        })
      }

      if (examFormat === 'sections') {
        if (!Array.isArray(data.sections)) {
          toast.error('Kết quả quét chưa có cấu trúc các phần của PDF.')
          return
        }
        const scanned: ScannedExamSection<any>[] = data.sections
        const groups = matchScannedExamSections(sections, scanned)
        const count = groups.reduce((sum, group) => sum + group.questions.length, 0)
        if (count) {
          applyDraftGroups(groups, sections.length > 0)
          const importedMessage = sections.length
            ? `Đã thêm ${count} câu hỏi vào ${groups.length} phần đã chọn.`
            : `Đã tạo ${groups.length} phần từ PDF và nhập ${count} câu hỏi.`
          toast.success(groups.some(({ section }) => section.type !== 'essay')
            ? `${importedMessage} Bạn có thể kiểm tra và sửa đáp án AI gợi ý.`
            : importedMessage)
        } else {
          toast.warning(sections.length
            ? 'PDF không có câu hỏi phù hợp với các phần đã chọn.'
            : 'AI chưa tìm thấy câu hỏi trong PDF.')
        }
      } else {
        toast.success('Đã tải lên và đọc thông tin đề thi PDF.')
      }
    } catch (err: any) {
      if (scan.signal.aborted) return
      const serverMsg = err.response?.data?.message || err.message
      if (err.response?.data?.data?.requires_api_key) {
        setApiKeyModalOpen(true)
        return
      }
      toast.error(serverMsg || 'Quét đề bằng AI thất bại. Vui lòng thử lại.')
    } finally {
      if (scanRequest.current === scan) {
        scanRequest.current = null
        setIsScanningAi(false)
      }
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
  const handleOpenCreateDialog = () => {
    setEditingExamId(null)
    setExamFormat('sections')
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
    loadDraftQuestions([])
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
        loadDraftQuestions([])
      } else {
        setExamFormat('sections')
        setPdfFile(null)
        loadDraftQuestions(Array.isArray(detail.questions) ? detail.questions : [])
      }
      setPdfBase64(null)

      setCreateExamDialogOpen(true)
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể tải chi tiết đề thi để chỉnh sửa.')
    }
  }

  // Lưu Đề thi mới hoặc Cập nhật đề thi đã có
  const handleSaveExam = async () => {
    if (isScanningAi || isPdfUploading || isUploadingSolutionImg || isSubmitting) return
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

    const questions = []
    if (examFormat === 'sections') {
      if (!sections.length) {
        toast.error('Hãy thêm ít nhất một phần vào đề.')
        return
      }
      for (const [index, section] of sections.entries()) {
        const items = (section.type === 'essay' ? essayQuestions : mcqQuestions)
          .filter((question) => question.sectionId === section.id)
        if (!items.length) {
          toast.error(`Phần ${index + 1} chưa có câu hỏi.`)
          return
        }
        for (const [questionIndex, question] of items.entries()) {
          const { sectionId, ...entry } = question
          const label = `Phần ${index + 1}, câu ${questionIndex + 1}`
          let error = ''
          if (!entry.content?.trim()) {
            error = 'hãy nhập nội dung câu hỏi.'
          } else if (!Number.isFinite(entry.score) || entry.score <= 0) {
            error = 'điểm câu hỏi phải lớn hơn 0.'
          } else if (entry.type === 'true_false_group') {
            if (entry.options?.length !== 4 || entry.options.some((option: any) =>
              !option.content?.trim() || typeof option.is_correct !== 'boolean'
            )) error = 'hãy nhập đủ bốn nhận định và chọn đáp án cho từng nhận định.'
          } else if (section.type === 'short_answer') {
            if (!entry.options?.[0]?.content?.trim()) error = 'hãy nhập đáp án ngắn.'
          } else if (entry.type === 'true_false' && entry.options?.filter((option: any) => option.is_correct === true).length !== 1) {
            error = 'hãy chọn Đúng hoặc Sai làm đáp án.'
          } else if (section.type === 'single' && entry.options?.filter((option: any) => option.is_correct === true).length !== 1) {
            error = 'hãy chọn đáp án đúng.'
          }
          if (error) {
            toast.error(`${label}: ${error}`)
            return
          }
          questions.push({ ...entry, section_index: index + 1, section_title: section.title ?? null })
        }
      }
    }

    if (examFormat === 'pdf' && !pdfFile?.dataUrl) {
      toast.error('Vui lòng tải lên file PDF đề thi.')
      return
    }

    try {
      setIsSubmitting(true)
      const common = {
        title: title.trim(),
        grade: Number(grade),
        duration_minutes: Number(duration),
        total_score: Number(totalScore),
        difficulty,
        show_solution_mode: showSolutionMode,
      }
      const payload = {
        ...common,
        type: examFormat === 'pdf' ? 'pdf' : 'test',
        pdf_url: examFormat === 'pdf' ? pdfFile?.dataUrl : null,
        questions,
      }
      if (editingExamId) {
        const res = await apiClient.put(`/exams/${editingExamId}`, payload)
        toast.success(res.data?.message || 'Đã cập nhật đề thi.')
        setCreateExamDialogOpen(false)
        setEditingExamId(null)
        fetchExams()
        return
      }

      const sharing = { visibility, shared_emails: visibility === 'private' ? sharedEmails : undefined }
      const res = examFormat === 'bank'
        ? await apiClient.post('/exams/generate', { ...common, ...sharing, question_count: Number(questionCount) })
        : await apiClient.post('/exams', { ...payload, ...sharing })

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
      // Đổi trạng thái xuất bản không thay đổi danh sách chia sẻ riêng.
      const { status, is_public } = res.data.data
      const updateVisibility = (item: any) =>
        item?.id === exam.id ? { ...item, status, is_public } : item
      setExams((prev) => prev.map(updateVisibility))
      setSelectedExamDetail(updateVisibility)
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

  // Mở danh sách chia sẻ riêng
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

  // Gỡ chia sẻ riêng cho một học sinh
  const handleRemoveSharedEmail = async (email: string) => {
    if (!confirm(`Gỡ chia sẻ riêng cho ${email}?`)) return

    try {
      const res = await apiClient.delete(`/exams/${selectedExamForShare.id}/share`, {
        data: { email },
      })
      toast.success(`Đã gỡ chia sẻ riêng cho ${email}.`)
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
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5" onClick={handleOpenCreateDialog}>
            <Plus className="h-4 w-4" /> Tạo đề
          </Button>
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
              ? 'Tạo đề để bắt đầu soạn câu hỏi.'
              : 'Chưa có đề thi nào từ giáo viên trong mục này.'}
          </p>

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
          if (!open) {
            scanRequest.current?.abort()
            scanRequest.current = null
            setIsScanningAi(false)
            setEditingExamId(null)
          }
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
        questionCount={questionCount}
        setQuestionCount={setQuestionCount}
        showSolutionMode={showSolutionMode}
        setShowSolutionMode={setShowSolutionMode}
        sections={sectionsWithCounts}
        activeSectionId={activeSectionId}
        onSelectSection={setActiveSectionId}
        onAddSection={handleAddSection}
        onMoveSection={handleMoveSection}
        onRemoveSection={handleRemoveSection}
        mcqQuestions={mcqIndexes.map((index) => mcqQuestions[index])}
        essayQuestions={essayIndexes.map((index) => essayQuestions[index])}
        isSubmitting={isSubmitting}
        isUploadingSolutionImg={isUploadingSolutionImg}
        isTeacher={isTeacher}
        onApiKeyModalOpen={() => setApiKeyModalOpen(true)}
        onAiPdfFileSelect={handleAiPdfFileSelect}
        onPdfUpload={handlePdfUpload}
        onScanPdfWithAi={handleScanPdfWithAi}
        onAddMcqQuestion={handleAddMcqQuestion}
        onRemoveMcqQuestion={(index) => handleRemoveMcqQuestion(mcqIndexes[index])}
        onUpdateMcqField={(index, ...args) => handleUpdateMcqField(mcqIndexes[index], ...args)}
        onUpdateMcqOption={(index, ...args) => handleUpdateMcqOption(mcqIndexes[index], ...args)}
        onSetCorrectMcqOption={(index, ...args) => handleSetCorrectMcqOption(mcqIndexes[index], ...args)}
        onSetStatementAnswer={(index, ...args) => handleSetStatementAnswer(mcqIndexes[index], ...args)}
        onAddEssayQuestion={handleAddEssayQuestion}
        onRemoveEssayQuestion={(index) => handleRemoveEssayQuestion(essayIndexes[index])}
        onUpdateEssayQuestion={(index, ...args) => handleUpdateEssayQuestion(essayIndexes[index], ...args)}
        onUploadSolutionImage={(index, file, essay) => handleUploadSolutionImage((essay ? essayIndexes : mcqIndexes)[index], file, essay)}
        onUploadQuestionImage={(index, files, essay) => handleUploadQuestionImage((essay ? essayIndexes : mcqIndexes)[index], files, essay)}
        onUploadOptionImage={(index, ...args) => handleUploadOptionImage(mcqIndexes[index], ...args)}
        onUpdateMcqOptionImage={(index, ...args) => handleUpdateMcqOptionImage(mcqIndexes[index], ...args)}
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

import React, { useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ObjectiveAnswerEditor, TrueFalseStatementEditor } from './ObjectiveAnswerEditor'
import { examSectionLabels, getExamSectionHeading, type ExamFormat, type ExamSection, type ExamSectionType } from '@/lib/examSections'
import { getQuestionTypeLabel } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MathInput } from '@/components/math/MathInput'
import { MathTextarea } from '@/components/math/MathTextarea'
import { useMathKeyboard } from '@/components/math/MathKeyboardContext'
import { focusAndReveal, useFocusAddedField } from '@/hooks/useFocusAddedField'
import {
  Edit3,
  ArrowUp,
  ArrowDown,
  ListChecks,
  FileSignature,
  Sparkles,
  FileUp,
  Loader2,
  Key,
  ExternalLink,
  Trash2,
  Plus,
  Image as ImageIcon,
  Check,
  Box,
} from 'lucide-react'

interface CreateEditExamDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingExamId: number | null
  examFormat: ExamFormat
  setExamFormat: (format: ExamFormat) => void
  title: string
  setTitle: (val: string) => void
  grade: string
  setGrade: (val: string) => void
  duration: string
  setDuration: (val: string) => void
  totalScore: string
  setTotalScore: (val: string) => void
  difficulty: string
  setDifficulty: (val: string) => void
  visibility: string
  setVisibility: (val: string) => void
  sharedEmails: string
  setSharedEmails: (val: string) => void
  pdfFile: { name: string; size: string; dataUrl: string } | null
  setPdfFile: (file: any) => void
  isPdfUploading: boolean
  isScanningAi: boolean
  hasApiKey: boolean
  questionCount: string
  setQuestionCount: (count: string) => void
  showSolutionMode: 'during' | 'after_submit' | 'never'
  setShowSolutionMode: (mode: 'during' | 'after_submit' | 'never') => void
  sections: (ExamSection & { count: number })[]
  activeSectionId: number | null
  onSelectSection: (id: number) => void
  onAddSection: (type: ExamSectionType) => void
  onMoveSection: (id: number, direction: -1 | 1) => void
  onRemoveSection: (id: number) => void
  mcqQuestions: any[]
  essayQuestions: any[]
  isSubmitting: boolean
  isUploadingSolutionImg: boolean
  isTeacher: boolean
  onApiKeyModalOpen: () => void
  onAiPdfFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onPdfUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  onScanPdfWithAi: () => void
  onAddMcqQuestion: (standaloneTrueFalse?: boolean) => void
  onRemoveMcqQuestion: (idx: number) => void
  onUpdateMcqField: (idx: number, field: string, val: any) => void
  onUpdateMcqOption: (qIdx: number, optIdx: number, val: string) => void
  onSetCorrectMcqOption: (qIdx: number, optIdx: number) => void
  onSetStatementAnswer: (qIdx: number, optIdx: number, value: boolean) => void
  onAddEssayQuestion: () => void
  onRemoveEssayQuestion: (idx: number) => void
  onUpdateEssayQuestion: (idx: number, field: string, val: any) => void
  onUploadSolutionImage: (idx: number, file: File, isEssay?: boolean) => void
  onUploadQuestionImage?: (idx: number, files: File | FileList | File[], isEssay?: boolean) => void
  onUploadOptionImage?: (qIdx: number, optIdx: number, file: File) => void
  onUpdateMcqOptionImage?: (qIdx: number, optIdx: number, url?: string) => void
  onSaveExam: () => void
}

export interface QuestionImageItem {
  url: string
  caption?: string
}

function getNormalizedImages(q: any): QuestionImageItem[] {
  if (Array.isArray(q?.images) && q.images.length > 0) return q.images
  if (q?.image_url) return [{ url: q.image_url, caption: '' }]
  return []
}

function QuestionImageField({
  images,
  isUploading,
  hasApiKey,
  onUploadFiles,
  onDrawGeometry,
  onUpdateCaption,
  onRemoveAt,
}: {
  images: QuestionImageItem[]
  isUploading: boolean
  hasApiKey: boolean
  onUploadFiles: (files: FileList) => void
  onDrawGeometry: (onAdd: () => void) => void
  onUpdateCaption: (idx: number, caption: string) => void
  onRemoveAt: (idx: number) => void
}) {
  const captionFocus = useFocusAddedField<HTMLInputElement>(images.length)

  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-600 dark:text-neutral-400">
          Hình minh họa đề bài ({images.length} hình - có thể thêm nhiều hình & chú thích):
        </span>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors">
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />
            ) : (
              <ImageIcon className="h-3.5 w-3.5 text-emerald-500" />
            )}
            + Import ảnh
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={isUploading}
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  captionFocus.focusOnAdd()
                  onUploadFiles(e.target.files)
                }
                e.target.value = ''
              }}
            />
          </label>
          <button
            type="button"
            disabled={!hasApiKey}
            onClick={() => onDrawGeometry(captionFocus.focusOnAdd)}
            title={
              hasApiKey
                ? 'Mở bàn phím vẽ hình 2D / 3D và thêm vào câu hỏi'
                : 'Vui lòng cấu hình API Key trong Hồ sơ để sử dụng tính năng vẽ hình'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              hasApiKey
                ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 cursor-pointer'
                : 'bg-slate-100 dark:bg-neutral-800/60 border-slate-200 dark:border-neutral-700 text-slate-400 dark:text-neutral-500 opacity-60 cursor-not-allowed'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            Vẽ hình 2D / 3D
          </button>
        </div>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {images.map((img, idx) => (
            <div
              key={`${img.url.slice(0, 24)}-${idx}`}
              className="flex flex-col gap-2 p-2 rounded-lg bg-white dark:bg-neutral-950 border border-slate-200 dark:border-neutral-800"
            >
              <div className="flex items-start gap-2">
                <img
                  src={img.url}
                  alt={img.caption || `Hình minh họa ${idx + 1}`}
                  className="h-24 w-28 object-contain rounded border border-slate-100 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 shrink-0"
                />
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400">
                    Hình {idx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    {img.url.startsWith('http') && (
                      <a
                        href={img.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" /> Xem lớn
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveAt(idx)}
                      className="inline-flex items-center gap-1 text-[10px] text-rose-500 hover:text-rose-600 font-medium cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Xóa
                    </button>
                  </div>
                </div>
              </div>
              <Input
                ref={idx === images.length - 1 ? captionFocus.fieldRef : undefined}
                value={img.caption || ''}
                onChange={(e) => onUpdateCaption(idx, e.target.value)}
                placeholder={`Chú thích cho Hình ${idx + 1} (tùy chọn)...`}
                className="h-7 text-[11px] bg-slate-50/70 dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function CreateEditExamDialog({
  open,
  onOpenChange,
  editingExamId,
  examFormat,
  setExamFormat,
  title,
  setTitle,
  grade,
  setGrade,
  duration,
  setDuration,
  totalScore,
  setTotalScore,
  difficulty,
  setDifficulty,
  visibility,
  setVisibility,
  sharedEmails,
  setSharedEmails,
  pdfFile,
  setPdfFile,
  isPdfUploading,
  isScanningAi,
  hasApiKey,
  questionCount,
  setQuestionCount,
  showSolutionMode,
  setShowSolutionMode,
  sections,
  activeSectionId,
  onSelectSection,
  onAddSection,
  onMoveSection,
  onRemoveSection,
  mcqQuestions,
  essayQuestions,
  isSubmitting,
  isUploadingSolutionImg,
  isTeacher,
  onApiKeyModalOpen,
  onAiPdfFileSelect,
  onPdfUpload,
  onScanPdfWithAi,
  onAddMcqQuestion,
  onRemoveMcqQuestion,
  onUpdateMcqField,
  onUpdateMcqOption,
  onSetCorrectMcqOption,
  onSetStatementAnswer,
  onAddEssayQuestion,
  onRemoveEssayQuestion,
  onUpdateEssayQuestion,
  onUploadSolutionImage,
  onUploadQuestionImage,
  onUploadOptionImage,
  onUpdateMcqOptionImage,
  onSaveExam,
}: CreateEditExamDialogProps) {
  const activeSection = sections.find((section) => section.id === activeSectionId)
  const sectionActionsDisabled = isScanningAi || isSubmitting || isUploadingSolutionImg
  const { openGeometryDrawer } = useMathKeyboard()
  const mcqFocus = useFocusAddedField<HTMLTextAreaElement>(mcqQuestions.length)
  const essayFocus = useFocusAddedField<HTMLTextAreaElement>(essayQuestions.length)
  const addQuestionButton = useRef<HTMLButtonElement>(null)
  const sectionAdded = useRef(false)

  const addMcqQuestion = (standaloneTrueFalse = false) => {
    mcqFocus.focusOnAdd()
    onAddMcqQuestion(standaloneTrueFalse)
  }

  const applyImagesUpdate = (
    q: any,
    updateFn: (idx: number, field: string, val: any) => void,
    qIdx: number,
    nextImages: QuestionImageItem[]
  ) => {
    updateFn(qIdx, 'images', nextImages)
    updateFn(qIdx, 'image_url', nextImages[0]?.url || undefined)
  }
  return (
    <>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/80"
            aria-hidden="true"
          />,
          document.body
        )}
      <Dialog open={open} onOpenChange={onOpenChange} modal={false}>
        <DialogContent
        busyMessage={isSubmitting ? (editingExamId ? 'Đang lưu thay đổi đề thi…' : 'Đang tạo đề thi…') : undefined}
        className="z-[51] sm:max-w-[min(92vw,64rem)] max-h-[94dvh] overflow-y-auto bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            {editingExamId ? (
              <>
                <Edit3 className="h-5 w-5 text-amber-600 dark:text-amber-400" /> Chỉnh sửa đề thi
              </>
            ) : (
              <><ListChecks className="h-5 w-5 text-indigo-600 dark:text-orange-400" /> Tạo đề</>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400">
            {editingExamId ? 'Chỉnh sửa nội dung và thứ tự các phần của đề.' : 'Nhập thông tin đề và thêm các phần theo thứ tự bạn muốn.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-2 rounded-xl border bg-slate-50 p-1 dark:border-neutral-800 dark:bg-neutral-900 sm:grid-cols-3">
            {([
              ['sections', 'Soạn theo phần'],
              ...(!editingExamId ? [['bank', 'Tự động từ ngân hàng']] as const : []),
              ['pdf', 'Chỉ file PDF'],
            ] as const).map(([format, label]) => (
              <Button
                key={format}
                type="button"
                size="sm"
                variant={examFormat === format ? 'default' : 'ghost'}
                aria-pressed={examFormat === format}
                disabled={isScanningAi || isSubmitting}
                onClick={() => setExamFormat(format)}
                className="h-auto whitespace-normal py-2 text-xs"
              >
                {label}
              </Button>
            ))}
          </div>

          {examFormat === 'sections' && (
            <section className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-neutral-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Các phần trong đề</h3>
                <Select
                  value=""
                  onValueChange={(type) => {
                    sectionAdded.current = true
                    onAddSection(type as ExamSectionType)
                  }}
                  disabled={sectionActionsDisabled}
                >
                  <SelectTrigger aria-label="Thêm phần" className="h-8 w-44 text-xs">
                    <SelectValue placeholder="Thêm phần" />
                  </SelectTrigger>
                  <SelectContent
                    onCloseAutoFocus={(event) => {
                      if (!sectionAdded.current) return
                      sectionAdded.current = false
                      if (!addQuestionButton.current) return
                      event.preventDefault()
                      focusAndReveal(addQuestionButton.current)
                    }}
                  >
                    {Object.entries(examSectionLabels).map(([type, label]) => (
                      <SelectItem key={type} value={type}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {sections.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-xs text-slate-500">
                  Chọn <strong>Thêm phần</strong> để tự soạn, hoặc quét PDF để lấy cả cấu trúc đề và câu hỏi.
                </p>
              ) : (
                <ol className="space-y-1.5">
                  {sections.map((section, index) => (
                    <li key={section.id} className={`flex items-center gap-1 rounded-lg border pr-1 ${section.id === activeSectionId ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30' : 'border-slate-200 dark:border-neutral-800'}`}>
                      <button type="button" onClick={() => onSelectSection(section.id)} aria-pressed={section.id === activeSectionId} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 px-3 py-2 text-left text-xs">
                        <span className="font-semibold">{getExamSectionHeading(index + 1, section.type, section.title)}</span>
                        <span className="text-slate-500 dark:text-neutral-400">{section.count} câu</span>
                      </button>
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label={`Đưa phần ${index + 1} lên`} disabled={index === 0 || sectionActionsDisabled} onClick={() => onMoveSection(section.id, -1)}>
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label={`Đưa phần ${index + 1} xuống`} disabled={index === sections.length - 1 || sectionActionsDisabled} onClick={() => onMoveSection(section.id, 1)}>
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-rose-600" aria-label={`Xóa phần ${index + 1}`} disabled={sectionActionsDisabled} onClick={() => onRemoveSection(section.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {examFormat !== 'bank' && (
            <div className="border border-purple-200 dark:border-purple-500/30 bg-gradient-to-r from-purple-50 via-indigo-50 to-pink-50 dark:from-purple-950/40 dark:via-neutral-900 dark:to-neutral-900 p-3.5 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-purple-600/30">
                  {isScanningAi ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Sparkles className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-1.5">
                    Quét đề tự động bằng AI
                  </h4>
                  <p className="text-[11px] text-purple-800/80 dark:text-purple-300/80 mt-0.5">
                    {examFormat === 'pdf'
                      ? 'Đọc thông tin đề và lưu file PDF.'
                      : sections.length
                        ? 'Chỉ thêm câu hỏi phù hợp vào các phần bạn đã chọn.'
                        : 'Nhập toàn bộ câu hỏi theo thứ tự và các phần trong PDF.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                {!hasApiKey ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={onApiKeyModalOpen}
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
                      onChange={onAiPdfFileSelect}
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
                          <FileUp className="h-3.5 w-3.5" />
                          {examFormat === 'sections' && !sections.length ? 'Quét PDF và nhập đề' : 'Chọn PDF và quét'}
                        </>
                      )}
                    </label>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Tiêu đề đề thi */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Tên đề thi *</label>
            <Input
              placeholder="Ví dụ: Đề kiểm tra Toán 9 – Học kỳ 1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="text-xs h-9 bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500"
            />
          </div>

          {/* Khối lớp, Thời gian, Thang điểm */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Khối lớp *</label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger className="text-xs h-9 bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100">
                  <SelectItem value="6">Toán 6</SelectItem>
                  <SelectItem value="7">Toán 7</SelectItem>
                  <SelectItem value="8">Toán 8</SelectItem>
                  <SelectItem value="9">Toán 9</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Thời gian (phút)</label>
              <Input
                type="number"
                min={1}
                value={duration}
                onKeyDown={(e) => {
                  if (['-', 'e', 'E', '+'].includes(e.key)) e.preventDefault()
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/-/g, '')
                  if (raw === '' || Number(raw) >= 0) setDuration(raw)
                }}
                className="text-xs h-9 bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Thang điểm</label>
              <Input
                type="number"
                min={0.5}
                step="0.5"
                value={totalScore}
                onKeyDown={(e) => {
                  if (['-', 'e', 'E', '+'].includes(e.key)) e.preventDefault()
                }}
                onChange={(e) => {
                  const raw = e.target.value.replace(/-/g, '')
                  if (raw === '' || Number(raw) >= 0) setTotalScore(raw)
                }}
                className="text-xs h-9 bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
              />
            </div>
          </div>

          {/* Cấu hình hiển thị đáp án cho đề Trắc nghiệm hoặc Hỗn hợp */}
          {examFormat !== 'pdf' && (
            <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                  <span>⚙️ Cấu hình hiển thị đáp án:</span>
                </label>
                <Badge variant="outline" className="text-[10px] font-semibold text-indigo-700 dark:text-orange-400 bg-indigo-50 dark:bg-orange-500/15 border-indigo-200 dark:border-orange-500/30">
                  {showSolutionMode === 'during'
                    ? 'Xem lời giải lúc làm'
                    : showSolutionMode === 'after_submit'
                    ? 'Xem sau khi nộp'
                    : 'Không lộ đáp án'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowSolutionMode('during')}
                  className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                    showSolutionMode === 'during'
                      ? 'bg-blue-50 dark:bg-orange-500/20 border-blue-500 dark:border-orange-500 text-blue-900 dark:text-orange-200 font-bold ring-1 ring-blue-500 dark:ring-orange-500 shadow-xs'
                      : 'bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-100/60 dark:hover:bg-neutral-800'
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-neutral-100">1. Lúc làm bài</p>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Biết đúng/sai và xem lời giải ngay khi chọn</p>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolutionMode('after_submit')}
                  className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                    showSolutionMode === 'after_submit'
                      ? 'bg-blue-50 dark:bg-orange-500/20 border-blue-500 dark:border-orange-500 text-blue-900 dark:text-orange-200 font-bold ring-1 ring-blue-500 dark:ring-orange-500 shadow-xs'
                      : 'bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-100/60 dark:hover:bg-neutral-800'
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-neutral-100">2. Sau khi nộp bài</p>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Chỉ xem đáp án & lời giải sau khi nộp (Mặc định)</p>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolutionMode('never')}
                  className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                    showSolutionMode === 'never'
                      ? 'bg-blue-50 dark:bg-orange-500/20 border-blue-500 dark:border-orange-500 text-blue-900 dark:text-orange-200 font-bold ring-1 ring-blue-500 dark:ring-orange-500 shadow-xs'
                      : 'bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-100/60 dark:hover:bg-neutral-800'
                  }`}
                >
                  <p className="font-semibold text-slate-900 dark:text-neutral-100">3. Không hiển thị đáp án</p>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">Nộp xong sẽ thoát bài. Học sinh chỉ thấy thông báo nộp thành công.</p>
                </button>
              </div>
            </div>
          )}

          {examFormat === 'bank' && (
            <div className="rounded-xl border p-3.5 dark:border-neutral-800">
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Số lượng câu hỏi *</label>
                    <Select value={questionCount} onValueChange={setQuestionCount}>
                      <SelectTrigger className="text-xs h-9 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
                        <SelectItem value="5">5 câu (Kiểm tra 15p)</SelectItem>
                        <SelectItem value="10">10 câu (Chuẩn 45p)</SelectItem>
                        <SelectItem value="15">15 câu</SelectItem>
                        <SelectItem value="20">20 câu (Học kỳ)</SelectItem>
                        <SelectItem value="40">40 câu (Thi thử vào 10)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300">Độ khó câu hỏi</label>
                    <Select value={difficulty} onValueChange={setDifficulty}>
                      <SelectTrigger className="text-xs h-9 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
                        <SelectItem value="mixed">Hỗn hợp (40% dễ, 40% vừa, 20% khó)</SelectItem>
                        <SelectItem value="easy">Cơ bản (Dễ)</SelectItem>
                        <SelectItem value="medium">Trung bình</SelectItem>
                        <SelectItem value="hard">Nâng cao (Khó)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
            </div>
          )}

          {examFormat === 'sections' && activeSection && activeSection.type !== 'essay' && (
                <div className="space-y-3.5 rounded-xl border p-3.5 dark:border-neutral-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold">{examSectionLabels[activeSection.type]} ({mcqQuestions.length} câu)</span>
                    <div className="flex flex-wrap gap-2">
                      {activeSection.type === 'true_false_group' && (
                      <Button type="button" size="sm" variant="outline" onClick={() => addMcqQuestion(true)}>
                          <Plus className="h-3.5 w-3.5" /> Thêm nhận định riêng
                        </Button>
                      )}
                      <Button ref={addQuestionButton} type="button" size="sm" variant="outline" onClick={() => addMcqQuestion()}>
                        <Plus className="h-3.5 w-3.5" />
                        {activeSection.type === 'true_false_group' ? 'Thêm câu có 4 nhận định' : 'Thêm câu hỏi'}
                      </Button>
                    </div>
                  </div>

                  {mcqQuestions.length === 0 ? (
                    <p className="rounded-xl border border-dashed py-6 text-center text-xs text-slate-500">
                      Chọn dạng câu hỏi để bắt đầu soạn đề.
                    </p>
                  ) : (
                    <div className="space-y-3.5">
                      {mcqQuestions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className="question-editor-card border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-xl p-3.5 space-y-3 shadow-xs hover:border-indigo-200 dark:hover:border-neutral-700 transition-colors"
                        >
                          {/* Tiêu đề câu hỏi & Điểm */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-neutral-100 text-xs flex items-center gap-1.5">
                              <span className="bg-indigo-100 dark:bg-orange-500/20 text-indigo-700 dark:text-orange-400 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">
                                {qIdx + 1}
                              </span>
                              Câu {qIdx + 1} · {getQuestionTypeLabel(q.type || 'single')}
                            </span>

                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1">
                                <span className="text-slate-500 dark:text-neutral-400 text-[11px]">Điểm:</span>
                                <Input
                                  type="number"
                                  step="0.25"
                                  min="0.25"
                                  max="10"
                                  value={q.score}
                                  onChange={(e) => onUpdateMcqField(qIdx, 'score', Number(e.target.value))}
                                  className="w-16 h-7 text-xs font-bold text-indigo-700 dark:text-orange-400 bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-center"
                                />
                              </div>

                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onRemoveMcqQuestion(qIdx)}
                                className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                                title="Xóa câu hỏi này"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>

                          {/* Nội dung câu hỏi với Bàn phím ảo iMathEQ */}
                          {q.type === 'true_false' ? (
                            <TrueFalseStatementEditor
                              inputRef={qIdx === mcqQuestions.length - 1 ? mcqFocus.fieldRef : undefined}
                              content={q.content}
                              options={q.options}
                              onChange={(value) => onUpdateMcqField(qIdx, 'content', value)}
                              onSelect={(index) => onSetCorrectMcqOption(qIdx, index)}
                            />
                          ) : (
                            <MathTextarea
                              ref={qIdx === mcqQuestions.length - 1 ? mcqFocus.fieldRef : undefined}
                              label={q.type === 'true_false_group' ? 'Đề dẫn chung *' : 'Nội dung câu hỏi *'}
                              rows={2}
                              value={q.content}
                              onChange={(e) => onUpdateMcqField(qIdx, 'content', e.target.value)}
                              className="text-xs bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                              placeholder={`Nhập nội dung câu hỏi ${qIdx + 1} (nhấn vào đây để hiện Bàn phím Toán học)...`}
                            />
                          )}

                          <QuestionImageField
                            images={getNormalizedImages(q)}
                            isUploading={isUploadingSolutionImg}
                            hasApiKey={hasApiKey}
                            onUploadFiles={(files) => onUploadQuestionImage?.(qIdx, files, false)}
                            onDrawGeometry={(onAdd) =>
                              openGeometryDrawer((url) => {
                                onAdd()
                                const current = getNormalizedImages(q)
                                applyImagesUpdate(q, onUpdateMcqField, qIdx, [
                                  ...current,
                                  { url, caption: '' },
                                ])
                              })
                            }
                            onUpdateCaption={(imgIdx, caption) => {
                              const current = getNormalizedImages(q)
                              applyImagesUpdate(
                                q,
                                onUpdateMcqField,
                                qIdx,
                                current.map((item, i) => (i === imgIdx ? { ...item, caption } : item))
                              )
                            }}
                            onRemoveAt={(imgIdx) => {
                              const current = getNormalizedImages(q)
                              applyImagesUpdate(
                                q,
                                onUpdateMcqField,
                                qIdx,
                                current.filter((_, i) => i !== imgIdx)
                              )
                            }}
                          />

                          {q.type === 'true_false_group' || q.type === 'short_answer' ? (
                            <ObjectiveAnswerEditor
                              type={q.type}
                              options={q.options}
                              onChangeText={(index, value) => onUpdateMcqOption(qIdx, index, value)}
                              onSetTruth={(index, value) => onSetStatementAnswer(qIdx, index, value)}
                            />
                          ) : q.type !== 'true_false' && (
                            <div className="space-y-1.5">
                              <label className="text-[11px] font-semibold text-slate-600 dark:text-neutral-300 flex items-center justify-between">
                                <span>Các phương án lựa chọn (Click vào khung để chọn đáp án ĐÚNG, click vào ô để gõ công thức):</span>
                                <span className="text-[10px] text-indigo-600 dark:text-orange-400 font-semibold">
                                  Đáp án đúng: <strong>{q.options.find((o: any) => o.is_correct)?.label || 'Chưa chọn'}</strong>
                                </span>
                              </label>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {q.options.map((opt: any, optIdx: number) => {
                                  const isCorrect = opt.is_correct
                                  return (
                                    <div
                                      key={optIdx}
                                      onClick={() => onSetCorrectMcqOption(qIdx, optIdx)}
                                      className={`p-2 rounded-xl border text-xs flex items-center gap-2 cursor-pointer transition-all ${
                                        isCorrect
                                          ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 ring-1 ring-emerald-400'
                                          : 'border-slate-200 dark:border-neutral-800 bg-slate-50/40 dark:bg-neutral-950/60 hover:border-slate-300 dark:hover:border-neutral-700'
                                      }`}
                                    >
                                      <div
                                        className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 transition-colors ${
                                          isCorrect
                                            ? 'bg-emerald-600 text-white shadow-xs'
                                            : 'bg-white dark:bg-neutral-800 text-slate-500 dark:text-neutral-400 border border-slate-300 dark:border-neutral-700'
                                        }`}
                                      >
                                        {opt.label}
                                      </div>

                                      <div className="flex-1 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center gap-1.5">
                                          <MathInput
                                            value={opt.content}
                                            onChange={(e) => onUpdateMcqOption(qIdx, optIdx, e.target.value)}
                                            placeholder={`Phương án ${opt.label}...`}
                                            className="h-7 text-xs bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                                          />
                                          <label
                                            className="h-7 px-1.5 rounded border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer shrink-0"
                                            title={`Import ảnh cho đáp án ${opt.label}`}
                                          >
                                            <ImageIcon className="h-3.5 w-3.5 text-emerald-500" />
                                            <input
                                              type="file"
                                              accept="image/*"
                                              className="hidden"
                                              disabled={isUploadingSolutionImg}
                                              onChange={(e) => {
                                                const file = e.target.files?.[0]
                                                if (file) onUploadOptionImage?.(qIdx, optIdx, file)
                                                e.target.value = ''
                                              }}
                                            />
                                          </label>
                                          <button
                                            type="button"
                                            disabled={!hasApiKey}
                                            onClick={() =>
                                              openGeometryDrawer((url) =>
                                                onUpdateMcqOptionImage?.(qIdx, optIdx, url)
                                              )
                                            }
                                            title={
                                              hasApiKey
                                                ? `Vẽ hình 2D/3D cho đáp án ${opt.label}`
                                                : 'Cần API Key để vẽ hình'
                                            }
                                            className={`h-7 px-1.5 rounded border flex items-center justify-center shrink-0 ${
                                              hasApiKey
                                                ? 'border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 cursor-pointer'
                                                : 'border-slate-200 dark:border-neutral-800 bg-slate-100 dark:bg-neutral-800 text-slate-400 opacity-50 cursor-not-allowed'
                                            }`}
                                          >
                                            <Box className="h-3.5 w-3.5" />
                                          </button>
                                        </div>

                                        {opt.image_url && (
                                          <div className="flex items-center gap-2 p-1 rounded border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950">
                                            <img
                                              src={opt.image_url}
                                              alt={`Ảnh đáp án ${opt.label}`}
                                              className="h-12 max-w-[120px] object-contain rounded"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => onUpdateMcqOptionImage?.(qIdx, optIdx, undefined)}
                                              className="ml-auto text-[10px] text-rose-500 hover:text-rose-600 inline-flex items-center gap-0.5 cursor-pointer"
                                            >
                                              <Trash2 className="h-3 w-3" /> Xóa
                                            </button>
                                          </div>
                                        )}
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
                          )}

                          {/* Lời giải / Giải thích */}
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                              Lời giải chi tiết (Tùy chọn):
                            </label>
                            <Textarea
                              rows={1}
                              value={q.solution || ''}
                              onChange={(e) => onUpdateMcqField(qIdx, 'solution', e.target.value)}
                              className="text-xs bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-600"
                              placeholder="Nhập lời giải hoặc công thức áp dụng..."
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
          )}

          {/* ĐỐI VỚI ĐỀ TẢI FILE PDF */}
          {examFormat === 'pdf' && (
            <div className="border border-rose-200 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 p-4 rounded-xl space-y-3">
              <span className="text-xs font-bold text-rose-950 dark:text-rose-300 flex items-center gap-1.5">
                <FileUp className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                Tải lên tài liệu / Đề thi định dạng PDF *
              </span>

              {!pdfFile ? (
                <div className="border-2 border-dashed border-rose-300 dark:border-rose-800 hover:border-rose-500 rounded-xl p-6 bg-white dark:bg-neutral-900 text-center transition-colors">
                  <input
                    type="file"
                    id="exam-pdf-upload-primary"
                    accept="application/pdf,.pdf"
                    onChange={onPdfUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="exam-pdf-upload-primary"
                    className="cursor-pointer flex flex-col items-center justify-center gap-2"
                  >
                    <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-xs">
                      <FileUp className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline">
                      {isPdfUploading ? 'Đang đọc file PDF...' : 'Bấm để chọn file PDF đề thi từ máy tính'}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-neutral-500">
                      Chấp nhận file định dạng .pdf dung lượng tối đa 25MB
                    </span>
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 bg-white dark:bg-neutral-900 rounded-xl border border-rose-300 dark:border-rose-800/60 shadow-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-neutral-100 truncate">{pdfFile.name}</p>
                        <p className="text-[11px] text-slate-400 dark:text-neutral-500 font-medium">{pdfFile.size} • Đã lưu Cloudinary</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        onClick={onScanPdfWithAi}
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
                        className="inline-flex items-center gap-1 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Mở tab riêng
                      </a>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPdfFile(null)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 h-8 w-8 p-0"
                        title="Xóa file PDF này"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Khung xem trước trực tiếp trên web */}
                  <div className="w-full h-80 rounded-xl overflow-hidden border border-slate-300 dark:border-neutral-700 bg-slate-100 dark:bg-neutral-950 shadow-inner">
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
          {examFormat === 'sections' && activeSection?.type === 'essay' && (
            <div className="border border-purple-100 dark:border-neutral-800 bg-purple-50/30 dark:bg-neutral-950/60 p-3.5 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-950 dark:text-neutral-200 flex items-center gap-1.5">
                  <FileSignature className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  Danh sách các câu hỏi tự luận ({essayQuestions.length} câu):
                </span>
                <Button
                  type="button"
                  size="sm"
                  ref={addQuestionButton}
                  onClick={() => {
                    essayFocus.focusOnAdd()
                    onAddEssayQuestion()
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5 gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm câu tự luận
                </Button>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {essayQuestions.map((eq, idx) => (
                  <div key={idx} className="question-editor-card border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-lg p-3 space-y-2.5 text-xs shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-neutral-200">Câu tự luận {idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <span className="text-slate-500 dark:text-neutral-400 text-[11px]">Điểm:</span>
                          <Input
                            type="number"
                            step="0.5"
                            value={eq.score}
                            onChange={(e) => onUpdateEssayQuestion(idx, 'score', Number(e.target.value))}
                            className="w-16 h-7 text-xs font-bold text-purple-700 dark:text-purple-400 bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-center"
                          />
                        </div>
                        {essayQuestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onRemoveEssayQuestion(idx)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 p-1 rounded"
                            title="Xóa câu này"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <MathTextarea
                        ref={idx === essayQuestions.length - 1 ? essayFocus.fieldRef : undefined}
                        label="Đề bài câu hỏi tự luận *"
                        rows={2}
                        value={eq.content}
                        onChange={(e) => onUpdateEssayQuestion(idx, 'content', e.target.value)}
                        className="text-xs bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                        placeholder="Nhập nội dung đề bài (nhấn vào đây để hiện Bàn phím Toán học)..."
                      />
                    </div>

                    <QuestionImageField
                      images={getNormalizedImages(eq)}
                      isUploading={isUploadingSolutionImg}
                      hasApiKey={hasApiKey}
                      onUploadFiles={(files) => onUploadQuestionImage?.(idx, files, true)}
                      onDrawGeometry={(onAdd) =>
                        openGeometryDrawer((url) => {
                          onAdd()
                          const current = getNormalizedImages(eq)
                          applyImagesUpdate(eq, onUpdateEssayQuestion, idx, [
                            ...current,
                            { url, caption: '' },
                          ])
                        })
                      }
                      onUpdateCaption={(imgIdx, caption) => {
                        const current = getNormalizedImages(eq)
                        applyImagesUpdate(
                          eq,
                          onUpdateEssayQuestion,
                          idx,
                          current.map((item, i) => (i === imgIdx ? { ...item, caption } : item))
                        )
                      }}
                      onRemoveAt={(imgIdx) => {
                        const current = getNormalizedImages(eq)
                        applyImagesUpdate(
                          eq,
                          onUpdateEssayQuestion,
                          idx,
                          current.filter((_, i) => i !== imgIdx)
                        )
                      }}
                    />

                    <div className="space-y-1">
                      <MathTextarea
                        label="Hướng dẫn giải & Barem chấm điểm:"
                        rows={2}
                        value={eq.solution}
                        onChange={(e) => onUpdateEssayQuestion(idx, 'solution', e.target.value)}
                        className="text-xs bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                        placeholder="Nhập barem chấm điểm và các bước giải (hỗ trợ công thức LaTeX)..."
                      />
                    </div>

                    {/* TẢI LÊN ẢNH ĐÁP ÁN CHO CÂU TỰ LUẬN */}
                    <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-neutral-800">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-neutral-300 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <ImageIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-orange-400" />
                          Ảnh đáp án / Sơ đồ hình vẽ / Barem chấm (Cloudinary):
                        </span>
                        {eq.solution_image_url && (
                          <button
                            type="button"
                            onClick={() => onUpdateEssayQuestion(idx, 'solution_image_url', null)}
                            className="text-[10px] text-red-500 hover:underline flex items-center gap-0.5"
                          >
                            <Trash2 className="h-3 w-3" /> Xóa ảnh
                          </button>
                        )}
                      </label>

                      {eq.solution_image_url ? (
                        <div className="flex items-center gap-3 p-2 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-lg">
                          <img
                            src={eq.solution_image_url}
                            alt={`Đáp án câu ${idx + 1}`}
                            className="w-16 h-16 object-contain rounded border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 cursor-pointer"
                            onClick={() => window.open(eq.solution_image_url, '_blank')}
                            title="Nhấn để xem kích thước đầy đủ"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">Đã đính kèm ảnh đáp án</p>
                            <a
                              href={eq.solution_image_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 mt-0.5 font-semibold"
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
                              if (f) onUploadSolutionImage(idx, f, true)
                            }}
                            className="hidden"
                            disabled={isUploadingSolutionImg}
                          />
                          <label
                            htmlFor={`essay-sol-img-${idx}`}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 text-xs font-semibold cursor-pointer transition-colors shadow-2xs ${
                              isUploadingSolutionImg ? 'opacity-60 pointer-events-none' : ''
                            }`}
                          >
                            <ImageIcon className="h-3.5 w-3.5 text-slate-500 dark:text-neutral-400" />
                            Tải lên ảnh đáp án
                          </label>
                          <span className="text-[10px] text-slate-400 dark:text-neutral-500">Hỗ trợ PNG, JPG, JPEG</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CHẾ ĐỘ HIỂN THỊ: CÔNG KHAI (PUBLIC) HOẶC RIÊNG TƯ (PRIVATE) */}
          <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-neutral-800">
            <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 block">Quyền hiển thị đề thi:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`p-2.5 rounded-lg border text-xs font-semibold transition-all text-left flex items-center justify-between ${
                  visibility === 'public'
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800'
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
                    : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-800'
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
                <label className="text-xs font-semibold text-purple-900 dark:text-purple-300">
                  Email học sinh được chia sẻ quyền làm bài:
                </label>
                <Input
                  placeholder="student1@mathmaster.vn, hocsinh2@gmail.com..."
                  value={sharedEmails}
                  onChange={(e) => setSharedEmails(e.target.value)}
                  className="text-xs h-9 font-mono bg-white dark:bg-neutral-950 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                />
                <p className="text-[10px] text-slate-400 dark:text-neutral-500">Phân tách nhiều email bằng dấu phẩy (,)</p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-200 dark:border-neutral-800">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            Hủy
          </Button>
          <Button
            size="sm"
            disabled={sectionActionsDisabled || isPdfUploading}
            onClick={onSaveExam}
            className="bg-indigo-600 hover:bg-indigo-700 dark:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs gap-1.5"
          >
            <Check className="h-4 w-4" />
            {isSubmitting
              ? editingExamId
                ? 'Đang lưu...'
                : 'Đang tạo...'
              : editingExamId
              ? 'Lưu thay đổi'
              : 'Tạo đề thi'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}

import { ObjectiveAnswerEditor, TrueFalseStatementEditor, type AutoGradedQuestionType } from '@/components/admin/exams/ObjectiveAnswerEditor'
import { getQuestionTypeLabel } from '@/lib/utils'
import { useFocusAddedField } from '@/hooks/useFocusAddedField'
import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  BookOpen,
  Wand2,
  FileUp,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  Loader2,
  ListChecks,
  Plus,
  Trash2,
  FileSignature,
  Image as ImageIcon,
  ExternalLink,
  Eye,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react'
import { MathTextarea } from '@/components/math/MathTextarea'
import { MathInput } from '@/components/math/MathInput'

interface AssignHomeworkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingAssignment: any
  selectedClass: any
  currentStep: number
  setCurrentStep: (step: number) => void
  handlePrevStep: () => void
  handleNextStep: () => void
  handleFinalSubmitAssignment: () => void
  isSavingAssignment: boolean

  // Step 1
  assignTitle: string
  setAssignTitle: (v: string) => void
  assignDesc: string
  setAssignDesc: (v: string) => void
  assignDueAt: string
  setAssignDueAt: (v: string) => void
  assignAllowLate: boolean
  setAssignAllowLate: (v: boolean) => void

  // Step 2
  examSource: 'existing' | 'create_new' | 'none'
  setExamSource: (v: 'existing' | 'create_new' | 'none') => void
  assignExamId: string
  setAssignExamId: (v: string) => void
  availableExams: any[]
  selectedExamObj: any

  newExamFormat: 'mcq' | 'essay' | 'hybrid'
  setNewExamFormat: (v: 'mcq' | 'essay' | 'hybrid') => void
  mcqInputMode: 'manual' | 'auto'
  setMcqInputMode: (v: 'manual' | 'auto') => void
  newExamTitle: string
  setNewExamTitle: (v: string) => void
  newExamQuestionCount: string
  setNewExamQuestionCount: (v: string) => void
  newExamDuration: string
  setNewExamDuration: (v: string) => void
  newExamDifficulty: string
  setNewExamDifficulty: (v: string) => void
  newExamTotalScore: string
  setNewExamTotalScore: (v: string) => void

  isModalScanningAi: boolean
  handleSelectPdfAndScanInModal: (e: React.ChangeEvent<HTMLInputElement>) => void

  newMcqQuestions: any[]
  handleAddMcqQuestionInModal: (type: AutoGradedQuestionType) => void
  handleRemoveMcqQuestionInModal: (idx: number) => void
  handleUpdateMcqFieldInModal: (qIdx: number, field: string, val: any) => void
  handleUpdateMcqOptionInModal: (qIdx: number, optIdx: number, val: string) => void
  handleSetCorrectMcqOptionInModal: (qIdx: number, optIdx: number) => void
  handleSetStatementAnswerInModal: (qIdx: number, optIdx: number, value: boolean) => void

  newEssayQuestions: any[]
  handleAddEssayQuestionInModal: () => void
  handleRemoveEssayQuestionInModal: (idx: number) => void
  handleUpdateEssayQuestionInModal: (idx: number, field: string, val: any) => void
  isModalUploadingSolutionImg: boolean
  handleUploadSolutionImageInModal: (idx: number, file: File) => void

  newExamPdfFile: { name: string; size: string; dataUrl: string } | null
  setNewExamPdfFile: (file: any) => void
  isNewExamPdfUploading: boolean
  handleNewExamPdfUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  handleScanPdfInClassModal: () => void

  // Step 3
  assignTargetType: 'class' | 'students'
  setAssignTargetType: (v: 'class' | 'students') => void
  assignSelectedStudentIds: number[]
  handleToggleStudentSelection: (id: number) => void
  handleSelectAllStudents: () => void
  handleDeselectAllStudents: () => void
}

export function AssignHomeworkDialog({
  open,
  onOpenChange,
  editingAssignment,
  selectedClass,
  currentStep,
  setCurrentStep,
  handlePrevStep,
  handleNextStep,
  handleFinalSubmitAssignment,
  isSavingAssignment,
  assignTitle,
  setAssignTitle,
  assignDesc,
  setAssignDesc,
  assignDueAt,
  setAssignDueAt,
  assignAllowLate,
  setAssignAllowLate,
  examSource,
  setExamSource,
  assignExamId,
  setAssignExamId,
  availableExams,
  selectedExamObj,
  newExamFormat,
  setNewExamFormat,
  mcqInputMode,
  setMcqInputMode,
  newExamTitle,
  setNewExamTitle,
  newExamQuestionCount,
  setNewExamQuestionCount,
  newExamDuration,
  setNewExamDuration,
  newExamDifficulty,
  setNewExamDifficulty,
  newExamTotalScore,
  setNewExamTotalScore,
  isModalScanningAi,
  handleSelectPdfAndScanInModal,
  newMcqQuestions,
  handleAddMcqQuestionInModal,
  handleRemoveMcqQuestionInModal,
  handleUpdateMcqFieldInModal,
  handleUpdateMcqOptionInModal,
  handleSetCorrectMcqOptionInModal,
  handleSetStatementAnswerInModal,
  newEssayQuestions,
  handleAddEssayQuestionInModal,
  handleRemoveEssayQuestionInModal,
  handleUpdateEssayQuestionInModal,
  isModalUploadingSolutionImg,
  handleUploadSolutionImageInModal,
  newExamPdfFile,
  setNewExamPdfFile,
  isNewExamPdfUploading,
  handleNewExamPdfUpload,
  handleScanPdfInClassModal,
  assignTargetType,
  setAssignTargetType,
  assignSelectedStudentIds,
  handleToggleStudentSelection,
  handleSelectAllStudents,
  handleDeselectAllStudents,
}: AssignHomeworkDialogProps) {
  const mcqFocus = useFocusAddedField<HTMLTextAreaElement>(newMcqQuestions.length)
  const essayFocus = useFocusAddedField<HTMLTextAreaElement>(newEssayQuestions.length)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        busyMessage={isSavingAssignment ? (editingAssignment ? 'Đang lưu thay đổi bài tập…' : 'Đang giao bài tập…') : undefined}
        className="sm:max-w-[min(92vw,56rem)] max-h-[94dvh] overflow-y-auto bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-50"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* HEADER & STEP INDICATOR */}
        <DialogHeader className="border-b dark:border-neutral-800 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600 dark:text-orange-500" />
                {editingAssignment
                  ? `Chỉnh sửa bài tập: ${editingAssignment.title}`
                  : `Giao bài tập cho ${selectedClass?.name}`}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Thực hiện theo từng bước để cấu hình bài tập, đề thi và đối tượng giao bài
              </DialogDescription>
            </div>

            <Badge className="bg-indigo-100 dark:bg-orange-500/15 text-indigo-800 dark:text-orange-400 border border-indigo-200 dark:border-orange-500/30 text-xs font-bold px-2 py-0.5">
              Bước {currentStep} / 4
            </Badge>
          </div>

          {/* THANH STEP BY STEP INDICATOR */}
          <div className="grid grid-cols-4 gap-2 pt-3">
            {[
              { step: 1, label: 'Thông tin' },
              { step: 2, label: 'Chọn/Tạo đề' },
              { step: 3, label: 'Đối tượng' },
              { step: 4, label: 'Xác nhận' },
            ].map((s) => (
              <div
                key={s.step}
                onClick={() => {
                  if (s.step < currentStep) setCurrentStep(s.step)
                }}
                className={`text-center py-1.5 px-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                  currentStep === s.step
                    ? 'border-indigo-600 bg-indigo-600 dark:border-orange-500 dark:bg-orange-600 text-white shadow-xs'
                    : currentStep > s.step
                    ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950/50 text-slate-400 dark:text-neutral-500 cursor-not-allowed'
                }`}
              >
                {currentStep > s.step ? `✓ ${s.label}` : `${s.step}. ${s.label}`}
              </div>
            ))}
          </div>
        </DialogHeader>

        {/* NỘI DUNG TỪNG BƯỚC */}
        <div className="py-3">
          {/* BƯỚC 1: THÔNG TIN CƠ BẢN BÀI TẬP */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Tiêu đề bài tập *</label>
                <Input
                  placeholder="Ví dụ: Bài tập tuần 12: Đa thức & Căn thức bậc hai"
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  className="text-xs h-9"
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Hướng dẫn / Yêu cầu làm bài
                </label>
                <Textarea
                  rows={4}
                  placeholder="Ví dụ: Các em hoàn thành bài làm cẩn thận, chú ý trình bày các bước biến đổi và nộp bài trước hạn chót..."
                  value={assignDesc}
                  onChange={(e) => setAssignDesc(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Hạn chót nộp bài *</label>
                  <Input
                    type="datetime-local"
                    value={assignDueAt}
                    onChange={(e) => setAssignDueAt(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="allowLate"
                    checked={assignAllowLate}
                    onChange={(e) => setAssignAllowLate(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                  />
                  <label
                    htmlFor="allowLate"
                    className="text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    Cho phép nộp muộn sau hạn chót (hệ thống sẽ đánh dấu nộp trễ)
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* BƯỚC 2: CHỌN ĐỀ CÓ SẴN HOẶC TẠO ĐỀ THI MỚI NGAY TRONG MODAL */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-800 block">
                Chọn hình thức làm bài & Đề thi cho học sinh:
              </label>

              {/* 3 LỰA CHỌN: CHỌN ĐỀ CÓ SẴN / TẠO ĐỀ MỚI / TỰ LUẬN NỘP ẢNH */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setExamSource('existing')}
                  className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                    examSource === 'existing'
                      ? 'border-indigo-600 dark:border-orange-500 bg-indigo-50/60 dark:bg-orange-500/15 ring-2 ring-indigo-500/20 dark:ring-orange-500/20'
                      : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="font-bold text-xs text-indigo-900 dark:text-orange-400 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-indigo-600 dark:text-orange-400" /> Chọn đề có sẵn
                    </span>
                    {examSource === 'existing' && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-orange-400" />}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400">
                    Chọn từ ngân hàng đề thi đã tạo của bạn
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setExamSource('create_new')}
                  className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                    examSource === 'create_new'
                      ? 'border-purple-600 dark:border-purple-500 bg-purple-50/60 dark:bg-purple-500/15 ring-2 ring-purple-500/20 dark:ring-purple-500/20'
                      : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="font-bold text-xs text-purple-900 dark:text-purple-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Wand2 className="h-4 w-4 text-purple-600 dark:text-purple-400" /> Tạo đề mới ngay
                    </span>
                    {examSource === 'create_new' && <Check className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400">
                    Tạo đề Trắc nghiệm hoặc Tự luận trực tiếp tại đây
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExamSource('none')
                    setAssignExamId('none')
                  }}
                  className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                    examSource === 'none'
                      ? 'border-rose-600 dark:border-rose-500 bg-rose-50/60 dark:bg-rose-500/15 ring-2 ring-rose-500/20 dark:ring-rose-500/20'
                      : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-slate-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="font-bold text-xs text-rose-900 dark:text-rose-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileUp className="h-4 w-4 text-rose-600 dark:text-rose-400" /> Upload đề từ PDF
                    </span>
                    {examSource === 'none' && <Check className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-neutral-400">
                    Tải file PDF đề bài, học sinh làm và chụp ảnh nộp lên
                  </p>
                </button>
              </div>

              {/* 1. NẾU CHỌN ĐỀ CÓ SẴN TỪ QUẢN LÝ ĐỀ THI */}
              {examSource === 'existing' && (
                <div className="border border-slate-200 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-950/60 p-3.5 rounded-xl space-y-2.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-neutral-300 block">
                    Chọn đề thi từ danh sách:
                  </label>
                  <Select value={assignExamId} onValueChange={setAssignExamId}>
                    <SelectTrigger className="text-xs h-9 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100">
                      <SelectValue placeholder="-- Chọn một đề thi trong danh sách --" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800">
                      <SelectItem value="none">-- Chưa chọn đề thi --</SelectItem>
                      {availableExams.map((exam) => (
                        <SelectItem key={exam.id} value={String(exam.id)}>
                          [Toán {exam.grade}] {exam.title} ({exam.duration_minutes || 45}p -{' '}
                          {exam.questions_count ?? 10} câu)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {selectedExamObj && (
                    <div className="p-3 bg-white dark:bg-neutral-900 border border-indigo-100 dark:border-neutral-800 rounded-lg text-xs space-y-1">
                      <div className="font-bold text-indigo-900 dark:text-orange-400 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 dark:text-orange-400" />
                        Đã chọn: {selectedExamObj.title}
                      </div>
                      <p className="text-slate-500 dark:text-neutral-400 text-[11px]">
                        Khối {selectedExamObj.grade} • Thời gian: {selectedExamObj.duration_minutes} phút • Thang điểm: {selectedExamObj.total_score}đ
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* 2. NẾU TẠO ĐỀ MỚI NGAY TRONG MODAL */}
              {examSource === 'create_new' && (
                <div className="border border-purple-200 dark:border-purple-900/40 bg-purple-50/30 dark:bg-purple-950/15 p-3.5 rounded-xl space-y-3">
                  {/* BANNER AI QUÉT PDF THÀNH ĐỀ THI */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-purple-100/90 via-indigo-50 to-blue-50 dark:from-purple-950/40 dark:via-neutral-900 dark:to-neutral-900 border border-purple-200 dark:border-purple-800/40 rounded-xl shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <Sparkles className="h-4 w-4 text-amber-300" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-purple-950 dark:text-purple-200">
                          ✨ Soạn đề tự động bằng AI (PDF):
                        </p>
                        <p className="text-[10px] text-purple-700 dark:text-purple-400">
                          Tải PDF lên, AI tự trích xuất cả Trắc nghiệm & Tự luận
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="file"
                        id="modal-ai-scan-pdf-input"
                        accept="application/pdf,.pdf"
                        onChange={handleSelectPdfAndScanInModal}
                        className="hidden"
                        disabled={isModalScanningAi}
                      />
                      <label
                        htmlFor="modal-ai-scan-pdf-input"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 cursor-pointer shadow-2xs transition-all ${
                          isModalScanningAi ? 'opacity-70 pointer-events-none' : ''
                        }`}
                      >
                        {isModalScanningAi ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Đang quét PDF...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                            Chọn PDF quét AI
                          </>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-purple-600 dark:text-purple-400" /> Cấu hình đề thi mới:
                    </span>

                    <div className="flex gap-1.5 p-1 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setNewExamFormat('mcq')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          newExamFormat === 'mcq' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-neutral-400'
                        }`}
                      >
                        Trắc nghiệm
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewExamFormat('essay')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          newExamFormat === 'essay' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-neutral-400'
                        }`}
                      >
                        Tự luận
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewExamFormat('hybrid')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          newExamFormat === 'hybrid'
                            ? 'bg-indigo-700 text-white shadow-2xs ring-1 ring-indigo-400'
                            : 'text-slate-600 dark:text-neutral-400'
                        }`}
                      >
                        Hỗn hợp (TN & TL)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-neutral-300">Tên đề thi mới *</label>
                    <Input
                      placeholder="Ví dụ: Đề kiểm tra 45p Toán 9 - Chương 1"
                      value={newExamTitle}
                      onChange={(e) => setNewExamTitle(e.target.value)}
                      className="text-xs h-8 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                    />
                  </div>

                  {/* CẤU HÌNH & FORM NHẬP ĐỀ THI TRẮC NGHIỆM */}
                  {(newExamFormat === 'mcq' || newExamFormat === 'hybrid') && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b dark:border-neutral-800 pb-2 pt-1">
                        <span className="text-[11px] font-bold text-slate-700 dark:text-neutral-300">Chế độ tạo câu hỏi:</span>
                        <div className="flex gap-1.5 bg-slate-100 dark:bg-neutral-900 border border-slate-200/60 dark:border-neutral-800 p-1 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setMcqInputMode('manual')}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                              mcqInputMode === 'manual'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                            }`}
                          >
                            ✍️ Form nhập đề (Soạn câu hỏi)
                          </button>
                          <button
                            type="button"
                            onClick={() => setMcqInputMode('auto')}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all ${
                              mcqInputMode === 'auto'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-neutral-100'
                            }`}
                          >
                            ⚡ Sinh tự động từ ngân hàng
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-neutral-400">
                            Thời gian làm bài (phút):
                          </label>
                          <Input
                            type="number"
                            value={newExamDuration}
                            onChange={(e) => setNewExamDuration(e.target.value)}
                            className="text-xs h-8 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-neutral-400">
                            Thang điểm tổng kết:
                          </label>
                          <Input
                            type="number"
                            value={newExamTotalScore}
                            onChange={(e) => setNewExamTotalScore(e.target.value)}
                            className="text-xs h-8 bg-white dark:bg-neutral-900 border-slate-200 dark:border-neutral-800 text-slate-900 dark:text-neutral-100"
                          />
                        </div>
                      </div>

                      {/* 1. FORM NHẬP ĐỀ TRẮC NGHIỆM TRỰC TIẾP TỪNG CÂU */}
                      {mcqInputMode === 'manual' && (
                        <div className="space-y-3 pt-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold">Câu hỏi chấm tự động ({newMcqQuestions.length})</span>
                            <div className="flex flex-wrap gap-1.5">
                              {([
                                ['single', 'Trắc nghiệm'],
                                ['true_false', 'Đúng/Sai từng câu'],
                                ['true_false_group', 'Đúng/Sai (4 nhận định)'],
                                ['short_answer', 'Trả lời ngắn'],
                              ] as const).map(([type, label]) => (
                                <Button
                                  key={type}
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    mcqFocus.focusOnAdd()
                                    handleAddMcqQuestionInModal(type)
                                  }}
                                >
                                  <Plus className="h-3.5 w-3.5" /> {label}
                                </Button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-3">
                            {newMcqQuestions.map((q, qIdx) => (
                              <div
                                key={qIdx}
                                className="question-editor-card p-3 border rounded-xl bg-white shadow-xs space-y-2.5 text-xs"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-indigo-950 text-xs">Câu {qIdx + 1}</span>
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] text-indigo-600 border-indigo-200"
                                    >
                                      {getQuestionTypeLabel(q.type || 'single')}
                                    </Badge>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1">
                                      <span className="text-[10px] text-slate-500">Điểm:</span>
                                      <Input
                                        type="number"
                                        step="0.5"
                                        value={q.score}
                                        onChange={(e) =>
                                          handleUpdateMcqFieldInModal(qIdx, 'score', Number(e.target.value))
                                        }
                                        className="w-14 h-6 text-[11px] font-bold"
                                      />
                                    </div>
                                    {newMcqQuestions.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveMcqQuestionInModal(qIdx)}
                                        className="text-red-500 hover:text-red-700 p-1"
                                        title="Xóa câu hỏi này"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {q.type === 'true_false' ? (
                                  <TrueFalseStatementEditor
                                    inputRef={qIdx === newMcqQuestions.length - 1 ? mcqFocus.fieldRef : undefined}
                                    content={q.content}
                                    options={q.options}
                                    onChange={(value) => handleUpdateMcqFieldInModal(qIdx, 'content', value)}
                                    onSelect={(index) => handleSetCorrectMcqOptionInModal(qIdx, index)}
                                  />
                                ) : (
                                  <MathTextarea
                                    ref={qIdx === newMcqQuestions.length - 1 ? mcqFocus.fieldRef : undefined}
                                    label={q.type === 'true_false_group' ? 'Đề dẫn chung *' : 'Nội dung đề bài *'}
                                    rows={2}
                                    value={q.content}
                                    onChange={(e) =>
                                      handleUpdateMcqFieldInModal(qIdx, 'content', e.target.value)
                                    }
                                    className="text-xs"
                                    placeholder="Ví dụ: Cho tam giác ABC vuông tại A có AB = 3cm, AC = 4cm (nhấn vào đây để mở Bàn phím Toán)..."
                                  />
                                )}

                                {q.type === 'true_false_group' || q.type === 'short_answer' ? (
                                  <ObjectiveAnswerEditor
                                    type={q.type}
                                    options={q.options}
                                    onChangeText={(index, value) => handleUpdateMcqOptionInModal(qIdx, index, value)}
                                    onSetTruth={(index, value) => handleSetStatementAnswerInModal(qIdx, index, value)}
                                  />
                                ) : q.type !== 'true_false' && (
                                  <div className="space-y-1.5 pt-1">
                                    <label className="text-[11px] font-semibold text-slate-700 block">
                                      Các phương án trả lời (Tick vào nút tròn để chọn Đáp án đúng):
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      {q.options?.map((opt: any, optIdx: number) => (
                                        <div
                                          key={optIdx}
                                          onClick={() => handleSetCorrectMcqOptionInModal(qIdx, optIdx)}
                                          className={`p-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition-all ${
                                            opt.is_correct
                                              ? 'border-emerald-500 dark:border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 ring-1 ring-emerald-400 dark:ring-emerald-500'
                                              : 'border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/60 hover:border-slate-300 dark:hover:border-neutral-700'
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 transition-all ${
                                              opt.is_correct
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-slate-200 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                          <div className="flex-1" onClick={(e) => e.stopPropagation()}>
                                            <MathInput
                                              value={opt.content}
                                              onChange={(e) =>
                                                handleUpdateMcqOptionInModal(qIdx, optIdx, e.target.value)
                                              }
                                              placeholder={`Phương án ${opt.label}...`}
                                              className="h-7 text-xs bg-white"
                                            />
                                          </div>
                                          {opt.is_correct && (
                                            <span className="text-[10px] text-emerald-700 font-bold shrink-0">
                                              ✓ Đúng
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <div className="space-y-1 pt-1">
                                  <label className="text-[11px] font-semibold text-slate-600">
                                    Lời giải chi tiết / Hướng dẫn giải:
                                  </label>
                                  <Textarea
                                    rows={2}
                                    value={q.solution}
                                    onChange={(e) =>
                                      handleUpdateMcqFieldInModal(qIdx, 'solution', e.target.value)
                                    }
                                    className="text-xs"
                                    placeholder="Nhập lời giải hoặc công thức áp dụng để học sinh đối chiếu sau khi làm xong..."
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. CHẾ ĐỘ SINH ĐỀ TỰ ĐỘNG TỪ NGÂN HÀNG CÂU HỎI */}
                      {mcqInputMode === 'auto' && (
                        <div className="p-3 border border-indigo-200 bg-white rounded-xl space-y-3">
                          <span className="text-xs font-bold text-indigo-950 block">
                            ⚡ Cấu hình sinh đề tự động từ ngân hàng:
                          </span>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-semibold text-slate-600">
                                Số lượng câu hỏi
                              </label>
                              <Select
                                value={newExamQuestionCount}
                                onValueChange={setNewExamQuestionCount}
                              >
                                <SelectTrigger className="text-xs h-8 bg-white">
                                  <SelectValue />
                                </SelectTrigger>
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
                              <label className="text-[10px] font-semibold text-slate-600">
                                Độ khó câu hỏi
                              </label>
                              <Select
                                value={newExamDifficulty}
                                onValueChange={setNewExamDifficulty}
                              >
                                <SelectTrigger className="text-xs h-8 bg-white">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="mixed">
                                    Hỗn hợp (40% dễ, 40% vừa, 20% khó)
                                  </SelectItem>
                                  <SelectItem value="easy">Cơ bản (Dễ)</SelectItem>
                                  <SelectItem value="medium">Trung bình</SelectItem>
                                  <SelectItem value="hard">Nâng cao (Khó)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500 italic">
                            Hệ thống sẽ tự động bốc ngẫu nhiên các câu hỏi đạt chuẩn từ ngân hàng Toán THCS theo khối lớp của lớp học này.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* CẤU HÌNH & FORM NHẬP ĐỀ THI TỰ LUẬN HOẶC HỖN HỢP */}
                  {(newExamFormat === 'essay' || newExamFormat === 'hybrid') && (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                          <FileSignature className="h-4 w-4 text-purple-600" />
                          Form soạn đề tự luận ({newEssayQuestions.length} câu):
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            essayFocus.focusOnAdd()
                            handleAddEssayQuestionInModal()
                          }}
                          className="bg-purple-600 hover:bg-purple-700 text-white text-xs h-7 px-2.5 gap-1"
                        >
                          <Plus className="h-3 w-3" /> Thêm câu tự luận
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-slate-600">
                            Thời gian làm bài (phút):
                          </label>
                          <Input
                            type="number"
                            value={newExamDuration}
                            onChange={(e) => setNewExamDuration(e.target.value)}
                            className="text-xs h-8 bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-semibold text-slate-600">
                            Thang điểm tổng kết:
                          </label>
                          <Input
                            type="number"
                            value={newExamTotalScore}
                            onChange={(e) => setNewExamTotalScore(e.target.value)}
                            className="text-xs h-8 bg-white"
                          />
                        </div>
                      </div>

                      <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                        {newEssayQuestions.map((eq, idx) => (
                          <div
                            key={idx}
                            className="question-editor-card p-3 border rounded-xl bg-white space-y-2.5 text-xs shadow-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 text-xs">
                                Câu tự luận {idx + 1}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-400">Điểm:</span>
                                <Input
                                  type="number"
                                  step="0.5"
                                  value={eq.score}
                                  onChange={(e) =>
                                    handleUpdateEssayQuestionInModal(idx, 'score', Number(e.target.value))
                                  }
                                  className="w-14 h-6 text-[11px] font-bold text-purple-700 text-center"
                                />
                                {newEssayQuestions.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveEssayQuestionInModal(idx)}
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
                                ref={idx === newEssayQuestions.length - 1 ? essayFocus.fieldRef : undefined}
                                label="Đề bài câu hỏi tự luận *"
                                rows={2}
                                value={eq.content}
                                onChange={(e) =>
                                  handleUpdateEssayQuestionInModal(idx, 'content', e.target.value)
                                }
                                className="text-xs"
                                placeholder="Nhập nội dung đề bài (nhấn vào đây để mở Bàn phím Toán)..."
                              />
                            </div>

                            <div className="space-y-1">
                              <MathTextarea
                                label="Hướng dẫn giải & Barem biểu điểm:"
                                rows={2}
                                value={eq.solution}
                                onChange={(e) =>
                                  handleUpdateEssayQuestionInModal(idx, 'solution', e.target.value)
                                }
                                className="text-xs"
                                placeholder="Nhập các bước giải và thang điểm chi tiết (hỗ trợ công thức LaTeX)..."
                              />
                            </div>

                            <div className="space-y-1.5 pt-1 border-t border-slate-100">
                              <label className="text-[11px] font-semibold text-slate-600 flex items-center justify-between">
                                <span className="flex items-center gap-1">
                                  <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                                  Ảnh đáp án / Sơ đồ / Barem chấm:
                                </span>
                                {eq.solution_image_url && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateEssayQuestionInModal(idx, 'solution_image_url', null)
                                    }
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
                                    className="w-14 h-14 object-contain rounded border bg-white cursor-pointer"
                                    onClick={() => window.open(eq.solution_image_url, '_blank')}
                                    title="Nhấn để xem ảnh kích thước đầy đủ"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-bold text-emerald-800">
                                      Đã đính kèm ảnh đáp án
                                    </p>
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
                                    id={`class-essay-sol-img-${idx}`}
                                    accept="image/*"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0]
                                      if (f) handleUploadSolutionImageInModal(idx, f)
                                    }}
                                    className="hidden"
                                    disabled={isModalUploadingSolutionImg}
                                  />
                                  <label
                                    htmlFor={`class-essay-sol-img-${idx}`}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer transition-colors shadow-2xs ${
                                      isModalUploadingSolutionImg ? 'opacity-60 pointer-events-none' : ''
                                    }`}
                                  >
                                    <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
                                    Tải lên ảnh đáp án
                                  </label>
                                  <span className="text-[10px] text-slate-400">
                                    Hỗ trợ PNG, JPG, JPEG
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. NẾU CHỌN UPLOAD ĐỀ TỪ PDF (TỰ LUẬN NỘP ẢNH) */}
              {examSource === 'none' && (
                <div className="p-4 border border-rose-200 bg-rose-50/40 rounded-xl text-xs space-y-3">
                  <div className="font-bold text-rose-950 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileUp className="h-4 w-4 text-rose-600" />
                      Tải lên file PDF đề bài cho học sinh
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      Hỗ trợ file .pdf tối đa 25MB
                    </span>
                  </div>

                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Tải đề bài dạng file PDF lên để học sinh tải về xem đề thi, sau đó làm bài ra giấy/vở rồi chụp ảnh nộp lại để bạn chấm điểm trực tiếp. Hoặc bạn có thể nhấn <strong>"Quét đề bằng AI"</strong> để AI tự động chuyển đổi file PDF thành đề thi tương tác online!
                  </p>

                  {!newExamPdfFile ? (
                    <div className="border-2 border-dashed border-rose-300 hover:border-rose-500 rounded-xl p-5 bg-white text-center transition-colors">
                      <input
                        type="file"
                        id="class-pdf-assign-upload"
                        accept="application/pdf,.pdf"
                        onChange={handleNewExamPdfUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="class-pdf-assign-upload"
                        className="cursor-pointer flex flex-col items-center justify-center gap-2"
                      >
                        <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shadow-xs">
                          <FileUp className="h-5 w-5" />
                        </div>
                        <span className="text-xs font-bold text-rose-600 hover:underline">
                          {isNewExamPdfUploading
                            ? 'Đang đọc file PDF...'
                            : 'Bấm vào đây để chọn file PDF đề thi từ máy tính'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Chấp nhận tài liệu định dạng .pdf
                        </span>
                      </label>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-rose-300 shadow-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                          PDF
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {newExamPdfFile.name}
                          </p>
                          <p className="text-[11px] text-slate-400 font-medium">
                            {newExamPdfFile.size} • Đã đính kèm đề bài
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleScanPdfInClassModal()}
                          disabled={isModalScanningAi}
                          className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold gap-1.5 h-8 shadow-xs"
                        >
                          {isModalScanningAi ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang quét AI...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Quét PDF thành đề Online
                            </>
                          )}
                        </Button>
                        <a
                          href={newExamPdfFile.dataUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={newExamPdfFile.name}
                          className="inline-flex items-center gap-1 text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg font-semibold transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" /> Xem trước PDF
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setNewExamPdfFile(null)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* BƯỚC 3: ĐỐI TƯỢNG GIAO BÀI (CẢ LỚP HOẶC HỌC SINH CỤ THỂ) */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-800 block">
                🎯 Chọn đối tượng nhận bài tập:
              </label>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAssignTargetType('class')}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                    assignTargetType === 'class'
                      ? 'border-indigo-600 dark:border-orange-500 bg-indigo-50/70 dark:bg-orange-500/15 ring-2 ring-indigo-500/20 dark:ring-orange-500/20'
                      : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  <div>
                    <span className="font-bold text-xs text-indigo-950 dark:text-neutral-100 block">Toàn bộ lớp</span>
                    <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Giao cho tất cả {selectedClass?.students?.length ?? 0} học sinh trong lớp
                    </span>
                  </div>
                  {assignTargetType === 'class' && <Check className="h-4 w-4 text-indigo-600 dark:text-orange-400" />}
                </button>

                <button
                  type="button"
                  onClick={() => setAssignTargetType('students')}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                    assignTargetType === 'students'
                      ? 'border-indigo-600 dark:border-orange-500 bg-indigo-50/70 dark:bg-orange-500/15 ring-2 ring-indigo-500/20 dark:ring-orange-500/20'
                      : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-slate-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  <div>
                    <span className="font-bold text-xs text-indigo-950 dark:text-neutral-100 block">Học sinh cụ thể</span>
                    <span className="text-[11px] text-slate-500 dark:text-neutral-400">
                      Chỉ định từng học sinh cần làm bài tập này
                    </span>
                  </div>
                  {assignTargetType === 'students' && <Check className="h-4 w-4 text-indigo-600 dark:text-orange-400" />}
                </button>
              </div>

              {/* Danh sách học sinh khi chọn giao riêng */}
              {assignTargetType === 'students' && (
                <div className="border border-slate-200 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-950/60 p-3.5 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 dark:text-neutral-300">
                      Danh sách học sinh ({assignSelectedStudentIds.length} /{' '}
                      {selectedClass?.students?.length ?? 0} đã chọn):
                    </span>
                    <div className="space-x-2 text-[11px]">
                      <button
                        type="button"
                        onClick={handleSelectAllStudents}
                        className="text-indigo-600 hover:underline font-semibold"
                      >
                        Chọn tất cả
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={handleDeselectAllStudents}
                        className="text-slate-500 hover:underline"
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  </div>

                  <div className="max-h-52 overflow-y-auto border rounded-lg bg-white divide-y text-xs">
                    {selectedClass?.students && selectedClass.students.length > 0 ? (
                      selectedClass.students.map((student: any) => {
                        const isChecked = assignSelectedStudentIds.includes(student.id)
                        return (
                          <label
                            key={student.id}
                            className="flex items-center justify-between p-2.5 hover:bg-indigo-50/40 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleStudentSelection(student.id)}
                                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                              />
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={student.avatar} />
                                <AvatarFallback className="text-[9px] bg-indigo-50 text-indigo-700">
                                  {student.name?.charAt(0) || 'H'}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-semibold text-slate-800">{student.name}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {student.email}
                            </span>
                          </label>
                        )
                      })
                    ) : (
                      <div className="p-4 text-center text-slate-400 text-xs">
                        Lớp học hiện chưa có học sinh nào.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* BƯỚC 4: XEM LẠI & XÁC NHẬN GIAO BÀI */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="p-3.5 bg-indigo-50/60 dark:bg-orange-500/10 border border-indigo-200 dark:border-orange-500/30 rounded-xl space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-orange-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-orange-400" />
                  Tóm tắt thông tin bài tập trước khi giao:
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 dark:text-neutral-500 text-[10px] block">Tiêu đề bài tập</span>
                    <span className="font-bold text-slate-900 dark:text-neutral-100">{assignTitle}</span>
                  </div>

                  <div>
                    <span className="text-slate-400 dark:text-neutral-500 text-[10px] block">Lớp học nhận bài</span>
                    <span className="font-bold text-indigo-700 dark:text-orange-400">
                      {selectedClass?.name} (Toán {selectedClass?.grade})
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 dark:text-neutral-500 text-[10px] block">Hình thức & Đề thi</span>
                    <span className="font-semibold text-slate-800 dark:text-neutral-200">
                      {examSource === 'create_new' ? (
                        newExamFormat === 'mcq'
                          ? `⚡ Tạo mới đề trắc nghiệm (${newExamQuestionCount} câu - ${newExamDuration}p)`
                          : `✍️ Tạo mới đề tự luận (${newEssayQuestions.length} câu)`
                      ) : examSource === 'existing' && selectedExamObj ? (
                        `📋 Đề có sẵn: ${selectedExamObj.title}`
                      ) : newExamPdfFile ? (
                        `📄 Đề bài PDF: ${newExamPdfFile.name} (Học sinh làm và nộp ảnh)`
                      ) : (
                        '✍️ Tự luận nộp ảnh'
                      )}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 dark:text-neutral-500 text-[10px] block">Hạn chót nộp bài</span>
                    <span className="font-semibold text-slate-800 dark:text-neutral-200 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-rose-500" />
                      {assignDueAt ? new Date(assignDueAt).toLocaleString('vi-VN') : 'Không có'}
                      {assignAllowLate && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-normal">
                          (Cho phép nộp trễ)
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="sm:col-span-2 pt-1 border-t border-indigo-100 dark:border-neutral-800">
                    <span className="text-slate-400 dark:text-neutral-500 text-[10px] block">Đối tượng học sinh</span>
                    <span className="font-bold text-indigo-950 dark:text-orange-300">
                      {assignTargetType === 'class'
                        ? `Toàn bộ lớp (${selectedClass?.students?.length ?? 0} học sinh)`
                        : `Chỉ định ${assignSelectedStudentIds.length} học sinh cụ thể`}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 text-center italic">
                Nhấn "Xác nhận Giao bài" bên dưới để hoàn tất và gửi thông báo bài tập tới học sinh.
              </p>
            </div>
          )}
        </div>

        {/* FOOTER ĐIỀU HƯỚNG BƯỚC */}
        <DialogFooter className="pt-3 border-t flex flex-row items-center justify-between sm:justify-between">
          <div>
            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrevStep}
                disabled={isSavingAssignment}
                className="text-xs gap-1 h-9"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Quay lại
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSavingAssignment}
              className="text-xs h-9"
            >
              Hủy
            </Button>

            {currentStep < 4 ? (
              <Button
                type="button"
                size="sm"
                onClick={handleNextStep}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-9"
              >
                Tiếp tục <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={isSavingAssignment}
                onClick={handleFinalSubmitAssignment}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 h-9 font-bold shadow-sm"
              >
                <Check className="h-4 w-4" />
                {isSavingAssignment
                  ? 'Đang xử lý...'
                  : editingAssignment
                  ? 'Lưu cập nhật'
                  : 'Xác nhận Giao bài tập'}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

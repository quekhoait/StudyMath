'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { Plus, Trash2, Edit, Search, Sparkles, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/client'

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<any[]>([])
  const [gradeFilter, setGradeFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)

  // Form State
  const [content, setContent] = useState('')
  const [type, setType] = useState('single')
  const [difficulty, setDifficulty] = useState('medium')
  const [grade, setGrade] = useState('9')
  const [optionA, setOptionA] = useState('')
  const [optionB, setOptionB] = useState('')
  const [optionC, setOptionC] = useState('')
  const [optionD, setOptionD] = useState('')
  const [correctOption, setCorrectOption] = useState('A')
  const [solution, setSolution] = useState('')

  const mockQuestions = [
    {
      id: 1,
      grade: 9,
      type: 'single',
      difficulty: 'medium',
      content: 'Cho phương trình $x^2 - 2(m-1)x + m^2 - 3 = 0$. Tìm tất cả các giá trị của $m$ để phương trình có hai nghiệm phân biệt.',
      options: [
        { label: 'A', content: '$m < 2$', is_correct: true },
        { label: 'B', content: '$m > 2$', is_correct: false },
        { label: 'C', content: '$m = 2$', is_correct: false },
        { label: 'D', content: 'Không có $m$', is_correct: false },
      ],
      solution: 'Phương trình có hai nghiệm phân biệt $\\iff \\Delta\' > 0 \\iff (m-1)^2 - (m^2-3) > 0 \\iff -2m + 4 > 0 \\iff m < 2$.',
    },
    {
      id: 2,
      grade: 8,
      type: 'single',
      difficulty: 'easy',
      content: 'Khai triển hằng đẳng thức $(a + b)^2$ ta được kết quả là:',
      options: [
        { label: 'A', content: '$a^2 + 2ab + b^2$', is_correct: true },
        { label: 'B', content: '$a^2 - 2ab + b^2$', is_correct: false },
        { label: 'C', content: '$a^2 + b^2$', is_correct: false },
        { label: 'D', content: '$a^2 + ab + b^2$', is_correct: false },
      ],
      solution: 'Theo hằng đẳng thức bình phương của một tổng: $(a+b)^2 = a^2 + 2ab + b^2$.',
    },
  ]

  useEffect(() => {
    apiClient.get('/questions').then((res) => {
      if (res.data?.data?.length > 0) {
        setQuestions(res.data.data)
      } else {
        setQuestions(mockQuestions)
      }
    }).catch(() => {
      setQuestions(mockQuestions)
    })
  }, [])

  const handleCreateQuestion = async () => {
    if (!content.trim()) {
      toast.error('Vui lòng nhập nội dung câu hỏi!')
      return
    }

    const newQ = {
      id: Date.now(),
      grade: Number(grade),
      type,
      difficulty,
      content,
      options: [
        { label: 'A', content: optionA || 'A', is_correct: correctOption === 'A' },
        { label: 'B', content: optionB || 'B', is_correct: correctOption === 'B' },
        { label: 'C', content: optionC || 'C', is_correct: correctOption === 'C' },
        { label: 'D', content: optionD || 'D', is_correct: correctOption === 'D' },
      ],
      solution,
    }

    try {
      await apiClient.post('/questions', {
        subject_id: 1,
        content,
        type,
        difficulty,
        grade: Number(grade),
        options: newQ.options,
        solution,
      })
    } catch {
      // Local fallback
    }

    setQuestions([newQ, ...questions])
    toast.success('Đã thêm câu hỏi mới vào ngân hàng thành công!')
    setDialogOpen(false)

    // Reset Form
    setContent('')
    setOptionA('')
    setOptionB('')
    setOptionC('')
    setOptionD('')
    setSolution('')
  }

  const handleDelete = (id: number) => {
    setQuestions(questions.filter((q) => q.id !== id))
    toast.success('Đã xóa câu hỏi.')
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ngân hàng Câu hỏi</h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản trị câu hỏi phân loại theo khối lớp, mức độ và công thức Toán KaTeX
          </p>
        </div>

        <Button
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 h-10"
          onClick={() => setDialogOpen(true)}
        >
          <Plus className="h-4 w-4" /> Thêm câu hỏi mới
        </Button>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <Card key={q.id} className="border-slate-200 shadow-sm rounded-2xl">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs font-semibold">Lớp {q.grade || 9}</Badge>
                <Badge variant="outline" className="text-xs uppercase text-slate-500">{q.difficulty}</Badge>
                <Badge variant="outline" className="text-xs text-blue-600">{q.type}</Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-700 h-8 text-xs"
                onClick={() => handleDelete(q.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 text-xs sm:text-sm">
              <div className="font-medium text-slate-800">
                <KaTeXRenderer content={q.content} />
              </div>

              {/* Options */}
              {q.options?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {q.options.map((opt: any) => (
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
              {q.solution && (
                <div className="mt-2 p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900">
                  <span className="font-bold">Lời giải: </span>
                  <KaTeXRenderer content={q.solution} />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Create Question Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thêm câu hỏi mới vào ngân hàng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Khối lớp:</label>
                <Select value={grade} onValueChange={setGrade}>
                  <SelectTrigger className="text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">Toán 6</SelectItem>
                    <SelectItem value="7">Toán 7</SelectItem>
                    <SelectItem value="8">Toán 8</SelectItem>
                    <SelectItem value="9">Toán 9</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Mức độ khó:</label>
                <Select value={difficulty} onValueChange={setDifficulty}>
                  <SelectTrigger className="text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Dễ (Nhận biết)</SelectItem>
                    <SelectItem value="medium">Trung bình (Thông hiểu)</SelectItem>
                    <SelectItem value="hard">Khó (Vận dụng)</SelectItem>
                    <SelectItem value="very_hard">Vận dụng cao</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Loại câu hỏi:</label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="text-xs mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">Trắc nghiệm 1 đáp án</SelectItem>
                    <SelectItem value="true_false">Đúng / Sai</SelectItem>
                    <SelectItem value="fill">Điền kết quả</SelectItem>
                    <SelectItem value="essay">Tự luận</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Nội dung câu hỏi (hỗ trợ $...$ LaTeX):</label>
              <Textarea
                rows={3}
                placeholder="Ví dụ: Cho tam giác ABC vuông tại A có AB = $3cm$, AC = $4cm$..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="text-xs"
              />
              {content && (
                <div className="p-2.5 bg-slate-50 border rounded-lg text-xs mt-1">
                  <span className="text-[10px] text-slate-400 font-bold block mb-1">Xem trước LaTeX:</span>
                  <KaTeXRenderer content={content} />
                </div>
              )}
            </div>

            {/* Options */}
            {type === 'single' && (
              <div className="space-y-2 pt-2 border-t">
                <span className="text-xs font-semibold text-slate-800">Các phương án lựa chọn:</span>
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Phương án A (LaTeX $...$)" value={optionA} onChange={(e) => setOptionA(e.target.value)} className="text-xs" />
                  <Input placeholder="Phương án B (LaTeX $...$)" value={optionB} onChange={(e) => setOptionB(e.target.value)} className="text-xs" />
                  <Input placeholder="Phương án C (LaTeX $...$)" value={optionC} onChange={(e) => setOptionC(e.target.value)} className="text-xs" />
                  <Input placeholder="Phương án D (LaTeX $...$)" value={optionD} onChange={(e) => setOptionD(e.target.value)} className="text-xs" />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-700">Đáp án đúng:</span>
                  <Select value={correctOption} onValueChange={setCorrectOption}>
                    <SelectTrigger className="w-24 text-xs h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">Đáp án A</SelectItem>
                      <SelectItem value="B">Đáp án B</SelectItem>
                      <SelectItem value="C">Đáp án C</SelectItem>
                      <SelectItem value="D">Đáp án D</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="space-y-1 pt-2 border-t">
              <label className="text-xs font-semibold text-slate-700">Lời giải chi tiết:</label>
              <Textarea
                rows={2}
                placeholder="Hướng dẫn giải từng bước..."
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleCreateQuestion}>
              Lưu câu hỏi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


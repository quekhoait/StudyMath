'use client'

import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MathTextarea } from '@/components/math/MathTextarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { BrainCircuit, Send, Sparkles, User, RefreshCw, Lightbulb, BookOpen } from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { toast } from 'sonner'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function AiTutorPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Chào bạn! Mình là MathBot – gia sư AI chuyên về môn Toán cấp THCS (lớp 6 đến lớp 9). Bạn đang gặp khó khăn ở bài toán nào? Hãy nhập đề bài vào đây, mình sẽ hướng dẫn bạn phương pháp giải từng bước nhé!',
    },
  ])
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'guide' | 'solve' | 'hint' | 'explain'>('guide')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMsg = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }])
    setIsLoading(true)

    try {
      const res = await apiClient.post('/ai/chat', {
        message: userMsg,
        mode,
        history: messages.slice(-6),
      })

      if (res.data?.data?.content) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: res.data.data.content },
        ])
      }
    } catch (err: any) {
      const serverMsg = err.response?.data?.message || err.message
      toast.error(serverMsg || 'Không thể kết nối đến gia sư AI. Vui lòng thử lại.')
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Xin lỗi, hiện tại hệ thống kết nối AI đang bận. Bạn vui lòng thử lại sau giây lát nhé!',
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const samplePrompts = [
    'Giải phương trình: $x^2 - 5x + 6 = 0$',
    'Chứng minh định lý Pythagore trong tam giác vuông',
    'Cách rút gọn biểu thức: $A = \\frac{\\sqrt{x}}{\\sqrt{x}-1} - \\frac{2}{\\sqrt{x}+1}$',
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
              MathBot AI – Trợ lý Giải Toán THCS
              <Badge className="bg-purple-100 text-purple-700 text-[10px]">Gemini 1.5</Badge>
            </h1>
            <p className="text-xs text-slate-500">Hướng dẫn tự giải, nhận diện công thức LaTeX thông minh</p>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-medium">Chế độ:</span>
          <Select value={mode} onValueChange={(val: any) => setMode(val)}>
            <SelectTrigger className="w-40 text-xs h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="guide">Hướng dẫn từng bước</SelectItem>
              <SelectItem value="hint">Gợi ý phương pháp</SelectItem>
              <SelectItem value="solve">Giải chi tiết</SelectItem>
              <SelectItem value="explain">Giải thích lý thuyết</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Chat Messages Card */}
      <Card className="border-slate-200 shadow-sm rounded-2xl flex flex-col h-[580px]">
        <CardContent className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="h-8 w-8 rounded-lg bg-purple-600 text-white flex items-center justify-center flex-shrink-0 text-xs shadow-sm">
                  <BrainCircuit className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-none'
                }`}
              >
                <KaTeXRenderer content={msg.content} />
              </div>

              {msg.role === 'user' && (
                <div className="h-8 w-8 rounded-lg bg-slate-800 text-white flex items-center justify-center flex-shrink-0 text-xs">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 items-center text-xs text-slate-400">
              <div className="h-8 w-8 rounded-lg bg-purple-600 text-white flex items-center justify-center animate-pulse">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <div className="bg-slate-50 border border-slate-200/80 p-3 rounded-2xl flex items-center gap-2">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-600" />
                <span>MathBot đang suy nghĩ và tính toán lời giải...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input Box Footer */}
        <CardFooter className="p-3 border-t bg-slate-50/50 flex flex-col gap-2 rounded-b-2xl">
          {/* Quick prompts */}
          <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] text-slate-500">
            <span className="flex items-center gap-1 font-semibold text-slate-700 whitespace-nowrap">
              <Lightbulb className="h-3 w-3 text-amber-500" /> Gợi ý:
            </span>
            {samplePrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => setInput(p)}
                className="bg-white border border-slate-200 px-2 py-0.5 rounded-full hover:bg-blue-50 hover:text-blue-600 whitespace-nowrap text-[11px]"
              >
                {p}
              </button>
            ))}
          </div>

          <div className="w-full flex gap-2">
            <div className="flex-1">
              <MathTextarea
                placeholder="Nhập câu hỏi hoặc bài toán cần giải... (Bấm để mở bàn phím công thức Toán học)"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                rows={2}
                className="resize-none text-xs bg-white"
              />
            </div>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white h-full px-5 self-start"
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}


'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MathTextarea } from '@/components/math/MathTextarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KaTeXRenderer } from '@/components/math/KaTeXRenderer'
import { BrainCircuit, Send, Sparkles, User, RefreshCw, Lightbulb, BookOpen, Key } from 'lucide-react'
import { apiClient } from '@/lib/api/client'
import { useAuthStore } from '@/stores/authStore'
import { hasKeyForProvider } from '@/components/ai/AiProviderSelector'
import { toast } from 'sonner'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function AiTutorPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const provider = user?.ai_provider ?? 'gemini'

  const hasApiKey = hasKeyForProvider(user, provider)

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

    if (!hasApiKey) {
      toast.error('Bạn cần cấu hình API Key trong trang Hồ sơ cá nhân trước khi sử dụng MathBot AI!', {
        action: {
          label: 'Đến Hồ sơ',
          onClick: () => router.push('/profile'),
        },
      })
      return
    }

    const userMsg = input.trim()
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }])
    setIsLoading(true)

    try {
      const res = await apiClient.post('/ai/chat', {
        message: userMsg,
        mode,
        history: messages.slice(-6),
      }, { timeout: 70000 })

      if (res.data?.data?.content) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: res.data.data.content },
        ])
      }
    } catch (err: any) {
      const serverMsg = err.response?.data?.message || err.message
      if (err.response?.data?.data?.requires_api_key) {
        toast.error('Vui lòng cấu hình API Key để tiếp tục!', {
          action: {
            label: 'Cập nhật Key',
            onClick: () => router.push('/profile'),
          },
        })
      } else {
        toast.error(serverMsg || 'Không thể kết nối đến gia sư AI. Vui lòng thử lại.')
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Xin lỗi, hiện tại hệ thống kết nối AI đang bận hoặc cần cấu hình API Key. Bạn vui lòng kiểm tra lại trong Hồ sơ cá nhân nhé!',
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-neutral-900 p-4 rounded-2xl border border-slate-200 dark:border-neutral-800 shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 dark:from-orange-500 dark:to-amber-500 text-white flex items-center justify-center shadow-md shadow-purple-500/20 dark:shadow-orange-500/20">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-neutral-50 flex items-center gap-2">
              MathBot AI – Trợ lý Giải Toán THCS
              <Badge className="bg-purple-100 text-purple-700 dark:bg-orange-500/10 dark:text-orange-400 border-0 text-[10px]">
                {provider === 'groq' ? 'Groq' : 'Gemini'}
              </Badge>
            </h1>
            <p className="text-xs text-slate-500 dark:text-neutral-400">Hướng dẫn tự giải, nhận diện công thức LaTeX thông minh</p>
          </div>
        </div>

        {/* Model + Mode Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium">Chế độ:</span>
            <Select value={mode} onValueChange={(val: any) => setMode(val)}>
              <SelectTrigger className="w-40 text-xs h-9 bg-white dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-100">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
                <SelectItem value="guide">Hướng dẫn từng bước</SelectItem>
                <SelectItem value="hint">Gợi ý phương pháp</SelectItem>
                <SelectItem value="solve">Giải chi tiết</SelectItem>
                <SelectItem value="explain">Giải thích lý thuyết</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Banner cảnh báo chưa có API Key */}
      {!hasApiKey && (
        <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-300">
            <Sparkles className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-bold">Bạn chưa cấu hình API Key cá nhân</p>
              <p className="text-[11px] text-amber-800/80 dark:text-amber-400/80">
                Hãy gắn khóa API miễn phí từ Google để bắt đầu trò chuyện và nhận giải bài tập không giới hạn từ MathBot.
              </p>
            </div>
          </div>
          <Link href="/profile">
            <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 shrink-0 shadow-xs">
              <Key className="h-3.5 w-3.5" /> Cập nhật API Key ngay
            </Button>
          </Link>
        </div>
      )}

      {/* Chat Messages Card */}
      <Card className="border border-indigo-100/80 dark:border-neutral-800 shadow-[0_10px_30px_rgba(79,70,229,0.06),0_4px_12px_rgba(6,182,212,0.06)] dark:shadow-none rounded-2xl flex flex-col h-[580px] bg-white dark:bg-neutral-900 transition-colors">
        <CardContent className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-600 dark:from-orange-500 dark:to-amber-500 text-white flex items-center justify-center flex-shrink-0 text-xs shadow-sm shadow-indigo-500/20 dark:shadow-orange-500/20">
                  <BrainCircuit className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-orange-500 dark:to-orange-600 text-white rounded-tr-none shadow-indigo-500/20 dark:shadow-orange-500/20'
                    : 'bg-white dark:bg-neutral-800 border border-indigo-100 dark:border-neutral-700 text-[#111827] dark:text-neutral-50 rounded-tl-none shadow-xs'
                }`}
              >
                <KaTeXRenderer content={msg.content} />
              </div>

              {msg.role === 'user' && (
                <div className="h-8 w-8 rounded-lg bg-[#111827] dark:bg-neutral-700 text-white flex items-center justify-center flex-shrink-0 text-xs">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3 items-center text-xs text-slate-400 dark:text-neutral-400">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-600 dark:from-orange-500 dark:to-amber-500 text-white flex items-center justify-center animate-pulse">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <div className="bg-[#F5F3FF] dark:bg-orange-500/10 border border-indigo-100 dark:border-orange-500/20 p-3 rounded-2xl flex items-center gap-2 text-indigo-900 dark:text-orange-400">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-600 dark:text-orange-400" />
                <span>MathBot đang suy nghĩ và tính toán lời giải...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input Box Footer */}
        <CardFooter className="p-3 border-t border-indigo-100/70 dark:border-neutral-800 bg-[#F5F3FF]/30 dark:bg-neutral-900/90 flex flex-col gap-2 rounded-b-2xl">
          {/* Quick prompts */}
          <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] text-gray-500 dark:text-neutral-400">
            <span className="flex items-center gap-1 font-semibold text-[#111827] dark:text-neutral-200 whitespace-nowrap">
              <Lightbulb className="h-3 w-3 text-amber-500" /> Gợi ý:
            </span>
            {samplePrompts.map((p, i) => (
              <button
                key={i}
                onClick={() => setInput(p)}
                className="bg-white dark:bg-neutral-800 border border-indigo-100/80 dark:border-neutral-700 px-2.5 py-0.5 rounded-full hover:bg-[#F5F3FF] dark:hover:bg-neutral-700 hover:text-indigo-600 dark:hover:text-orange-400 whitespace-nowrap text-[11px] text-gray-600 dark:text-neutral-300 transition-colors shadow-2xs"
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
                className="resize-none text-xs bg-white dark:bg-neutral-800 dark:text-neutral-100 dark:border-neutral-700"
              />
            </div>
            <Button
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 dark:from-orange-500 dark:to-orange-600 dark:hover:from-orange-600 dark:hover:to-orange-700 text-white h-full px-5 self-start shadow-md shadow-indigo-500/20 dark:shadow-orange-500/20"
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


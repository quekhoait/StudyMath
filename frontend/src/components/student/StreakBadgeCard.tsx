'use client'

import React from 'react'
import { Flame, Snowflake, Trophy, CheckCircle2, Sparkles } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export interface StreakInfo {
  current_streak: number
  longest_streak: number
  streak_freezes: number
  studied_today: boolean
  last_study_date?: string | null
  freeze_used_recently?: boolean
  badge?: {
    tier: 'none' | 'bronze' | 'silver' | 'gold' | 'diamond'
    name: string
    min_days: number
  }
  best_badge?: {
    tier: 'none' | 'bronze' | 'silver' | 'gold' | 'diamond'
    name: string
    min_days: number
  }
  next_milestone?: number
}

const TIER_STYLES: Record<
  string,
  {
    bg: string
    border: string
    iconBg: string
    flameColor: string
    badgeClass: string
  }
> = {
  diamond: {
    bg: 'bg-gradient-to-r from-cyan-50 via-sky-50 to-indigo-50 dark:from-cyan-950/40 dark:via-sky-950/30 dark:to-indigo-950/40',
    border: 'border-cyan-300 dark:border-cyan-700/60',
    iconBg: 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25',
    flameColor: 'text-white',
    badgeClass: 'bg-cyan-600 text-white border-0',
  },
  gold: {
    bg: 'bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/40 dark:via-yellow-950/30 dark:to-orange-950/30',
    border: 'border-amber-300 dark:border-amber-700/60',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/25',
    flameColor: 'text-white',
    badgeClass: 'bg-amber-500 text-white border-0',
  },
  silver: {
    bg: 'bg-gradient-to-r from-slate-50 via-zinc-50 to-slate-100 dark:from-neutral-900 dark:via-neutral-800/80 dark:to-neutral-900',
    border: 'border-slate-300 dark:border-neutral-600',
    iconBg: 'bg-gradient-to-br from-slate-400 to-slate-600 text-white shadow-md shadow-slate-500/20',
    flameColor: 'text-white',
    badgeClass: 'bg-slate-600 text-white border-0',
  },
  bronze: {
    bg: 'bg-gradient-to-r from-orange-50 via-amber-50/70 to-rose-50/50 dark:from-orange-950/35 dark:via-neutral-900 dark:to-neutral-900',
    border: 'border-orange-200 dark:border-orange-800/60',
    iconBg: 'bg-gradient-to-br from-orange-500 to-amber-700 text-white shadow-md shadow-orange-500/20',
    flameColor: 'text-white',
    badgeClass: 'bg-orange-600 text-white border-0',
  },
  none: {
    bg: 'bg-white dark:bg-neutral-900',
    border: 'border-slate-200 dark:border-neutral-800',
    iconBg: 'bg-slate-100 dark:bg-neutral-800 text-slate-400 dark:text-neutral-500',
    flameColor: 'text-slate-400 dark:text-neutral-500',
    badgeClass: 'bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 border-0',
  },
}

export function StreakBadgeCard({ streak }: { streak?: StreakInfo | null }) {
  const cur = streak?.current_streak ?? 0
  const longest = streak?.longest_streak ?? 0
  const freezes = streak?.streak_freezes ?? 0
  const studiedToday = Boolean(streak?.studied_today)
  const tier = streak?.badge?.tier || (cur >= 30 ? 'diamond' : cur >= 14 ? 'gold' : cur >= 7 ? 'silver' : cur >= 1 ? 'bronze' : 'none')
  const badgeName = streak?.badge?.name || 'Chưa thắp lửa'
  const nextMilestone = streak?.next_milestone ?? (cur < 7 ? 7 : cur < 14 ? 14 : 30)
  const style = TIER_STYLES[tier] || TIER_STYLES.none

  const progressPct = Math.min(100, Math.round((cur / nextMilestone) * 100))

  return (
    <Card className={`${style.bg} ${style.border} border shadow-sm rounded-2xl transition-colors`}>
      <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Bên trái: Ngọn lửa & Huy hiệu */}
        <div className="flex items-start sm:items-center gap-3.5">
          <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
            <Flame className={`h-6 w-6 ${style.flameColor}`} />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-neutral-50">
                {cur} ngày giữ chuỗi
              </span>
              <Badge className={`${style.badgeClass} text-[10px] px-2 py-0.5 font-bold`}>
                {badgeName}
              </Badge>
              {studiedToday ? (
                <Badge className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Đã học hôm nay
                </Badge>
              ) : (
                <Badge className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px]">
                  Chưa học hôm nay
                </Badge>
              )}
            </div>

            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-neutral-400">
              {streak?.freeze_used_recently
                ? 'Đã tự động dùng 1 lượt Đóng băng chuỗi để bảo vệ chuỗi hôm qua!'
                : studiedToday
                ? `Tuyệt vời! Còn ${Math.max(0, nextMilestone - cur)} ngày nữa đạt mốc thưởng ${nextMilestone} ngày.`
                : 'Nộp 1 bài tập, hoàn thành 1 đề thi hoặc hỏi MathBot AI hôm nay để +1 chuỗi (theo giờ VN).'}
            </p>

            {/* Thanh tiến trình tới mốc thưởng Đóng băng chuỗi */}
            <div className="w-full max-w-xs pt-0.5">
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-neutral-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bên phải: Đóng băng chuỗi & Kỷ lục */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-neutral-950/70 border border-sky-200 dark:border-sky-800/60">
            <Snowflake className="h-4 w-4 text-sky-500 shrink-0" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-neutral-100">
                {freezes} lượt
              </div>
              <div className="text-[10px] text-slate-500 dark:text-neutral-400">
                Đóng băng chuỗi
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-neutral-950/70 border border-amber-200 dark:border-amber-800/60">
            <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-neutral-100">
                {longest} ngày
              </div>
              <div className="text-[10px] text-slate-500 dark:text-neutral-400">
                Kỷ lục dài nhất
              </div>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/70 dark:bg-neutral-950/60 border border-slate-200/80 dark:border-neutral-800 text-[10px] text-slate-500 dark:text-neutral-400">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span>Mốc 7/14/30d tặng Freeze</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

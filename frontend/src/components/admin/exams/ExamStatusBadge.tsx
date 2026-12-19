import { Badge } from '@/components/ui/badge'
import { Clock, FileText, Globe, Lock, X } from 'lucide-react'

const statuses = {
  private: { label: 'Riêng tư', icon: Lock, color: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300' },
  published: { label: 'Công khai', icon: Globe, color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' },
  pending_review: { label: 'Chờ duyệt', icon: Clock, color: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400' },
  rejected: { label: 'Bị từ chối', icon: X, color: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-400' },
  draft: { label: 'Bản nháp', icon: FileText, color: 'bg-slate-100 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300' },
}

export function ExamStatusBadge({ status }: { status: keyof typeof statuses }) {
  const { label, icon: Icon, color } = statuses[status] ?? statuses.draft
  return (
    <Badge variant="outline" className={`gap-1 text-[11px] border-transparent ${color}`}>
      <Icon className="h-3 w-3" /> {label}
    </Badge>
  )
}

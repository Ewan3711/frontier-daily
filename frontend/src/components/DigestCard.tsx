import { SparklesIcon } from './Icons'
import { formatDateTime } from '../utils/format'

interface DigestCardProps {
  summary: string
  date: string
  generatedAt: string
}

export default function DigestCard({ summary, date, generatedAt }: DigestCardProps) {
  return (
    <section className="card relative overflow-hidden bg-gradient-to-br from-agri-light to-white p-5 dark:from-emerald-950/60 dark:to-slate-900">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-agri-dark dark:text-emerald-300">
          <SparklesIcon className="h-5 w-5" />
          今日综述 · DeepSeek 每日摘要
        </h2>
        <span className="chip shrink-0 whitespace-nowrap bg-white/80 text-muted dark:bg-slate-800 dark:text-slate-300">
          {date}
        </span>
      </div>
      <p className="text-sm leading-7 text-ink dark:text-slate-200">{summary}</p>
      <p className="mt-3 border-t border-agri/15 pt-2 text-[11px] text-muted dark:border-slate-700 dark:text-slate-400">
        数据生成时间：{formatDateTime(generatedAt)}
      </p>
    </section>
  )
}

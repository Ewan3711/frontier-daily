import { SparklesIcon, WheatIcon } from './Icons'
import { formatDateTime } from '../utils/format'

interface DigestCardProps {
  summary: string
  date: string
  generatedAt: string
}

export default function DigestCard({ summary, date, generatedAt }: DigestCardProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-agri-900 via-agri-800 to-[#0D6A45] p-5 text-white shadow-lift ring-1 ring-inset ring-white/10 dark:from-[#052417] dark:via-[#073320] dark:to-[#0A4129] sm:p-7">
      <WheatIcon
        className="pointer-events-none absolute -right-4 -top-8 h-48 w-48 rotate-12 text-white/[0.07]"
        strokeWidth={1}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-harvest/25 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white sm:text-xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-harvest/20 text-[#F6BE7E] ring-1 ring-inset ring-harvest/30">
              <SparklesIcon className="h-5 w-5" />
            </span>
            今日综述 · DeepSeek 每日摘要
          </h2>
          <span className="chip border border-white/15 bg-white/10 text-[11px] tracking-wider text-emerald-50/85 backdrop-blur-sm">
            {date}
          </span>
        </div>
        <p className="text-[14.5px] leading-8 text-emerald-50/90 sm:text-[15px]">{summary}</p>
        <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-3.5 text-[11px] tracking-wide text-emerald-100/55">
          <span className="h-1.5 w-1.5 rounded-full bg-harvest" aria-hidden="true" />
          数据生成时间：{formatDateTime(generatedAt)}
        </div>
      </div>
    </section>
  )
}

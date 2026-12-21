import { useState } from 'react'
import { CHANNEL_LABELS } from '../config'
import type { NewsItem } from '../types'
import { formatDate } from '../utils/format'
import {
  BookmarkFilledIcon,
  BookmarkIcon,
  ChevronRightIcon,
  ExternalIcon,
} from './Icons'

interface NewsCardProps {
  item: NewsItem
  bookmarked: boolean
  onToggleBookmark: (item: NewsItem) => void
  onTagClick: (tag: string) => void
  variant?: 'default' | 'compact' | 'headline'
}

function ScoreBadge({ score, small = false }: { score: number; small?: boolean }) {
  const tone =
    score >= 90
      ? 'bg-harvest text-white shadow-sm shadow-harvest/30'
      : score >= 80
        ? 'bg-agri text-white dark:bg-emerald-700'
        : 'bg-agri-50 text-agri-800 ring-1 ring-inset ring-agri-700/15 dark:bg-white/5 dark:text-emerald-200 dark:ring-white/10'
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-bold tabular-nums ${tone} ${
        small ? 'min-w-7 px-1.5 py-1 text-[11px]' : 'px-2 py-0.5 text-xs'
      }`}
      title={`推荐权重 ${score}/100`}
    >
      {score}
    </span>
  )
}

function SourceBadge({ source }: { source: string }) {
  return (
    <span className="chip border border-agri-700/15 bg-agri-50 text-agri-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
      {source}
    </span>
  )
}

export default function NewsCard({
  item,
  bookmarked,
  onToggleBookmark,
  onTagClick,
  variant = 'default',
}: NewsCardProps) {
  const [showHighlights, setShowHighlights] = useState(false)

  if (variant === 'compact') {
    return (
      <li className="group -mx-2 flex items-start gap-3 rounded-xl border-b border-agri-900/[0.06] px-2 py-3 last:border-b-0 hover:bg-agri-50/60 dark:border-white/[0.06] dark:hover:bg-white/[0.03]">
        <span className="mt-0.5">
          <ScoreBadge score={item.score} small />
        </span>
        <div className="min-w-0 flex-1">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 text-[13.5px] font-medium leading-snug text-ink transition-colors hover:text-agri dark:text-slate-100 dark:hover:text-emerald-300"
            title={item.title_en}
          >
            {item.title_en}
          </a>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted dark:text-slate-400">
            <span>{item.source}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDate(item.published_at)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleBookmark(item)}
          aria-label={bookmarked ? '取消收藏' : '收藏此条'}
          title={bookmarked ? '取消收藏' : '收藏此条'}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all active:scale-90 ${
            bookmarked
              ? 'text-agri dark:text-emerald-300'
              : 'text-gray-300 hover:bg-agri-50 hover:text-agri dark:text-slate-600 dark:hover:bg-white/5 dark:hover:text-emerald-300'
          }`}
        >
          {bookmarked ? <BookmarkFilledIcon className="h-4 w-4" /> : <BookmarkIcon className="h-4 w-4" />}
        </button>
      </li>
    )
  }

  const isHeadline = variant === 'headline'

  return (
    <article
      className={`card card-hover flex h-full flex-col p-5 ${
        isHeadline
          ? 'border-t-[3px] border-t-harvest bg-gradient-to-br from-white via-white to-agri-50/70 dark:from-night-card dark:via-night-card dark:to-[#0B2A1B]'
          : ''
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <SourceBadge source={item.source} />
        <span className="chip bg-[#F1F0E8] text-muted dark:bg-white/5 dark:text-slate-300">
          {CHANNEL_LABELS[item.channel]}
        </span>
        <ScoreBadge score={item.score} />
      </div>

      <h3
        className={`font-semibold leading-snug text-ink dark:text-slate-100 ${
          isHeadline ? 'font-display text-xl font-bold sm:text-[22px]' : 'text-base'
        }`}
      >
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="transition-colors hover:text-agri dark:hover:text-emerald-300"
          title={item.title_en}
        >
          {item.title_en}
          <ExternalIcon className="ml-1.5 inline-block h-3.5 w-3.5 align-baseline text-muted/70 dark:text-slate-500" />
        </a>
      </h3>

      <p className="mt-2.5 line-clamp-3 text-sm leading-7 text-muted dark:text-slate-300">
        {item.summary_zh}
      </p>

      {showHighlights && (
        <ul className="mt-3 space-y-1.5 rounded-xl bg-agri-50/70 p-3 text-xs leading-relaxed text-ink ring-1 ring-inset ring-agri-700/10 dark:bg-white/5 dark:text-slate-200 dark:ring-white/10">
          {item.highlights_zh.map((highlight, index) => (
            <li key={index} className="flex gap-2">
              <span className="text-harvest" aria-hidden="true">
                •
              </span>
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick(tag)}
              className="inline-flex items-center rounded-full bg-[#F8F7F2] px-2.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-inset ring-agri-900/[0.07] transition-all hover:bg-agri hover:text-white hover:ring-agri dark:bg-white/5 dark:text-slate-300 dark:ring-white/10 dark:hover:bg-emerald-700 dark:hover:text-white"
              title={`按标签“${tag}”筛选`}
            >
              #{tag}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-agri-900/[0.07] pt-3 dark:border-white/10">
          <time className="text-xs text-muted dark:text-slate-400" dateTime={item.published_at}>
            {formatDate(item.published_at)}
          </time>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHighlights((value) => !value)}
              aria-expanded={showHighlights}
              className="inline-flex items-center gap-0.5 rounded-md px-1 py-1 text-xs font-semibold text-agri transition-colors hover:text-harvest-dark dark:text-emerald-300 dark:hover:text-harvest"
            >
              亮点
              <ChevronRightIcon
                className={`h-3.5 w-3.5 transition-transform ${showHighlights ? 'rotate-90' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(item)}
              aria-label={bookmarked ? '取消收藏' : '收藏此条'}
              title={bookmarked ? '取消收藏' : '收藏此条'}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                bookmarked
                  ? 'bg-agri text-white shadow-sm hover:bg-agri-dark dark:bg-emerald-700 dark:hover:bg-emerald-600'
                  : 'border border-agri-900/10 bg-white text-muted hover:border-agri hover:text-agri dark:border-white/10 dark:bg-transparent dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300'
              }`}
            >
              {bookmarked ? <BookmarkFilledIcon className="h-3.5 w-3.5" /> : <BookmarkIcon className="h-3.5 w-3.5" />}
              {bookmarked ? '已收藏' : '收藏'}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

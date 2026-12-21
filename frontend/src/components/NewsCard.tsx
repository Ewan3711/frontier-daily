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
      ? 'bg-rose-600 text-white'
      : score >= 80
        ? 'bg-agri text-white dark:bg-emerald-700'
        : 'bg-agri-light text-agri-dark dark:bg-slate-700 dark:text-emerald-200'
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded font-bold ${tone} ${
        small ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      }`}
      title={`推荐权重 ${score}/100`}
    >
      {score}
    </span>
  )
}

function SourceBadge({ source }: { source: string }) {
  return (
    <span className="chip border border-agri/20 bg-agri-light text-agri-dark dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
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
      <li className="group flex gap-3 border-b border-dashed border-gray-200 py-2.5 last:border-b-0 dark:border-slate-800">
        <ScoreBadge score={item.score} small />
        <div className="min-w-0 flex-1">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 text-sm font-medium leading-snug text-ink transition-colors hover:text-agri dark:text-slate-100 dark:hover:text-emerald-300"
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
          className={`h-7 w-7 shrink-0 rounded p-1.5 transition-colors ${
            bookmarked
              ? 'text-agri dark:text-emerald-300'
              : 'text-gray-300 hover:bg-agri-light hover:text-agri dark:text-slate-600 dark:hover:text-emerald-300'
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
      className={`card flex h-full flex-col p-4 transition-shadow hover:shadow-md ${
        isHeadline
          ? 'border-l-4 border-l-agri bg-agri-light/40 dark:bg-emerald-950/30'
          : ''
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <SourceBadge source={item.source} />
        <span className="chip bg-gray-100 text-muted dark:bg-slate-800 dark:text-slate-300">
          {CHANNEL_LABELS[item.channel]}
        </span>
        <ScoreBadge score={item.score} />
      </div>

      <h3
        className={`font-semibold leading-snug text-ink dark:text-slate-100 ${
          isHeadline ? 'text-lg' : 'text-base'
        }`}
      >
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="transition-colors hover:text-agri hover:underline dark:hover:text-emerald-300"
          title={item.title_en}
        >
          {item.title_en}
          <ExternalIcon className="ml-1 inline-block h-3.5 w-3.5 align-baseline text-muted" />
        </a>
      </h3>

      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted dark:text-slate-300">
        {item.summary_zh}
      </p>

      {showHighlights && (
        <ul className="mt-2 space-y-1 rounded bg-agri-light/60 p-2.5 text-xs leading-relaxed text-ink dark:bg-slate-800 dark:text-slate-200">
          {item.highlights_zh.map((highlight, index) => (
            <li key={index} className="flex gap-1.5">
              <span className="text-agri dark:text-emerald-400">•</span>
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-3">
        <div className="flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick(tag)}
              className="chip bg-white text-muted ring-1 ring-inset ring-gray-200 transition-colors hover:bg-agri hover:text-white hover:ring-agri dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-emerald-700 dark:hover:text-white"
              title={`按标签“${tag}”筛选`}
            >
              #{tag}
            </button>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 dark:border-slate-800">
          <time className="text-xs text-muted dark:text-slate-400" dateTime={item.published_at}>
            {formatDate(item.published_at)}
          </time>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHighlights((value) => !value)}
              aria-expanded={showHighlights}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-agri transition-colors hover:text-agri-dark dark:text-emerald-300"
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
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                bookmarked
                  ? 'bg-agri text-white dark:bg-emerald-700'
                  : 'border border-gray-200 text-muted hover:border-agri hover:text-agri dark:border-slate-700 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300'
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

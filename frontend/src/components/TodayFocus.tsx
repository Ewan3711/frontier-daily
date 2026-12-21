import type { DailyData, NewsItem } from '../types'
import { sortByScore } from '../utils/filter'
import DigestCard from './DigestCard'
import NewsCard from './NewsCard'

interface TodayFocusProps {
  data: DailyData
  bookmarkedIds: Set<string>
  onToggleBookmark: (item: NewsItem) => void
  onTagClick: (tag: string) => void
}

export default function TodayFocus({
  data,
  bookmarkedIds,
  onToggleBookmark,
  onTagClick,
}: TodayFocusProps) {
  const ranked = sortByScore(data.items)
  const headline = ranked[0]
  const express = ranked.slice(1, 7)

  if (!headline) return null

  return (
    <section aria-labelledby="focus-heading">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="section-kicker">Daily Focus</p>
          <h2 id="focus-heading" className="section-title">
            今日聚焦
          </h2>
        </div>
        <p className="pb-1 text-xs tracking-wide text-muted dark:text-slate-400">
          {data.date} · 共 {data.items.length} 条精选
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <DigestCard
            summary={data.digest_summary}
            date={data.date}
            generatedAt={data.generated_at}
          />
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted dark:text-slate-400">
              <span className="h-px w-5 bg-harvest" aria-hidden="true" />
              今日最高分头条
            </h3>
            <NewsCard
              item={headline}
              variant="headline"
              bookmarked={bookmarkedIds.has(headline.id)}
              onToggleBookmark={onToggleBookmark}
              onTagClick={onTagClick}
            />
          </div>
        </div>

        <aside className="card p-5 lg:col-span-1">
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-agri-900/10 pb-3 dark:border-night-line">
            <h3 className="flex items-center gap-2 font-display text-[17px] font-bold text-ink dark:text-slate-100">
              <span className="h-4 w-1 rounded-full bg-harvest" aria-hidden="true" />
              高权重速递
            </h3>
            <span className="text-[11px] tracking-wide text-muted dark:text-slate-400">
              按 score 降序
            </span>
          </div>
          <ul>
            {express.map((item) => (
              <NewsCard
                key={item.id}
                item={item}
                variant="compact"
                bookmarked={bookmarkedIds.has(item.id)}
                onToggleBookmark={onToggleBookmark}
                onTagClick={onTagClick}
              />
            ))}
          </ul>
        </aside>
      </div>
    </section>
  )
}

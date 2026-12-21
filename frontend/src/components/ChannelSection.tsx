import { CHANNEL_LABELS } from '../config'
import type { Channel, NewsItem } from '../types'
import { ChevronRightIcon, WheatIcon } from './Icons'
import NewsCard from './NewsCard'

interface ChannelSectionProps {
  channel: Channel
  items: NewsItem[]
  bookmarkedIds: Set<string>
  onToggleBookmark: (item: NewsItem) => void
  onTagClick: (tag: string) => void
  onMore: (channel: Channel) => void
  limit?: number
}

export default function ChannelSection({
  channel,
  items,
  bookmarkedIds,
  onToggleBookmark,
  onTagClick,
  onMore,
  limit = 5,
}: ChannelSectionProps) {
  return (
    <section className="card card-hover flex flex-col p-5" aria-labelledby={`channel-${channel}`}>
      <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-agri-900/10 pb-3 dark:border-night-line">
        <h3
          id={`channel-${channel}`}
          className="flex items-center gap-2.5 text-[16.5px] font-bold text-ink dark:text-slate-100"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-agri-50 text-agri ring-1 ring-inset ring-agri-700/10 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60">
            <WheatIcon className="h-4 w-4" />
          </span>
          {CHANNEL_LABELS[channel]}
          <span className="chip bg-harvest-light text-[11px] font-medium text-harvest-dark dark:bg-harvest/15 dark:text-[#F0C28E]">
            {items.length} 条
          </span>
        </h3>
        <button
          type="button"
          onClick={() => onMore(channel)}
          className="group inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-agri transition-colors hover:text-harvest-dark dark:text-emerald-300 dark:hover:text-harvest"
        >
          更多
          <ChevronRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
      {items.length > 0 ? (
        <ul>
          {items.slice(0, limit).map((item) => (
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
      ) : (
        <p className="py-8 text-center text-sm text-muted dark:text-slate-400">本频道暂无资讯</p>
      )}
    </section>
  )
}

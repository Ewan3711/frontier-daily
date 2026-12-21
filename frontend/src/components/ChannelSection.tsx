import { CHANNEL_LABELS } from '../config'
import type { Channel, NewsItem } from '../types'
import { ChevronRightIcon } from './Icons'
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
    <section className="card flex flex-col p-4" aria-labelledby={`channel-${channel}`}>
      <div className="mb-2 flex items-center justify-between border-b-2 border-agri/10 pb-2">
        <h3 id={`channel-${channel}`} className="flex items-center gap-2 text-base font-bold text-ink dark:text-slate-100">
          <span className="h-4 w-1 rounded bg-agri dark:bg-emerald-500" />
          {CHANNEL_LABELS[channel]}
          <span className="text-xs font-normal text-muted dark:text-slate-400">{items.length} 条</span>
        </h3>
        <button
          type="button"
          onClick={() => onMore(channel)}
          className="inline-flex items-center gap-0.5 text-xs font-medium text-agri transition-colors hover:text-agri-dark dark:text-emerald-300"
        >
          更多
          <ChevronRightIcon className="h-3.5 w-3.5" />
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

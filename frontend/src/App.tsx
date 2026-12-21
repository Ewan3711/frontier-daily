import { useCallback, useEffect, useMemo, useState } from 'react'
import { ALL_CHANNELS, CHANNEL_LABELS, SITE_CONFIG } from './config'
import type { ArchiveIndex, Channel, ChannelFilter, DailyData, NewsItem } from './types'
import { collectTags, filterByChannel, filterByTag, getChannelItems, sortByScore } from './utils/filter'
import { searchItems } from './utils/search'
import {
  exportBookmarks,
  importBookmarks,
  loadBookmarks,
  saveBookmarks,
  type ImportResult,
} from './utils/bookmarks'
import BookmarkDrawer from './components/BookmarkDrawer'
import ChannelSection from './components/ChannelSection'
import Footer from './components/Footer'
import { FilterIcon, TagIcon } from './components/Icons'
import Header from './components/Header'
import NavBar from './components/NavBar'
import NewsCard from './components/NewsCard'
import TodayFocus from './components/TodayFocus'

const THEME_KEY = 'frontier-daily-theme'

export default function App() {
  const [index, setIndex] = useState<ArchiveIndex | null>(null)
  const [currentDate, setCurrentDate] = useState('')
  const [dailyData, setDailyData] = useState<DailyData | null>(null)
  const [loadError, setLoadError] = useState('')

  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const [bookmarks, setBookmarks] = useState<NewsItem[]>(() => loadBookmarks())
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem(THEME_KEY) === 'dark',
  )

  // 日期归档索引
  useEffect(() => {
    let cancelled = false
    fetch(SITE_CONFIG.indexPath)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<ArchiveIndex>
      })
      .then((data) => {
        if (cancelled) return
        setIndex(data)
        setCurrentDate(data.latest || data.dates[0] || '')
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(`加载日期索引失败：${error instanceof Error ? error.message : String(error)}`)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // 当前日期对应的日报数据
  useEffect(() => {
    if (!currentDate) return
    let cancelled = false
    setDailyData(null)
    fetch(`./data/${currentDate}.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<DailyData>
      })
      .then((data) => {
        if (cancelled) return
        setDailyData(data)
        setLoadError('')
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(`加载 ${currentDate} 的数据失败：${error instanceof Error ? error.message : String(error)}`)
      })
    return () => {
      cancelled = true
    }
  }, [currentDate])

  // 深色模式持久化
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light')
  }, [darkMode])

  // 收藏快照持久化
  useEffect(() => {
    saveBookmarks(bookmarks)
  }, [bookmarks])

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((item) => item.id)), [bookmarks])

  const handleToggleBookmark = useCallback((item: NewsItem) => {
    setBookmarks((previous) =>
      previous.some((entry) => entry.id === item.id)
        ? previous.filter((entry) => entry.id !== item.id)
        : [...previous, item],
    )
  }, [])

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((previous) => previous.filter((entry) => entry.id !== id))
  }, [])

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  const handleChannelChange = useCallback((value: ChannelFilter) => {
    setChannelFilter(value)
    setTagFilter(null)
    setQuery('')
    scrollToTop()
  }, [])

  const handleTagClick = useCallback((tag: string) => {
    setTagFilter(tag)
    setChannelFilter('all')
    setQuery('')
    setDrawerOpen(false)
    scrollToTop()
  }, [])

  const handleMore = useCallback((channel: Channel) => {
    setChannelFilter(channel)
    setTagFilter(null)
    setQuery('')
    scrollToTop()
  }, [])

  const handleClearFilters = useCallback(() => {
    setChannelFilter('all')
    setTagFilter(null)
    setQuery('')
  }, [])

  const handleImport = useCallback(
    (text: string): ImportResult => {
      const result = importBookmarks(text, bookmarks)
      if (result.added > 0 || result.duplicates > 0 || result.invalid > 0) {
        setBookmarks(result.merged)
      }
      return result
    },
    [bookmarks],
  )

  const filteredItems = useMemo(() => {
    if (!dailyData) return []
    let items = filterByChannel(dailyData.items, channelFilter)
    if (tagFilter) items = filterByTag(items, tagFilter)
    if (query.trim()) items = searchItems(items, query)
    return sortByScore(items)
  }, [dailyData, channelFilter, tagFilter, query])

  const popularTags = useMemo(
    () => (dailyData ? collectTags(dailyData.items).slice(0, 30) : []),
    [dailyData],
  )

  const isFiltered = channelFilter !== 'all' || Boolean(tagFilter) || query.trim().length > 0
  const filterTitle = tagFilter
    ? `标签：${tagFilter}`
    : channelFilter !== 'all'
      ? CHANNEL_LABELS[channelFilter]
      : `搜索：${query.trim()}`

  return (
    <div className="min-h-screen bg-page text-ink dark:bg-night dark:text-slate-100">
      <Header
        currentDate={currentDate}
        dates={index?.dates ?? []}
        onDateChange={setCurrentDate}
        query={query}
        onQueryChange={setQuery}
        bookmarkCount={bookmarks.length}
        onOpenBookmarks={() => setDrawerOpen(true)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((value) => !value)}
      />
      <NavBar active={channelFilter} onChange={handleChannelChange} />

      <main className="mx-auto max-w-[1360px] px-4 py-7 sm:px-6 sm:py-9">
        {loadError && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {loadError}
          </div>
        )}

        {!dailyData ? (
          <div className="card flex flex-col items-center gap-3 p-16 text-center text-sm text-muted dark:text-slate-400">
            <span
              className="h-8 w-8 animate-spin rounded-full border-2 border-agri/20 border-t-agri dark:border-emerald-300/20 dark:border-t-emerald-300"
              aria-hidden="true"
            />
            正在加载资讯数据…
          </div>
        ) : isFiltered ? (
          <section aria-labelledby="result-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="section-kicker">Search &amp; Filter</p>
                <h2 id="result-heading" className="section-title">
                  {filterTitle}
                </h2>
                <p className="mt-1.5 text-sm text-muted dark:text-slate-400">
                  共 {filteredItems.length} 条结果
                  {tagFilter && ` · 标签筛选`}
                  {query.trim() && ` · 关键词“${query.trim()}”`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 rounded-full border border-agri-700/20 bg-white px-4 py-2 text-sm font-medium text-agri transition-all hover:border-agri hover:bg-agri hover:text-white active:scale-95 dark:border-emerald-800 dark:bg-night-card dark:text-emerald-300 dark:hover:bg-emerald-700 dark:hover:text-white"
              >
                <FilterIcon className="h-4 w-4" />
                清除筛选
              </button>
            </div>

            {filteredItems.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredItems.map((item) => (
                  <NewsCard
                    key={item.id}
                    item={item}
                    bookmarked={bookmarkedIds.has(item.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onTagClick={handleTagClick}
                  />
                ))}
              </div>
            ) : (
              <div className="card flex flex-col items-center gap-2.5 p-16 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-agri-50 text-agri/35 ring-1 ring-inset ring-agri-700/10 dark:bg-white/5 dark:text-emerald-300/35 dark:ring-white/10">
                  <FilterIcon className="h-8 w-8" />
                </span>
                <p className="mt-1 text-base font-semibold text-ink dark:text-slate-200">没有找到匹配的资讯</p>
                <p className="text-sm text-muted dark:text-slate-400">
                  试试更换关键词，或清除当前筛选条件。
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-2 rounded-xl bg-agri px-5 py-2 text-sm font-medium text-white transition-all hover:bg-agri-dark active:scale-95 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  清除筛选
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            <TodayFocus
              data={dailyData}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              onTagClick={handleTagClick}
            />

            <section aria-labelledby="channels-heading" className="mt-12">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="section-kicker">Channel Matrix</p>
                  <h2 id="channels-heading" className="section-title">
                    频道矩阵
                  </h2>
                </div>
                <p className="pb-1 text-xs tracking-wide text-muted dark:text-slate-400">
                  六大垂直领域 · 每日更新
                </p>
              </div>
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {ALL_CHANNELS.map((channel) => (
                  <ChannelSection
                    key={channel}
                    channel={channel}
                    items={getChannelItems(dailyData.items, channel)}
                    bookmarkedIds={bookmarkedIds}
                    onToggleBookmark={handleToggleBookmark}
                    onTagClick={handleTagClick}
                    onMore={handleMore}
                  />
                ))}
              </div>
            </section>

            {popularTags.length > 0 && (
              <section aria-labelledby="tags-heading" className="mt-12">
                <div className="mb-5">
                  <p className="section-kicker">Trending Topics</p>
                  <h2 id="tags-heading" className="section-title">
                    热门标签
                  </h2>
                </div>
                <div className="card flex flex-wrap gap-2 p-5">
                  {popularTags.map(({ tag, count }) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagClick(tag)}
                      className="inline-flex items-center gap-1 rounded-full border border-agri-900/10 bg-[#FBFAF5] px-3 py-1.5 text-xs font-medium text-muted transition-all hover:-translate-y-0.5 hover:border-agri hover:bg-agri hover:text-white dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-emerald-600 dark:hover:bg-emerald-700 dark:hover:text-white"
                    >
                      <TagIcon className="h-3 w-3 text-harvest dark:text-harvest" />
                      {tag}
                      <span className="text-[11px] opacity-55">×{count}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer generatedAt={dailyData?.generated_at ?? ''} />

      <BookmarkDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        bookmarks={bookmarks}
        onRemove={handleRemoveBookmark}
        onClear={() => setBookmarks([])}
        onExport={() => exportBookmarks(bookmarks)}
        onImport={handleImport}
        onTagClick={handleTagClick}
      />
    </div>
  )
}

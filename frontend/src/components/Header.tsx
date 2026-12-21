import { SITE_CONFIG } from '../config'
import {
  BookmarkIcon,
  CalendarIcon,
  MoonIcon,
  RssIcon,
  SearchIcon,
  SunIcon,
} from './Icons'

interface HeaderProps {
  currentDate: string
  dates: string[]
  onDateChange: (date: string) => void
  query: string
  onQueryChange: (query: string) => void
  bookmarkCount: number
  onOpenBookmarks: () => void
  darkMode: boolean
  onToggleDarkMode: () => void
}

export default function Header({
  currentDate,
  dates,
  onDateChange,
  query,
  onQueryChange,
  bookmarkCount,
  onOpenBookmarks,
  darkMode,
  onToggleDarkMode,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        {/* 站点标识 */}
        <div className="mr-auto flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-agri text-white shadow-sm dark:bg-emerald-700">
            <span className="text-xl font-serif leading-none">前</span>
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-agri dark:text-emerald-300 sm:text-xl">
              {SITE_CONFIG.name}
            </h1>
            <p className="hidden text-[11px] tracking-wide text-muted sm:block">
              {SITE_CONFIG.tagline}
            </p>
          </div>
        </div>

        {/* 日期归档切换 */}
        <label className="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800">
          <CalendarIcon className="h-4 w-4 text-agri dark:text-emerald-300" />
          <select
            aria-label="选择浏览日期"
            className="cursor-pointer bg-transparent text-sm font-medium text-ink outline-none dark:text-slate-100"
            value={currentDate}
            onChange={(event) => onDateChange(event.target.value)}
          >
            {dates.length > 0 ? (
              dates.map((date) => (
                <option key={date} value={date} className="text-ink dark:bg-slate-800 dark:text-slate-100">
                  {date}
                </option>
              ))
            ) : (
              <option value={currentDate}>{currentDate}</option>
            )}
          </select>
        </label>

        {/* 全局搜索 */}
        <div className="relative order-last w-full sm:order-none sm:w-56 lg:w-72">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="关键词搜索"
            placeholder="搜索标题、摘要、来源或标签…"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            className="w-full rounded-md border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-gray-400 focus:border-agri focus:outline-none focus:ring-1 focus:ring-agri dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        {/* 收藏夹入口 */}
        <button
          type="button"
          onClick={onOpenBookmarks}
          aria-label={`打开收藏夹，已收藏 ${bookmarkCount} 条`}
          className="relative inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-agri hover:text-agri dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
        >
          <BookmarkIcon className="h-4 w-4" />
          <span className="hidden sm:inline">收藏夹</span>
          {bookmarkCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-agri px-1 text-[11px] font-bold text-white dark:bg-emerald-600">
              {bookmarkCount > 99 ? '99+' : bookmarkCount}
            </span>
          )}
        </button>

        {/* RSS 订阅 */}
        <a
          href={SITE_CONFIG.rssPath}
          target="_blank"
          rel="noopener noreferrer"
          title="RSS 订阅"
          aria-label="RSS 订阅（新窗口打开）"
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-agri hover:text-agri dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
        >
          <RssIcon className="h-4 w-4 text-orange-500" />
          <span className="hidden sm:inline">RSS</span>
        </a>

        {/* 深色模式切换 */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          title={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          className="icon-btn border border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800"
        >
          {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  )
}

import { SITE_CONFIG } from '../config'
import {
  BookmarkIcon,
  CalendarIcon,
  MoonIcon,
  RssIcon,
  SearchIcon,
  SunIcon,
  WheatIcon,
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
    <header className="relative z-20 overflow-hidden bg-gradient-to-r from-agri-950 via-agri-900 to-agri-800 text-white dark:from-[#03170F] dark:via-[#052416] dark:to-[#07311F]">
      <div
        className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-harvest/25 blur-3xl"
        aria-hidden="true"
      />
      <WheatIcon
        className="pointer-events-none absolute right-28 -top-10 hidden h-40 w-40 rotate-12 text-white/[0.07] lg:block"
        strokeWidth={1}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-harvest/70 to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-3 gap-y-3 px-4 py-4 sm:px-6">
        {/* 站点标识 */}
        <div className="mr-auto flex min-w-0 items-center gap-3">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-agri-800 shadow-lg shadow-black/20">
            <span className="font-display text-2xl font-bold leading-none">前</span>
            <span
              className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-harvest ring-2 ring-agri-900"
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold tracking-tight text-white sm:text-[22px]">
              {SITE_CONFIG.name}
            </h1>
            <p className="mt-0.5 hidden text-[11px] tracking-[0.14em] text-emerald-100/65 sm:block">
              {SITE_CONFIG.tagline}
            </p>
          </div>
        </div>

        {/* 日期归档切换 */}
        <label className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-sm text-white backdrop-blur-sm transition-colors hover:bg-white/15 focus-within:border-harvest/70">
          <CalendarIcon className="h-4 w-4 text-harvest-light" />
          <select
            aria-label="选择浏览日期"
            className="cursor-pointer bg-transparent text-sm font-medium text-white outline-none"
            value={currentDate}
            onChange={(event) => onDateChange(event.target.value)}
          >
            {dates.length > 0 ? (
              dates.map((date) => (
                <option key={date} value={date} className="text-ink">
                  {date}
                </option>
              ))
            ) : (
              <option value={currentDate} className="text-ink">
                {currentDate}
              </option>
            )}
          </select>
        </label>

        {/* 全局搜索 */}
        <div className="relative order-last w-full sm:order-none sm:w-52 lg:w-64">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/60" />
          <input
            type="search"
            aria-label="关键词搜索"
            placeholder="搜索标题、摘要、来源或标签…"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            className="w-full rounded-xl border border-white/15 bg-white/10 py-2 pl-9 pr-3 text-sm text-white placeholder:text-emerald-100/50 outline-none backdrop-blur-sm transition-colors focus:border-harvest/70 focus:bg-white/15"
          />
        </div>

        {/* 收藏夹入口 */}
        <button
          type="button"
          onClick={onOpenBookmarks}
          aria-label={`打开收藏夹，已收藏 ${bookmarkCount} 条`}
          className="relative inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-medium text-white transition-all hover:border-white/25 hover:bg-white/15 active:scale-95"
        >
          <BookmarkIcon className="h-4 w-4" />
          <span className="hidden sm:inline">收藏夹</span>
          {bookmarkCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-harvest px-1 text-[11px] font-bold text-white ring-2 ring-agri-900">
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-medium text-white transition-all hover:border-white/25 hover:bg-white/15 active:scale-95"
        >
          <RssIcon className="h-4 w-4 text-[#F3B46A]" />
          <span className="hidden sm:inline">RSS</span>
        </a>

        {/* 深色模式切换 */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          title={darkMode ? '切换到浅色模式' : '切换到深色模式'}
          className="icon-btn border border-white/15 bg-white/10 text-white hover:bg-white/15 hover:text-white"
        >
          {darkMode ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  )
}

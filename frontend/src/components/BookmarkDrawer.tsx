import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { NewsItem } from '../types'
import type { ImportResult } from '../utils/bookmarks'
import {
  BookmarkIcon,
  CloseIcon,
  DownloadIcon,
  TrashIcon,
  UploadIcon,
  WheatIcon,
} from './Icons'
import NewsCard from './NewsCard'

interface BookmarkDrawerProps {
  open: boolean
  onClose: () => void
  bookmarks: NewsItem[]
  onRemove: (id: string) => void
  onClear: () => void
  onExport: () => void
  onImport: (text: string) => ImportResult
  onTagClick: (tag: string) => void
}

export default function BookmarkDrawer({
  open,
  onClose,
  bookmarks,
  onRemove,
  onClear,
  onExport,
  onImport,
  onTagClick,
}: BookmarkDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const result = onImport(text)
      const parts = [`新增 ${result.added} 条`]
      if (result.duplicates > 0) parts.push(`重复跳过 ${result.duplicates} 条`)
      if (result.invalid > 0) parts.push(`格式错误 ${result.invalid} 条`)
      const detail = result.errors.slice(0, 2).join(' ')
      setMessage({
        text: `导入完成：${parts.join('，')}。${detail}`,
        error: result.added === 0 && result.errors.length > 0,
      })
    } catch {
      setMessage({ text: '读取文件失败，请重试。', error: true })
    }
    event.target.value = ''
  }

  function handleClear() {
    if (bookmarks.length === 0) return
    if (window.confirm(`确定清空全部 ${bookmarks.length} 条收藏吗？此操作不可撤销。`)) {
      onClear()
      setMessage({ text: '已清空全部收藏。', error: false })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="收藏夹">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative ml-auto flex h-full w-full max-w-xl flex-col bg-[#FBFAF6] shadow-2xl dark:bg-night-card">
        {/* 抽屉头部 */}
        <div className="relative flex items-center justify-between gap-3 overflow-hidden bg-gradient-to-r from-agri-900 to-agri-700 px-5 py-4 text-white dark:from-[#052417] dark:to-[#0A3A24]">
          <WheatIcon
            className="pointer-events-none absolute -right-4 -top-8 h-32 w-32 rotate-12 text-white/[0.08]"
            strokeWidth={1}
          />
          <h2 className="relative flex items-center gap-2 font-display text-lg font-bold text-white">
            <BookmarkIcon className="h-5 w-5 text-harvest-light" />
            我的收藏夹
            <span className="chip bg-white/10 text-white ring-1 ring-inset ring-white/20">
              {bookmarks.length} 条
            </span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭收藏夹"
            className="icon-btn relative text-white/80 hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* 工具栏 */}
        <div className="flex flex-wrap gap-2 border-b border-agri-900/10 bg-white/70 px-5 py-3 dark:border-night-line dark:bg-night-soft/60">
          <button
            type="button"
            onClick={onExport}
            disabled={bookmarks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-agri-900/10 bg-white px-3 py-1.5 text-sm font-medium text-ink transition-all hover:border-agri hover:text-agri active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-night-card dark:text-slate-100"
          >
            <DownloadIcon className="h-4 w-4" />
            导出 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-agri-900/10 bg-white px-3 py-1.5 text-sm font-medium text-ink transition-all hover:border-agri hover:text-agri active:scale-95 dark:border-white/10 dark:bg-night-card dark:text-slate-100"
          >
            <UploadIcon className="h-4 w-4" />
            导入 JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="选择收藏备份 JSON 文件"
          />
          <button
            type="button"
            onClick={handleClear}
            disabled={bookmarks.length === 0}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900 dark:bg-night-card dark:text-rose-400"
          >
            <TrashIcon className="h-4 w-4" />
            清空
          </button>
        </div>

        {message && (
          <div
            className={`mx-5 mt-3 rounded-xl px-3 py-2 text-xs ${
              message.error
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                : 'bg-agri-50 text-agri-800 ring-1 ring-inset ring-agri-700/10 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* 收藏列表 */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {bookmarks.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2.5 text-center text-muted dark:text-slate-400">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-agri-50 text-agri/40 ring-1 ring-inset ring-agri-700/10 dark:bg-white/5 dark:text-emerald-300/40 dark:ring-white/10">
                <BookmarkIcon className="h-8 w-8" />
              </span>
              <p className="mt-1 text-sm font-medium text-ink dark:text-slate-200">还没有收藏任何资讯</p>
              <p className="text-xs">在资讯卡片上点击“收藏”即可保存完整快照</p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookmarks.map((item) => (
                <NewsCard
                  key={item.id}
                  item={item}
                  bookmarked
                  onToggleBookmark={() => onRemove(item.id)}
                  onTagClick={onTagClick}
                />
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

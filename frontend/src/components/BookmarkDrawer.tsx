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
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative ml-auto flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-slate-900">
        {/* 抽屉头部 */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink dark:text-slate-100">
            <BookmarkIcon className="h-5 w-5 text-agri dark:text-emerald-300" />
            我的收藏夹
            <span className="chip bg-agri-light text-agri-dark dark:bg-slate-800 dark:text-emerald-300">
              {bookmarks.length} 条
            </span>
          </h2>
          <button type="button" onClick={onClose} aria-label="关闭收藏夹" className="icon-btn">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* 工具栏 */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 bg-page px-5 py-3 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            onClick={onExport}
            disabled={bookmarks.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-agri hover:text-agri disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <DownloadIcon className="h-4 w-4" />
            导出 JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-agri hover:text-agri dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
            className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900 dark:bg-slate-800 dark:text-rose-400"
          >
            <TrashIcon className="h-4 w-4" />
            清空
          </button>
        </div>

        {message && (
          <div
            className={`mx-5 mt-3 rounded-md px-3 py-2 text-xs ${
              message.error
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                : 'bg-agri-light text-agri-dark dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* 收藏列表 */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {bookmarks.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted dark:text-slate-400">
              <BookmarkIcon className="h-10 w-10 text-gray-300 dark:text-slate-700" />
              <p className="text-sm">还没有收藏任何资讯</p>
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

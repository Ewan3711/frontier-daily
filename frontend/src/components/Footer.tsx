import { SITE_CONFIG } from '../config'
import { formatDateTime } from '../utils/format'
import { RssIcon } from './Icons'

interface FooterProps {
  generatedAt: string
}

export default function Footer({ generatedAt }: FooterProps) {
  return (
    <footer className="mt-10 border-t-4 border-agri bg-white dark:border-emerald-800 dark:bg-slate-900">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-8 sm:px-6 md:grid-cols-3">
        <div>
          <h3 className="text-base font-bold text-agri dark:text-emerald-300">{SITE_CONFIG.name}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-slate-400">
            {SITE_CONFIG.description}
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold text-ink dark:text-slate-200">数据信息</h4>
          <p className="mt-2 text-sm text-muted dark:text-slate-400">
            数据更新时间：{generatedAt ? formatDateTime(generatedAt) : '—'}
          </p>
          <p className="mt-1 text-xs text-muted dark:text-slate-500">
            来源：arXiv / GitHub / Hugging Face 等公开渠道
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold text-ink dark:text-slate-200">相关链接</h4>
          <ul className="mt-2 space-y-2 text-sm">
            <li>
              <a
                href={SITE_CONFIG.rssPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-agri hover:underline dark:text-emerald-300"
              >
                <RssIcon className="h-4 w-4 text-orange-500" />
                RSS 订阅源
              </a>
            </li>
            <li>
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-agri hover:underline dark:text-emerald-300"
              >
                {SITE_CONFIG.githubLabel}（占位）
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-100 py-4 text-center text-xs text-muted dark:border-slate-800 dark:text-slate-500">
        © 2026 {SITE_CONFIG.name} · 仅供学术与科技资讯聚合演示
      </div>
    </footer>
  )
}

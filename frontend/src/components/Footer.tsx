import { SITE_CONFIG } from '../config'
import { formatDateTime } from '../utils/format'
import { RssIcon, WheatIcon } from './Icons'

interface FooterProps {
  generatedAt: string
}

export default function Footer({ generatedAt }: FooterProps) {
  return (
    <footer className="relative mt-14 overflow-hidden bg-gradient-to-b from-[#063D29] to-[#042A1C] text-emerald-50/75 dark:from-[#04160E] dark:to-[#030D09]">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-harvest via-[#F0C58E] to-agri-400"
        aria-hidden="true"
      />
      <WheatIcon
        className="pointer-events-none absolute -right-6 -top-10 h-56 w-56 rotate-12 text-white/[0.04]"
        strokeWidth={1}
      />

      <div className="relative mx-auto grid max-w-[1360px] gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-harvest-light ring-1 ring-inset ring-white/15">
              <WheatIcon className="h-4 w-4" />
            </span>
            <h3 className="font-display text-lg font-bold tracking-tight text-white">
              {SITE_CONFIG.name}
            </h3>
          </div>
          <p className="mt-3 text-sm leading-7 text-emerald-50/65">{SITE_CONFIG.description}</p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-harvest-light/90">
            数据信息
          </h4>
          <p className="mt-3 text-sm leading-6 text-emerald-50/75">
            数据更新时间：{generatedAt ? formatDateTime(generatedAt) : '—'}
          </p>
          <p className="mt-1 text-xs leading-6 text-emerald-50/45">
            来源：arXiv / GitHub / Hugging Face 等公开渠道
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-harvest-light/90">
            相关链接
          </h4>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li>
              <a
                href={SITE_CONFIG.rssPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-emerald-50/80 transition-colors hover:text-harvest-light"
              >
                <RssIcon className="h-4 w-4 text-[#F3B46A]" />
                RSS 订阅源
              </a>
            </li>
            <li>
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-emerald-50/80 transition-colors hover:text-harvest-light"
              >
                {SITE_CONFIG.githubLabel}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1360px] flex-col items-center gap-1.5 px-4 py-5 text-center sm:px-6">
          <p className="text-[11px] tracking-wide text-emerald-50/45">
            © 2026 {SITE_CONFIG.name} · 仅供学术与科技资讯聚合演示
          </p>
          <p className="text-[13px] font-medium tracking-wide text-emerald-50/85">
            技术支持：张永月 农业工程与信息技术 2026121309
          </p>
        </div>
      </div>
    </footer>
  )
}

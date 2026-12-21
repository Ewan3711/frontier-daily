import { NAV_ITEMS } from '../config'
import type { ChannelFilter } from '../types'

interface NavBarProps {
  active: ChannelFilter
  onChange: (value: ChannelFilter) => void
}

export default function NavBar({ active, onChange }: NavBarProps) {
  return (
    <nav
      className="sticky top-0 z-30 border-b border-agri-900/10 bg-white/90 shadow-[0_4px_20px_-12px_rgba(6,56,37,0.35)] backdrop-blur-md dark:border-night-line dark:bg-night-card/90"
      aria-label="频道导航"
    >
      <div className="no-scrollbar mx-auto flex max-w-[1360px] items-stretch gap-0.5 overflow-x-auto px-3 sm:px-6">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.value
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onChange(item.value)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative shrink-0 whitespace-nowrap px-4 py-3.5 text-sm transition-colors duration-200 sm:px-5 ${
                isActive
                  ? 'font-semibold text-agri dark:text-emerald-200'
                  : 'font-medium text-muted hover:bg-agri-50/80 hover:text-agri dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-emerald-200'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-harvest sm:inset-x-5"
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

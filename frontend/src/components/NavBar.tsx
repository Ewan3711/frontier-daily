import { NAV_ITEMS } from '../config'
import type { ChannelFilter } from '../types'

interface NavBarProps {
  active: ChannelFilter
  onChange: (value: ChannelFilter) => void
}

export default function NavBar({ active, onChange }: NavBarProps) {
  return (
    <nav className="bg-agri shadow-sm dark:bg-emerald-950" aria-label="频道导航">
      <div className="no-scrollbar mx-auto flex max-w-[1440px] items-stretch overflow-x-auto px-2 sm:px-6">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.value
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onChange(item.value)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative shrink-0 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors sm:px-6 sm:text-base ${
                isActive
                  ? 'bg-agri-dark text-white dark:bg-emerald-800'
                  : 'text-emerald-50 hover:bg-agri-dark/60 hover:text-white dark:text-emerald-100 dark:hover:bg-emerald-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-1 bg-white/90 dark:bg-emerald-300" />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

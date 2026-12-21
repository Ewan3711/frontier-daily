import type { ReactNode, SVGProps } from 'react'

function Svg({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={18}
      height={18}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export const SearchIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
)

export const BookmarkIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z" />
  </Svg>
)

export const BookmarkFilledIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg fill="currentColor" {...props}>
    <path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1Z" />
  </Svg>
)

export const RssIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M4 11a9 9 0 0 1 9 9" />
    <path d="M4 4a16 16 0 0 1 16 16" />
    <circle cx="5" cy="19" r="1" fill="currentColor" stroke="none" />
  </Svg>
)

export const MoonIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
  </Svg>
)

export const SunIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
)

export const CloseIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Svg>
)

export const DownloadIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
    <path d="M4 17v3h16v-3" />
  </Svg>
)

export const UploadIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M12 16V4m0 0 4 4m-4-4L8 8" />
    <path d="M4 17v3h16v-3" />
  </Svg>
)

export const TrashIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Svg>
)

export const ExternalIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Svg>
)

export const ChevronRightIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="m9 18 6-6-6-6" />
  </Svg>
)

export const SparklesIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
    <path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" />
  </Svg>
)

export const FilterIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M4 5h16M7 12h10M10 19h4" />
  </Svg>
)

export const CalendarIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 10h18" />
  </Svg>
)

export const TagIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M20.6 13.4 12 22l-9-9V4h9l8.6 8.6a2 2 0 0 1 0 2.8Z" />
    <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
  </Svg>
)

export const CheckIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="m5 12 5 5L20 7" />
  </Svg>
)

export const WheatIcon = (props: SVGProps<SVGSVGElement>) => (
  <Svg {...props}>
    <path d="M12 22V7" />
    <path d="M12 7c0-2.3 1.6-3.9 3.8-4.1-.1 2.3-1.6 3.8-3.8 4.1Z" />
    <path d="M12 7c0-2.3-1.6-3.9-3.8-4.1.1 2.3 1.6 3.8 3.8 4.1Z" />
    <path d="M12 11.5c0-2.2 1.7-3.7 3.9-3.8-.1 2.2-1.7 3.6-3.9 3.8Z" />
    <path d="M12 11.5c0-2.2-1.7-3.7-3.9-3.8.1 2.2 1.7 3.6 3.9 3.8Z" />
    <path d="M12 16c0-2.1 1.7-3.5 3.9-3.6-.1 2.1-1.7 3.4-3.9 3.6Z" />
    <path d="M12 16c0-2.1-1.7-3.5-3.9-3.6.1 2.1 1.7 3.4 3.9 3.6Z" />
  </Svg>
)

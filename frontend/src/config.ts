import type { Channel, ChannelFilter } from './types'

/**
 * 站点级配置常量。后续如需改名，只改这里即可。
 */
export const SITE_CONFIG = {
  name: '前沿科技与学术日报',
  tagline: '聚焦前沿 · 连接科研 · 每日更新',
  description:
    '汇聚人工智能、具身智能、计算机视觉、智慧农业、农业科技与开源社区的高价值资讯，为科研工作者与学生提供高信息密度的每日速览。',
  rssPath: './data/rss.xml',
  indexPath: './data/index.json',
  githubUrl: 'https://github.com/your-org/frontier-tech-daily',
  githubLabel: 'GitHub 仓库',
} as const

/** 频道中文名称映射。 */
export const CHANNEL_LABELS: Record<Channel, string> = {
  ai: '人工智能',
  embodied: '具身智能',
  cv: '计算机视觉',
  smart_agri: '智慧农业',
  agri_tech: '农业科技',
  opensource: '开源',
}

/** 主导航项，第一项为“全部首页”。 */
export const NAV_ITEMS: { value: ChannelFilter; label: string }[] = [
  { value: 'all', label: '全部首页' },
  { value: 'ai', label: CHANNEL_LABELS.ai },
  { value: 'embodied', label: CHANNEL_LABELS.embodied },
  { value: 'cv', label: CHANNEL_LABELS.cv },
  { value: 'smart_agri', label: CHANNEL_LABELS.smart_agri },
  { value: 'agri_tech', label: CHANNEL_LABELS.agri_tech },
  { value: 'opensource', label: CHANNEL_LABELS.opensource },
]

/** 所有频道（不含“全部”），按固定顺序用于首页分栏矩阵。 */
export const ALL_CHANNELS: Channel[] = [
  'ai',
  'embodied',
  'cv',
  'smart_agri',
  'agri_tech',
  'opensource',
]

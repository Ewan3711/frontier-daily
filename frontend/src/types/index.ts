/** 六个资讯频道的严格枚举，与 Mock 数据契约保持一致。 */
export type Channel = 'ai' | 'embodied' | 'cv' | 'smart_agri' | 'agri_tech' | 'opensource'

/** 单条资讯条目。 */
export interface NewsItem {
  id: string
  title_en: string
  summary_zh: string
  highlights_zh: string[]
  url: string
  source: string
  channel: Channel
  tags: string[]
  score: number
  published_at: string
}

/** 某一天的日报数据文件（YYYY-MM-DD.json）。 */
export interface DailyData {
  date: string
  generated_at: string
  digest_summary: string
  items: NewsItem[]
}

/** 日期归档索引（index.json）。 */
export interface ArchiveIndex {
  latest: string
  dates: string[]
}

/** 导航筛选值：'all' 表示全部首页，其余对应具体频道。 */
export type ChannelFilter = 'all' | Channel

/** 从 ISO 时间字符串直取日期部分，避免本地时区换算导致日期偏移。 */
export function formatDate(iso: string): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? `${match[1]}-${match[2]}-${match[3]}` : iso
}

/** 从 ISO 时间字符串直取 “YYYY-MM-DD HH:mm”，用于展示数据更新时间。 */
export function formatDateTime(iso: string): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  return match
    ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}`
    : iso
}

/** 今天的本地日期，用于导出文件名。 */
export function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

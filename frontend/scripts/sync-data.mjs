// Copies every file from public-data/ into frontend/public/data/ so the
// static JSON shipped with the build always mirrors the source data folder.
// Runs automatically before `npm run dev` and `npm run build` (npm lifecycle
// scripts `predev` / `prebuild`), and can be called directly with
// `npm run sync-data`.

import { cp, mkdir, readdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = resolve(here, '..', '..', 'public-data')
const target = resolve(here, '..', 'public', 'data')

async function main() {
  const entries = await readdir(source)
  if (entries.length === 0) {
    console.warn('[sync-data] 源目录 public-data/ 为空，未同步任何文件。')
    return
  }

  await rm(target, { recursive: true, force: true })
  await mkdir(target, { recursive: true })
  await cp(source, target, { recursive: true })

  const copied = entries.filter((name) => !name.startsWith('.')).sort()
  console.log(`[sync-data] 已将 ${copied.length} 个文件同步到 frontend/public/data/:`)
  for (const name of copied) console.log(`  - ${name}`)
}

main().catch((error) => {
  console.error('[sync-data] 同步失败:', error)
  process.exit(1)
})

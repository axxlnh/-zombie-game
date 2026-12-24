import type { Stats } from './simulation'

export type BestRecord = Pick<Stats, 'wave' | 'kills' | 'score'>
export type RecordSnapshot = { record: BestRecord | null; unavailable: boolean }
export type RecordResult = RecordSnapshot & { improved: boolean }

const key = 'zombie-arcade:best:v1'

export function readBest(): RecordSnapshot {
  let raw: string | null
  try { raw = window.localStorage.getItem(key) }
  catch { return { record: null, unavailable: true } }
  if (raw) {
    try {
      const { wave, kills, score } = JSON.parse(raw)
      if ([wave, kills, score].every(Number.isSafeInteger) && wave >= 1 && kills >= 0 && score >= 0) {
        return { record: { wave, kills, score }, unavailable: false }
      }
    } catch { /* A malformed entry is treated as a missing record. */ }
  }
  return { record: null, unavailable: false }
}

export function saveBest({ wave, kills, score }: BestRecord): RecordResult {
  const previous = readBest()
  if (previous.unavailable || (previous.record && previous.record.score >= score)) {
    return { ...previous, improved: false }
  }
  const record = { wave, kills, score }
  try {
    window.localStorage.setItem(key, JSON.stringify(record))
    return { record, unavailable: false, improved: true }
  } catch { return { ...previous, unavailable: true, improved: false } }
}

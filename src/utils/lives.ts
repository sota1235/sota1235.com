import { getCollection, type CollectionEntry } from 'astro:content'

export type Live = CollectionEntry<'lives'>
export type LiveKind = Live['data']['kind']

export const liveKinds: Record<LiveKind, string> = {
  oneman: 'ONE MAN',
  taiban: '対バン',
  fes: 'FES',
  online: '配信',
}

/** 新しい順に並べる */
export const getLives = async () =>
  (await getCollection('lives')).sort((a, b) => b.id.localeCompare(a.id))

export const liveListPath = (kind?: LiveKind, page = 1) =>
  ['/live', kind, page > 1 ? page : undefined].filter(Boolean).join('/')

export const artistNames = ({ data }: Live) => data.artists.join(' × ')

const nextDay = (date: string) => {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + 1)
  return next.toISOString().slice(0, 10)
}

/** 続いている日を1つの期間にまとめる */
const toRanges = (dates: string[]) =>
  dates.reduce<{ start: string; end: string }[]>((ranges, date) => {
    const last = ranges.at(-1)
    if (last && nextDay(last.end) === date) {
      last.end = date
    } else {
      ranges.push({ start: date, end: date })
    }
    return ranges
  }, [])

/** 直前に書いた日付と同じ年や月を省いて、つなげる */
const formatDates = (dates: string[], format: (date: string) => string[]) => {
  let previous: string[] = []
  const shorten = (date: string) => {
    const parts = format(date)
    const changed = parts.findIndex((part, index) => part !== previous[index])
    previous = parts
    return parts.slice(changed).join('.')
  }
  return toRanges(dates)
    .map(({ start, end }) =>
      start === end ? shorten(start) : `${shorten(start)}–${shorten(end)}`
    )
    .join('・')
}

/** 2022.05.03–05・07 */
export const formatLiveDates = (dates: string[]) =>
  formatDates(dates, (date) => date.split('-'))

/** 5.3–5・7 */
export const formatShortLiveDates = (dates: string[]) =>
  formatDates(dates, (date) =>
    date
      .split('-')
      .slice(1)
      .map((part) => String(Number(part)))
  )

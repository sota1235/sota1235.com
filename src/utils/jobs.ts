import { getCollection, type CollectionEntry } from 'astro:content'

type Job = CollectionEntry<'jobs'>
type Period = { start: string; end?: string }

const ONGOING = '9999-12'

/** 正社員の会社を先に、それぞれ終わりが新しい順に並べる */
export const getJobs = async () => {
  const sortKey = ({ data }: Job) => {
    const fullTime = data.periods.filter(({ type }) => type === '正社員')
    const periods = fullTime.length > 0 ? fullTime : data.periods
    const end = periods.map((period) => period.end ?? ONGOING).sort()
    return `${fullTime.length > 0 ? 1 : 0}${end[end.length - 1]}`
  }
  const jobs = await getCollection('jobs')
  return jobs.sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
}

export const jobPath = (job: Job) => `/biography/${job.id}/`

export const formatPeriod = ({ start, end }: Period) =>
  [start, end]
    .map((yearMonth) => yearMonth?.replace('-', '.') ?? '')
    .join(' – ')
    .trim()

/** 年月を、比べたり引き算したりできる通しの月数にする */
export const toMonths = (yearMonth: string) => {
  const [year, month] = yearMonth.split('-').map(Number)
  return year * 12 + month - 1
}

const now = new Date()
export const currentMonth = now.getFullYear() * 12 + now.getMonth()

/** 最初の仕事を始めた年から今年まで */
export const timelineYears = (jobs: Job[]) => {
  const firstYear = Math.min(
    ...jobs.flatMap(({ data }) =>
      data.periods.map(({ start }) => Number(start.slice(0, 4)))
    )
  )
  return Array.from(
    { length: now.getFullYear() - firstYear + 1 },
    (_, index) => firstYear + index
  )
}

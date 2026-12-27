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

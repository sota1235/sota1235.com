import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'
import { blogTagNames } from './utils/blogTags'

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z
      .array(z.enum(blogTagNames))
      .refine((tags) => new Set(tags).size === tags.length, {
        message: 'tags は重複なく並べる',
      })
      .default([]),
    draft: z.boolean().default(false),
  }),
})

const companySchema = z.enum(['mercari', '10X'])

const companyBlog = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/companyBlog' }),
  schema: z.object({
    title: z.string(),
    company: companySchema,
    link: z.string(),
    pubDate: z.coerce.date(),
    thumbnailImageUrl: z.string().optional(),
  }),
})

const mediaSchema = z.object({
  kind: z.enum(['podcast', 'article', 'slide', 'other']),
  mediaTitle: z.string(),
  title: z.string(),
  date: z.string(),
  link: z.string(),
  ogpImageUrl: z.string(),
})

const podcasts = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/podcasts' }),
  schema: mediaSchema,
})

const slides = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/slides' }),
  schema: mediaSchema,
})

const other = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/other' }),
  schema: mediaSchema,
})

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

const endsAfterStart = ({ start, end }: { start: string; end?: string }) =>
  !end || end >= start
const periodOrder = { message: 'end は start 以降にする' }

const jobs = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/jobs' }),
  schema: z.object({
    name: z.string(),
    formerName: z.string().optional(),
    role: z.string(),
    website: z.string(),
    companyBlog: companySchema.optional(),
    // 新しい順に並べる。end が無ければ継続中
    periods: z
      .array(
        z
          .object({
            start: yearMonth,
            end: yearMonth.optional(),
            type: z.enum(['正社員', '業務委託']),
          })
          .refine(endsAfterStart, periodOrder)
      )
      .min(1),
    positions: z.array(
      z
        .object({
          title: z.string(),
          role: z.string(),
          start: yearMonth,
          end: yearMonth.optional(),
          description: z.array(z.string()),
          points: z.array(z.string()).default([]),
          links: z
            .array(z.object({ title: z.string(), href: z.string() }))
            .default([]),
          skills: z.array(z.string()).default([]),
        })
        .refine(endsAfterStart, periodOrder)
    ),
  }),
})

const lives = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/lives' }),
  schema: ({ image }) =>
    z
      .object({
        // 行った日だけを古い順に並べる
        dates: z
          .array(z.iso.date())
          .min(1)
          .refine(
            (dates) => dates.every((date, i) => i === 0 || dates[i - 1] < date),
            { message: 'dates は古い順に、重複なく並べる' }
          ),
        kind: z.enum(['oneman', 'taiban', 'fes', 'online']),
        artists: z.array(z.string()),
        title: z.string().optional(),
        // 出演者を書かない公演で、ジャケットに載せる短い名前
        shortTitle: z.string().optional(),
        venue: z.string().optional(),
        // 公演か出演者のロゴ。あればジャケットの文字の代わりに載せる
        logo: image().optional(),
        // 会場で撮った写真。正方形に切り抜いて、ロゴや文字の代わりに載せる
        photo: image().optional(),
        // 公演名をまだ確かめていない印。公演名はそのまま表示する
        needsCheck: z.boolean().default(false),
      })
      .refine(({ title, artists }) => title || artists.length > 0, {
        message: 'title か artists のどちらかを書く',
      }),
})

export const collections = {
  companyBlog,
  blog,
  podcasts,
  slides,
  other,
  jobs,
  lives,
}

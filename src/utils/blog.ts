import { getCollection } from 'astro:content'
import type { BlogTag } from './blogTags'

/**
 * 公開対象のブログ記事を返す。本番ビルドでは draft を除外する。
 * 下書きの公開を防ぐため、blog コレクションは直接 getCollection せずこれを使う。
 */
export const getBlogPosts = () =>
  getCollection('blog', ({ data }) => !import.meta.env.PROD || !data.draft)

/** 公開対象の記事に付いているタグと、その記事数 */
export const countBlogTags = async () => {
  const counts = new Map<BlogTag, number>()
  for (const { data } of await getBlogPosts()) {
    for (const tag of data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return counts
}

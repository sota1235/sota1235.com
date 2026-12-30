import { getCollection, type CollectionEntry } from 'astro:content'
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

/**
 * 記事の下に並べる「次に読む記事」を返す。
 * 同じタグの記事を公開日が近い順に選び、足りない分は最新の記事で埋める。
 */
export const getRelatedPosts = async (
  { id, data }: Pick<CollectionEntry<'blog'>, 'id' | 'data'>,
  limit = 3
) => {
  const others = (await getBlogPosts()).filter((post) => post.id !== id)
  const distance = (post: CollectionEntry<'blog'>) =>
    Math.abs(post.data.pubDate.getTime() - data.pubDate.getTime())

  const sameTag = others
    .filter((post) => post.data.tags.some((tag) => data.tags.includes(tag)))
    .sort((a, b) => distance(a) - distance(b))
  const latest = others
    .filter((post) => !sameTag.includes(post))
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime())

  return [...sameTag, ...latest].slice(0, limit)
}

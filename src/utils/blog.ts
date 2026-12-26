import { getCollection } from 'astro:content'

/**
 * 公開対象のブログ記事を返す。本番ビルドでは draft を除外する。
 * 下書きの公開を防ぐため、blog コレクションは直接 getCollection せずこれを使う。
 */
export const getBlogPosts = () =>
  getCollection('blog', ({ data }) => !import.meta.env.PROD || !data.draft)

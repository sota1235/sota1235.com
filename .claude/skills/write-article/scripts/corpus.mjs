#!/usr/bin/env node
// 著者(sota1235)の過去記事を、自ブログと会社ブログの両方からプレーンテキストで揃える。
//
// 使い方: node .claude/skills/write-article/scripts/corpus.mjs [--refresh]
//
// 出力先は node_modules/.cache/sota1235-corpus/ で、gitの管理外。会社ブログの本文は
// 会社の著作物なので、このリポジトリにはコミットしない。
// 標準出力には「日付 / 媒体 / 文字数 / タイトル / パス」のTSVを新しい順に出す。
// 使えなかった記事(取得失敗、他の人が書いた記事)は標準エラー出力に理由付きで出す。

import { execFile } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const AUTHOR = 'sota1235'
const FETCH_TIMEOUT_SEC = 30
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url))
const BLOG_DIR = join(ROOT, 'src/content/blog')
const COMPANY_DIR = join(ROOT, 'src/content/companyBlog')
const OUT_DIR = join(ROOT, 'node_modules/.cache/sota1235-corpus')
const HTML_DIR = join(OUT_DIR, 'html')
const TEXT_DIR = join(OUT_DIR, 'text')

const ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCodePoint(parseInt(h, 16))
    )
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(lt|gt|quot|apos|nbsp);/g, (_, n) => ENTITIES[n])
    .replace(/&amp;/g, '&')
}

const stripTags = (s) => s.replace(/<[^>]+>/g, '')

function htmlToText(html) {
  // コードはタグ除去や空白の整理に巻き込まれないよう、先に抜いて最後に戻す
  const codes = []
  const text = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, code) => {
      codes.push('```\n' + decodeEntities(stripTags(code)).trim() + '\n```')
      return `\n\n\u0000${codes.length - 1}\u0000\n\n`
    })
    .replace(/<cite\b[\s\S]*?<\/cite>/gi, '')
    // はてなブログが自動で入れる目次
    .replace(/<li>\s*<a href="#[^"]*">[\s\S]*?<\/a>/gi, '')
    .replace(
      /<iframe\b[^>]*?src="([^"]+)"[^>]*>[\s\S]*?<\/iframe>/gi,
      (_, src) => {
        const url = decodeEntities(src)
        const embedded = url.match(/[?&]url=([^&]+)/)
        return `\n\n${embedded ? decodeURIComponent(embedded[1]) : url}\n\n`
      }
    )
    .replace(/<img\b[^>]*>/gi, '(画像)')
    .replace(/\s*\n\s*/g, ' ')
    .replace(
      /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
      (_, n, t) => `\n\n${'#'.repeat(Number(n))} ${stripTags(t).trim()}\n\n`
    )
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<blockquote\b[^>]*>/gi, '\n\n> ')
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(
      /<\/(p|div|ul|ol|li|table|tr|blockquote|section|figure)>/gi,
      '\n\n'
    )
  return decodeEntities(stripTags(text))
    .replace(/^\s*EXTENDED BODY:\s*$/gm, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/(?<=^- .*)\n\n(?=- )/gm, '\n')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)])
    .trim()
}

// 会社ブログごとの本文の範囲と著者の取り出し方。ブログの構造が変わったらここを直す
const SITES = {
  '10X': {
    body: (html) =>
      html.match(
        /<div class="entry-content[^"]*">([\s\S]*?)<footer class="entry-footer">/
      )?.[1],
    author: (html) =>
      html.match(
        /class="author vcard">\s*<span[^>]*data-user-name="([^"]+)"/
      )?.[1],
  },
  // 著者欄がないので、冒頭の「こんにちは、エンジニアの@xxxです」から読み取る
  mercari: {
    body: (html) =>
      html.match(
        /<div class="page-content"[^>]*>([\s\S]*?)<div class="[^"]*shareButtons"/
      )?.[1],
    author: (_html, text) => text.slice(0, 400).match(/@([A-Za-z0-9_]+)/)?.[1],
  },
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) throw new Error('frontmatterがない')
  const get = (key) =>
    m[1]
      .match(new RegExp(`^${key}:\\s*(.*)$`, 'm'))?.[1]
      .trim()
      .replace(/^(['"])([\s\S]*)\1$/, '$2')
  return {
    title: get('title'),
    pubDate: get('pubDate'),
    draft: get('draft'),
    body: m[2],
  }
}

function toIsoDate(s) {
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) throw new Error(`日付を読めない: ${s}`)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function loadOwnPosts(skipped) {
  const posts = []
  for (const file of readdirSync(BLOG_DIR)) {
    if (!/\.mdx?$/.test(file)) continue
    const { title, pubDate, draft, body } = parseFrontmatter(
      readFileSync(join(BLOG_DIR, file), 'utf-8')
    )
    // 下書きはAIが書いた文章かもしれないので、文体の手本にしない
    if (draft === 'true') {
      skipped.push(`下書き: ${file}`)
      continue
    }
    const migrated = body.includes('はてなブログ</a>からの移行記事です')
    const text = migrated
      ? htmlToText(
          body.slice(
            body.indexOf('からの移行記事です') + 'からの移行記事です。'.length
          )
        )
      : body.trim()
    posts.push({
      id: `blog-${file.replace(/\.mdx?$/, '')}`,
      title,
      date: toIsoDate(pubDate),
      source: 'blog',
      origin: `src/content/blog/${file}`,
      text,
    })
  }
  return posts
}

async function fetchHtml(id, link, refresh) {
  const path = join(HTML_DIR, `${id}.html`)
  if (!refresh && existsSync(path)) return readFileSync(path, 'utf-8')
  // Nodeのfetchは既定でHTTPS_PROXYを見ず、Claude Codeのクラウド環境で失敗するのでcurlを使う
  const { stdout: html } = await run(
    'curl',
    ['-fsSL', '--max-time', String(FETCH_TIMEOUT_SEC), '--', link],
    { maxBuffer: 20 * 1024 * 1024 }
  )
  writeFileSync(path, html)
  return html
}

async function loadCompanyPosts(skipped, refresh) {
  const files = readdirSync(COMPANY_DIR).filter((f) => f.endsWith('.json'))
  const posts = await Promise.all(
    files.map(async (file) => {
      const meta = JSON.parse(readFileSync(join(COMPANY_DIR, file), 'utf-8'))
      const title = meta.title.trim()
      const id = file.replace(/\.json$/, '')
      try {
        const site = SITES[meta.company]
        if (!site)
          throw new Error(
            `${meta.company} の本文の取り出し方が未定義(SITESに足す)`
          )
        const html = await fetchHtml(id, meta.link, refresh)
        const body = site.body(html)
        if (!body) throw new Error('本文の範囲が見つからない(SITESを直す)')
        const text = htmlToText(body)
        const author = site.author(html, text)
        if (author !== AUTHOR) {
          skipped.push(`著者が${author ? `@${author}` : '不明'}: ${title}`)
          return null
        }
        return {
          id,
          title,
          date: toIsoDate(meta.pubDate),
          source: meta.company,
          origin: meta.link,
          text,
        }
      } catch (e) {
        const reason = e.stderr?.trim().split('\n')[0] || e.message
        skipped.push(`取得できず(${reason}): ${title} ${meta.link}`)
        return null
      }
    })
  )
  return posts.filter(Boolean)
}

const refresh = process.argv.includes('--refresh')
mkdirSync(HTML_DIR, { recursive: true })
rmSync(TEXT_DIR, { recursive: true, force: true })
mkdirSync(TEXT_DIR, { recursive: true })

const skipped = []
const posts = [
  ...loadOwnPosts(skipped),
  ...(await loadCompanyPosts(skipped, refresh)),
]
posts.sort((a, b) => b.date.localeCompare(a.date))

for (const p of posts) {
  const path = join(TEXT_DIR, `${p.date}_${p.id}.md`)
  writeFileSync(
    path,
    `# ${p.title}\n\n- 公開日: ${p.date}\n- 媒体: ${p.source}\n- 原文: ${p.origin}\n\n---\n\n${p.text}\n`
  )
  console.log(
    [p.date, p.source, p.text.length, p.title, relative(ROOT, path)].join('\t')
  )
}
for (const s of skipped) console.error(`[skip] ${s}`)

#!/usr/bin/env node
// 記事の文体のうち、機械的に判定できるものだけを調べる。
//
// 使い方: node .claude/skills/style-check/scripts/lint.mjs <記事.md> [--company]
//
// WORDINGのルールは、著者の過去記事にほぼ出てこない表現だけを載せている。
// 足すときは `--corpus` で過去記事全件に当て、本人が普通に使う表現でないことを確かめる。

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CORPUS_DIR = fileURLToPath(
  new URL(
    '../../../../node_modules/.cache/sota1235-corpus/text/',
    import.meta.url
  )
)

const WORDING = [
  ['ダッシュ', /——|―|—/],
  [
    '見出し語を太字にした箇条書き',
    /^\s*(?:[-*]|\d+\.)\s+\*\*[^*]+\*\*\s*[:：]?/,
  ],
  ['文末のコロン', /[^\s:：][:：]\s*$/],
  [
    '解説記事の決まり文句',
    /について解説します|を解説していきます|見ていきましょう|いかがでし|深掘りしていきます/,
  ],
  [
    'もったいぶった言い回し',
    /に他なりません|と言っても過言ではありません|鍵となり|鍵を握/,
  ],
  [
    '誇張',
    /革命的|革新的|ゲームチェンジャー|パラダイムシフト|究極の|シームレス|解き放|圧倒的な/,
  ],
]

const isKeitai = (s) =>
  /(です|ます|ました|ません|でした|でしょう|ましょう|ください)(ね|よ|が|けど|かな|か|し|ので)*[。！？!?…〜)）]*$/.test(
    s
  )

// コードブロックの中身を空行にする。行番号は変えない
function maskCode(text) {
  let inCode = false
  return text.split('\n').map((line) => {
    if (/^\s*```/.test(line)) {
      inCode = !inCode
      return ''
    }
    return inCode ? '' : line
  })
}

function lintWording(lines) {
  return lines.flatMap((line, i) =>
    /^\s*(https?:\/\/|>)/.test(line)
      ? []
      : WORDING.filter(([, re]) => re.test(line.replace(/`[^`]*`/g, '``'))).map(
          ([rule]) => ({ line: i + 1, rule, text: line.trim() })
        )
  )
}

function lintFormat(raw, lines, company) {
  const out = []
  const add = (line, rule, text = '') => out.push({ line, rule, text })
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n/)?.[1]
  const bodyStart = fm === undefined ? 0 : fm.split('\n').length + 2
  if (!company) {
    if (fm === undefined) add(1, 'frontmatterがない')
    else {
      for (const key of ['title', 'description', 'pubDate'])
        if (!new RegExp(`^${key}:\\s*\\S`, 'm').test(fm))
          add(1, `frontmatterに${key}がない`)
      if (!/^draft:\s*true\s*$/m.test(fm)) add(1, '初稿なのにdraft: trueがない')
    }
  }
  lines.forEach((line, i) => {
    if (i < bodyStart) return
    // ページの題(h1)はレイアウトが出すので、本文は##から始める
    if (!company && /^# /.test(line))
      add(i + 1, '本文に#の見出しがある(##から始める)', line)
    // 前後が空行の裸のURLだけがリンクカードになる
    if (
      /^https?:\/\/\S+$/.test(line.trim()) &&
      (lines[i - 1]?.trim() || lines[i + 1]?.trim())
    )
      add(i + 1, 'URLの前後に空行がなく、リンクカードにならない', line.trim())
    if (/<!--\s*TODO/.test(line))
      add(i + 1, 'TODO(著者の確認待ち)', line.trim())
  })
  return out
}

function keitaiRatio(lines) {
  const sentences = lines
    .filter((l) => l.trim() && !/^\s*(#|[-*] |\d+\.|https?:|>|!|<!--)/.test(l))
    .flatMap((l) => l.split(/(?<=[。！？!?])/))
    .map((s) => s.trim())
    .filter((s) => s.length > 3)
  return {
    n: sentences.length,
    ratio: sentences.filter(isKeitai).length / (sentences.length || 1),
  }
}

const args = process.argv.slice(2)

if (args.includes('--corpus')) {
  if (!existsSync(CORPUS_DIR)) {
    console.error('先に write-article/scripts/corpus.mjs を実行する')
    process.exit(2)
  }
  const files = readdirSync(CORPUS_DIR)
  const hits = files.flatMap((f) =>
    lintWording(maskCode(readFileSync(join(CORPUS_DIR, f), 'utf-8'))).map(
      (h) => ({ ...h, f })
    )
  )
  for (const [rule] of WORDING) {
    const found = hits.filter((h) => h.rule === rule)
    console.log(
      `${rule}: ${new Set(found.map((h) => h.f)).size}/${files.length}記事、${found.length}件`
    )
    for (const h of found.slice(0, 5))
      console.log(`    ${h.f}:${h.line} ${h.text.slice(0, 80)}`)
  }
  process.exit(0)
}

const path = args.find((a) => !a.startsWith('--'))
if (!path || !existsSync(path)) {
  console.error(
    path ? `ファイルがない: ${path}` : '使い方: lint.mjs <記事.md> [--company]'
  )
  process.exit(2)
}
const company = args.includes('--company')
const raw = readFileSync(path, 'utf-8')
const lines = maskCode(raw)
const fmLines =
  raw.match(/^---\n[\s\S]*?\n---\n/)?.[0].split('\n').length - 1 || 0
const body = lines.map((l, i) => (i < fmLines ? '' : l))
const findings = [
  ...lintFormat(raw, lines, company),
  ...lintWording(body),
].sort((a, b) => a.line - b.line)

for (const f of findings) console.log(`${path}:${f.line} [${f.rule}] ${f.text}`)
const { n, ratio } = keitaiRatio(body)
const usual = company
  ? '会社ブログの過去記事は約9割'
  : '個人ブログの2024年以降の記事は約2割。記事紹介や告知では約7割'
console.log(
  `\n指摘 ${findings.length}件 / 敬体で終わる文 ${Math.round(ratio * 100)}% (${n}文。${usual})`
)

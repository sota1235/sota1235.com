import { artistNames, type Live } from './lives'

const layouts = ['top', 'bottom', 'center'] as const
export type JacketLayout = (typeof layouts)[number] | 'vertical'

// 長さはすべて、ジャケットの幅を100としたときの値
export const PADDING = 7
const INNER = 100 - PADDING * 2
const DATE_SPACE = 11

const VERTICAL_MAX_LENGTH = 22
const VERTICAL_COLUMN_LENGTH = 13
const VERTICAL_LINE_HEIGHT = 1.35
const VERTICAL_LETTER_SPACING = 0.1
const LINE_HEIGHT = 1.12
const LINE_WIDTH = 6.5

/** 文字の幅の目安。全角1文字を1とする */
const charWidth = (char: string) => {
  if (char.charCodeAt(0) > 0x2000) return 1
  if (/[A-Z&]/.test(char)) return 0.78
  if (/[mw]/.test(char)) return 0.85
  if (/[ .,'!il]/.test(char)) return 0.34
  return 0.6
}

const textWidth = (text: string) =>
  [...text].reduce((width, char) => width + charWidth(char), 0)

const chunk = (text: string, size: number) => {
  const chars = [...text]
  return Array.from({ length: Math.ceil(chars.length / size) }, (_, index) =>
    chars.slice(index * size, (index + 1) * size).join('')
  )
}

const toVerticalLines = (text: string) =>
  text.split(' ').flatMap((word) => chunk(word, VERTICAL_COLUMN_LENGTH))

const toHorizontalLines = (text: string) =>
  text.split(' ').reduce<string[]>((lines, word) => {
    const joined = [lines.at(-1), word].filter(Boolean).join(' ')
    return lines.length > 0 && textWidth(joined) <= LINE_WIDTH
      ? [...lines.slice(0, -1), joined]
      : [...lines, word]
  }, [])

const isVertical = (text: string) => {
  const chars = [...text]
  const fullWidth = chars.filter((char) => char.charCodeAt(0) > 0x3000)
  return (
    chars.length <= VERTICAL_MAX_LENGTH &&
    fullWidth.length >= chars.length * 0.6
  )
}

const hash = (text: string) =>
  [...text].reduce(
    (sum, char, index) => sum + char.charCodeAt(0) * (index + 3),
    0
  )

export const jacketText = (live: Live) =>
  artistNames(live) || live.data.shortTitle || live.data.title || ''

/** 名前から文字組みを決める。同じ名前なら、いつも同じ組み方になる */
export const layoutJacket = (text: string) => {
  const seed = hash(text)

  if (isVertical(text)) {
    const lines = toVerticalLines(text)
    const longest = Math.max(...lines.map((line) => [...line].length))
    return {
      layout: 'vertical' as JacketLayout,
      lines,
      seed,
      fontSize: Math.min(
        17.5,
        (INNER - DATE_SPACE) / longest / (1 + VERTICAL_LETTER_SPACING),
        INNER / lines.length / VERTICAL_LINE_HEIGHT
      ),
    }
  }

  const layout: JacketLayout = layouts[Math.floor(seed / 5) % layouts.length]
  const lines = toHorizontalLines(text)
  // 中央に置くときは、上下に日付の分の余白をとる
  const dateSpace = layout === 'center' ? DATE_SPACE * 2 : DATE_SPACE
  return {
    layout,
    lines,
    seed,
    fontSize: Math.min(
      23.5,
      INNER / Math.max(...lines.map(textWidth)),
      (INNER - dateSpace) / lines.length / LINE_HEIGHT
    ),
  }
}

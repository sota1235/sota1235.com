/** 記事に付けられるタグと、タグごとの一覧のURLに使う名前 */
export const blogTags = {
  'Advent Calendar': 'advent-calendar',
  AI: 'ai',
  AWS: 'aws',
  CTF: 'ctf',
  Git: 'git',
  Gulp: 'gulp',
  Heroku: 'heroku',
  Hubot: 'hubot',
  ISUCON: 'isucon',
  JavaScript: 'javascript',
  Laravel: 'laravel',
  Network: 'network',
  'Node.js': 'nodejs',
  PHP: 'php',
  podcast: 'podcast',
  'React.js': 'reactjs',
  replayfm: 'replayfm',
  security: 'security',
  ShellScript: 'shellscript',
  TypeScript: 'typescript',
  WriteUp: 'writeup',
  その他: 'other',
  テスト: 'test',
  ポエム: 'poem',
  '勉強会 / カンファレンス': 'event',
  和訳: 'translation',
} as const

export type BlogTag = keyof typeof blogTags

export const blogTagNames = Object.keys(blogTags) as BlogTag[]

export const blogListPath = (tag?: BlogTag, page = 1) =>
  ['/blog/', tag && `tags/${blogTags[tag]}/`, page > 1 && `page/${page}/`]
    .filter(Boolean)
    .join('')

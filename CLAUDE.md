# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a personal website built with Astro, featuring a blog, media listings (podcasts, slides, company blog posts), and biography. The site is deployed to Cloudflare Workers (static assets) at https://sota1235.com.

## Development Commands

### Essential Commands
```bash
pnpm dev              # Start dev server at http://localhost:4321
pnpm run build        # Type-check with astro check, then build for production
pnpm run preview      # Preview production build locally
pnpm run format       # Format code with Prettier
pnpm run format:check # Check code formatting
```

### Quality Checks (Run in CI)
```bash
pnpm run a11y-check   # Run Playwright + axe-core accessibility checks (tests/a11y.spec.ts)
pnpm run lhci         # Run Lighthouse CI performance checks
pnpm run astro check  # Type-check Astro files
```

### Other Commands
```bash
pnpm run update-checksum  # Update aqua-checksums.json after modifying aqua.yaml
```

## Architecture

### Content Collections System

The site uses Astro's content collections to manage different content types:

- **blog** (`src/content/blog/`): Markdown/MDX blog posts with frontmatter
- **companyBlog** (`src/content/companyBlog/`): JSON files referencing external company blog posts (Mercari, 10X)
- **podcasts** (`src/content/podcasts/`): JSON files for podcast episodes (言語化.fm, Replay.fm)
- **slides** (`src/content/slides/`): JSON files for presentation/talk metadata
- **other** (`src/content/other/`): Additional media items
- **jobs** (`src/content/jobs/`): JSON files for job history, one file per company. The file name becomes the URL (`/biography/<id>/`)
- **lives** (`src/content/lives/`): JSON files for concerts attended, one file per concert. The file name is the first date (`YYYY-MM-DD.json`, with `-2` for a second concert on the same day). `needsCheck: true` marks an unverified title. `logo` points to a file in `src/assets/logos/` and replaces the lettering on the jacket; record its source and license in the README there. `photo` points to a photo in `src/assets/lives/` taken at the venue and takes precedence over `logo`; strip its metadata (location) before committing

All collections are defined with Zod schemas in `src/content.config.ts`.

### Custom Astro Integration

**fetch-media-data** (`src/integrations/fetch-media-data.ts`):
- Custom integration that runs during `astro:build:start` hook
- Fetches podcast RSS feeds from Anchor.fm for 言語化.fm and Replay.fm
- Automatically creates JSON files in `src/content/podcasts/` for new episodes
- Also fetches 10X company blog posts and creates `src/content/companyBlog/10x-<key>.json` for links not yet present
- Prevents duplicate files by checking if they exist before writing

**ogp-cache** (`src/integrations/ogp-cache.ts`):
- Runs during `astro:config:setup` (so it runs for both `astro check` and `astro build`)
- Scans blog posts for bare-URL paragraphs (the ones `@sota1235/remark-link-bookmark` turns into link cards), fetches OGP info for any URL not yet cached, and writes it to `src/data/ogp-cache.json`
- The same file is passed to `remarkLinkBookmark` via its `cache` option, so cached URLs are never re-fetched at build time (protects the build from external sites going down or blocking bots)
- Fetch failures are logged as warnings; the cache file is committed and gets updated by the daily build PR

### Page Structure

- **Dynamic routes**: `/blog/[slug]/` renders individual blog posts
- **Below a post**: `src/layouts/BlogPost.astro` shows `AuthorCard` and the giraffe picture
- **Blog lists**: `/blog/[...path]` lists posts, 20 per page. `/blog/tags/<tag>/` filters by tag. `/blog/page/2/` and `/blog/tags/<tag>/page/2/` are later pages. `BlogTagFilter` opens the list of tags
- **Job history**: `/biography/[slug]/` renders each company from the `jobs` collection. `/biography` shows them as a timeline
- **Lives**: `/live/[...path]` lists the `lives` collection, 24 per page. `/live/<kind>` filters by kind and `/live/2`, `/live/<kind>/2` are later pages
- **OGP images**: `/blog/[slug]/ogp.png.ts` dynamically generates Open Graph images using `@vercel/og`
- **RSS feed**: `/rss.xml.js` generates RSS feed for blog posts
- **Main pages**: `/` (home), `/blog` (blog listing), `/media` (overview), `/media/podcasts`, `/media/slides`, `/media/other`, `/biography`

### Styling

- Uses Tailwind CSS. Design tokens are defined in `@theme` in `src/styles/global.css` (see Design System below)
- Typography plugin with custom heading sizes
- Custom Tailwind variants for prose styling (`prose-inline-code`, `prose-code-link`)

### Design System

新しいページや要素は、`src/components/` の部品を組み合わせて作る。

| やりたいこと | 部品 |
| --- | --- |
| ページの題（1ページに1つ） | `PageTitle`（固定ページは `page`、トップは `site`、記事は `post`、経歴の詳細は `job`） |
| ページの中を区切る | `SectionTitle` |
| 一覧を年や種類で分ける | `Label` |
| 固定ページの文章 | `Text`（`lead` / `body` / `detail` / `caption`）。長い文章は `detail` |
| 別のページへのリンク | `TextLink`（`inline` / `standalone`） |
| その場での切り替え | `Button` |
| 日付順の一覧 | `PostRow`（`ul` の直下に並べる。幅の狭い節の中では `section`） |
| 画像付きで全件を並べる | `MediaRow` |
| 画像付きで一部だけ紹介する | `MediaShelf`（中身は `MediaTile`） |
| 経歴の一覧（期間の帯） | `JobTimeline`（スマホでは中で `JobTimelineVertical` に切り替わる） |
| 経歴の詳細ページの会社の切り替え | `JobNav` |
| 経歴の詳細ページの仕事1件 | `JobPosition` |
| ライブの一覧の1公演 | `LiveTile`（正方形の絵は `LiveJacket`） |
| ライブの一覧のマス目とリストの切り替え | `LiveViewToggle`（リストのときだけの指定は `view-list:` で書く） |
| ライブの種類の切り替え | `LiveKindNav` |
| 記事のタグでの絞り込み（題の右のアイコン） | `BlogTagFilter` |
| 記事に付いたタグ | `TagLinks` |
| 記事の下の自己紹介 | `AuthorCard` |
| ページ送り | `Pagination` |
| 補足 | `Note` |

- 色はトークン名で書く（`text-ink`、`border-line` など）。色コードや `gray-500` のような既定の色を直接書かない
- 文字、線、アイコンは `ink`。`accent` はリンクのホバー、現在地、社外記事、OGP画像のサイト名だけに使い、ページの地（`surface`）以外には載せない
- ダークモードは端末の設定（`prefers-color-scheme`）に合わせて切り替わる。トークンの値が紺の地用に変わるので、部品はそのまま使える。暗いときだけの指定は `dark:` で書く。`accent` は文字の白と近いので、ホバーと現在地が色だけで決まる箇所には `dark:` で下線（アイコンは透明度）も付ける
- `className` でサイズや色を上書きしない。渡すのは余白などの置き場所の調整だけにし、違う見た目が要るならvariantを足す
- ヘッダーの項目は `Header.astro` の `navItems` に、SNSのリンクは `SnsLinks.astro` の `snsLinks` に足す
- ページ末尾の余白は `Layout` が持つ（`pageEnd`。記事ページのように末尾に絵を置くときは `compact`）

### Markdown Processing

- Uses `@sota1235/remark-link-bookmark` plugin to render link cards
- Supports MDX for enhanced blog posts with React components

## Development Workflow

### Pre-commit Hooks

Husky + lint-staged runs on commit:
- Formats files matching `*.{md,json,yml,astro,ts,js,cjs,mjs}`

`aqua-checksums.json` is not updated on commit. The `update-aqua-checksum` workflow updates it on PRs that change `aqua.yaml`.

### Package Manager

Uses **pnpm** (version pinned by `packageManager` in package.json)

### Quality Standards

The CI pipeline (`.github/workflows/ci.yml`) enforces:
1. **Linting**: Prettier formatting check
2. **Type checking**: `astro check` for type safety
3. **Accessibility**: Playwright + axe-core (WCAG 2.1 AA) on built site (checks /, /biography, /biography/10x, /blog, /blog/tags/javascript, /blog/2026-10-25-my-own-incident-db, /live)
4. **Performance**: Lighthouse CI with preset thresholds

## Key Technical Details

- **TypeScript**: Strict mode enabled (`astro/tsconfigs/strict`)
- **React**: Used alongside Astro for interactive components (JSX with React 19)
- **Analytics**: Google Analytics via Partytown (offloads to web worker)
- **Site URL**: https://sota1235.com (configured in astro.config.mjs)
- **Language**: Japanese (`lang="ja"` in Layout.astro)

## Deployment

Cloudflare Workers Builds deploys `main` with the `cf` CLI. Worker settings are in `cloudflare.config.ts`.

- Build command: `pnpm run build`
- Deploy command: `npx cf@1.1.0 deploy dist`
- Non-production branch deploy command: `npx cf@1.1.0 workers versions create dist`

## Common Development Tasks

When adding new blog posts:
- Create `.md` or `.mdx` files in `src/content/blog/`
- Include required frontmatter: `title`, `description`, `pubDate`
- Optional: `updatedDate`, `tags`, `draft` (defaults to false)
- Tags and their URL names are defined in `src/utils/blogTags.ts`. Add a new tag there first; unknown tags fail the build
- Get posts with `getBlogPosts` (`src/utils/blog.ts`), not `getCollection('blog')`, so drafts stay out of production

When drafting blog posts from notes (skills in `.claude/skills/`):
- `write-article` writes the draft and runs the three read-only checkers: `source-check` (against the notes), `fact-check` (against external sources), `style-check` (against past posts)
- The style guide is `write-article/references/style-guide.md`. Update it there; `style-check` reads the same file
- `write-article/scripts/corpus.mjs` collects past posts, including company blogs, into `node_modules/.cache/`. Don't commit company blog text

When podcasts or media update:
- The build process automatically fetches new podcast episodes and 10X company blog posts
- Manual JSON files can be added to respective content collection directories
- Follow the schema defined in `src/content.config.ts`

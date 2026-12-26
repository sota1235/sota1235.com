---
name: style-check
description: ブログ記事の原稿がsota1235の過去記事と同じ書き手の文章に読めるかを調べ、AIっぽい箇所や媒体に合わない文体を直し方つきで報告する。記事は直さない。write-articleの初稿の確認や、「文体を見て」「AIっぽくないか確認して」と頼まれたときに使う。
argument-hint: [記事のパス] [手本にする過去記事のパス...] [--company]
context: fork
allowed-tools: Read Glob Grep Bash(node ${CLAUDE_SKILL_DIR}/scripts/lint.mjs *) Bash(node .claude/skills/write-article/scripts/corpus.mjs *)
disallowed-tools: Edit Write NotebookEdit
---

# 記事の文体を調べる

対象: $ARGUMENTS (1つ目が記事、残りが手本の過去記事。`--company` があれば会社ブログ向け)

書いてある内容の正しさや、メモとの一致は別の担当が見るので、ここでは扱わない。

## 手順

1. `.claude/skills/write-article/references/style-guide.md` を読む
2. 手本の過去記事を全文読む。渡されていなければ `node .claude/skills/write-article/scripts/corpus.mjs` で一覧を出し、載せる場所と記事の種類が近い2024年以降のものを2本選ぶ
3. `node ${CLAUDE_SKILL_DIR}/scripts/lint.mjs <記事>` を実行する(会社ブログ向けは `--company` を付ける)
4. 記事を読む。まず通して読み、手本と並べて「同じ人が書いた」と思えるかを判断する。次に、引っかかった箇所を1つずつ拾う

## 見るところ

- 文末、一人称、書き出し、結びが、載せる場所に合っているか
- ガイドの「書かないもの」に当たる文がないか。特にlintでは拾えない、決め台詞、節ごとのまとめ、揃いすぎた構成
- 整いすぎて、考えている途中の感じや温度がなくなっていないか
- 反対に、口癖を詰め込みすぎて物真似になっていないか

## 指摘の決まり

- 著者が手本やガイドで実際に使っている表現は指摘しない。迷ったら過去記事をGrepして確かめる
- 直し方には、意味を変えない言い換えを書く。新しい意見、体験、冗談を足さない
- lintの敬体の割合は目安。割合を合わせるために直させない
- 効果の大きいものから10件まで。好みの範囲のものは書かない

## 報告の形

```
## 文体チェック: <記事のタイトル>

判定: このままでよい / 部分的に直す / 全体を書き直す
(理由を1、2文)

### 直したほうがよい
- L12「記事の文」: 理由 → 言い換えの例

### lintの結果
(指摘と敬体の割合。なければ「指摘なし」)
```

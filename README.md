# 三國志 真戦 攻略支援ツール

日本版の非公式武将辞典。1.3.5ベータ。

[公開アプリ](https://mabutics.github.io/sangokushi-shinsen-tools/) / [GitHub](https://github.com/mabutics/sangokushi-shinsen-tools)

## 1.3.5のデータ

2027-01-01。読み欠損188件を補完し、SP朱儁の読みを「しゅしゅん」に統一。40Y呂布は登場時の群と現在の漢を区別。現所属はユーザー確認による。変更日は不明。 「SPシュシュン」「無双リョ玲綺」「40周年りょふ」などで検索できます。

2027-01-01。40Y呂布の政治13（成長+0.08）・魅力40（成長+0.58）をユーザー確定値として登録。Lv.50の資料値16.92・68.42と一致。名簿263件の初期6能力・成長6能力が充足。

名簿263件を部分収録（参考名簿内の未収録0件）。初期6能力・成長6能力がそろう263人、Lv.50の6能力を表示できる263人、コスト・勢力・5適性がそろう263人。戦法274件。全項目の最新公式照合完了0人、不一致63件。素材カード4件の使用可否は未確認。日本版の全体数・全体網羅率は未確定。

全項目の確認を収録の前提にせず、取得済み項目を表示する。初期値・成長値があれば暫定式で計算し、不足時はLv.50に限り資料掲載値を使う。他レベルへ逆算・補間しない。漢陣営を対象に含める。

検索・詳細・レベル指定・比較・ランキング・レーダー/横棒・出典を利用できる。順位は使用可能と記録された収録武将の項目別順位。同値は1・1・3。欠損と使用可否未確認は除外。項目ごとの出典・原値・不一致を詳細画面で確認できる。画像登録は0件。

[全武将の欠損・資料差・後続確認項目](DB_AUDIT.md)

## 開発・更新

Node.js 22以降、外部パッケージ不要。

```sh
node scripts/build-data.mjs
node scripts/validate.mjs
node --test
node --check app.mjs
node scripts/serve.mjs
```

更新の手順とDot/Work/GitHub Actions共通ルールは[MAINTENANCE.md](MAINTENANCE.md)。一覧取得・変換・差分検出・検証を分離し、生成JSONを直接編集しない。[COLLECTION_REPORT.md](COLLECTION_REPORT.md)に情報源別の取得方法・利用条件・障害を記録。[DATA_SOURCES.md](DATA_SOURCES.md)に従来の個別確認記録がある。

## 公開状況

公開前にPC・スマートフォン幅で検証し、公開後にPagesとポータルを確認する。

[SPEC.md](SPEC.md) / [AGENTS.md](AGENTS.md) / [STATUS.md](STATUS.md) / [CHANGELOG.md](CHANGELOG.md) / [IMAGE_POLICY.md](IMAGE_POLICY.md)

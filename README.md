# 三國志 真戦 攻略支援ツール

日本版の非公式武将辞典。**作業版1.2.0ベータ候補は未公開です。公開版1.1.0は22武将・37戦法のままです。**

[公開アプリ](https://mabutics.github.io/sangokushi-shinsen-tools/) / [GitHub](https://github.com/mabutics/sangokushi-shinsen-tools)

## 1.2.0候補のデータ

名簿252件を部分収録（参考名簿内の未収録0件）。初期6能力・成長6能力がそろう80人、Lv.50の6能力を表示できる250人、コスト・勢力・5適性がそろう249人。戦法37件。全項目の最新公式照合完了0人、不一致20件。素材カード4件の使用可否は未確認。日本版の全体数・全体網羅率は未確定。

全項目の確認を収録の前提にせず、取得済み項目を表示する。初期値・成長値があれば暫定式で計算し、不足時はLv.50に限り資料掲載値を使う。他レベルへ逆算・補間しない。漢陣営を対象に含める。

検索・詳細・レベル指定・比較・ランキング・レーダー/横棒・出典を利用できる。順位は使用可能と記録された収録武将の項目別順位。同値は1・1・3。欠損と使用可否未確認は除外。項目ごとの出典・原値・不一致を詳細画面で確認できる。画像登録は0件。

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

作業環境の接続断により1.2.0のブラウザ確認が未実施。CI成功だけでmainへ反映せず、PC/スマートフォン幅の確認後にPages・公開URL・ポータルを更新する。現在の公開版・ポータルは1.1.0を維持する。

[SPEC.md](SPEC.md) / [AGENTS.md](AGENTS.md) / [STATUS.md](STATUS.md) / [CHANGELOG.md](CHANGELOG.md) / [IMAGE_POLICY.md](IMAGE_POLICY.md)

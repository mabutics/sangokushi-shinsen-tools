# 三國志 真戦 攻略支援ツール

日本版「三國志 真戦」の非公式武将辞典。**現在は部分実装の開発版です。全武将収録済みではありません。**

目標版 1.0.0。Node.js 22以降。外部パッケージ不要。

```sh
node scripts/build-data.mjs
node scripts/validate.mjs
node --test
node --check app.mjs
node scripts/serve.mjs
```

http://localhost:4173/sangokushi-shinsen-tools/ を開く。file://起動は非対応。

## 利用方法

「武将検索」で名前・かなや陣営・レアリティ・兵種/適性を指定。リストから詳細を選ぶ。レベル初期値は50。「2武将比較」で同条件の能力値・成長・順位・適性・固有戦法・統御を比較。「ランキング」から能力/成長/6能力合計を選ぶ。順位は収録データ内の相対順位で、ゲーム全武将の順位ではない。

「出典・収録状況」に確認日、参考名簿との差分、未確認項目、計算式、利用条件の確認状況を表示する。

## データと更新

武将9人、戦法18件（固有9件は効果要約・確認できた端点、継承9件は名称と関連のみ）。参考名簿194人中、未収録185人。全体数は未確定。星5内政13名・星1～3・素材武将等は名簿自体の調査未完了。

収集・照合方法、データ不一致、権利確認は[DATA_SOURCES.md](DATA_SOURCES.md)。更新元はdata/reviewed.mjsとdata/tactic-reviews.mjs。修正時は出典・確認日・適用時期・revisionId・変更理由を更新し、build:data → validate → testを実行。生成JSONの直接編集はしない。自動スクレイピングは実装していない。

## 公開手順

正式リリースまでの残作業は[STATUS.md](STATUS.md)。部分公開では未収録・未確認を明示し、ブラウザ検証のための開発版配置後に動作を確認する。GitHub Settings → Pages → Deploy from a branch / main / rootを設定する。.nojekyllを配置済み。プロジェクトサブパスに対応した相対URLを使用。

公開（データ検証中ベータ版）: https://mabutics.github.io/sangokushi-shinsen-tools/

リポジトリ: https://github.com/mabutics/sangokushi-shinsen-tools

Pagesデプロイ成功・公開サイトをPC/スマホで確認した後、ポータルmabutics/mabutics.github.ioのapps.jsonへid:sangokushi-shinsen-tools、name:三國志 真戦 攻略支援ツール、version:1.0.0、適切なstatus、公開URL、GitHub URLを登録し、ポータルのテストと公開確認を行う。未公開をpublished登録しない。

## 文書

[SPEC.md](SPEC.md): 要求と設計 / [AGENTS.md](AGENTS.md): 引き継ぎルール / [CHANGELOG.md](CHANGELOG.md): 変更履歴 / [STATUS.md](STATUS.md): 達成状況。

本ツールは権利者や運営会社による公式サービスではありません。ゲーム名称等は各権利者に帰属します。

# 三國志 真戦 攻略支援ツール

日本版「三國志 真戦」の非公式武将辞典。**現在は部分実装の開発版です。全武将収録済みではありません。**

ベータ版 1.1.0。Node.js 22以降。外部パッケージ不要。

```sh
node scripts/build-data.mjs
node scripts/validate.mjs
node --test
node --check app.mjs
node scripts/serve.mjs
```

http://localhost:4173/sangokushi-shinsen-tools/ を開く。file://起動は非対応。

## 利用方法

「武将検索」で名前・かなや陣営・レアリティ・兵種/適性を指定。リストから詳細を選ぶ。レベル初期値は50。「2武将比較」で同条件の能力値・成長・順位・適性・固有戦法・コストを比較。「ランキング」から能力/成長/6能力合計を選ぶ。順位は収録データ内の相対順位で、ゲーム全武将の順位ではない。

「出典・収録状況」に確認日、参考名簿との差分、未確認項目、計算式、利用条件の確認状況を表示する。

## データと更新

武将22人、戦法37件（固有・継承を共有IDで管理。詳細の未確認あり）。参考名簿251人中、未収録229人。全体数は未確定。内政・星1～3も二次資料から候補追加。素材・限定・最新日本版の全件照合は未完了。

収集・照合方法、データ不一致、権利確認は[DATA_SOURCES.md](DATA_SOURCES.md)。更新元はdata/reviewed.mjs、additions.mjs、low-rarity.mjs、tactic-reviews.mjs、roster-additions.json。修正時は出典・確認日・適用時期・revisionId・変更理由を更新し、build:data → validate → testを実行。生成JSONの直接編集はしない。自動スクレイピングは実装していない。

## 公開手順

正式リリースまでの残作業は[STATUS.md](STATUS.md)。部分公開では未収録・未確認を明示し、ブラウザ検証のための開発版配置後に動作を確認する。GitHub Settings → Pages → Deploy from a branch / main / rootを設定する。.nojekyllを配置済み。プロジェクトサブパスに対応した相対URLを使用。

公開（データ検証中ベータ版）: https://mabutics.github.io/sangokushi-shinsen-tools/

リポジトリ: https://github.com/mabutics/sangokushi-shinsen-tools

Pagesデプロイ成功・公開サイトをPC/スマホで確認した後、ポータルmabutics/mabutics.github.ioのapps.jsonへid:sangokushi-shinsen-tools、name:三國志 真戦 攻略支援ツール、version:1.1.0、適切なstatus、公開URL、GitHub URLを登録し、ポータルのテストと公開確認を行う。未公開をpublished登録しない。

## 文書

[SPEC.md](SPEC.md): 要求と設計 / [AGENTS.md](AGENTS.md): 引き継ぎルール / [CHANGELOG.md](CHANGELOG.md): 変更履歴 / [STATUS.md](STATUS.md): 達成状況。

本ツールは権利者や運営会社による公式サービスではありません。ゲーム名称等は各権利者に帰属します。

## 1.1.0 ベータ更新（2026-12-31）

13武将を追加し、計22武将・37戦法。星5の関羽、周瑜、陸遜、太史慈、夏侯淵、張遼、司馬懿、賈詡と、星2の程秉、厳畯、孫静、胡質、曹昂を収録。真戦ナビの17個別記事およびshinsen-wikiの星2魏・呉の個別欄を確認。低レア固有・継承4戦法の独自要約と確認できた端点を追加。同一戦法は共有IDで参照する。

参考名簿は251候補（星5:147、星4:59、星3:32、星2:9、星1:4）。候補内未収録229件。全武将の名簿確定は未達。[ROSTER_AUDIT.md](ROSTER_AUDIT.md)に収集範囲・名寄せ・資料差異・次の確認手順を記録した。初期能力・成長の欠損は収録22武将内では0だが、読み・適用シーズン・戦法ランク・詳細等は未確認がある。曹昂は資料のLv.10統率と初期値＋成長値に0.01の差があり、注記した。

画面表示は「コスト」。勢力の系統色は魏＝青、蜀＝緑、呉＝赤、群＝茶系をゲーム画面で確認し、可読性を優先した近似色をfactions.mjsに共通定義。漢の色は未確認の暫定色。文字色と背景色はライト・ダーク双方で4.5:1以上を自動検証。色だけに頼らず勢力名を表示。テーマ切替と端末設定による初期テーマを実装した。

武将ID別の画像マスターと文字アイコンを追加。登録0件。利用条件の調査と保留方針は[IMAGE_POLICY.md](IMAGE_POLICY.md)。実画像の収集・転載・公開は行わない。生成・参照・許諾状態・未収録照合は再実行可能。情報源の一括取得の条件は未確認のため自動巡回は実施しない。

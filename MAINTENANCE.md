# 武将辞典の保守手順

この文書はDot・Work・GitHub Actionsで共用する。特定のエージェント専用処理にはしない。対象は日本版、漢陣営を含む実装武将。全項目がそろうことを名簿収録の前提にしない。

## 管理する指標

- 名簿収録：統合候補263件。候補内の未収録0件。公式の日本版全武将数は未確定なので、世界全体の網羅率とは呼ばない。
- 項目の充足：初期6能力・成長6能力がそろう263人。Lv.50の6能力を表示できる263人。コスト・勢力・5適性がそろう263人。
- 精査：全項目の最新公式照合完了0人、不一致63件、使用可否未確認4件。整合性と内容の正確性を同一視しない。

## 更新の入口

1. AGENTS.md、SPEC.md、本書、data/source-catalog.jsonを読む。
2. 日本版の適用済み公式告知を確認。予告・海外版・先行サーバーの変更を現行日本版へ混ぜない。公式掲載でも別リージョン編集記事は区別する。
3. 情報源のrobots・規約・用途指定・更新日時を再確認。data/source-catalog.jsonのcollectionがenabledの固定2ページだけを取得対象にする。方針確認は90日で期限切れ。禁止・参照用途指定・403/429・認証・CAPTCHAに遭遇したら停止し、回避しない。
4. 取得条件に問題がなければ、次を実行する。画像や本文を収集・公開しない。

```sh
node scripts/collect-data.mjs
node scripts/collect-data.mjs --fetch --checked-on YYYY-MM-DD
```

取得候補は.cache/collection/candidate-snapshots.json、HTTP状態・SHA-256・確認日はreceipt.json。生HTMLキャッシュは.cache内だけに保存し、Gitへ登録しない。取得できたソースだけを候補化し、失敗したソースの現行入力は保持する。条件付きGET、同一ホスト2秒間隔、15秒タイムアウト、最大5MB、リダイレクト停止を使用。実行環境にネットワーク接続が必要。

## 正規化・統合・差分

```sh
cp data/generals.json .cache/before-generals.json
# 取得候補の地域・列・件数・原資料日時を確認してから入力を置き換える
node scripts/import-snapshots.mjs .cache/collection/candidate-snapshots.json
node scripts/build-data.mjs
node scripts/diff-data.mjs .cache/before-generals.json data/generals.json .cache/changes.json
node scripts/validate.mjs
node --test
node --check app.mjs
```

生成JSONを直接直さず、入力スナップショット・既存の個別レビュー入力を編集する。武将・別版は永続IDを維持。40周年記念呂布と40Y呂布、Wikiの董承?と董承は明示的な名寄せとして記録する。未知の低レア区分や同名別版を自動で推測しない。

項目ごとの採用規則はpipeline/merge.mjs。初期値・成長は既存個別確認を優先し、一覧値との不一致を残す。勢力は一覧の記載も採用するが公式照合未完了と表示。誤記疑いの李厳の勢力はnullで保留。観測値・出典・確認日・原表記はfieldEvidence、採用値と不一致はdata/conflicts.json。Lv.50掲載値から初期値や成長値を逆算しない。初期値と成長があれば暫定式を使い、不足時はLv.50のみ資料掲載値を表示する。

全件削除・大幅件数減・列構造変更・新しい地域・未知の適性・ID重複・参照切れは自動公開せず停止。追加・削除・項目変更は差分スクリプトで記録。新戦法は既存戦法IDとの同一性を確認し、名称だけでも収録可。効果本文は独自要約、未確認の率・量はnull。素材カード等の使用可否未確認は標準順位から除外。

## GitHub Actions

data-validation.ymlはpush/PRでオフライン再生成・検証・テスト・生成物差分を実行する。workflow_dispatchのfetch_sourcesで条件確認済みソースの取得候補とreceiptを成果物に出せる。contents:readのみ、自動コミット・自動マージ・自動公開はしない。定期実行はまだ有効化していない。サイト条件・実行ログ・更新責任者を確認してからスケジュールを追加する。

## 公開と報告

PC/スマートフォン幅、欠損、出典、不一致、レベル切替、比較、順位の人数、漢陣営、画像未登録をブラウザで確認し、CI成功・文書更新後にmainへ反映する。Pagesの成功と公開画面を確認してからポータルを更新する。接続不能を確認済みと扱わない。未公開の候補版をポータルへ登録しない。

毎回、名簿収録数・各項目充足数・検証済み件数を分け、未確認・不一致・追加削除・対象地域/適用時期・利用条件上の保留・実行環境の障害を報告する。

## 提供動画の更新（2027-01-01）
動画は非公開。公開許可のある数値・名称と秒位置だけを data/bulk/game.json に登録。各行は武将名、秒、初期6値、成長6値、勢力、コスト、騎盾弓槍器の適性、固有戦法名、種別。能力順は武知統速政魅。別版はコストと戦法名で照合する。ゲーム画面を優先し、食い違いはconflicts.jsonに残す。戦法名の転記は再確認対象。入力差し替え後は通常のビルド・差分・検証を行う。

同じ画面比率の録画は python scripts/capture-frames.py 録画パス 98 で詳細候補を抽出できる。98はLv.1詳細を表示する秒数に置換する。Python・Pillow・NumPy・FFmpegが必要。出力は非公開の.cache/private-framesに限定し、画像はコミットしない。候補は自動採用せず、重複・数字の連結・別版を確認する。

## 星4以下

data/bulk/game-low.json は星5の9列に星数と戦法ランクを追加。動画は非公開。取得したLv.1の6能力・成長値を照合し、資料間の不一致と秒位置を保持する。名鑑対象外のコラボ・周年呂布には別の出典を使用する。楊脩の詳細はyang.jsonを参照。素材の使用可否を自動確定しない。

静止画はdata/bulk/yang.jsonの形式でmediumにscreenshot、再生秒はnull。名鑑外データはdata/bulk/musou.jsonに個別表の初期値・記事または提供画像の項目を区別して登録。訂正時は原表記と訂正URLを保持する。

読みの追加時は SPEC.md と data/readings.mjs を参照。ゲーム表記が未確認のときは一般読みと区別し、読みだけを目的とした再撮影は不要。

生成・検証後に node scripts/audit.mjs --write を実行し、DB_AUDIT.md の差分を確認して node --test を実行する。監査結果が古い場合はテストが失敗する。

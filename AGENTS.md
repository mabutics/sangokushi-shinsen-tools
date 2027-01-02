# AI開発・運用ルール

共通方針: https://github.com/mabutics/mabutics.github.io/blob/main/AGENTS.md と DEVELOPMENT.md に従う。

- 作業前に本書、SPEC.md、README.md、CHANGELOG.md、DATA_SOURCES.md、STATUS.md、Git状態を確認する。
- このリポジトリの対象は日本版「三國志 真戦」の非公式武将辞典（A1）。公式画像・音楽・ゲーム本文は同梱しない。ユーザーが公開指定したオリジナル肖像だけをIMAGE_POLICY.mdに従い登録する。
- 1.27.0ベータは名簿263件の部分収録。名簿収録・項目充足・公式検証を分け、263件を全武将と呼ばない。MAINTENANCE.mdとCOLLECTION_REPORT.mdも作業前に読む。
- 数値を推測しない。未確認はnull。NPCとプレイヤー使用可能武将を区別する。
- 事件条件はmaster/events.json、中間画面値はmaster/level-observations.jsonで別管理する。凍結入力を保持し、変更は master/revisions.json へ追記する。生成JSONの直接編集は禁止。SPEC.md と MAINTENANCE.md の採用順、適用日、確認区分に従う。
- 既存IDは変更しない。別バージョンは新規ID。適用時期・地域・シナリオと更新履歴を記録する。
- 本文・画像の一括転載、無制限巡回、制限回避は禁止。今回のユーザー指示により、条件確認済みの固定一覧から名称・数値等の事実を一括取得する。source-catalogの有効ソース・robots・用途指定・規約・確認期限を守る。参照用途指定の三略庫は一括取り込み保留。
- HTML/CSS/JavaScriptのみ、外部依存なし。DOMはtextContent等で構築し、innerHTMLにデータを挿入しない。
- 検証: node scripts/build-data.mjs、node scripts/validate.mjs、node scripts/audit.mjs --write、node scripts/final-audit.mjs --write、node --test、node --check app.mjs。
- PC/スマートフォンのブラウザ確認を実施してから公開する。ブラウザ接続不可を確認済みと扱わない。
- 正式リリース前にSTATUS.mdのデータ確認事項を完了する。部分公開では収録範囲を明示し、Pagesの実ブラウザ確認後にポータルへbetaとして登録する。
- 重要な仕様変更、有料サービス利用、権利条件上の重大な問題はユーザーに報告する。
- この作業ではサブエージェントの利用は指示されていない。自動的に委任しない。

- 実装シーズンは任意。初回実装と利用・獲得条件を混同しない。作業は検証可能な単位に区切り、検証済みの変更から順にGitHubへ反映する。

- maintenance/ ブランチでCI成功後、同じコミットをmainへ反映。検証失敗時は公開禁止。本人確認事項や未公開資料をコミットしない。既存の確認値・履歴とIDを保持する。

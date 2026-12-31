# AI開発・運用ルール

共通方針: https://github.com/mabutics/mabutics.github.io/blob/main/AGENTS.md と DEVELOPMENT.md に従う。

- 作業前に本書、SPEC.md、README.md、CHANGELOG.md、DATA_SOURCES.md、STATUS.md、Git状態を確認する。
- このリポジトリの対象は日本版「三國志 真戦」の非公式武将辞典（A1）。画像・音楽・ゲーム本文は同梱しない。
- 現状はベータ公開中の部分実装。収録9人を全武将と呼ばない。参考名簿194人は完全な最新名簿ではない。
- 数値を推測しない。未確認はnull。NPCとプレイヤー使用可能武将を区別する。
- データ編集はdata/reviewed.mjs、data/tactic-reviews.mjsを起点とし、生成JSONだけを編集しない。
- 既存IDは変更しない。別バージョンは新規ID。適用時期・地域・シナリオと更新履歴を記録する。
- 本文や画像の一括転載、自動巡回、制限回避を行わない。公開前にデータ利用条件を確認する。
- HTML/CSS/JavaScriptのみ、外部依存なし。DOMはtextContent等で構築し、innerHTMLにデータを挿入しない。
- 検証: node scripts/build-data.mjs、node scripts/validate.mjs、node --test、node --check app.mjs。
- PC/スマートフォンのブラウザ確認を実施してから公開する。ブラウザ接続不可を確認済みと扱わない。
- 正式リリース前にSTATUS.mdのデータ確認事項を完了する。部分公開では収録範囲を明示し、Pagesの実ブラウザ確認後にポータルへbetaとして登録する。
- 重要な仕様変更、有料サービス利用、権利条件上の重大な問題はユーザーに報告する。
- この作業ではサブエージェントの利用は指示されていない。自動的に委任しない。

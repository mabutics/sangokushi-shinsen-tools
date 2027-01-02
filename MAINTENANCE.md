# 更新・保守手順（1.26.0以降）

## 正本と差分

正本は凍結入力（1.25.0の data/*.mjs、bulk、名簿、補正処理）と master/revisions.json の順序付き改訂で一つ。生成済みのJSON・DB_AUDIT.mdや比較基準を手で同期しない。tests/baseline.json は凍結時のID台帳・履歴込みダイジェスト・順位と効果の比較基準。過去の確認値に誤りがあっても入力を消さず、訂正を追記する。

1. Dot・Work・Actions で同じ手順を用いる。maintenance/ で始まる作業ブランチを最新mainから作成。取得候補の生成には scripts/collect-data.mjs と source-catalog の許可範囲を守る。原動画、キャプチャ、個人情報、認証情報を公開Gitへ入れない。正本の入力も公開情報である。
2. 候補は公開前に隔離。node scripts/diff-data.mjs BEFORE.json AFTER.json で差を確認。JP、適用済み、出典、確認日、版、重複、既存IDを照合。予告・不明な上書きは候補に留める。
3. master/revisions.json に一意な id、region、status、source（独立したID、kind、checkedOn、title、url）、effectiveOn、reason、changes を追記。既存変更は collection、id、field、from、to を指定。新規は operation=add、未使用の g- または t- ID、from=null、to に出典付き完全レコードを指定。名称の正規化だけで同一人物や戦法を統合しない。改訂履歴をGitの直前版と比較。移行時の固定件数テストは追加の根拠と期待差を検証して版別に更新する。
4. 次の処理を順番に実行し、一つでも失敗したら公開停止。data/history.json の旧値・新値、出典、集計、差異、配信項目を確認。CIは再生成差分とブラウザ試験も実行する。

```sh
node scripts/build-data.mjs
node scripts/validate.mjs
node scripts/audit.mjs --write
node scripts/final-audit.mjs --write
node --check app.mjs
node --test
```

5. 各工程を独立コミット。作業ブランチで Dictionary data validation 成功を確認し、その同じSHAだけをmainへ反映する。mainの更新でPagesも動くため直送しない。公開後に読み検索、詳細、比較、ランキング、事件、出典を確認し、ポータルの版と件数を同期する。
6. 障害時は公開を停止。アプリのみの変更は直前の動作版へ戻す修正コミットを作る。データは過去の改訂を削らず逆方向の訂正を追記。再検証後に反映する。

## 自律運用と確認の境界

- 明確な日本版の根拠がある新規追加、適用済み公式調整、欠損補完、意味を変えない表記修正は差分・整合性・回帰・公開可否の検査後に自律反映可。全件の人手承認は求めない。公式更新は旧確認日より後の適用日を明示する。
- 根拠が曖昧、未解決の矛盾、削除、重大仕様変更は人間の判断を待つ。承認した例外は review.decision=approved と公開可能な review.reference を付ける。承認を自作しない。削除・ID変更は通常の更新処理では許可しない。新しい期間の情報と過去の差異が衝突したら、旧記録を残して期間別対応を検討する。
- 事実の真偽・適用範囲・同義性・承認の真正性はスクリプトだけでは判断できない。情報源や日付を確認せず入力した値を自動的に信用しない。

## 日本版の採用順と資料差

同じ適用期間ならゲーム画面（1）、ユーザー確認（2）、公式サイト・公式X等（3）、攻略サイト・Wiki等（4）の順。画面とユーザーの矛盾は画面を優先。公式告知の画像はゲーム内の実測と区別する。1または2の確定値と下位資料の差は追加照会せず解決済み。同順位の矛盾や3・4しかない差は要確認。日付だけで優先度を逆転させない。適用済みの新仕様は別期間として、地域・発表日・確認日・適用日を比較する。

Lv.50の比較は初期値と成長値の両方の根拠を検査し、弱い方の順位を用いる。両方が1・2で下位資料に対する差なら解決済み。計算式と丸めの検証は独立。fieldEvidence と verification は初期観測時の履歴を含む。現在の判定は pipeline/policy.mjs から生成した data/conflicts.json の resolution・reason・basis を使用する。従来の判定は previousResolution に残す。coverage.conflicts は過去の総数、pending と validation-report.conflictCount は未解決のみ。解決済みは欠損に含めない。

## 1.26.1 再確認

既存の資料差について同じ採用値の根拠を追加するときは master/revisions.json に confirm（from と to が同一）を追記する。差異記録の観測を独立させ、元の採用元と履歴を保持する。公式画像の投稿URLの提供だけではゲーム実測・ユーザー確定に昇格しない。

## 1.26.2 戦法カード

applicableTroops は騎兵・盾兵・弓兵・槍兵・兵器の順で重複なし。左詰めの図柄を識別する。effectCategory はゲームの効果欄の表記で、シミュレーター用分類とは独立。未登録は未確認として扱い、空配列で対象外を推定しない。

scripts/card-review.py は既存の非公開2fpsキャッシュ専用。天下無双の5図柄と既読の効果欄をテンプレートに輝度の相関を取る。候補は目視で戦法名、欠けた図柄や薄い表示を確認後、欠損分だけ改訂に追記。captureSource と second は元の detailCapture に対応し静止画では秒数を null とする。画像は公開しない。

## 1.27.0 事件交換と監査

master/events.json が交換条件の唯一の正本。事件IDは永続で再採番しない。年代は物語上の西暦、月は表示時のみ。tacticId で報酬戦法を参照する。allOf は全枠必須。各枠は generalIds の候補群から count 枚、または faction と rarity の両方を満たす count 枚。単独IDの複数枚も表現可能。候補間の同名重複可否やSP代替は推定しない。consumes は消費の有無。未観測の特殊条件や選択操作は対象外。秒位置と確認状態は管理側に保持。戦法に残る旧 exchangeRequirements と確認文は取得当時の記録。現在は dictionary.events のみを参照する。

master/level-observations.json は中間レベルの画面値を記録し、線形補間と区別する。正本変更時は過去の根拠とGit履歴を維持。生成後に node scripts/final-audit.mjs --write を実行し、明細・差分・採用理由も確認。node --test は報告書の一致を検査。名簿数は比較基準であり追加の上限ではない。

公式値への明示的な採用承認は master/adoptions.json に対象ID・項目・値・出典・日付・理由を記録する。無双朱然のLv.50魅力は公式画像と計算値が一致し、承認対象と一致する場合に解決とする。観測の優先度は変更しない。新しい根拠や計算変更時は再判定する。

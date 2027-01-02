# 三國志 真戦 攻略支援ツール

[公開アプリ](https://mabutics.github.io/sangokushi-shinsen-tools/) ｜ 1.28.0 ベータ ｜ 日本版・非公式

武将を漢字・かな・戦法名で検索し、Lv.1～50の能力と順位を比較できます。事件戦法タブでは戦法名・タイプから効果と交換素材を確認できます。参考名簿263人、戦法402件（うち事件52件）。日本版全体の母数は未確定です。

## 戦法辞典の使い方

「戦法辞典」で名前・読みや説明を検索し、取得区分・品質・タイプ・適用兵種・効果分類・Lv.10発動率を組み合わせます。「白眉」は固有と継承のどちらからも見つかります。詳細の武将名を押すとその武将に移動します。事件の素材は武将指定と陣営・星の候補を分けて表示します。「戻る」で直前の詳細、「閉じる」で検索元へ戻ります。

## 開発

Node.js 22。[全件監査](FINAL_DATA_AUDIT.md)。管理用の初期入力、事件条件と中間画面値（master/）、 [追記履歴](master/revisions.json) が唯一の正本です。生成物を直接編集しないでください。

```sh
node scripts/build-data.mjs
node scripts/validate.mjs
node scripts/audit.mjs --write
node scripts/final-audit.mjs --write
node --check app.mjs
node --test
```

ローカル表示は `npm run serve`。ブラウザは data/dictionary.json だけを辞典データとして取得します。

[仕様](SPEC.md)・[更新手順](MAINTENANCE.md)・[確認待ち](STATUS.md)・[試験](TESTING.md)・[出典](DATA_SOURCES.md)・[設計監査](DESIGN_REVIEW.md)・[変更履歴](CHANGELOG.md)

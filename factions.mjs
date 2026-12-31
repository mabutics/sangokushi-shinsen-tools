// ゲーム画面の系統色に合わせた可読性優先の近似色。公式の色コードではない。
// 編成など将来の画面でもこの定義を共用する。
export const FACTIONS={
 '魏':{light:['#174e91','#e5efff'],dark:['#b7d5ff','#152c47'],verified:true},
 '蜀':{light:['#23613c','#e6f4e9'],dark:['#b3e8c5','#183525'],verified:true},
 '呉':{light:['#9c2929','#ffe9e7'],dark:['#ffc3bd','#481f20'],verified:true},
 '群':{light:['#735022','#f7eedf'],dark:['#f0d2a7','#392c1e'],verified:true},
 '漢':{light:['#654282','#f1eafa'],dark:['#dec8f7','#30223d'],verified:false}
};
export function factionStyle(name){const f=FACTIONS[name];return f?`--faction-light-fg:${f.light[0]};--faction-light-bg:${f.light[1]};--faction-dark-fg:${f.dark[0]};--faction-dark-bg:${f.dark[1]}`:'';}

// ゲーム画面の系統色に合わせた可読性優先の近似色。公式の色コードではない。
// 編成など将来の画面でもこの定義を共用する。
export const FACTIONS={
 '魏':{light:['#174e91','#e5efff'],dark:['#b7d5ff','#152c47'],verified:true},
 '蜀':{light:['#23613c','#e6f4e9'],dark:['#b3e8c5','#183525'],verified:true},
 '呉':{light:['#9c2929','#ffe9e7'],dark:['#ffc3bd','#481f20'],verified:true},
 '群':{light:['#735022','#f7eedf'],dark:['#f0d2a7','#392c1e'],verified:true},
 '漢':{light:['#993918','#ffeadb'],dark:['#ffbb94','#482517'],verified:true}
};
export function factionStyle(name){const f=FACTIONS[name];return f?`--faction-light-fg:${f.light[0]};--faction-light-bg:${f.light[1]};--faction-dark-fg:${f.dark[0]};--faction-dark-bg:${f.dark[1]}`:'';}

const tone=(fg,bg,night,base)=>({light:[fg,bg],dark:[night,base]});
export const GRADES={
 S:tone('#934000','#ffedd5','#ffb469','#41230a'),
 A:tone('#962064','#fce7f3','#ffaede','#452039'),
 B:FACTIONS.魏,C:tone('#365c51','#e1efe9','#b2d7ca','#223a34')
};
export const TYPES={
 アクティブ:FACTIONS.呉,指揮:FACTIONS.魏,パッシブ:FACTIONS.蜀,
 突撃:tone('#705200','#fff4c2','#ffdc65','#403510'),
 兵種:tone('#4e487d','#eeedff','#d1caff','#292743'),
 陣法:tone('#584d42','#f1ece6','#ded4c6','#332e29'),
 内政:tone('#7c4716','#ffebcc','#f6c184','#3e2919')
};

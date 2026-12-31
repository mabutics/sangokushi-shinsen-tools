export function robotsAllowed(body,url,userAgent='ShinsenDictionaryMaintenance'){
 if(/Content-Signal:[^\n]*(?:use=reference|ai-input=no)/i.test(body))return {allowed:false,reason:'Content-Signalの用途指定を要確認'};
 const groups=[];let agents=[],rules=[],started=false;
 const push=()=>{if(agents.length)groups.push({agents,rules});agents=[];rules=[];started=false;};
 for(const raw of body.split(/\r?\n/)){const line=raw.replace(/#.*$/,'').trim();if(!line)continue;const m=line.match(/^([^:]+):\s*(.*)$/);if(!m)continue;const name=m[1].toLowerCase(),v=m[2].trim();if(name==='user-agent'){if(started)push();agents.push(v.toLowerCase());}else if(name==='allow'||name==='disallow'){started=true;rules.push({allow:name==='allow',pattern:v});}}
 push();const ua=userAgent.toLowerCase();const scores=groups.map(g=>g.agents.reduce((n,a)=>a==='*'?Math.max(n,0):ua.includes(a)?Math.max(n,a.length):n,-1));const best=Math.max(...scores);const path=new URL(url).pathname+new URL(url).search;
 let winner=null;
 for(let i=0;i<groups.length;i++)if(scores[i]===best&&best>=0)for(const rule of groups[i].rules){if(!rule.pattern)continue;const pattern=rule.pattern;const escaped=pattern.replace(/[.+?^$()|[\]{}\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\\$$/,'$');if(new RegExp('^'+escaped).test(path)){const length=pattern.replace(/\*/g,'').length;if(!winner||length>winner.length||length===winner.length&&rule.allow)winner={...rule,length};}}
 return {allowed:!winner||winner.allow,reason:winner?winner.pattern:'禁止規則に一致しない'};
}

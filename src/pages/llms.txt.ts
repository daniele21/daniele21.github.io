import {entries} from '../lib/insights';
import {projectLinks,researchLinks,canonicalUpdatePath} from '../lib/insights-model.mjs';
import {url} from '../lib/seo.mjs';
const line=(s:string)=>s.replace(/[\r\n]+/g,' ').replace(/\[/g,'(').replace(/\]/g,')');
export async function GET(){
 if(process.env.ASTRO_BASE||process.env.INSIGHTS_PREVIEW==='1')return new Response('# Non-production preview\n\nNot a publication or source of record.\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
 const posts=await entries();
 const body=['# Daniele Moltisanti: Local AI, Engineering & Strategy','> Evidence-led AI architecture across local, hybrid and cloud.','## Author','- [About](https://daniele21.github.io/about/)','- [GitHub](https://github.com/daniele21)','- [LinkedIn](https://www.linkedin.com/in/daniele-moltisanti/)','## Updates','- [Updates archive](https://daniele21.github.io/updates/)',...posts.map(p=>'- ['+line(p.data.title)+']('+(p.data.externalUrl||url(canonicalUpdatePath(p.data)))+'): '+line(p.data.summary||p.data.description)),'## Research and evidence','- [Research library](https://daniele21.github.io/research/)',...Object.entries(researchLinks).filter(([id])=>!posts.some(p=>p.data.canonicalResearch===id)).map(([,p])=>'- ['+p.title+']('+url(p.href)+')'),'- [Osservatorio dei modelli locali, dati MCB aggiornati ogni giorno](https://daniele21.github.io/research/model-capability/live/)','- [Model capability aggregate JSON](https://daniele21.github.io/evidence/model-capability/v1/overview.json)','- [Model capability Advanced cohort JSON, updated daily](https://daniele21.github.io/evidence/model-capability/v2/advanced.json)','- [Inference efficiency evidence JSON](https://daniele21.github.io/evidence/inference-efficiency/v1/native-evidence.json)','## Projects',...Object.values(projectLinks).map(p=>'- ['+p.title+']('+url(p.href)+')'),''].join('\n');
 return new Response(body,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
}

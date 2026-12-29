#!/usr/bin/env node
// Related-reading report for CI: each published update, its related picks with score and shared signals,
// and orphans (no related entry). Informational only: it never fails the build.
import fs from 'node:fs';import path from 'node:path';
import {isPublished,scoreRelated,rankRelated,insightTags,normalizeTag} from '../src/lib/insights-model.mjs';
const dir='src/content/insights';
// Frontmatter is written by the importer as one `key: JSON` pair per line.
const parse=file=>{const m=fs.readFileSync(file,'utf8').match(/^---\n([\s\S]*?)\n---/);const data={};
 for(const line of (m?.[1]||'').split('\n')){const kv=line.match(/^(\w+): (.*)$/);if(!kv)continue;try{data[kv[1]]=JSON.parse(kv[2])}catch{data[kv[1]]=kv[2]}}
 return {data}};
const entries=fs.readdirSync(dir).filter(f=>f.endsWith('.md')).map(f=>parse(path.join(dir,f))).filter(e=>isPublished(e.data));
const out=['## Related reading','',`${entries.length} published update(s).`,''];
const orphans=[],offVocabulary=[];
for(const e of entries){
 const scored=new Map(scoreRelated(entries,e).map(x=>[x.p.data.slug,x]));
 const picks=rankRelated(entries,e);
 out.push(`**${e.data.slug}**`);
 if(!picks.length){orphans.push(e.data.slug);out.push('- _no related update_')}
 for(const p of picks){const x=scored.get(p.data.slug);const why=[...x.projects.map(v=>'project '+v),...x.research.map(v=>'research '+v),...x.tags.map(v=>'tag '+v)].join(', ');out.push(`- ${p.data.slug}: ${x.score.toFixed(1)} (${why})`)}
 for(const t of (e.data.tags||[]).map(normalizeTag))if(!insightTags.includes(t))offVocabulary.push(e.data.slug+': '+t);
 out.push('');
}
if(orphans.length)out.push(`Orphans (${orphans.length}): ${orphans.join(', ')}. Add a shared tag, project or research to connect them.`,'');
if(offVocabulary.length)out.push(`Tags outside the vocabulary: ${offVocabulary.join('; ')}.`,'');
const report=out.join('\n');console.log(report);
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,report+'\n');
if(process.env.GITHUB_ACTIONS)for(const s of orphans)console.log(`::notice title=Related reading::${s} has no related update`);

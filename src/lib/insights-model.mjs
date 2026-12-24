import {researchParagraphText} from './research-editorial.mjs';
import {stripEvidenceMarkers} from './article-evidence.mjs';
export const categories=['Local AI','Research','Engineering','Strategy'];
export const contentTypes=['Article','Research update','Project update','Short note'];
export const defaultContentType='Article';
export function hasRequiredRelations(d){
 return (d.contentType!=='Project update'||d.relatedProjects.length>0)&&(d.contentType!=='Research update'||d.relatedResearch.length>0);
}
export const projectLinks={harnex:{title:'Harnex',href:'/harnex/'},closedroom:{title:'ClosedRoom',href:'/closedroom/'},korgis:{title:'Korgis',href:'/korgis/'},'korgis-native':{title:'Korgis Native',href:'/korgis/native/'},'redact-guard':{title:'RedactGuard',href:'/redact-guard/'},'aura-finance':{title:'Aura Finance',href:'/aura-finance/'},decisio:{title:'Decisio',href:'/decisio/'},'local-asr-server':{title:'Local ASR',href:'/local-asr-server/'}};
// One line per project for article relations: what it is, in the reader's language.
export const projectSummaries={
 harnex:{en:'Android local AI runtime: apps use on-device models through one governed boundary.',it:'Runtime di AI locale per Android: le app usano modelli sul dispositivo attraverso un unico confine controllato.'},
 closedroom:{en:'Private meeting intelligence for macOS, with local AI as the default boundary.',it:'Intelligenza per le riunioni su macOS, con l’AI locale come confine predefinito.'},
 korgis:{en:'Local LLM server: a stable contract, lifecycle ownership and concurrency rules for local models.',it:'Server LLM locale: contratto stabile, ciclo di vita e regole di concorrenza per i modelli locali.'},
 'korgis-native':{en:'Experimental Apple Silicon inference engine with Metal kernels and expert cache management.',it:'Motore di inferenza sperimentale per Apple Silicon, con kernel Metal e gestione della cache degli esperti.'},
 'redact-guard':{en:'One privacy workflow, two local execution boundaries.',it:'Un flusso per la privacy, due confini di esecuzione locali.'},
 'aura-finance':{en:'Local-first financial workspace with reversible automation.',it:'Spazio di lavoro finanziario local-first con automazioni reversibili.'},
 decisio:{en:'Stateful local LLM runtime for repeated, bounded decisions.',it:'Runtime LLM locale con stato, per decisioni ripetute e circoscritte.'},
 'local-asr-server':{en:'Local speech recognition for private, offline-first voice workflows.',it:'Riconoscimento vocale locale per flussi vocali privati e offline-first.'}
};
export const researchLinks={'model-capability':{title:'Model Capability Benchmark',href:'/research/model-capability/'},'inference-efficiency':{title:'Inference Efficiency',href:'/research/inference-efficiency/'},'image-generation':{title:'Local Image Generation',href:'/research/image-generation/'},'privacy-anonymization':{title:'Privacy & Anonymization',href:'/research/privacy-anonymization/'},'decision-benchmarks':{title:'Decision Models vs LLMs',href:'/research/decision-benchmarks/'}};
// Publication dates are calendar days in the author's time zone: an update dated D goes live at 00:00 Europe/Rome on D.
export const publicationTimeZone='Europe/Rome';
const calendarDay=v=>(v instanceof Date?v:new Date(v)).toISOString().slice(0,10);
export const publicationToday=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:publicationTimeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const approved=d=>d.draft===false&&!d.demo&&!d.localPreview&&!!d.publishedAt;
export function isPublished(d,now=new Date()){return approved(d)&&calendarDay(d.publishedAt)<=publicationToday(now)}
/** Approved but dated in the future: never public; shown only in `astro dev` with a Scheduled label. */
export function isScheduled(d,now=new Date()){return approved(d)&&!isPublished(d,now)}
export function rankRelated(entries,entry){
 return entries.filter(p=>p.data.slug!==entry.data.slug).map(p=>{
  const d=p.data,e=entry.data;
  const overlap=(a,b)=>new Set(a.filter(t=>b.includes(t))).size;
  const signal=3*overlap(d.tags,e.tags)+5*overlap(d.relatedProjects,e.relatedProjects)+5*overlap(d.relatedResearch,e.relatedResearch);
  return {p,signal,score:signal+(d.category===e.category?1:0)};
 }).filter(x=>x.signal>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.p);
}
/** Canonical research narrative lives only in `researchSections`; ordinary articles use the Markdown body. */
export function entryText(entry){
 const sections=entry.data?.researchSections;
 return sections?sections.map(s=>[s.heading,...s.paragraphs.map(researchParagraphText)].join(' ')).join(' '):stripEvidenceMarkers(entry.body||'');
}
export function entryReadMinutes(entry){return readMinutes(entryText(entry))}
export function readMinutes(body=''){return Math.max(1,Math.ceil(body.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/<[^>]*>/g,'').trim().split(/\s+/).length/220))}
export function xml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))}

export const canonicalUpdatePath=d=>d.canonicalResearch?'/research/'+d.canonicalResearch+'/':'/updates/'+d.slug+'/';

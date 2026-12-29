import snapshot from '../data/signals.json';
import {entries,articleHref,scheduledEntry,base} from './insights';

export interface Signal {
  slug:string;headline:string;category:string;thesis:string;action:string;
  featured:boolean;order:number;
  history:{date:string;result:string;limit:string;registered:boolean;supports:boolean}[];
}
export function signalFor(slug?:string){
  return (snapshot as Signal[]).find(s=>s.slug===slug && s.history.length);
}

// Editorial questions keep the section useful before the first approval.
// No observation, date or metric is substituted for missing evidence.
const questions=[
  ['inference-efficiency','Strategia','Serve davvero cambiare modello?','Prima di sostituirlo, misura dove si perde tempo.','Dove si guadagna tempo'],
  ['model-capability','Tecnologia','Conviene far ragionare l’AI?','Scegli quando attivare il ragionamento in base agli errori che vuoi evitare.','Quando attivare il ragionamento'],
  ['privacy-anonymization','Privacy','Quali dati escono davvero?','Prima di inviare un documento, controlla cosa resta dopo il filtro.','Cosa resta dopo il filtro']
];
export async function homeSignals(){
  const posts=(await entries()).filter(p=>!p.data.demo&&!p.data.localPreview&&!p.data.externalUrl&&!scheduledEntry(p));
  const cards=(snapshot as Signal[]).flatMap(s=>{
    const post=posts.find(p=>p.data.slug===s.slug);
    const proof=s.history.find(item=>item.supports);
    if(!post||!s.featured||!proof)return [];
    return [{slug:s.slug,category:s.category,headline:s.headline,action:s.action,
      href:articleHref(post),label:'Leggi l’analisi',proof:proof.result,date:proof.date}];
  });
  for(const [slug,category,headline,action,label] of questions){
    if(cards.some(c=>c.slug===slug))continue;
    cards.push({slug,category,headline,action,label,href:base+'/research/'+slug+'/',proof:'',date:''});
  }
  return cards.slice(0,3);
}

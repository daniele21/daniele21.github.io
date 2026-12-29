/** Archive covers are independent of evidence screenshots and social sharing cards. */
// Research covers: 1200×675, Italian, generated from public evidence by scripts/generate-research-covers.mjs.
const topicCovers={
 'image-generation':{path:'/images/updates/covers/image-generation.jpg',alt:'Lo stesso dettaglio di una foglia: originale a sinistra, migliorato con AI a destra.'},
 'model-capability':{path:'/images/updates/covers/model-capability.png',alt:'Qualità misurata e latenza mediana delle tre configurazioni locali comparabili.'},
 'privacy-anonymization':{path:'/images/updates/covers/privacy-anonymization.png',alt:'Tasso di esposizione residua dei dati misurato nell’esecuzione selezionata del benchmark Ambiguous PII.'},
 'decision-benchmarks':{path:'/images/updates/covers/decision-benchmarks.png',alt:'Accuratezza della classificazione degli intenti per tre configurazioni comparabili.'},
 'inference-efficiency':{path:'/images/updates/covers/inference-efficiency.png',alt:'Sei coppie di prove comparabili sulla velocità di decode di Qwen4 prima e dopo l’ottimizzazione.'}
};
export const defaultUpdateCover={path:'/images/updates/editorial-default.png',alt:''};
export function resolveUpdateCover(data){
 if(data.cover)return {path:data.cover,alt:data.coverAlt||''};
 if(Object.hasOwn(topicCovers,data.canonicalResearch))return topicCovers[data.canonicalResearch];
 for(const topic of data.relatedResearch||[])if(Object.hasOwn(topicCovers,topic))return topicCovers[topic];
 return defaultUpdateCover;
}

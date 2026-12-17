/** Archive covers are independent of evidence screenshots and social sharing cards. */
const topicCovers={
 'image-generation':{path:'/evidence/image-generation/v1/video-cover.webp',alt:'Matched leaf detail: original and AI-enhanced result.'},
 'model-capability':{path:'/images/updates/model-capability.png',alt:'Measured quality versus median latency for the three matched local configurations.'},
 'privacy-anonymization':{path:'/images/updates/privacy-anonymization.png',alt:'Measured system leakage rate in the selected Ambiguous PII benchmark run.'},
 'decision-benchmarks':{path:'/images/updates/decision-benchmarks.png',alt:'Intent classification accuracy for three matched configurations.'},
 'inference-efficiency':{path:'/images/updates/inference-efficiency.png',alt:'Six matched Qwen4 decode-speed trial pairs before and after tuning.'}
};
const editorialCovers={
 'small-decisions':{path:'/images/updates/reversible-decisions.png',alt:'Conceptual diagram of reversible architectural decisions.'}
};
export const defaultUpdateCover={path:'/images/updates/editorial-default.png',alt:''};
export function resolveUpdateCover(data){
 if(data.cover)return {path:data.cover,alt:data.coverAlt||''};
 if(Object.hasOwn(topicCovers,data.canonicalResearch))return topicCovers[data.canonicalResearch];
 if(Object.hasOwn(editorialCovers,data.slug))return editorialCovers[data.slug];
 for(const topic of data.relatedResearch||[])if(Object.hasOwn(topicCovers,topic))return topicCovers[topic];
 return defaultUpdateCover;
}

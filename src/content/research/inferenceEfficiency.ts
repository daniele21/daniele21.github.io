import data from '../../../public/evidence/inference-efficiency/v1/native-evidence.json';
import manifest from '../../../public/evidence/inference-efficiency/v1/source.json';

export const evidence = data;
export const provenance = manifest;
export const researchPath = '/research/inference-efficiency';
export const nativePath = '/korgis/native';
export const sourceUrl = 'https://github.com/'+manifest.repository+'/blob/'+manifest.commit+'/'+manifest.path;
export const engineUrl = 'https://github.com/daniele21/korgis-native';
export const researchNotes = engineUrl+'/tree/experiment/phase-aware-expert-cache/docs';
export const f = (v:number,d=2)=>v.toFixed(d);
export const mean = (xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
export const median = (xs:number[])=>{const s=[...xs].sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2};
export const signed = (r:number,d=2)=>(r>=0?'+':'−')+f(Math.abs(r)*100,d)+'%';
export const baseline = data.comparisons.find(c=>c.id===data.executive.baselineComparison)!;
export const pairs = baseline.pairs;
export const before = pairs.map(p=>p[0]);
export const after = pairs.map(p=>p[1]);
export const pairedRatio = (rows:number[][],i=0)=>median(rows.map(p=>p[i+1]/p[i]));
export const slow = (xs:number[])=>xs.filter(x=>x<15).length;
export const range = (xs:number[])=>f(Math.min(...xs))+'–'+f(Math.max(...xs));
export const summary = {
  before: f(mean(before)),
  after: f(mean(after)),
  meanGain: signed(mean(after)/mean(before)-1,1),
  pairedGain: signed(pairedRatio(pairs)-1),
  prefillGain: signed(pairedRatio(pairs,2)-1),
  slowBefore: slow(before),
  slowAfter: slow(after),
  n: pairs.length,
  rangeBefore: range(before),
  rangeAfter: range(after),
};
export const cacheRows = data.cache.map(c=>{
  const comparison=data.comparisons.find(x=>x.id===c.comparison);
  return {...c,readGB:c.reads/1e9,readDelta:c.reads/data.cache[0].reads-1,pairedDelta:comparison?pairedRatio(comparison.pairs)-1:0,hitRate:100*c.hits/(c.hits+c.misses)};
});
export const gpuShare = data.profile.kernels[0][1] as number / data.profile.rawMs;
export const outputHead = data.roofline.find(x=>x[0]==='Output head')!;
export const scope = data.fixture.hardware+' · '+data.fixture.memoryGiB+' GiB · '+data.fixture.model;

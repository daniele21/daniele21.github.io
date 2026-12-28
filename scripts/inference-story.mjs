import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const data=read('public/evidence/inference-efficiency/v1/native-evidence.json');
const tasks=read('src/data/qwen4-maximum.json');
const fmt=(x,n=2)=>x.toFixed(n).replace('.',',');
const navy='#102244',blue='#2255cd',green='#007368',grey='#465c77',mint='#72e7ce',gold='#ffc296';
const t=(x,y,s,size=26,c=navy,w=500,anchor='start')=>
 `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="${w}" fill="${c}">${s}</text>`;
const box=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const svg=(w,h,body,bg='#f0f5ff')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${box(0,0,w,h,bg)}${body.join('')}</svg>`;
const save=(name,h,body)=>writeFileSync('public/images/updates/inference/'+name+'.svg',svg(760,h,body)+'\n');
async function cover(name,top,items,foot){
 const parts=[t(68,84,top,38,'#bdcff2',700),box(68,127,1064,2,'#405474')];
 items.forEach(([n,label,change],i)=>{
 const x=i?672:68,c=i?gold:mint;
 parts.push(t(x-3,293,n,n.length>5?104:124,c,700),t(x,360,label,45,'white',700),t(x,487,change,43,c,700));
 });
 parts.push(t(68,616,foot,36,'#bdcff2'));
 await sharp(Buffer.from(svg(1200,675,parts,'#0d1d39'))).png({palette:true,colours:128}).toFile('public/images/updates/covers/'+name+'.png');
}
// Static2 vs llama.cpp, Dec 26, process peaks in each round and median completion times.
const peaks=[[17.85,6.76],[14.26,6.80]], time=[21.79,48.94];
const savings=peaks.map(([a,b])=>Math.round(100*(1-b/a))).sort((a,b)=>a-b);
await cover('inference-efficiency','QWEN 4    /    llama.cpp  →  Static2',[
 ['−'+savings[1]+'%','picco di RAM',peaks[0].map(v=>fmt(v)).join('  →  ')+' GiB'],['+'+Math.round(time[1]-time[0])+' s','per il codice',time.map(v=>Math.round(v)+' s').join('   →   ')]
],'RAM del primo giro  ·  512 token di codice  ·  Mac mini M6');
save('static2',500,[
 t(32,56,'Meno memoria, più attesa',37,navy,700),
 t(32,103,'Stesso Mac, stesso modello',26,grey),
 ...[peaks[0],time].flatMap((values,i)=>{
 const y=170+i*170;
 return [t(32,y,i?'Tempo per 512 token di codice':'Picco del processo nel primo giro',27,navy,700),
 ...values.map((v,j)=>t(32,y+51+j*46,j?'Static2':'llama.cpp',26)+box(202,y+31+j*46,335*v/(i?50:18),21,j?green:blue,7)+t(724,y+52+j*46,fmt(v)+(i?' s':' GiB'),26,j?green:blue,700,'end'))];
 })]);
save('maximum',472,[
 t(32,54,'Maximum vince 7 volte su 8',37,navy,700),
 t(32,101,'Velocità di generazione rispetto a llama.cpp',26,grey),
 t(32,163,'Variazione di velocità',25,grey),
 ...[blue,green].map((c,i)=>box(385+165*i,144,20,20,c,10)+t(414+165*i,163,i?'2° giro':'1° giro',25,c,700)),
 ...tasks.map((task,i)=>{
 const y=224+i*65;
 return t(32,y+8,task.task,26,navy,700)+box(180,y-4,300,8,'#d6e1f4',4)+box(200,y-22,2,44,grey)+task.maximum.map((v,j)=>{
 const pct=100*(v.client_tps/task.llama[j].client_tps-1),c=j?green:blue;
 return box(196+20*pct,y-6,12,12,c,6)+t(608+119*j,y+8,(pct>0?'+':'−')+fmt(Math.abs(pct),1)+'%',25,c,700,'end');
 }).join('');
 })]);
const cache=[2,4,6,8].map(n=>data.cache.find(r=>r.gib===n));
const ratios=data.comparisons.find(c=>c.id===cache[3].comparison).pairs.map(p=>p[1]/p[0]).sort((a,b)=>a-b);
const median=(ratios[Math.floor((ratios.length-1)/2)]+ratios[Math.floor(ratios.length/2)])/2;
await cover('cache-e-inferenza','QWEN 4    /    CACHE DA 2 A 8 GiB',[
 ['−'+fmt(100*(1-cache[3].reads/cache[0].reads),1)+'%','letture logiche',[cache[0],cache[3]].map(r=>fmt(r.reads/1e9,1)).join('  →  ')+' GB'],['−'+fmt(100*(1-median))+'%','velocità','100  →  '+fmt(median*100)]
],'Velocità relativa  ·  Indice 100 con 2 GiB');
save('cache',455,[
 t(32,55,'Dove finiscono i GiB in più?',36,navy,700),
 t(32,111,'Cache',24,grey),t(182,111,'Letture logiche',24,grey),t(718,111,'Token/s',24,grey,500,'end'),
 ...cache.map((r,i)=>{
 const y=176+i*65;
 return t(32,y,r.gib+' GiB',26,navy,700)+box(182,y-21,r.reads/cache[0].reads*218,22,blue,7)+t(565,y,fmt(r.reads/1e9,1)+' GB',25,blue,700,'end')+t(718,y,fmt(r.decode),32,green,700,'end');
 }),t(32,424,'Velocità mediana per configurazione',24,grey)]);

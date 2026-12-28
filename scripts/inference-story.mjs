import sharp from 'sharp';
import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const data=read('public/evidence/inference-efficiency/v1/native-evidence.json');
const tasks=read('src/data/qwen4-maximum.json');
const fmt=(x,n=2)=>x.toFixed(n).replace('.',',');
const navy='#10203e',blue='#2157ca',green='#006e62',grey='#465b79',mint='#72e7ce',gold='#ffd08d';
const t=(x,y,s,size=26,c=navy,w=500,anchor='start')=>
 `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="${w}" fill="${c}">${s}</text>`;
const box=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const svg=(w,h,body,bg='#edf4ff')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${box(0,0,w,h,bg)}${body.join('')}</svg>`;
const save=(name,h,body)=>writeFileSync('public/images/updates/inference/'+name+'.svg',svg(760,h,body)+'\n');
async function cover(name,top,items,foot){
 const parts=[t(64,85,top,37,'#c6d9fc',700),box(64,135,1072,2,'#496186')];
 items.forEach(([n,label],i)=>{
 const x=64+550*i,c=i?gold:mint;
 parts.push(t(x,324,n,99,c,700),t(x,411,label,42,'white',700));
 });
 parts.push(t(64,585,foot,35,'#c6d9fc',500));
 await sharp(Buffer.from(svg(1200,675,parts,navy))).png({palette:true,colours:128}).toFile('public/images/updates/covers/'+name+'.png');
}
// Static2 vs llama.cpp, Dec 26, process peaks in each round and median completion times.
const peaks=[[17.85,6.76],[14.26,6.80]], time=[21.79,48.94];
const savings=peaks.map(([a,b])=>Math.round(100*(1-b/a))).sort((a,b)=>a-b);
await cover('inference-efficiency','QWEN 4    /    MAC MINI M6',[
 ['−'+savings.join('–')+'%','picco di RAM'],['+'+Math.round(time[1]-time[0])+' s','per il codice']
],'Static2 e llama.cpp   ·   Memoria del processo');
save('static2',500,[
 t(32,56,'Meno memoria, più attesa',37,navy,700),
 t(32,103,'Stesso Mac, stesso modello',26,grey),
 ...[peaks[0],time].flatMap((values,i)=>{
 const y=170+i*170;
 return [t(32,y,i?'Tempo per 512 token di codice':'Picco del processo nel primo giro',27,navy,700),
 ...values.map((v,j)=>t(32,y+51+j*46,j?'Static2':'llama.cpp',26)+box(202,y+31+j*46,350*v/(i?50:18),21,j?blue:grey,7)+t(724,y+52+j*46,fmt(v)+(i?' s':' GiB'),26,j?blue:grey,700,'end'))];
 })]);
save('maximum',472,[
 t(32,54,'Maximum vince 7 volte su 8',37,navy,700),
 t(32,101,'Velocità di generazione rispetto a llama.cpp',26,grey),
 t(345,164,'Primo giro',25,grey,600,'middle'),t(606,164,'Secondo giro',25,grey,600,'middle'),
 ...tasks.map((task,i)=>t(32,225+i*66,task.task,26,navy,700)+task.maximum.map((v,j)=>{
 const pct=100*(v.client_tps/task.llama[j].client_tps-1),x=225+261*j,y=190+i*66;
 return box(x,y,240,51,pct>0?'#c4ebe2':'#ffe0cc',9)+t(x+120,y+35,(pct>0?'+':'−')+fmt(Math.abs(pct))+'%',27,pct>0?green:'#983e08',700,'middle');
 }).join(''))]);
const cache=[2,4,6,8].map(n=>data.cache.find(r=>r.gib===n));
const ratios=data.comparisons.find(c=>c.id===cache[3].comparison).pairs.map(p=>p[1]/p[0]).sort((a,b)=>a-b);
const median=(ratios[Math.floor((ratios.length-1)/2)]+ratios[Math.floor(ratios.length/2)])/2;
await cover('cache-e-inferenza','QWEN 4    /    CACHE DA 2 A 8 GiB',[
 ['−'+fmt(100*(1-cache[3].reads/cache[0].reads),1)+'%','letture logiche'],['−'+fmt(100*(1-median))+'%','velocità']
],'Velocità mediana relativa nelle prove appaiate');
save('cache',455,[
 t(32,55,'Dove finiscono i GiB in più?',36,navy,700),
 t(32,111,'Cache',24,grey),t(182,111,'Letture logiche',24,grey),t(718,111,'Token/s',24,grey,500,'end'),
 ...cache.map((r,i)=>{
 const y=176+i*65;
 return t(32,y,r.gib+' GiB',26,navy,700)+box(182,y-21,r.reads/cache[0].reads*238,22,blue,7)+t(565,y,fmt(r.reads/1e9,1)+' GB',25,blue,700,'end')+t(718,y,fmt(r.decode),27,green,700,'end');
 }),t(32,424,'Velocità mediana per configurazione',24,grey)]);

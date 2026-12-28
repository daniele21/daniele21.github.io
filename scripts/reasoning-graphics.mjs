import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const {suites:{advanced:{rows,counts}}}=JSON.parse(readFileSync('src/data/mcb-comparison.json','utf8'));
const dir='public/images/updates/reasoning';
mkdirSync(dir,{recursive:true});
const budget=(family,n)=>rows.find(r=>r.key.startsWith(family)&&r.setting==='budget-'+n).values;
const levels=['Low','High','XHigh'];
const q4=levels.map(l=>rows.find(r=>r.key==='qwen4-35b-a3b-native-static2-'+l.toLowerCase()).values);
const correct=(v,i)=>Math.round(v[i][0]*(i?counts[i-1]:counts.reduce((a,b)=>a+b))/100);
const sec=v=>v[0][1]/1000;
const it=n=>n.toFixed(1).replace('.',',');
const ink='#102244',blue='#2255cd',teal='#007368',muted='#465c77',mint='#72e7ce',orange='#ffc296';
const t=(x,y,s,size=26,color=ink,weight=500,anchor='start')=>
 `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${s}</text>`;
const box=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const line=(x,y,a,b,c,w)=>`<path d="M${x} ${y} L${a} ${b}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const svg=(w,h,body,bg='#f0f5ff')=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${box(0,0,w,h,bg)}${body}</svg>`;
const save=(name,h,body)=>writeFileSync(dir+'/'+name+'.svg',svg(760,h,body)+'\n');
const delta=correct(q4[0],0)-correct(q4[2],0);
assert.equal(delta,16);
const cover=svg(1200,675,[
 t(68,84,'QWEN 4    /    LOW  →  XHIGH',38,'#bdcff2',700),
 line(68,128,1132,128,'#405474',2),
 t(64,293,'+'+it(sec(q4[2])-sec(q4[0]))+' s',124,mint,700),
 t(670,293,'−'+delta,124,orange,700),
 t(68,360,'attesa mediana',45,'white',700),
 t(672,360,'risposte corrette',45,'white',700),
 t(68,487,it(sec(q4[0]))+" s   →   "+it(sec(q4[2]))+" s",45,mint,700),
 t(672,487,correct(q4[0],0)+"   →   "+correct(q4[2],0),45,orange,700),
 t(68,616,'300 prove  ·  Advanced v1  ·  Mac mini M6',36,'#bdcff2')
].join(''),'#0d1d39');
await sharp(Buffer.from(cover)).png({palette:true,colours:128}).toFile('public/images/updates/covers/quanto-conviene-il-reasoning.png');
const tokens=[64,128,256,512];
const pos=tokens.map((n,i)=>[100+184*i,383-correct(budget('qwen3.8',n),2)*5.5]);
save('qwen38',500,[
 t(34,54,'Prima peggiora, poi recupera',36,ink,700),
 t(34,99,'Qwen 3.8  ·  Matematica  ·  60 problemi',26,muted),
 ...[0,20,40].map(n=>line(75,383-5.5*n,710,383-5.5*n,'#cbd7ee',2)+t(54,392-5.5*n,n,22,muted,400,'end')),
 ...pos.slice(1).map(([x,y],i)=>line(...pos[i],x,y,blue,6)),
 ...pos.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="11" fill="${blue}" stroke="white" stroke-width="3"/>`+
 t(x,y-20,correct(budget('qwen3.8',tokens[i]),2),34,blue,700,'middle')+t(x,427,tokens[i],28,ink,700,'middle')),
 t(380,476,'Budget di ragionamento in token',25,muted,500,'middle')
].join(''));
save('gemma-loyal',447,[
 t(34,54,'Dove conviene aspettare?',36,ink,700),
 t(34,98,'Risposte corrette su 60, da 64 a 256 token',26,muted),
 ...['gemma','loyal'].map((f,i)=>{
 const a=budget(f,64),b=budget(f,256),y=162+i*145;
 return t(34,y,['Gemma 4','Loyal'][i],29,ink,700)+[2,3].map((k,j)=>{
 const start=correct(a,k),end=correct(b,k),c=j?teal:blue,h=y+43+j*44;
 return t(34,h,j?'Fuori ambito':'Matematica',25)+line(230,h-8,530,h-8,'#d7e1f4',8)+
 line(230+start*5,h-8,230+end*5,h-8,c,11)+t(720,h,start+' → '+end,27,c,700,'end');
 }).join('');
 })
].join(''));
save('qwen4',439,[
 t(34,54,'Più attesa, meno risposte corrette',34,ink,700),
 t(34,100,'Qwen 4  ·  Advanced v1  ·  300 prove',26,muted),
 t(34,169,'Livello',23,muted),t(158,169,'Tempo mediano',23,muted),t(721,169,'Corrette',23,muted,500,'end'),
 ...q4.map((v,i)=>{
 const y=231+i*78,w=sec(v)*7.4;
 return t(34,y,levels[i],26,ink,700)+box(158,y-23,w,24,blue,6)+t(171+w,y,it(sec(v))+' s',24,blue,700)+t(721,y,correct(v,0),33,teal,700,'end');
 })
].join(''));

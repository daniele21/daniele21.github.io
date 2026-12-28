// Render the two matched Advanced v1 configurations directly from the comparison data.
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
const {counts,rows}=JSON.parse(readFileSync('src/data/mcb-comparison.json','utf8')).suites.advanced;
const total=counts.reduce((sum,n)=>sum+n,0);
const samples=['gemma','loyal'].map(key=>rows.find(r=>r.key.startsWith(key)&&r.setting==='budget-256').values);
const correct=(row,i)=>Math.round(row[i][0]*(i?counts[i-1]:total)/100);
const colors=['#68e0ca','#ffb77f'];
const label=(x,y,s,size,fill='#f7faff',weight=700,anchor='start')=>
  `<text x="${x}" y="${y}" fill="${fill}" font-family="DejaVu Sans,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${s}</text>`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">
<rect width="1200" height="675" fill="#101e39"/>
${label(64,78,'AI LOCALE    /    ADVANCED v1',30,'#aec3e5')}
${['Gemma 4','Loyal'].map((name,i)=>label(64+i*555,179,name,56,colors[i])+label(64+i*555,284,correct(samples[i],0)+' / '+total,82)).join('')}
<path d="M64 335H1136" stroke="#3b5175" stroke-width="2"/>
${[5,2].map((id,j)=>[0,1].map(i=>{
 const n=correct(samples[i],id),y=400+j*125,x=64+i*555;
 return label(x,y,j?'Calcoli':'Dati strutturati',35,'#f7faff',400)+label(x+470,y,n+' / '+counts[id-1],35,colors[i],700,'end')+
 `<rect x="${x}" y="${y+24}" width="470" height="20" rx="10" fill="#344868"/><rect x="${x}" y="${y+24}" width="${470*n/counts[id-1]}" height="20" rx="10" fill="${colors[i]}"/>`;
}).join('')).join('')}
${label(64,633,'Risposte corrette   ·   Budget di 256 token   ·   Apple M6',30,'#aec3e5',400)}</svg>`;
await sharp(Buffer.from(svg)).png({palette:true,colours:128}).toFile('public/images/updates/covers/model-capability.png');

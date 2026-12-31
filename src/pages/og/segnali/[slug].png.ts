import sharp from 'sharp';
import {perspectives} from '../../../content/perspectives';
import {signalArt} from '../../../lib/signal-art';
import {xml} from '../../../lib/insights-model.mjs';

export function getStaticPaths() {
  return perspectives.map(({slug,labels},i)=>({params:{slug},props:{labels,i}}));
}

export async function GET({props:{labels,i}}:{props:{labels:readonly string[],i:number}}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="#f6faff"/><stop offset="1" stop-color="#e0ecff"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#paper)"/>
    <g transform="translate(56 84) scale(2)">${signalArt(i)}</g>
    <g fill="#081333" font-family="sans-serif" font-weight="bold" font-size="32">
      ${labels.map((label,j)=>`<text x="${[56,600,1144][j]}" y="502" text-anchor="${['start','middle','end'][j]}">${xml(label)}</text>`).join('')}
    </g>
  </svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png),{headers:{'Content-Type':'image/png'}});
}

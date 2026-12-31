// Shared by the inline figure and its PNG export. Only static geometry goes into the SVG.
export function signalArt(i: number) {
const paths=[
 ['M48 90 Q160 5 272 90 T496 90','M48 90 Q160 175 272 90 T496 90'],
 ['M48 90 C120 90 164 30 272 90 S420 150 496 90','M48 90 H496'],
 ['M48 90 Q118 38 192 90','M352 90 Q425 142 496 90']
][i];
  const radii=[[34,24,16],[15,26,38],[21,35,13]][i];
  return `<defs><radialGradient id="sphere" cx=".28" cy=".18" r=".88"><stop stop-color="#f0f9ff"/><stop offset=".46" stop-color="#82b3ff"/><stop offset="1" stop-color="#1742a6"/></radialGradient></defs>
    ${paths.map((d,k)=>`<path d="${d}" stroke="${k?'#2861cb':'#86ace8'}" stroke-width="${k?3:2}" fill="none"/>`).join('')}
    ${i===0?'<ellipse cx="272" cy="90" rx="136" ry="56" transform="rotate(-16 272 90)" stroke="#82acec" fill="none"/>':''}
    ${i===2?[50,65,80].map(r=>`<circle cx="272" cy="90" r="${r}" fill="none" stroke="#719be0"/>`).join(''):''}
    ${[48,272,496].map((cx,j)=>`<circle cx="${cx}" cy="90" r="${radii[j]}" fill="url(#sphere)" style="filter:drop-shadow(0 6px 6px #16459f38)"/>`).join('')}
    ${i===2?'<path d="M256 90l11 11 22-24" fill="none" stroke="white" stroke-width="5"/>':''}`;
}

import {entries,type Insight} from '../../../lib/insights';
import {makeSocialCard} from '../../../lib/social-card.mjs';
export async function getStaticPaths(){const posts=[...await entries(),...await entries(true)];return posts.filter(p=>!p.data.externalUrl).map(post=>({params:{key:(post.data.demo?'demo-':'')+post.data.slug},props:{post}}))}
export async function GET({props}:{props:{post:Insight}}){return new Response(await makeSocialCard(props.post.data),{headers:{'Content-Type':'image/png'}})}

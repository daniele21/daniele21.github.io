import {readFile} from 'node:fs/promises';
import {project} from './sync-signals.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

// Adapt Notion connector rows to the same explicit REST publication filter.
// Only complete active-source queries are accepted; never project a partial page.
const articleFields=['Slug','Status','Signal','Signal status','Signal editorial status','Signal headline','Signal category','Signal thesis','Signal implication','Signal featured','Signal order'];
const evidenceFields=['Chiave','Decisione','Verifica','Tipo','Articoli','Risultato','Limite','Impatto'];
function uuid(url){
  if(typeof url!=='string')throw Error('Missing Notion page URL');
  const match=url.match(/^https:\/\/(?:app\.notion\.com\/p\/|www\.notion\.so\/|notion\.so\/)([a-f0-9-]{32,36})(?:[?#].*)?$/i);
  if(!match||match[1].replaceAll('-','').length!==32)throw Error('Invalid Notion page URL');
  return match[1].replaceAll('-','').toLowerCase();
}
function rows(response,fields,articles=false){
  if(!Array.isArray(response?.results)||response.has_more!==false)throw Error('Incomplete Notion source');
  const ids=new Set();
  for(const row of response.results){
    if(!row||!Object.hasOwn(row,articles?'Signal':'Decisione')||((!articles||row.Signal==='__YES__'||row.Signal===true)&&fields.some(key=>!Object.hasOwn(row,key))))throw Error('Missing Notion source fields');
    const key=uuid(row.url);
    if(ids.has(key))throw Error('Duplicate Notion page');
    ids.add(key);
  }
  return response.results;
}
const rich=value=>({rich_text:[{plain_text:typeof value==='string'?value:''}]});
const select=value=>({select:{name:value}});
const checkbox=value=>({checkbox:value==='__YES__'||value===true});
const date=value=>({date:{start:value}});
function page(row,fields,kind){
  const properties=Object.fromEntries(fields.map(key=>[key,rich(row[key])]));
  for(const key of kind==='article'?['Status','Signal status','Signal editorial status','Signal category']:['Decisione','Verifica','Tipo','Impatto'])properties[key]=select(row[key]);
  if(kind==='article'){
    for(const key of ['Signal','Signal featured'])properties[key]=checkbox(row[key]);
    properties['Signal order']={number:typeof row['Signal order']==='number'?row['Signal order']:null};
  }else{
    const rel=typeof row.Articoli==='string'?JSON.parse(row.Articoli||'[]'):row.Articoli;
    if(rel!=null&&!Array.isArray(rel))throw Error('Invalid relation');
    properties.Articoli={relation:(rel||[]).map(url=>({id:uuid(url)}))};
    for(const key of ['Data fonte','Registrata il'])properties[key]=date(row['date:'+key+':start']);
  }
  return {id:uuid(row.url),properties};
}
export function projectConnector(articles,evidence){
  return project(rows(articles,articleFields,true).filter(row=>row.Signal==='__YES__'||row.Signal===true).map(row=>page(row,articleFields,'article')),rows(evidence,evidenceFields).map(row=>page(row,evidenceFields,'evidence')));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [articles,evidence]=await Promise.all(process.argv.slice(2,4).map(async file=>JSON.parse(await readFile(file,'utf8'))));
  process.stdout.write(JSON.stringify(projectConnector(articles,evidence),null,2)+'\n');
}

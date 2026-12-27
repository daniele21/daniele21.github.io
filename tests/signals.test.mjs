import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project,sync} from '../scripts/sync-signals.mjs';
const rich=plain_text=>({rich_text:[{plain_text}]});
const select=name=>({select:{name}});
const page={id:'ab-cd',properties:{Slug:rich('test'),Status:select('Approved for website'),
 Signal:{checkbox:true},'Signal status':select('In osservazione'),'Signal editorial status':select('Approvato'),
 'Signal headline':rich('Question'),'Signal category':select('Area'),'Signal thesis':rich('Thesis'),
 'Signal implication':rich('Choice'),'Signal featured':{checkbox:true},'Signal evidence':rich('PRIVATE')}};
const entry={properties:{Chiave:rich('one'),Decisione:select('Accolta'),Verifica:select('Documentata'),
 Tipo:select('Misura'),Articoli:{relation:[{id:'abcd'}]},Risultato:rich('Observed'),Limite:rich('Limit'),
 'Registrata il':{date:{start:'2026-12-27'}},Proposta:rich('PRIVATE'),Fonte:{url:'PRIVATE'}}};
const withProps=(p,values)=>({...p,properties:{...p.properties,...values}});
test('signal and article require separate approvals and linked accepted evidence',()=>{
 for(const patch of [{Status:select('Draft')},{'Signal editorial status':select('Bozza')},{'Signal status':select('Superata')},{Signal:{checkbox:false}}])
  assert.deepEqual(project([withProps(page,patch)],[entry]),[]);
 for(const patch of [{Decisione:select('Registrata')},{Decisione:select('Scartata')},{Decisione:select('Da valutare')},{Verifica:select('Da verificare')},{Tipo:select('Segnale editoriale')},{Articoli:{relation:[]}},{Limite:rich('')}])
  assert.deepEqual(project([page],[withProps(entry,patch)]),[]);
 assert.deepEqual(project([page],[{...entry,in_trash:true}]),[]);
 assert.deepEqual(project([{...page,archived:true}],[entry]),[]);
 assert.deepEqual(project([page],[]),[]);
});
test('newest first, no raw fields, distinct keys',()=>{
 const old=withProps(entry,{Chiave:rich('two'),'Data fonte':{date:{start:'2026-01-01'}}});
 const data=project([page],[old,entry]);
 assert.deepEqual(data[0].history.map(h=>h.registered),[true,false]);
 assert.doesNotMatch(JSON.stringify(data),/PRIVATE|abcd/);
 assert.throws(()=>project([page],[entry,entry]),/Duplicate/);
 assert.equal(project([withProps(page,{'Signal featured':{checkbox:false}})],[entry])[0].featured,false);
});
test('read both paginated data sources before publication',async()=>{
 const api=async(path,{json})=>json.start_cursor?{results:[path.includes('aaaa')?page:entry]}:
  {results:[],has_more:true,next_cursor:'next'};
 assert.deepEqual(await sync(api,'a'.repeat(32),'b'.repeat(32)),project([page],[entry]));
});

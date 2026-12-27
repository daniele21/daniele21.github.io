import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectConnector} from '../scripts/sync-signals-connector.mjs';
const a='https://app.notion.com/p/'+ 'a'.repeat(32);
const e='https://app.notion.com/p/'+ 'b'.repeat(32);
const article={url:a,Slug:'alpha',Status:'Approved for website',Signal:'__YES__','Signal status':'Rafforzata','Signal editorial status':'Approvato','Signal headline':'Test','Signal category':'Tecnologia','Signal thesis':'Tesi','Signal implication':'Azione','Signal featured':'__YES__','Signal order':1};
const evidence={url:e,Chiave:'test',Decisione:'Accolta',Verifica:'Dati controllati',Tipo:'Misura',Articoli:JSON.stringify([a]),Risultato:'Risultato',Limite:'Limite',Impatto:'Rafforza','date:Registrata il:start':'2026-12-27',Proposta:'PRIVATE'};
const source=(...results)=>({results,has_more:false});
test('connector projection uses the same approval gate and strips internal fields',()=>{
 const data=projectConnector(source(article),source(evidence));
 assert.equal(data.length,1);
 assert.equal(data[0].history[0].result,'Risultato');
 assert.doesNotMatch(JSON.stringify(data),/PRIVATE|notion\.com/);
 assert.deepEqual(projectConnector(source(article),source({...evidence,Decisione:'Registrata'})),[]);
 assert.deepEqual(projectConnector(source({...article,'Signal editorial status':'Bozza'}),source(evidence)),[]);
});
test('incomplete or inconsistent sources fail without publishing',()=>{
 assert.throws(()=>projectConnector({...source(article),has_more:true},source(evidence)),/Incomplete/);
 assert.throws(()=>projectConnector(source(article),source({...evidence,Articoli:'invalid'})));
 assert.throws(()=>projectConnector(source(article,article),source(evidence)),/Duplicate/);
 assert.throws(()=>projectConnector(source({url:a}),source(evidence)),/Missing/);
});

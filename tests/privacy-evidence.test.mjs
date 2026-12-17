import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {selectPrivacyEvidence,privacyRun,privacyDataset,privacySourceUrl} from '../src/lib/privacy-evidence.mjs';
const data=JSON.parse(await readFile(new URL('../public/evidence/privacy-anonymization/v1/portfolio-summary.json',import.meta.url),'utf8'));
test('one immutable public run drives the privacy proof and explorer',()=>{
 const {dataset,row}=selectPrivacyEvidence(data);
 assert.equal(dataset.id,privacyDataset);assert.equal(row.run_id,privacyRun);
 assert.deepEqual([row.cases,row.evaluated_cases,row.inference_failures],[48,47,1]);
 assert.equal((row.system_leakage_rate*100).toFixed(1),'32.9');
 assert.equal((row.system_pii_recall*100).toFixed(1),'63.0');
 assert.equal((row.pii_recall*100).toFixed(0),'68');
 assert.match(privacySourceUrl,/blob\/[0-9a-f]{40}\//);
});
test('refuse missing, duplicate, inconsistent or non-public evidence',()=>{
 assert.throws(()=>selectPrivacyEvidence({...data,publication:{...data.publication,contains_raw_pii:true}}));
 const {row}=selectPrivacyEvidence(data);
 assert.throws(()=>selectPrivacyEvidence({...data,models:[...data.models,row]}));
 assert.throws(()=>selectPrivacyEvidence({...data,models:data.models.filter(r=>r!==row)}));
 assert.throws(()=>selectPrivacyEvidence({...data,models:[{...row,evaluated_cases:0}]}));
});

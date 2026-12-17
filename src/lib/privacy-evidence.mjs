/** Immutable public RedactGuard aggregate. The research article and explorer share this snapshot. */
export const privacySourceRef='a2fccf4f44a17483d6c0780627b51cd50d690456';
export const privacySourceUrl='https://github.com/daniele21/experiments/blob/'+privacySourceRef+'/experiments/redactguard-local-anonymization/results/published/portfolio-summary.json';
export const privacyEvidencePath='/evidence/privacy-anonymization/v1/portfolio-summary.json';
export const privacyDataset='ambiguous';
export const privacyRun='20261013T081358Z-suite-39ba2ab2-quality';
export function selectPrivacyEvidence(data){
 if(data?.schema_version!==1||data.benchmark!=='redactguard-local-anonymization'||data.publication?.contains_raw_pii!==false||data.publication?.has_published_model_metrics!==true)throw Error('Invalid public privacy snapshot');
 const dataset=data.datasets?.find(d=>d.id===privacyDataset);
 const rows=data.models?.filter(r=>r.dataset===privacyDataset&&r.model==='nemotron-nano-4b'&&r.run_id===privacyRun);
 if(!dataset||rows?.length!==1)throw Error('Missing selected privacy run');
 const row=rows[0];
 if(row.cases!==dataset.cases||!Number.isInteger(row.cases)||row.cases<=0||!Number.isInteger(row.evaluated_cases)||!Number.isInteger(row.inference_failures)||row.evaluated_cases<0||row.inference_failures<0||row.evaluated_cases+row.inference_failures!==row.cases||!['pii_recall','system_pii_recall','system_leakage_rate'].every(k=>Number.isFinite(row[k])&&row[k]>=0&&row[k]<=1))throw Error('Invalid privacy run metrics');
 return {dataset,row};
}

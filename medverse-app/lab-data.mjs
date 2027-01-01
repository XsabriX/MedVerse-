// Synthetic educational findings, not original exam questions or patient records.
const med=s=>'https://medlineplus.gov/lab-tests/'+s+'/';
export const labCases=[
  ['CBC','Haemoglobin low · MCV low','Microcytic anaemia pattern','Iron deficiency is one possible cause. Check iron studies and clinical context.','complete-blood-count-cbc'],
  ['ABG','pH low · bicarbonate low · carbon dioxide low','Metabolic acidosis pattern','The low carbon dioxide may represent respiratory compensation. Assess the full gas and clinical context.','arterial-blood-gas-abg-test'],
  ['Electrolytes','Sodium low · measured serum osmolality low','Hypotonic hyponatraemia pattern','Volume status and urine studies help establish the cause.','electrolyte-panel'],
  ['Liver tests','ALT and AST elevated more than alkaline phosphatase','Hepatocellular injury pattern','The pattern suggests hepatocellular injury. History and additional tests are needed to identify the cause.','liver-function-tests'],
  ['Kidney tests','Creatinine increased from baseline','Reduced kidney function pattern','A change from baseline requires assessment of timing, urine output and clinical context.','kidney-function-tests'],
  ['Coagulation','PT and INR prolonged','Prolonged clotting time pattern','Medication use, liver disease and other causes must be considered.','prothrombin-time-test-and-inr-ptinr'],
  ['Urinalysis','Urine leukocyte esterase and nitrite positive','Possible urinary infection pattern','Symptoms and, where appropriate, urine culture help interpret the findings.','urinalysis'],
  ['Endocrine','TSH high · free T4 low','Primary hypothyroidism pattern','Interpret thyroid tests with clinical context and relevant medicines.','tsh-thyroid-stimulating-hormone-test'],
  ['Cardiac biomarkers','Troponin above the assay reference limit','Myocardial injury marker','Troponin elevation alone does not establish myocardial infarction. Serial results, ECG and clinical context matter.','troponin-test']
].map(([type,findings,interpretation,reason,source],i)=>({id:i,type,findings,interpretation,reason,
  source:type==='Kidney tests'?'https://www.medlineplus.gov/ency/article/003435.htm':med(source)}));
export function heartRate(seconds){return Number.isFinite(seconds)&&seconds>0?60/seconds:null}

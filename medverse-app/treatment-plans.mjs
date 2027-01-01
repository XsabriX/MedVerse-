// Fictional educational exercises. All cases require independent clinical review.
// Each stage has one preferred action within the stated scenario.
const step=(prompt,options)=>({prompt,options:options.map(([label,preferred,reason,next])=>({label,preferred,reason,next}))});
export const treatmentPlans=[
  {id:'oral-candida',title:'Mild oral candidiasis',disease:'Oral candidiasis',source:'https://www.idsociety.org/practice-guideline/candidiasis/',
    context:'An adult has clinician-confirmed mild oral candidiasis, can swallow normally and has no known drug allergy.',
    steps:[step('Choose an accepted treatment option.',[
      ['Nystatin oral suspension',true,'A topical antifungal is an accepted option for mild oropharyngeal candidiasis.','Arrange follow-up and review predisposing factors.'],
      ['Amoxicillin',false,'An antibacterial does not treat Candida.'],['Aciclovir',false,'An antiviral does not treat Candida.']]),
      step('Symptoms persist despite the agreed course. What should happen next?',[
      ['Arrange clinical reassessment',true,'Persistent symptoms need review of the diagnosis, adherence and risk factors.','Document the review plan.'],['Repeat treatment indefinitely',false,'Persistent symptoms require assessment.'],['Ignore new swallowing pain',false,'Swallowing symptoms warrant assessment.']])]},
  {id:'asthma',title:'Severe asthma symptoms',disease:'Asthma',source:'https://www.nhs.uk/conditions/asthma/',
    context:'A fictional adult with asthma is struggling to speak because of breathlessness. A clinical team is present.',
    steps:[step('What is the immediate priority?',[
      ['Call for urgent help and follow the acute asthma pathway',true,'Severe breathing difficulty can be life-threatening.','The team begins urgent assessment and treatment.'],
      ['Arrange a routine appointment next week',false,'Severe symptoms require urgent assessment.'],['Wait for wheeze to become louder',false,'A severe attack may have little audible wheeze.']]),
      step('The patient remains very breathless. Choose the next action.',[
      ['Reassess and escalate to the emergency team',true,'Persistent severe symptoms require urgent escalation.','Continue monitoring under the clinical team.'],['Discharge after the first treatment',false,'Response and stability must be assessed.'],['Stop monitoring',false,'Deterioration can be missed.']])]},
  {id:'hypo',title:'Hypoglycaemia in an alert adult',disease:'Hypoglycaemia',source:'https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/',
    context:'A fictional adult with diabetes has a measured glucose below 4 mmol/L. They are awake and can swallow safely.',
    steps:[step('Choose the appropriate initial response.',[
      ['Give fast-acting carbohydrate according to the agreed plan',true,'Fast-acting carbohydrate can raise glucose in someone able to swallow.','Recheck glucose after the interval in the plan.'],
      ['Give extra insulin',false,'Insulin can lower glucose further.'],['Give nothing and wait',false,'Low glucose needs prompt treatment.']]),
      step('The glucose has recovered and symptoms are improving. What next?',[
      ['Follow the plan for a longer-acting snack or meal and monitoring',true,'Further carbohydrate may help maintain glucose.','Review the episode with the diabetes team as appropriate.'],['Assume there is no further risk',false,'Glucose may fall again.'],['Give extra insulin without advice',false,'This may cause another low.']])]},
  {id:'iron',title:'Iron deficiency anaemia',disease:'Iron deficiency anaemia',source:'https://www.nhs.uk/conditions/iron-deficiency-anaemia/',
    context:'An adult has confirmed iron deficiency anaemia and is clinically stable. The cause has not yet been established.',
    steps:[step('Choose the management approach.',[
      ['Investigate the cause and arrange appropriate iron replacement',true,'Management includes finding the cause and treating iron deficiency.','Agree follow-up with the treating clinician.'],
      ['Treat without considering the cause',false,'Blood loss or another underlying cause may need investigation.'],['Assume all anaemia is iron deficiency',false,'Anaemia has several possible causes.']]),
      step('What should follow?',[
      ['Review response and tolerance with the clinician',true,'Follow-up assesses response and adverse effects.','Document the follow-up plan.'],['Stop follow-up once tablets are started',false,'Response and the cause still need review.'],['Double the dose without advice',false,'Dose changes require assessment.']])]},
  {id:'stroke',title:'Sudden focal neurological symptoms',disease:'Stroke',source:'https://www.nhs.uk/conditions/stroke/symptoms/',
    context:'A fictional adult develops sudden facial weakness and speech difficulty. The onset time is being established.',
    steps:[step('What should the clinical team do first?',[
      ['Activate the emergency stroke pathway',true,'Sudden focal symptoms require urgent assessment.','The stroke team arranges urgent assessment and imaging.'],
      ['Book routine outpatient imaging',false,'This delays emergency assessment.'],['Give clot-directed treatment before assessment',false,'Imaging and eligibility assessment are needed.']]),
      step('What guides subsequent treatment?',[
      ['Specialist assessment and urgent brain imaging',true,'Stroke type and eligibility guide time-sensitive care.','Continue specialist monitoring.'],['Symptoms alone prove an ischaemic stroke',false,'Bleeding and mimics can present similarly.'],['Discharge if speech improves',false,'Transient symptoms still need urgent assessment.']])]},
  {id:'pe',title:'Possible pulmonary embolism',disease:'Pulmonary embolism',source:'https://www.nhs.uk/conditions/pulmonary-embolism/',
    context:'A fictional adult has sudden breathlessness and pleuritic chest pain. A clinician suspects pulmonary embolism.',
    steps:[step('Choose the next step.',[
      ['Arrange urgent clinical assessment and follow the local pathway',true,'Suspected pulmonary embolism requires prompt assessment.','Clinical probability and stability guide testing and treatment.'],
      ['Exclude pulmonary embolism from a normal oxygen reading',false,'Normal oxygen saturation does not exclude it.'],['Delay assessment until a routine visit',false,'A pulmonary embolism can be serious.']]),
      step('How should further care be decided?',[
      ['Use clinical assessment and appropriate investigations',true,'Testing and treatment depend on probability, stability and bleeding risk.','The team documents the ongoing plan.'],['Give anticoagulation without assessing risks',false,'Treatment requires assessment of contraindications and risk.'],['Assume chest pain is always muscular',false,'Serious alternative causes need assessment.']])]},
  {id:'aki',title:'Acute kidney injury',disease:'Acute kidney injury',source:'https://www.nice.org.uk/guidance/ng148',
    context:'A fictional adult has a new rise in creatinine during an acute illness. Their fluid status has not yet been assessed.',
    steps:[step('Choose the initial approach.',[
      ['Assess circulation, fluid status, medicines and possible causes',true,'Assessment helps identify reversible causes and urgent complications.','The team reviews results and the clinical context.'],
      ['Give a fixed large fluid volume to everyone',false,'Fluid needs depend on the assessment.'],['Ignore the change if urine output is normal',false,'Acute kidney injury can occur with preserved urine output.']]),
      step('What should be monitored?',[
      ['Repeat kidney function and assess urine output and electrolytes',true,'Serial assessment helps detect progression and complications.','Escalate severe abnormalities to the clinical team.'],['Check only the initial creatinine',false,'A single result cannot show the trend.'],['Continue all medicines without review',false,'Some medicines need review during acute illness.']])]}
];
export function evaluateTreatment(plan,stage,choice){
  if(!Number.isInteger(stage)||stage<0||!Number.isInteger(choice)||choice<0)return null;
  const option=plan?.steps?.[stage]?.options?.[choice];
  if(!option)return null;
  return {preferred:option.preferred,reason:option.reason,next:option.next||'',complete:option.preferred&&stage===plan.steps.length-1};
}
export function treatmentOrder(plan,stage){
  const count=plan.steps[stage].options.length;
  const offset=(treatmentPlans.indexOf(plan)+stage+1)%count;
  return Array.from({length:count},(_,i)=>(i+offset)%count);
}

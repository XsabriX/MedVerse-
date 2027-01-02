/* Reusable source-checked summaries. Original question keys are never changed. */
(function(root){
  const checked='2027-01-01';
  const source=(title,url)=>({title,url,checked});
  const profiles=[
    {id:'intussusception',name:'Intussusception',aliases:['intussusception'],anatomy:'Ileum and caecum',
      sources:[source('Royal Children’s Hospital guideline','https://www.rch.org.au/clinicalguide/guideline_index/intussusception/'),source('ACEP Sonoguide','https://www.acep.org/sonoguide/advanced/intussusception')],
      definition:'One bowel segment slides inside another.',mechanism:['Bowel telescopes','Venous drainage falls','Obstruction and ischaemia develop'],
      features:'Intermittent pain, pallor, vomiting or unexplained lethargy.',exam:'Ultrasound is the first imaging choice in children.',signs:'A target appearance may be seen on ultrasound. Bloody stool is a late finding.',
      initial:'Ultrasound, after urgent assessment and stabilisation.',gold:'Ultrasound is preferred. A separate invasive gold-standard test is unnecessary routinely.',
      first:'Resuscitation and early surgical/radiology involvement.',definitive:'Enema reduction when suitable. Surgery for contraindications or failed reduction.',
      complications:'Ischaemia, perforation, peritonitis and shock.',trap:'Do not wait for the full classic presentation. Peritonitis, perforation or instability preclude enema reduction.',
      hook:'Intermittent pain can become a bowel emergency.',recall:'Think telescoping bowel. Stabilise, ultrasound, then specialist reduction.',
      clues:['currant jelly','intermittent pain','target sign','lethargy'],differentials:['Pyloric stenosis','Gastroenteritis'],images:['intussusception-us']},
    {id:'pyloric-stenosis',name:'Pyloric stenosis',aliases:['pyloric stenosis','hypertrophic pyloric stenosis'],anatomy:'Pylorus',
      sources:[source('Royal Children’s Hospital guideline','https://www.rch.org.au/clinicalguide/guideline_index/Pyloric_stenosis/')],
      definition:'Thickened pyloric muscle obstructs stomach emptying.',mechanism:['Pyloric muscle thickens','Gastric outlet narrows','Vomiting causes fluid and electrolyte loss'],
      features:'Usually 2–6 weeks old, with increasingly forceful non-bilious vomiting and poor weight gain.',exam:'Correct fluid and biochemical abnormalities before surgery.',
      signs:'An olive-shaped mass or visible peristalsis may be absent early.',initial:'Electrolytes, glucose and ultrasound.',gold:'Ultrasound is the diagnostic study. Repeat if equivocal and suspicion persists.',
      first:'Stop feeds, obtain IV access and correct dehydration and biochemical abnormalities.',definitive:'Pyloromyotomy after stabilisation.',
      complications:'Dehydration and metabolic alkalosis. Persistent alkalosis increases postoperative apnoea risk.',trap:'Early electrolytes can be normal. Bilious vomiting requires assessment for other obstruction.',
      hook:'Correct the chemistry before cutting the muscle.',recall:'Young infant, non-bilious vomiting, ultrasound, correction, pyloromyotomy.',
      clues:['non-bilious','nonbilious','projectile','olive','alkalosis'],differentials:['Intussusception','Gastro-oesophageal reflux'],images:[]},
    {id:'appendicitis',name:'Appendicitis',aliases:['appendicitis'],anatomy:'Appendix',
      sources:[source('WSES Jerusalem guideline','https://doi.org/10.1186/s13017-020-00306-3'),source('NHS appendicitis','https://www.nhs.uk/conditions/appendicitis/')],
      definition:'Inflammation of the appendix.',mechanism:['Appendix becomes inflamed','Local irritation develops','Complicated disease may perforate'],
      features:'Pain may move from the centre to the right lower abdomen, with nausea and fever.',exam:'Use clinical risk and patient context to select imaging.',signs:'Right lower abdominal tenderness. Classical signs are not universal.',
      initial:'Clinical assessment and targeted tests. Ultrasound is preferred initially in children and pregnancy.',gold:'No universal test for every patient. CT is accurate in appropriate adults; MRI may follow inconclusive ultrasound in pregnancy.',
      first:'Surgical assessment, analgesia, fluids and antibiotics as indicated.',definitive:'Appendicectomy. Selected uncomplicated cases may receive antibiotics after shared decision-making.',
      complications:'Perforation, abscess and peritonitis.',trap:'A normal or inconclusive ultrasound does not always exclude appendicitis.',hook:'Risk and context guide the imaging pathway.',recall:'Assess risk, choose imaging carefully, distinguish uncomplicated from complicated disease.',
      clues:['right iliac fossa','right lower quadrant','migrat','mcburney'],differentials:['Gastroenteritis','Ectopic pregnancy','Ureteric stone'],images:['appendicitis-ct']},
    {id:'pneumothorax',name:'Pneumothorax',aliases:['pneumothorax','tension pneumothorax'],anatomy:'Pleural space',
      sources:[source('RCEM emergency guidance','https://www.rcemlearning.co.uk/wp-content/uploads/RCEM-Induction-book.pdf'),source('MSD professional review','https://www.msdmanuals.com/professional/injuries-poisoning/thoracic-trauma/tension-pneumothorax')],
      definition:'Air collects between the lung and chest wall.',mechanism:['Pleural air enters','Lung expansion is impaired','Tension can obstruct venous return'],
      features:'Sudden breathlessness, chest pain and reduced breath sounds on one side.',exam:'Tension with instability requires immediate treatment.',signs:'Hyperresonance may occur. Late signs are unreliable for exclusion.',
      initial:'Clinical assessment. Chest radiograph or bedside ultrasound in a stable patient.',gold:'Tension is a clinical diagnosis. Do not delay decompression for imaging.',first:'Immediate decompression by a trained clinician for suspected tension.',
      definitive:'Chest drainage for tension after emergency decompression. Stable cases follow a separate severity-based pathway.',complications:'Hypoxaemia, obstructive shock and arrest.',trap:'An image of pneumothorax alone does not establish tension physiology.',
      hook:'Pressure can stop venous return.',recall:'Unstable suspected tension needs urgent decompression, without waiting for a film.',
      clues:['absent breath sounds','hyperresonan','hypotension','tracheal'],differentials:['Cardiac tamponade','Pulmonary embolism'],images:['pneumothorax-xray']},
    {id:'cholecystitis',name:'Acute cholecystitis',aliases:['cholecystitis','acute cholecystitis'],anatomy:'Gallbladder and cystic duct',
      sources:[source('NHS acute cholecystitis','https://www.nhs.uk/conditions/acute-cholecystitis/'),source('NICE gallstone guideline','https://www.nice.org.uk/guidance/cg188')],
      definition:'Inflammation of the gallbladder, commonly caused by a blocked outlet.',mechanism:['Gallstone obstructs outlet','Bile is retained','Gallbladder becomes inflamed'],
      features:'Persistent right upper abdominal pain, fever and nausea.',exam:'Ultrasound and liver tests help assess suspected gallstone disease.',signs:'Persistent tenderness differs from brief uncomplicated biliary pain.',
      initial:'Blood tests and ultrasound.',gold:'No single universal gold-standard test is asserted here. Additional imaging depends on uncertainty and suspected duct stones.',first:'Hospital assessment, fluids, pain relief and antibiotics when indicated.',
      definitive:'Early laparoscopic cholecystectomy when suitable. Drainage may be needed if surgery is contraindicated.',complications:'Gangrene, perforation and sepsis.',trap:'ERCP clears duct stones; it does not remove the gallbladder.',
      hook:'Remove the diseased gallbladder when suitable.',recall:'Persistent right upper pain, ultrasound, supportive care and early surgery.',
      clues:['right upper quadrant','murphy','cystic duct'],differentials:['Biliary colic','Cholangitis','Pancreatitis'],images:[]},
    {id:'dvt',name:'Deep vein thrombosis',aliases:['deep vein thrombosis','dvt'],anatomy:'Deep leg veins',
      sources:[source('NICE NG158','https://www.nice.org.uk/guidance/ng158')],
      definition:'A clot forms within a deep vein.',mechanism:['Thrombus forms','Venous outflow is reduced','Embolisation may affect the lungs'],
      features:'Unilateral pain and swelling may occur. Symptoms alone do not confirm DVT.',exam:'Use Wells probability to choose the diagnostic pathway.',signs:'Measure swelling and assess risk factors.',initial:'Wells assessment, then D-dimer or proximal vein ultrasound according to probability.',
      gold:'Compression ultrasound is central to diagnosis. Repeat imaging is indicated in some negative-scan pathways.',first:'Anticoagulation when indicated, after contraindication and bleeding-risk assessment.',
      definitive:'Continue an individualised anticoagulation plan and review the provoking factors.',complications:'Pulmonary embolism and post-thrombotic symptoms.',trap:'D-dimer is not a stand-alone confirmation test.',
      hook:'Probability determines the next test.',recall:'Wells, appropriate testing, then risk-adjusted treatment.',clues:['unilateral','calf swelling','wells'],differentials:['Cellulitis','Ruptured Baker cyst'],images:[]}
  ].map(p=>({...p,status:'source_checked',checked}));
  const images=[
    {id:'appendicitis-ct',url:'https://upload.wikimedia.org/wikipedia/commons/4/46/AppendicitisMark.png',source:'https://commons.wikimedia.org/wiki/File:AppendicitisMark.png',author:'James Heilman, MD',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',caption:'Appendicitis on CT, with markings supplied by the original author.',modality:'CT',labels:['Appendix — see original image markings'],annotation:'Use the author’s markings to orient to the appendix. This reference is a different patient from the question.',changes:'Unmodified image; displayed at reduced size.',verified:true},
    {id:'pneumothorax-xray',url:'https://upload.wikimedia.org/wikipedia/commons/2/25/09-01-Pneumothorax.png',source:'https://commons.wikimedia.org/wiki/File:09-01-Pneumothorax.png',author:'Hellerhoff',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',caption:'Chest radiograph of a right pneumothorax.',modality:'X-ray',labels:['Right pleural space'],annotation:'Compare peripheral lung markings on both sides. Assess tension clinically rather than from this example alone.',changes:'Unmodified image; displayed at reduced size.',verified:true},
    {id:'intussusception-us',url:'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Ultrasound_of_target_sign_in_intussusception_of_the_right_bowel.png/1280px-Ultrasound_of_target_sign_in_intussusception_of_the_right_bowel.png',source:'https://commons.wikimedia.org/wiki/File:Ultrasound_of_target_sign_in_intussusception_of_the_right_bowel.png',author:'Cerevisae',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',caption:'Ultrasound showing the target sign in intussusception.',modality:'Ultrasound',labels:['Concentric bowel layers'],annotation:'Look for concentric layers. The source also describes limited Doppler vascularity.',changes:'Wikimedia thumbnail; no other alterations.',verified:true}
  ].map(i=>({...i,checked}));
  const topics=[
    ['inguinal-hernia','Inguinal hernia',['inguinal hernia','inguinoscrotal']],['femoral-hernia','Femoral hernia',['femoral hernia']],['umbilical-hernia','Umbilical hernia',['umbilical hernia']],
    ['gastric-cancer','Gastric cancer',['gastric carcinoma','gastric cancer']],['duodenal-ulcer','Duodenal ulcer',['duodenal ulcer']],['peptic-ulcer','Peptic ulcer',['peptic ulcer']],['gastric-outlet','Gastric outlet obstruction',['gastric outlet obstruction']],
    ['colorectal-cancer','Colorectal cancer',['colorectal cancer','colonic carcinoma','rectal carcinoma','rectal cancer','colon cancer']],['volvulus','Volvulus',['volvulus']],['bowel-obstruction','Bowel obstruction',['intestinal obstruction','small bowel obstruction','large bowel obstruction']],
    ['pancreatitis','Pancreatitis',['pancreatitis']],['cholangitis','Cholangitis',['cholangitis']],['biliary-colic','Biliary colic',['biliary colic']],['gallstones','Gallstones',['gallstones','cholelithiasis']],['haemorrhoids','Haemorrhoids',['haemorrhoids','hemorrhoids']],
    ['anal-fissure','Anal fissure',['anal fissure']],['fistula-in-ano','Fistula in ano',['fistula in ano','anal fistula']],['crohn','Crohn disease',['crohn']],['ulcerative-colitis','Ulcerative colitis',['ulcerative colitis']],['meckel','Meckel diverticulum',['meckel']],
    ['bph','Benign prostatic hyperplasia',['benign prostatic hyperplasia','benign prostatic hypertrophy','bph']],['prostate-cancer','Prostate cancer',['prostate cancer','prostatic carcinoma']],['renal-stone','Urinary stones',['renal stone','ureteric stone','ureteric calculus','renal calculus','urolithiasis']],
    ['testicular-torsion','Testicular torsion',['testicular torsion','torsion of testis']],['bladder-cancer','Bladder cancer',['bladder carcinoma','bladder cancer']],['breast-cancer','Breast cancer',['breast cancer','breast carcinoma']],['fibroadenoma','Fibroadenoma',['fibroadenoma']],
    ['thyroid-cancer','Thyroid cancer',['thyroid carcinoma','thyroid cancer']],['hyperthyroidism','Hyperthyroidism',['hyperthyroidism','thyrotoxicosis']],['hyperparathyroidism','Hyperparathyroidism',['hyperparathyroidism']],['pheochromocytoma','Phaeochromocytoma',['pheochromocytoma','phaeochromocytoma']],
    ['burns','Burn injury',['burns','burn injury']],['shock','Shock',['hypovolaemic shock','hypovolemic shock','haemorrhagic shock','hemorrhagic shock','septic shock']],['wound-healing','Wound healing',['wound healing']],['surgical-infection','Surgical infection',['surgical site infection','wound infection']],
    ['compartment','Compartment syndrome',['compartment syndrome']],['colles','Colles fracture',['colles']],['monteggia','Monteggia injury',['monteggia']],['galeazzi','Galeazzi injury',['galeazzi']],['femoral-neck','Femoral neck fracture',['neck of femur','femoral neck']],['head-injury','Intracranial injury',['extradural','epidural haematoma','subdural','head injury']],
    ['melanoma','Melanoma',['melanoma']],['basal-cell','Basal cell carcinoma',['basal cell carcinoma']],['squamous-cell','Squamous cell carcinoma',['squamous cell carcinoma']],['vascular-ischaemia','Limb ischaemia',['acute limb ischaemia','acute limb ischemia','peripheral arterial disease']],
    ['aortic-aneurysm','Aortic aneurysm',['aortic aneurysm']],['varicose-veins','Varicose veins',['varicose veins']],['lung-cancer','Lung cancer',['lung cancer','bronchogenic carcinoma']],['transplant','Transplantation',['transplant rejection','renal transplant','kidney transplant']],
    ['diabetes','Diabetes',['diabetes mellitus','diabetic']],['epilepsy','Epilepsy',['epilepsy','epileptic']],['asthma','Asthma',['asthma']],['stroke','Stroke',['ischaemic stroke','ischemic stroke']],['ectopic-pregnancy','Ectopic pregnancy',['ectopic pregnancy']],['pre-eclampsia','Pre-eclampsia',['preeclampsia','pre eclampsia']],['meningitis','Meningitis',['meningitis']]
  ].map(([id,name,aliases])=>({id,name,aliases}));
  const api={profiles,topics,images,bindings:{},version:1};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.MedRevisionData=api;
})(typeof globalThis!=='undefined'?globalThis:this);

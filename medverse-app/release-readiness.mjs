// Planning data for the local administration preview. No entry authorizes a release.
export const releaseReadiness=[
  ['Anatomy','Independent anatomy review and device performance testing'],
  ['Disease laboratory','Clinical review of lessons and schematic accuracy'],
  ['Treatment arena','Clinical review of decision paths and contraindications'],
  ['Virtual hospital','Review scenario safety and branching'],
  ['Diagnostics','Review interpretation keys and image permissions'],
  ['OSPE / OSCE and viva','Validate station rubrics and accessibility'],
  ['Tutor and library','Review source links and content rights'],
  ['Study rooms and progression','Test authorization and reward deduplication in staging'],
  ['Administration','Review access policies, audit logging and rollback in staging']
].map(([name,requirement])=>({name,requirement,status:'Locked in production'}));

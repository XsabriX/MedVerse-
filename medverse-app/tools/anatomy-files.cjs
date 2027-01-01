'use strict';
module.exports=[
  'anatomy-viewer.js',
  'vendor/three/three.module.min.js','vendor/three/OrbitControls.js','vendor/three/LICENSE.txt',
  'assets/anatomy/atlas.json','assets/anatomy/ATTRIBUTION.md',
  ...Array.from({length:15},(_,i)=>'assets/anatomy/body-'+i+'.bin.gz'),
  'assets/anatomy/atlas-15.bin.gz'
];

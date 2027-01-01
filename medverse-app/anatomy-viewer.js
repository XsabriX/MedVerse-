import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const systems={
  integumentary:['Body surface',0xc99476],skeletal:['Skeleton',0xe2d5b8],
  muscular:['Muscles',0xa54e45],nervous:['Nervous system',0xd6b766],
  sensory:['Sensory organs',0xa9bfc5],cardiac:['Heart',0xa94d48],
  arterial:['Arteries',0xb74841],venous:['Veins',0x597da4],
  respiratory:['Respiratory',0xbf8c86],digestive:['Digestive',0xb48769],
  urinary:['Urinary',0xa97860],endocrine:['Endocrine',0xb89574],
  reproductive:['Reproductive',0xb17b83],lymphatic:['Lymphatic',0x78966c],
  connective:['Connective tissue',0xc7b59c],'pterygoid-reference':['Pterygoid reference',0xa54e45]
};
const presets={
  'Body surface':['integumentary'],'Skeleton':['skeletal'],'Muscles':['muscular'],
  'Cardiovascular':['cardiac','arterial','venous'],'Respiratory':['respiratory'],
  'Nervous':['nervous'],'Digestive':['digestive'],'Urinary':['urinary'],
  'Endocrine':['endocrine'],'Reproductive':['reproductive'],'Lymphatic':['lymphatic'],
  'Sensory':['sensory']
};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=name=>new URL('./assets/anatomy/'+name,import.meta.url);

export async function mountAnatomy(host) {
  let disposed=false,renderer,controls,scene,camera,frame,observer,generation=0,dirty=true,tween=null;
  let atlas,selection=null,active=new Set(['integumentary']),context=false;
  const meshes=new Map(),buffers=new Map(),materials=new Map();
  const abort=new AbortController();
  host.innerHTML=`<div class="anatomy-layout">
    <div class="anatomy-stage" tabindex="0" aria-label="Interactive 3D anatomical model">
      <div class="anatomy-canvas"></div><div class="anatomy-label" hidden></div>
      <div class="anatomy-status" role="status">Loading anatomy…</div>
      <div class="anatomy-hint">Drag to rotate · Scroll to zoom · Right-drag to pan</div>
    </div>
    <aside class="card anatomy-tools">
      <label for="anatomy-preset">View</label><select id="anatomy-preset">${Object.keys(presets).map(n=>`<option>${escape(n)}</option>`).join('')}</select>
      <label for="anatomy-search">Find a structure</label><input id="anatomy-search" type="search" placeholder="Heart, right lung, kidney…">
      <div class="anatomy-results" aria-live="polite"></div>
      <details><summary>Individual layers</summary><div class="anatomy-layers">
        ${Object.entries(systems).map(([id,[name]])=>`<label><input type="checkbox" data-system="${id}" ${id==='integumentary'?'checked':''}> ${escape(name)}</label>`).join('')}
      </div></details>
      <label class="check"><input id="anatomy-context" type="checkbox"> Show body surface context</label>
      <div class="actions"><button id="anatomy-reset">Reset view</button><button id="anatomy-focus" disabled>Focus selection</button><button id="anatomy-unselect" disabled>Clear selection</button></div>
      <div class="metric" id="anatomy-info">Select a structure in the model or search by name.</div>
    </aside>
    <p class="muted anatomy-credit">Adult male reference anatomy. Coverage varies by structure. Educational use only.
      BodyParts3D, © The Database Center for Life Science, CC BY 4.0.
      <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener noreferrer">License</a> ·
      <a href="https://github.com/slorksmo/Human-Atlas/blob/831234cef6e6e75977f3cc9dc810ecd370e6a5c9/public/ATTRIBUTION.md" target="_blank" rel="noopener noreferrer">Adaptation credits</a>
    </p></div>`;
  const find=s=>host.querySelector(s),stage=find('.anatomy-stage'),canvasHost=find('.anatomy-canvas');
  const status=find('.anatomy-status'),label=find('.anatomy-label'),info=find('#anatomy-info');
  function message(t){status.textContent=t;status.hidden=!t}
  function material(system,ghost=false,selected=false){
    const key=system+':'+ghost+':'+selected;
    if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({
      color:selected?0xe0b44f:(systems[system]?.[1]??0xb8a99b),
      roughness:.72,metalness:0,side:THREE.DoubleSide,
      transparent:ghost,opacity:ghost?.14:1,depthWrite:!ghost
    }));
    return materials.get(key);
  }
  async function chunk(i){
    if(!buffers.has(i))buffers.set(i,(async()=>{
      const file=atlas.chunks[i].gzip.split('/').pop();
      const r=await fetch(asset(file),{signal:abort.signal});
      if(!r.ok)throw Error('Anatomy mesh could not be loaded');
      if(typeof DecompressionStream==='undefined')throw Error('This browser does not support compressed anatomy meshes');
      const raw=await r.arrayBuffer(),magic=new Uint8Array(raw,0,Math.min(2,raw.byteLength));
      const data=magic[0]===31&&magic[1]===139
        ?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw;
      if(data.byteLength!==atlas.chunks[i].bytes)throw Error('Anatomy mesh size mismatch');
      return data;
    })().catch(e=>{buffers.delete(i);throw e}));
    return buffers.get(i);
  }
  function makeMesh(p,buffer){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(buffer,p.positions,p.vertexCount*3),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Int16Array(buffer,p.normals,p.vertexCount*3),3,true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buffer,p.indices,p.indexCount),1));
    g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,material(p.system));mesh.userData.part=p;
    scene.add(mesh);meshes.set(p.id,mesh);return mesh;
  }
  function wanted(p){return selection?selection.elements.includes(p.id)||(context&&p.system==='integumentary'):
    active.has(p.system)||(context&&p.system==='integumentary')}
  function paint(mesh,p){
    const ghost=p.system==='integumentary'&&(selection||[...active].some(s=>s!=='integumentary'))&&context&&!selection?.elements.includes(p.id);
    mesh.material=material(p.system,!!ghost,!!selection?.elements.includes(p.id));
    mesh.renderOrder=ghost?2:0;mesh.visible=true;
  }
  async function update(){
    const token=++generation;
    for(const mesh of meshes.values())mesh.visible=false;
    const parts=atlas.parts.filter(wanted),groups=new Map();
    for(const p of parts){
      if(meshes.has(p.id)){paint(meshes.get(p.id),p);continue}
      if(!groups.has(p.chunk))groups.set(p.chunk,[]);groups.get(p.chunk).push(p);
    }
    dirty=true;
    if(groups.size)message('Loading anatomical structures…');else message('');
    try{
      // Bound concurrent decoding to keep memory use reasonable on mobile.
      const queue=[...groups.entries()];
      await Promise.all(Array.from({length:Math.min(3,queue.length)},async()=>{
        while(queue.length&&!disposed&&token===generation){
          const [i,list]=queue.shift(),buf=await chunk(i);
          if(disposed||token!==generation)return;
          for(const p of list){const mesh=meshes.get(p.id)||makeMesh(p,buf);paint(mesh,p)}
          dirty=true;
        }
      }));
      if(token===generation&&!disposed)message('');
    }catch(e){if(!disposed&&token===generation)message(e.message||'Unable to load anatomy')}
  }
  function boxFor(parts){
    const box=new THREE.Box3();
    for(const p of parts){box.expandByPoint(new THREE.Vector3(...p.bounds[0]));box.expandByPoint(new THREE.Vector3(...p.bounds[1]))}
    return box;
  }
  function focus(parts,animate=true){
    const box=boxFor(parts);if(box.isEmpty())return;
    const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const distance=Math.max(.045,Math.max(size.x,size.y,size.z)/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*1.48);
    const direction=camera.position.clone().sub(controls.target).normalize();
    const position=center.clone().addScaledVector(direction.lengthSq()?direction:new THREE.Vector3(0,0,1),distance);
    if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      tween={start:performance.now(),from:camera.position.clone(),targetFrom:controls.target.clone(),position,center};
    }else{camera.position.copy(position);controls.target.copy(center);controls.update();dirty=true}
  }
  function select(item){
    selection=item;
    info.innerHTML=item?`<strong>${escape(item.name)}</strong><p class="muted">${escape(item.id||'Mesh structure')}</p>`:'Select a structure in the model or search by name.';
    find('#anatomy-focus').disabled=!item;find('#anatomy-unselect').disabled=!item;
    label.hidden=!item;
    if(item){label.textContent=item.name;focus(atlas.parts.filter(p=>item.elements.includes(p.id)))}
    update();
  }
  function reset(){
    selection=null;active=new Set(['integumentary']);context=false;
    find('#anatomy-context').checked=false;find('#anatomy-preset').value='Body surface';
    find('#anatomy-search').value='';find('.anatomy-results').innerHTML='';
    syncLayers();select(null);camera.position.set(0,.87,3.5);controls.target.set(0,.87,0);controls.update();dirty=true;
  }
  function syncLayers(){host.querySelectorAll('[data-system]').forEach(el=>el.checked=active.has(el.dataset.system))}
  function setSystems(ids){active=new Set(ids);syncLayers();select(null);update();focus(atlas.parts.filter(p=>active.has(p.system)))}
  function resize(){
    if(!renderer||disposed)return;
    const w=Math.max(1,canvasHost.clientWidth),h=Math.max(1,canvasHost.clientHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;
  }
  function animate(now){
    if(disposed)return;frame=requestAnimationFrame(animate);
    if(tween){
      const t=Math.min(1,(now-tween.start)/650),ease=t*t*(3-2*t);
      camera.position.lerpVectors(tween.from,tween.position,ease);
      controls.target.lerpVectors(tween.targetFrom,tween.center,ease);
      if(t===1)tween=null;dirty=true;
    }
    if(controls.update())dirty=true;
    if(dirty){
      renderer.render(scene,camera);dirty=false;
      if(selection){
        const pos=boxFor(atlas.parts.filter(p=>selection.elements.includes(p.id))).getCenter(new THREE.Vector3()).project(camera);
        label.hidden=pos.z>1||pos.z< -1||Math.abs(pos.x)>1||Math.abs(pos.y)>1;
        label.style.left=(pos.x*.5+.5)*100+'%';label.style.top=(-pos.y*.5+.5)*100+'%';
      }
    }
  }
  function destroy(){
    disposed=true;abort.abort();cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();
    for(const m of meshes.values())m.geometry.dispose();
    for(const m of materials.values())m.dispose();
    renderer?.dispose();renderer?.domElement.remove();buffers.clear();
  }
  try{
    const response=await fetch(asset('atlas.json'),{signal:abort.signal});
    if(!response.ok)throw Error('Anatomy catalog unavailable');atlas=await response.json();
    if(!host.isConnected){destroy();return destroy}
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
    canvasHost.appendChild(renderer.domElement);
    scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,.005,30);
    camera.position.set(0,.87,3.5);
    controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.87,0);
    controls.enableDamping=true;controls.dampingFactor=.12;controls.minDistance=.015;controls.maxDistance=12;
    controls.addEventListener('start',()=>{tween=null});controls.addEventListener('change',()=>dirty=true);
    scene.add(new THREE.HemisphereLight(0xffffff,0x66606a,2.1));
    for(const [color,intensity,position] of [[0xffeee0,2.4,[2,3,4]],[0xc9ddff,1.5,[-3,2,-3]]]){
      const light=new THREE.DirectionalLight(color,intensity);light.position.set(...position);scene.add(light);
    }
    observer=new ResizeObserver(resize);observer.observe(canvasHost);resize();
    let down=null;
    renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,button:e.button}});
    renderer.domElement.addEventListener('pointerup',e=>{
      if(!down||down.button!==0||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)return;
      const rect=renderer.domElement.getBoundingClientRect(),mouse=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
      const ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);
      const hits=ray.intersectObjects([...meshes.values()].filter(m=>m.visible&&m.material.opacity>.5),false);
      if(hits.length){const p=hits[0].object.userData.part;select({id:p.id,name:p.name,elements:[p.id]})}
    });
    find('#anatomy-preset').onchange=e=>setSystems(presets[e.target.value]);
    host.querySelectorAll('[data-system]').forEach(el=>el.onchange=()=>{
      if(el.checked)active.add(el.dataset.system);else active.delete(el.dataset.system);
      select(null);update();if(active.size)focus(atlas.parts.filter(p=>active.has(p.system)));
    });
    find('#anatomy-context').onchange=e=>{context=e.target.checked;update()};
    find('#anatomy-reset').onclick=reset;
    find('#anatomy-focus').onclick=()=>{if(selection)focus(atlas.parts.filter(p=>selection.elements.includes(p.id)))};
    find('#anatomy-unselect').onclick=()=>select(null);
    const search=find('#anatomy-search'),results=find('.anatomy-results');
    search.oninput=()=>{
      const term=search.value.trim().toLowerCase();results.innerHTML='';
      if(term.length<2)return;
      const matches=atlas.concepts.filter(c=>c.name.toLowerCase().includes(term)&&c.elements.length)
        .sort((a,b)=>Number(b.name.toLowerCase()===term)-Number(a.name.toLowerCase()===term)||a.name.localeCompare(b.name)).slice(0,12);
      if(!matches.length){results.textContent='No matching structures.';return}
      for(const c of matches){const b=document.createElement('button');b.textContent=c.name;b.onclick=()=>{search.value=c.name;results.innerHTML='';select(c)};results.appendChild(b)}
    };
    frame=requestAnimationFrame(animate);update();
  }catch(e){message('3D viewer unavailable. '+(e.message||'WebGL is required.'))}
  return destroy;
}

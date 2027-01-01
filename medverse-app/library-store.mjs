export const nextDue=(rating,now=Date.now())=>now+({again:1,good:3,easy:7}[rating]||1)*86400000;
export function openLibrary(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('medverse-private-study-preview',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'id'});
    r.onerror=()=>reject(r.error);
    r.onsuccess=()=>{
      const db=r.result;
      const run=(mode,fn)=>new Promise((res,rej)=>{
        const tx=db.transaction('items',mode),request=fn(tx.objectStore('items'));let value;
        request.onsuccess=()=>{value=request.result};
        tx.oncomplete=()=>res(value);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);
      });
      resolve({all:()=>run('readonly',s=>s.getAll()),put:v=>run('readwrite',s=>s.put(v)),remove:id=>run('readwrite',s=>s.delete(id)),close:()=>db.close()});
    };
  });
}

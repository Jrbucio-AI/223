// db.js — minimal IndexedDB wrapper
const DB='classaid-ultra', VER=3;
const STORES=['classes','assignments','settings','flashcards','notes','goals','planner','users','subs','events'];
let _db;
function open(){ if(_db) return Promise.resolve(_db);
  return new Promise((res,rej)=>{ const r=indexedDB.open(DB, VER);
    r.onupgradeneeded=e=>{ const db=e.target.result;
      for(const s of STORES) if(!db.objectStoreNames.contains(s)) db.createObjectStore(s,{keyPath:'id'});
    };
    r.onsuccess=e=>{ _db=e.target.result; res(_db); }; r.onerror=()=>rej(r.error);
  });
}
export async function getAll(store){ const db=await open(); const tx=db.transaction(store,'readonly'); const st=tx.objectStore(store);
  return await new Promise((res,rej)=>{ const req=st.getAll(); req.onsuccess=()=>res(req.result||[]); req.onerror=()=>rej(req.error); });
}
export async function put(store, v){ const db=await open(); const tx=db.transaction(store,'readwrite'); const st=tx.objectStore(store);
  return await new Promise((res,rej)=>{ const req=st.put(v); req.onsuccess=()=>res(true); req.onerror=()=>rej(req.error); });
}
export async function del(store, id){ const db=await open(); const tx=db.transaction(store,'readwrite'); const st=tx.objectStore(store);
  return await new Promise((res,rej)=>{ const req=st.delete(id); req.onsuccess=()=>res(true); req.onerror=()=>rej(req.error); });
}

// utils.js
export const $ = (q, el=document)=>el.querySelector(q);
export const $$ = (q, el=document)=>Array.from(el.querySelectorAll(q));
export const uid = (p='id') => p + '_' + Math.random().toString(36).slice(2,10);
export const todayISO = ()=> new Date().toISOString().slice(0,10);
export const fmtDate = d => new Date(d).toLocaleDateString([], {year:'numeric', month:'short', day:'numeric'});
export const clamp = (x,a,b)=>Math.max(a, Math.min(b,x));
export const download = (name, text)=>{
  const blob = new Blob([text], {type:'application/octet-stream'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 500);
};
export const escapeICS = s => (s||'').replace(/[\\;,\n]/g, m=>({'\\':'\\\\',';':'\; ',',':'\, ','\n':'\\n'}[m]));
export const on = (el, ev, cb)=>el.addEventListener(ev, cb);

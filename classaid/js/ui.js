// ui.js — navigation, theming, export/import
import { $, $$, download } from './utils.js';
import * as DB from './db.js';

export function mountNav(render){
  const tabs = $$('.tab');
  tabs.forEach(t=>t.addEventListener('click', ()=>{
    tabs.forEach(x=>x.setAttribute('aria-selected','false'));
    t.setAttribute('aria-selected','true');
    render(t.dataset.tab);
  }));
}
export function applyTheme(theme){ document.body.setAttribute('data-theme', theme); localStorage.setItem('theme', theme); }
export function getTheme(){ return localStorage.getItem('theme') || 'pixel'; } // default pixel

export function wireExport(){
  $('#exportDataLink').addEventListener('click', async (e)=>{
    e.preventDefault();
    const keys = ['classes','assignments','settings','flashcards','notes','goals','planner','users','subs','events'];
    const bundle = {};
    for(const k of keys) bundle[k] = await DB.getAll(k);
    download('classaid-ultra-backup.json', JSON.stringify(bundle, null, 2));
  });
}
export function wireImport(reload){
  $('#importDataInput').addEventListener('change', async (e)=>{
    const f=e.target.files?.[0]; if(!f) return;
    try{
      const data = JSON.parse(await f.text());
      for(const [k, arr] of Object.entries(data)){ if(Array.isArray(arr)) for(const it of arr) await DB.put(k, it); }
      await reload(); alert('Import complete.');
    }catch{ alert('Invalid file.'); }
  });
}

// main.js — entry
import { $, on } from './utils.js';
import { mountNav, applyTheme, getTheme, wireExport, wireImport } from './ui.js';
import { App, loadAll,
  renderDashboard, renderClasses, renderAssignments, renderCalendar,
  renderFlashcards, renderNotes, renderTimer, renderGoals, renderPlanner,
  renderResources, renderSettings } from './sections.js';
import { renderAuth } from './auth.js';
import { renderUpgrade } from './paywall.js';
import { logEvent } from './analytics.js';

function render(tab='dashboard'){
  const root = document.getElementById('app');
  if(tab==='dashboard') return renderDashboard(root);
  if(tab==='classes') return renderClasses(root);
  if(tab==='assignments') return renderAssignments(root);
  if(tab==='calendar') return renderCalendar(root);
  if(tab==='flashcards') return renderFlashcards(root);
  if(tab==='notes') return renderNotes(root);
  if(tab==='timer') return renderTimer(root);
  if(tab==='goals') return renderGoals(root);
  if(tab==='planner') return renderPlanner(root);
  if(tab==='resources') return renderResources(root);
  if(tab==='upgrade') return renderUpgrade(root);
  if(tab==='auth') return renderAuth(root);
  if(tab==='settings') return renderSettings(root, applyTheme);
}

async function boot(){
  await loadAll();
  applyTheme(getTheme()); // default pixel if none
  mountNav(render);
  wireExport();
  wireImport(async ()=>{ await loadAll(); render('dashboard'); });
  render('dashboard');
  mountShortcuts();
  logEvent('boot', {});
}
function mountShortcuts(){
  document.addEventListener('keydown', (e)=>{
    if(e.key==='/'){ e.preventDefault(); const q=prompt('Quick search (title contains):'); if(!q) return;
      const hit = (App.assignments.find(a=>a.title.toLowerCase().includes(q.toLowerCase())) || App.flashcards.find(f=>f.front.toLowerCase().includes(q.toLowerCase())));
      alert(hit? 'Found: '+(hit.title||hit.front) : 'No match.'); }
    if(e.key.toLowerCase()==='g'){ const dest = prompt('Go to (dashboard/classes/assignments/calendar/flashcards/notes/timer/goals/planner/resources/upgrade/auth/settings)'); if(dest) render(dest.toLowerCase()); }
    if(e.key.toLowerCase()==='n'){ const tab = document.querySelector('.tab[aria-selected="true"]').dataset.tab;
      if(tab==='assignments'){ const btn=document.getElementById('addAssignmentBtn'); if(btn) btn.click(); }
      if(tab==='notes'){ const btn=document.getElementById('n_add'); if(btn) btn.click(); }
      if(tab==='flashcards'){ const btn=document.getElementById('f_add'); if(btn) btn.click(); }
    }
  });
}
boot();

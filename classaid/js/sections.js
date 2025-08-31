// sections.js — all core sections
import { $, $$, uid, todayISO, fmtDate, download, escapeICS } from './utils.js';
import * as DB from './db.js';
import { logEvent } from './analytics.js';

export const App = { classes:[], assignments:[], settings:{}, flashcards:[], notes:[], goals:[], planner:[] };

export async function loadAll(){
  [App.classes, App.assignments, App.settings, App.flashcards, App.notes, App.goals, App.planner] = await Promise.all([
    DB.getAll('classes'), DB.getAll('assignments'),
    (async()=>{ const s=await DB.getAll('settings'); return s[0]||{id:'settings', theme:'pixel', name:'', school:''}; })(),
    DB.getAll('flashcards'), DB.getAll('notes'), DB.getAll('goals'), DB.getAll('planner')
  ]);
}

const letterPts = {A:4.0,'A-':3.7,'B+':3.3,B:3.0,'B-':2.7,'C+':2.3,C:2.0,'C-':1.7,'D+':1.3,D:1.0,'D-':0.7,F:0.0};
const safeClass = id => (App.classes.find(c=>c.id===id)?.name)||'—';
const gpa = classes => {
  if(!classes.length) return 0;
  const pts = classes.map(c=>c.gpaPoints ?? letterPts[c.grade||'A']||0);
  const cr  = classes.map(c=>Number(c.credits)||1);
  const tPts = pts.reduce((s,x,i)=>s+x*cr[i],0); const tCr = cr.reduce((s,x)=>s+x,0);
  return tCr? tPts/tCr : 0;
};

export function renderDashboard(root){
  const dueSoon = App.assignments.slice().sort((a,b)=>a.due.localeCompare(b.due)).filter(a=>a.status!=='done').slice(0,6);
  root.innerHTML = `
  <section class="section">
    <h2>Welcome ${App.settings.name? ', '+App.settings.name:''}</h2>
    <p class="small">${App.settings.school? App.settings.school+' • ':''} ${new Date().toLocaleString()}</p>
    <div class="grid cols-3">
      <div class="card"><b>Total Classes</b><div style="font-size:28px">${App.classes.length}</div></div>
      <div class="card"><b>Overall GPA</b><div style="font-size:28px">${gpa(App.classes).toFixed(2)}</div></div>
      <div class="card"><b>Open Assignments</b><div style="font-size:28px">${App.assignments.filter(a=>a.status!=='done').length}</div></div>
    </div>
  </section>
  <section class="section">
    <h3>Due Soon</h3>
    ${dueSoon.length? `<table class="table"><thead><tr><th>Title</th><th>Class</th><th>Due</th><th>Status</th></tr></thead><tbody>
      ${dueSoon.map(a=>`<tr><td>${a.title}</td><td>${safeClass(a.classId)}</td><td>${fmtDate(a.due)}</td><td><span class="badge ${a.status==='todo'?'warn':a.status==='done'?'ok':''}">${a.status}</span></td></tr>`).join('')}
    </tbody></table>` : '<p class="small">Nothing due. Nice.</p>'}
  </section>`;
  logEvent('view_dashboard', {});
}

export function renderClasses(root){
  root.innerHTML = `
  <section class="section">
    <h2>Classes</h2>
    <div class="grid cols-3">
      <div class="card">
        <label>Name<input id="c_name" class="input"/></label>
        <label>Teacher<input id="c_teacher" class="input"/></label>
        <label>Credits<input id="c_credits" class="input" type="number" step="0.5" value="1"/></label>
        <label>Grade<select id="c_grade">
          ${Object.keys(letterPts).map(k=>`<option>${k}</option>`).join('')}
        </select></label>
        <details class="small"><summary>Weighted Categories</summary>
          <p class="small">Format: name:weight% (comma separated). Example: Tests:50, Quizzes:20, HW:30</p>
          <input id="c_weights" class="input" placeholder="Tests:50, Quizzes:20, HW:30"/>
        </details>
        <button id="addClassBtn" class="accent">Add Class</button>
      </div>
      <div class="card" style="grid-column:span 2;">
        <b>Current Classes</b>
        ${App.classes.length? `<table class="table"><thead><tr><th>Name</th><th>Teacher</th><th>Credits</th><th>Grade</th><th>Weights</th><th></th></tr></thead><tbody>
          ${App.classes.map(c=>`<tr>
            <td>${c.name}</td><td>${c.teacher||'—'}</td><td>${c.credits||1}</td><td>${c.grade||'A'}</td>
            <td>${(c.weights||'').toString()}</td>
            <td><button data-id="${c.id}" class="danger delClassBtn">Delete</button></td>
          </tr>`).join('')}
        </tbody></table>` : '<p class="small">No classes yet.</p>'}
        <hr/><div><b>GPA:</b> ${gpa(App.classes).toFixed(2)}</div>
      </div>
    </div>
  </section>`;

  $('#addClassBtn').addEventListener('click', async ()=>{
    const c={ id: uid('cls'), name: $('#c_name').value.trim(), teacher: $('#c_teacher').value.trim(),
      credits: Number($('#c_credits').value||1), grade: $('#c_grade').value, gpaPoints: letterPts[$('#c_grade').value]||0,
      weights: $('#c_weights').value.trim()
    };
    if(!c.name) return alert('Class name required');
    await DB.put('classes', c); App.classes.push(c); renderClasses(root);
  });
  $$('.delClassBtn').forEach(b=>b.addEventListener('click', async ()=>{
    const id=b.dataset.id; await DB.del('classes', id); App.classes=App.classes.filter(x=>x.id!==id); renderClasses(root);
  }));
  logEvent('view_classes', {});
}

export function renderAssignments(root){
  root.innerHTML = `
  <section class="section">
    <h2>Assignments</h2>
    <div class="grid cols-3">
      <div class="card">
        <label>Title<input id="a_title" class="input"/></label>
        <label>Class<select id="a_class">${App.classes.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}</select></label>
        <label>Due<input id="a_due" class="input" type="date" value="${todayISO()}"/></label>
        <label>Priority<select id="a_pri"><option>low</option><option>medium</option><option>high</option></select></label>
        <label>Status<select id="a_status"><option>todo</option><option>doing</option><option>done</option></select></label>
        <label>Score (optional)<input id="a_score" class="input" type="number" step="0.1" placeholder="e.g., 92"/></label>
        <label>Category (optional)<input id="a_cat" class="input" placeholder="e.g., Tests"/></label>
        <label>Notes<textarea id="a_notes" rows="3"></textarea></label>
        <div class="grid">
          <button id="addAssignmentBtn" class="accent">Add</button>
          <button id="icsBtn">Export .ics</button>
        </div>
      </div>
      <div class="card" style="grid-column:span 2;">
        <table class="table"><thead><tr><th>Title</th><th>Class</th><th>Due</th><th>Priority</th><th>Status</th><th>Score</th><th></th></tr></thead><tbody id="a_rows"></tbody></table>
      </div>
    </div>
  </section>`;

  const rows = $('#a_rows'); redraw();
  function redraw(){
    rows.innerHTML = App.assignments.slice().sort((a,b)=>a.due.localeCompare(b.due)).map(a=>`
      <tr>
        <td>${a.title}</td><td>${safeClass(a.classId)}</td><td>${fmtDate(a.due)}</td>
        <td><span class="badge ${a.priority==='high'?'danger':a.priority==='medium'?'warn':'ok'}">${a.priority}</span></td>
        <td>
          <select class="a_status" data-id="${a.id}">
            <option ${a.status==='todo'?'selected':''}>todo</option>
            <option ${a.status==='doing'?'selected':''}>doing</option>
            <option ${a.status==='done'?'selected':''}>done</option>
          </select>
        </td>
        <td>${a.score ?? '—'}</td>
        <td><button class="danger delAssBtn" data-id="${a.id}">Delete</button></td>
      </tr>`).join('');
    $$('.a_status').forEach(sel=>sel.addEventListener('change', async ()=>{
      const id=sel.dataset.id; const a=App.assignments.find(x=>x.id===id); a.status=sel.value; await DB.put('assignments', a);
    }));
    $$('.delAssBtn').forEach(btn=>btn.addEventListener('click', async ()=>{
      const id=btn.dataset.id; await DB.del('assignments', id); App.assignments=App.assignments.filter(x=>x.id!==id); redraw();
    }));
  }

  $('#addAssignmentBtn').addEventListener('click', async ()=>{
    const a={ id:uid('asg'), title:$('#a_title').value.trim(), classId:$('#a_class').value||'',
      due:$('#a_due').value||todayISO(), priority:$('#a_pri').value, status:$('#a_status').value,
      notes:$('#a_notes').value.trim(), score: $('#a_score').value? Number($('#a_score').value):null,
      category: $('#a_cat').value.trim() || null
    };
    if(!a.title) return alert('Title required');
    await DB.put('assignments', a); App.assignments.push(a); redraw();
  });

  $('#icsBtn').addEventListener('click', ()=>{
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ClassAidUltra//EN'];
    for(const a of App.assignments){
      const d=a.due.replaceAll('-',''); const uid=a.id+'@classaid';
      lines.push('BEGIN:VEVENT',`UID:${uid}`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').split('.')[0]}Z`,
      `DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${d}`,`SUMMARY:${escapeICS(a.title)}`,
      `DESCRIPTION:${escapeICS((a.notes||'')+(a.classId? ' | Class: '+safeClass(a.classId):''))}`,'END:VEVENT');
    }
    lines.push('END:VCALENDAR'); download('classaid-assignments.ics', lines.join('\r\n'));
  });
  logEvent('view_assignments', {});
}

export function renderCalendar(root){
  const now=new Date(); const y=now.getFullYear(), m=now.getMonth();
  const first=new Date(y,m,1); const start=first.getDay(); const days=new Date(y,m+1,0).getDate();
  const slots=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const cells=[]; for(let i=0;i<start;i++) cells.push(null); for(let d=1;d<=days;d++) cells.push(new Date(y,m,d));
  const map={}; for(const a of App.assignments){ (map[a.due]=map[a.due]||[]).push(a); }
  root.innerHTML = `<section class="section"><h2>Calendar — ${now.toLocaleString([], {month:'long', year:'numeric'})}</h2>
  <div class="calendar">${slots.map(n=>`<div class="head">${n}</div>`).join('')}
    ${cells.map(d=> d? `<div class="day"><div class="date">${d.getDate()}</div>
      <div class="small">${(map[d.toISOString().slice(0,10)]||[]).map(a=>`<span class="tag">${a.title}</span>`).join(' ')}</div>
    </div>` : '<div></div>').join('')}
  </div></section>`;
  logEvent('view_calendar', {});
}

export function renderFlashcards(root){
  root.innerHTML = `
  <section class="section">
    <h2>Flashcards</h2>
    <div class="grid cols-2">
      <div class="card">
        <label>Deck<input id="f_deck" class="input" placeholder="e.g., AP Chem Unit 3"/></label>
        <label>Front<input id="f_front" class="input" placeholder="Term / Question"/></label>
        <label>Back<textarea id="f_back" class="input" rows="3" placeholder="Definition / Answer"></textarea></label>
        <div class="grid">
          <button id="f_add" class="accent">Add Card</button>
          <button id="f_study">Study</button>
          <button id="f_quiz">Quiz</button>
        </div>
      </div>
      <div class="card">
        <b>Cards</b>
        <table class="table"><thead><tr><th>Deck</th><th>Front</th><th>Back</th><th></th></tr></thead><tbody id="f_rows"></tbody></table>
      </div>
    </div>
  </section>`;

  const rows = $('#f_rows'); draw();
  function draw(){
    rows.innerHTML = App.flashcards.map(c=>`<tr>
      <td>${c.deck||'—'}</td><td>${c.front}</td><td>${c.back}</td>
      <td><button class="danger delFBtn" data-id="${c.id}">Delete</button></td>
    </tr>`).join('');
    $$('.delFBtn').forEach(b=>b.addEventListener('click', async ()=>{
      const id=b.dataset.id; await DB.del('flashcards', id); App.flashcards=App.flashcards.filter(x=>x.id!==id); draw();
    }));
  }

  $('#f_add').addEventListener('click', async ()=>{
    const card={ id:uid('fc'), deck:$('#f_deck').value.trim(), front:$('#f_front').value.trim(), back:$('#f_back').value.trim() };
    if(!card.front||!card.back) return alert('Front and Back required'); await DB.put('flashcards', card); App.flashcards.push(card); draw();
  });

  $('#f_study').addEventListener('click', ()=>study('study'));
  $('#f_quiz').addEventListener('click', ()=>study('quiz'));

  function study(mode){
    const deck = $('#f_deck').value.trim();
    const cards = App.flashcards.filter(c=>!deck || c.deck===deck);
    if(!cards.length) return alert('No cards to study.');
    let i=0, score=0; const flip=()=> alert(cards[i].front + '\n\n' + (mode==='study'? cards[i].back : '(think)'));
    const next=()=>{ if(mode==='quiz'){ const ans=prompt(cards[i].front + '\n(Type your answer)')||''; if(ans.trim().toLowerCase()===cards[i].back.trim().toLowerCase()) score++; }
      i++; if(i<cards.length) flip(); else alert(`Done! ${mode==='quiz'? 'Score: '+score+'/'+cards.length : 'Good session.'}`);
    };
    flip(); const iv=setInterval(()=>{ next(); if(i>=cards.length) clearInterval(iv); }, 10);
  }
  logEvent('view_flashcards', {});
}

export function renderNotes(root){
  root.innerHTML = `
  <section class="section">
    <h2>Notes</h2>
    <div class="grid cols-2">
      <div class="card">
        <label>Title<input id="n_title" class="input" placeholder="Sticky title"/></label>
        <label>Text<textarea id="n_text" rows="4" class="input"></textarea></label>
        <div class="grid">
          <button id="n_add" class="accent">Add Sticky</button>
          <button id="n_clear" class="danger">Clear All</button>
        </div>
      </div>
      <div class="card">
        <div class="notes-canvas" id="n_canvas" aria-label="Notes canvas"></div>
      </div>
    </div>
  </section>`;

  const canvas = $('#n_canvas'); draw();
  function draw(){
    canvas.innerHTML='';
    for(const n of App.notes){
      const el=document.createElement('div'); el.className='sticky'; el.style.left=(n.x||10)+'px'; el.style.top=(n.y||10)+'px';
      el.setAttribute('data-id', n.id);
      el.innerHTML = `<header><b>${n.title||'Note'}</b><button class="danger n_del" aria-label="Delete note">✕</button></header>
      <textarea>${n.text||''}</textarea>`;
      canvas.appendChild(el);
      dragify(el);
      el.querySelector('textarea').addEventListener('input', async (e)=>{ n.text=e.target.value; await DB.put('notes', n); });
      el.querySelector('.n_del').addEventListener('click', async ()=>{ await DB.del('notes', n.id); App.notes=App.notes.filter(x=>x.id!==n.id); draw(); });
    }
  }
  function dragify(el){
    let ox=0, oy=0, startX=0, startY=0;
    el.addEventListener('mousedown', (e)=>{ if(e.target.tagName==='TEXTAREA'||e.target.tagName==='BUTTON') return;
      ox=e.clientX; oy=e.clientY; const r=el.getBoundingClientRect(); startX=r.left; startY=r.top; const move=(ev)=>{
        const dx=ev.clientX-ox, dy=ev.clientY-oy; el.style.left=(startX+dx - canvas.getBoundingClientRect().left)+'px'; el.style.top=(startY+dy - canvas.getBoundingClientRect().top)+'px';
      }; const up= async ()=>{ document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
        const n=App.notes.find(x=>x.id===el.dataset.id); const br=el.getBoundingClientRect(); const cr=canvas.getBoundingClientRect();
        n.x = br.left - cr.left; n.y = br.top - cr.top; await DB.put('notes', n);
      };
      document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
    });
  }

  $('#n_add').addEventListener('click', async ()=>{
    const n={ id:uid('nt'), title:$('#n_title').value.trim()||'Note', text:$('#n_text').value.trim()||'', x:10+Math.random()*60, y:10+Math.random()*60 };
    await DB.put('notes', n); App.notes.push(n); draw();
  });
  $('#n_clear').addEventListener('click', async ()=>{
    for(const n of App.notes) await DB.del('notes', n.id); App.notes=[]; draw();
  });
  logEvent('view_notes', {});
}

export function renderTimer(root){
  root.innerHTML = `
  <section class="section">
    <h2>Timer</h2>
    <div class="grid cols-3">
      <div class="card">
        <b>Pomodoro</b>
        <div class="timer"><span class="time" id="p_time">25:00</span></div>
        <div class="grid"><button id="p_start" class="accent">Start</button><button id="p_stop">Stop</button><button id="p_reset">Reset</button></div>
      </div>
      <div class="card">
        <b>Stopwatch</b>
        <div class="timer"><span class="time" id="s_time">00:00.0</span></div>
        <div class="grid"><button id="s_start" class="accent">Start</button><button id="s_stop">Stop</button><button id="s_reset">Reset</button></div>
      </div>
      <div class="card">
        <b>Study Streak</b>
        <p class="small">Counts completed Pomodoros today.</p>
        <div id="p_count" style="font-size:28px">0</div>
      </div>
    </div>
  </section>`;

  let pLeft=25*60, pInt=null, pCount=Number(localStorage.getItem('pomos')||0);
  const ptime=()=>$('#p_time').textContent = String(Math.floor(pLeft/60)).padStart(2,'0')+':'+String(pLeft%60).padStart(2,'0');
  const tick=()=>{ if(--pLeft<=0){ clearInterval(pInt); pInt=null; pCount++; localStorage.setItem('pomos', pCount); $('#p_count').textContent=pCount; alert('Pomodoro done!'); } ptime(); };
  $('#p_count').textContent=pCount; ptime();
  $('#p_start').addEventListener('click', ()=>{ if(pInt) return; pInt=setInterval(tick, 1000); });
  $('#p_stop').addEventListener('click', ()=>{ clearInterval(pInt); pInt=null; });
  $('#p_reset').addEventListener('click', ()=>{ pLeft=25*60; ptime(); });

  let sInt=null, sStart=0;
  const stime=()=>{ const t=Date.now()-sStart; const m=Math.floor(t/60000); const s=((t%60000)/1000).toFixed(1); $('#s_time').textContent = String(m).padStart(2,'0')+':'+String(s).padStart(4,'0'); };
  $('#s_start').addEventListener('click', ()=>{ if(sInt) return; sStart=Date.now(); sInt=setInterval(stime, 100); });
  $('#s_stop').addEventListener('click', ()=>{ clearInterval(sInt); sInt=null; });
  $('#s_reset').addEventListener('click', ()=>{ clearInterval(sInt); sInt=null; $('#s_time').textContent='00:00.0'; });
  logEvent('view_timer', {});
}

export function renderGoals(root){
  root.innerHTML = `
  <section class="section">
    <h2>Goals & Habits</h2>
    <div class="grid cols-3">
      <div class="card">
        <label>Goal<input id="g_title" class="input" placeholder="e.g., Read 30 minutes daily"/></label>
        <label>Type<select id="g_type"><option>habit</option><option>goal</option></select></label>
        <label>Target (for goal)<input id="g_target" class="input" type="number" placeholder="e.g., 100 (pages)"/></label>
        <div class="grid"><button id="g_add" class="accent">Add</button></div>
      </div>
      <div class="card" style="grid-column:span 2;">
        <table class="table"><thead><tr><th>Title</th><th>Type</th><th>Progress</th><th></th></tr></thead><tbody id="g_rows"></tbody></table>
      </div>
    </div>
  </section>`;

  const rows=$('#g_rows'); draw();
  function draw(){
    rows.innerHTML = App.goals.map(g=>`<tr>
      <td>${g.title}</td><td>${g.type}</td>
      <td>${g.type==='habit'? `<button data-id="${g.id}" class="tick">+1</button> <span>${g.count||0}</span>` : `${g.progress||0}/${g.target||0} <button data-id="${g.id}" class="inc">+1</button>`}</td>
      <td><button class="danger delG" data-id="${g.id}">Delete</button></td>
    </tr>`).join('');
    $$('.tick').forEach(b=>b.addEventListener('click', async ()=>{ const g=App.goals.find(x=>x.id===b.dataset.id); g.count=(g.count||0)+1; await DB.put('goals', g); draw(); }));
    $$('.inc').forEach(b=>b.addEventListener('click', async ()=>{ const g=App.goals.find(x=>x.id===b.dataset.id); g.progress=(g.progress||0)+1; await DB.put('goals', g); draw(); }));
    $$('.delG').forEach(b=>b.addEventListener('click', async ()=>{ await DB.del('goals', b.dataset.id); App.goals=App.goals.filter(x=>x.id!==b.dataset.id); draw(); }));
  }
  $('#g_add').addEventListener('click', async ()=>{
    const g={ id:uid('gl'), title:$('#g_title').value.trim(), type:$('#g_type').value, target: Number($('#g_target').value||0), progress:0, count:0 };
    if(!g.title) return alert('Title required'); await DB.put('goals', g); App.goals.push(g); draw();
  });
  logEvent('view_goals', {});
}

export function renderPlanner(root){
  const hours=[...Array(13).keys()].map(i=>i+8);
  root.innerHTML = `
  <section class="section">
    <h2>Weekly Planner</h2>
    <div class="planner">
      <div></div>${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="head">${d}</div>`).join('')}
      ${hours.map(h=>`<div class="head">${String(h).padStart(2,'0')}:00</div>` + '<div class="slot"></div>'.repeat(7)).join('')}
    </div>
    <div class="small">Tip: block time for assignments and habits.</div>
  </section>`;
  logEvent('view_planner', {});
}

export function renderResources(root){
  root.innerHTML = `
  <section class="section">
    <h2>Resources</h2>
    <div class="grid cols-4">
      ${[['Desmos','https://www.desmos.com/calculator'],['Wolfram Alpha','https://www.wolframalpha.com/'],['CK-12','https://www.ck12.org/student/'],
         ['Khan Academy','https://www.khanacademy.org/'],['Symbolab','https://www.symbolab.com/'],['Grammarly','https://www.grammarly.com/'],
         ['Quillbot','https://quillbot.com/'],['Purdue OWL','https://owl.purdue.edu/']].map(([n,u])=>`
        <div class="card"><b>${n}</b><div><a href="${u}" target="_blank" rel="noopener">Open</a></div></div>`).join('')}
    </div>
  </section>`;
  logEvent('view_resources', {});
}

export function renderSettings(root, applyTheme){
  root.innerHTML = `
  <section class="section">
    <h2>Settings</h2>
    <div class="grid cols-2">
      <div class="card">
        <label>Your Name<input id="s_name" class="input" value="${App.settings.name||''}"/></label>
        <label>School<input id="s_school" class="input" value="${App.settings.school||''}"/></label>
        <label>Theme<select id="s_theme">
          ${['pixel','lofi','clean','retro','pastel'].map(t=>`<option value="${t}" ${App.settings.theme===t?'selected':''}>${t}</option>`).join('')}
        </select></label>
        <button id="s_save" class="accent">Save</button>
      </div>
      <div class="card">
        <b>Data</b>
        <p class="small">Use Export/Import in the footer to back up.</p>
        <button id="notifyBtn">Enable Notifications</button>
        <p class="small">Local notifications when app is open.</p>
      </div>
    </div>
  </section>`;

  $('#s_save').addEventListener('click', async ()=>{
    const next={ id:'settings', name:$('#s_name').value.trim(), school:$('#s_school').value.trim(), theme:$('#s_theme').value };
    await DB.put('settings', next); App.settings=next; applyTheme(next.theme); alert('Saved.');
  });
  $('#notifyBtn').addEventListener('click', async ()=>{
    if(!('Notification' in window)) return alert('Not supported.'); const p=await Notification.requestPermission(); alert('Permission: '+p);
  });
  logEvent('view_settings', {});
}

// auth.js — client-only stubs for Auth UI; ready to connect to backend later
import { $, uid } from './utils.js';
import * as DB from './db.js';

export async function getUser(){
  const arr = await DB.getAll('users');
  return arr[0] || null;
}
export async function setUser(u){
  await DB.put('users', { id: 'me', ...u });
}
export function renderAuth(root){
  root.innerHTML = `
  <section class="section">
    <h2>Account</h2>
    <div class="grid cols-2">
      <div class="card">
        <b>Sign in / Create account</b>
        <label>Email<input id="au_email" class="input" type="email" placeholder="you@example.com"/></label>
        <label>Password<input id="au_pw" class="input" type="password" placeholder="••••••••"/></label>
        <div class="grid">
          <button id="au_login" class="accent">Sign In (local)</button>
          <button id="au_logout" class="danger">Sign Out</button>
        </div>
        <p class="small">This demo stores a local "session". For real auth (Google/Apple, email link, etc.) connect a backend.</p>
      </div>
      <div class="card" id="au_state"></div>
    </div>
  </section>`;

  updateState();

  $('#au_login').addEventListener('click', async ()=>{
    const u={ email: $('#au_email').value.trim(), plan:'free', name: (await DB.getAll('settings'))[0]?.name||'' };
    if(!u.email) return alert('Email required'); await setUser(u); updateState();
  });
  $('#au_logout').addEventListener('click', async ()=>{ await DB.del('users','me'); updateState(); });

  async function updateState(){
    const u = await getUser();
    $('#au_state').innerHTML = u? `<b>Signed in as</b><p>${u.email}</p><p>Plan: ${u.plan}</p>` : '<b>Not signed in</b>';
  }
}

// paywall.js — upgrade UI + stub checkout (replace with real payment link later)
import { $, download } from './utils.js';
import * as DB from './db.js';

export function renderUpgrade(root){
  root.innerHTML = `
  <section class="section">
    <h2>Upgrade</h2>
    <div class="grid cols-3">
      <div class="card">
        <b>Free</b>
        <ul class="small">
          <li>Classes, Assignments, Calendar</li>
          <li>Flashcards, Notes, Timer</li>
          <li>Goals, Planner</li>
        </ul>
        <button disabled>Current</button>
      </div>
      <div class="card">
        <b>Pro</b>
        <ul class="small">
          <li>All Free features</li>
          <li>Cloud backup & sync</li>
          <li>Cross-device login</li>
          <li>Push notifications</li>
        </ul>
        <button id="pro_btn" class="accent">Upgrade (mock)</button>
      </div>
      <div class="card">
        <b>Teacher/Org</b>
        <ul class="small">
          <li>Classroom sharing</li>
          <li>Bulk licenses</li>
          <li>Admin dashboard</li>
        </ul>
        <button id="org_btn" class="accent">Contact</button>
      </div>
    </div>
  </section>`;

  $('#pro_btn').addEventListener('click', async ()=>{
    alert('Mock checkout — connect Stripe or your gateway later.');
  });
  $('#org_btn').addEventListener('click', ()=>{
    const mailto = 'mailto:sales@classaid.app?subject=ClassAid%20Org%20Licenses&body=Tell%20us%20about%20your%20school.';
    window.location.href = mailto;
  });
}

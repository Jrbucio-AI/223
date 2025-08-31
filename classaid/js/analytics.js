// analytics.js — local event log (can be wired to server later)
import * as DB from './db.js';
export async function logEvent(type, payload={}){
  const ev = { id:'ev_'+Date.now()+'_'+Math.random().toString(36).slice(2,6), type, payload, ts: new Date().toISOString() };
  await DB.put('events', ev);
}

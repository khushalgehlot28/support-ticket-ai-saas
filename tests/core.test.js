'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {hashPassword,verifyPassword,SessionStore}=require('../src/auth');
const {Store}=require('../src/store');
test('auth hashing + tokens',()=>{
  const h=hashPassword('demo1234');assert.ok(!h.includes('demo1234'));
  assert.equal(verifyPassword('demo1234',h),true);assert.equal(verifyPassword('wrong-pass',h),false);
  assert.throws(()=>hashPassword('short'));
  const s=new SessionStore();const tok=s.create({id:'u1',tenantId:'acme',role:'admin',email:'a@b.demo'});
  assert.equal(s.get(tok).tenantId,'acme');s.revoke(tok);assert.equal(s.get(tok),null);});
test('tenant isolation',()=>{
  const store=new Store(null);
  assert.ok(store.listTickets('acme').every(t=>t.tenantId==='acme'));
  assert.equal(store.getTicket('acme','t4'),null); // globex ticket invisible to acme
  assert.throws(()=>store.transition('acme','t4','closed'),/not found/i);});
test('ticket workflow transitions + validation + analytics',()=>{
  const store=new Store(null);
  const t=store.createTicket('acme',{title:'Login error',description:'Cannot login, error shown'});
  assert.equal(t.status,'open');assert.equal(t.category,'account');
  assert.throws(()=>store.transition('acme',t.id,'resolved'),/Invalid transition/);
  store.transition('acme',t.id,'in_progress');store.transition('acme',t.id,'resolved');
  assert.ok(store.getTicket('acme',t.id).resolvedAt);
  assert.throws(()=>store.createTicket('acme',{title:'x',description:'y'}),/Title/);
  const a=store.analytics('acme');assert.ok(a.total>=4);assert.ok('byPriority' in a&&'bySentiment' in a);});

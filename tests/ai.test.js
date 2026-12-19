'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {analyzeSentiment,predictPriority,classifyCategory,classifyTicket}=require('../src/ai');
test('sentiment: positive / negative / neutral',()=>{
  assert.equal(analyzeSentiment('Thank you, great excellent help').label,'positive');
  assert.equal(analyzeSentiment('Terrible, broken and frustrating error').label,'negative');
  assert.equal(analyzeSentiment('Please update the record').label,'neutral');});
test('priority: outage is critical/high, polite request is low',()=>{
  assert.ok(['critical','high'].includes(predictPriority('Urgent production outage, all users down!').priority));
  assert.equal(predictPriority('Would like a new feature suggestion').priority,'low');});
test('category tagging',()=>{
  assert.equal(classifyCategory('invoice billing refund'),'billing');
  assert.equal(classifyCategory('cannot login, password locked'),'account');
  assert.equal(classifyCategory('app crash error bug'),'technical');});
test('classifyTicket combines signals',()=>{
  const r=classifyTicket('Payment failed','urgent billing payment failed, frustrated');
  assert.equal(r.category,'billing');assert.equal(r.sentiment,'negative');
  assert.ok(['high','critical'].includes(r.priority));});

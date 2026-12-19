'use strict';
const crypto=require('node:crypto');
function hashPassword(password){
  if(typeof password!=='string'||password.length<8) throw new Error('Password must be at least 8 characters');
  const salt=crypto.randomBytes(16).toString('hex');
  const hash=crypto.scryptSync(password,salt,64).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password,stored){
  if(!stored||!stored.includes(':')) return false;
  const [salt,hash]=stored.split(':');
  const candidate=crypto.scryptSync(String(password),salt,64);
  const expected=Buffer.from(hash,'hex');
  return candidate.length===expected.length && crypto.timingSafeEqual(candidate,expected);
}
class SessionStore{
  constructor(ttlMs=8*60*60*1000){this.sessions=new Map();this.ttlMs=ttlMs;}
  create(user){const token=crypto.randomBytes(32).toString('hex');
    this.sessions.set(token,{userId:user.id,tenantId:user.tenantId,role:user.role,email:user.email,expiresAt:Date.now()+this.ttlMs});return token;}
  get(token){const s=this.sessions.get(token);if(!s) return null;
    if(Date.now()>s.expiresAt){this.sessions.delete(token);return null;} return s;}
  revoke(token){this.sessions.delete(token);}
}
module.exports={hashPassword,verifyPassword,SessionStore};

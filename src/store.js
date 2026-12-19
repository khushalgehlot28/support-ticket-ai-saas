'use strict';
const fs=require('node:fs'); const path=require('node:path');
const {hashPassword}=require('./auth'); const {classifyTicket}=require('./ai');
const TRANSITIONS={open:['in_progress','closed'],in_progress:['resolved','open'],resolved:['closed','open'],closed:[]};
const ROLES=['admin','agent','customer'];
function seedData(){
  const now=Date.now();
  const mk=(id,tenantId,title,description,status,ageH,resolvedH)=>({id,tenantId,title,description,status,
    ...classifyTicket(title,description),createdAt:new Date(now-ageH*3600e3).toISOString(),
    resolvedAt:resolvedH?new Date(now-(ageH-resolvedH)*3600e3).toISOString():null});
  return {
    tenants:[{id:'acme',name:'Acme Demo Co'},{id:'globex',name:'Globex Demo Ltd'}],
    users:[
      {id:'u1',tenantId:'acme',email:'admin@acme.demo',role:'admin',passwordHash:hashPassword('demo1234')},
      {id:'u2',tenantId:'acme',email:'agent@acme.demo',role:'agent',passwordHash:hashPassword('demo1234')},
      {id:'u3',tenantId:'globex',email:'admin@globex.demo',role:'admin',passwordHash:hashPassword('demo1234')},
    ],
    tickets:[
      mk('t1','acme','Production outage - all users down','Urgent critical outage, cannot login, frustrated','in_progress',5),
      mk('t2','acme','Invoice refund question','Please refund duplicate billing charge on invoice','open',10),
      mk('t3','acme','Thank you, great help','Thanks, excellent and helpful, resolved perfectly','resolved',30,4),
      mk('t4','globex','Slow dashboard','Dashboard is slow and error appears','open',8),
    ]};
}
class Store{
  constructor(file=null){this.file=file;
    if(file&&fs.existsSync(file)){this.data=JSON.parse(fs.readFileSync(file,'utf8'));}
    else{this.data=seedData();this.save();}}
  save(){if(!this.file)return;fs.mkdirSync(path.dirname(this.file),{recursive:true});
    fs.writeFileSync(this.file,JSON.stringify(this.data,null,2));}
  findUser(email){return this.data.users.find(u=>u.email===String(email).toLowerCase());}
  listTickets(tenantId){return this.data.tickets.filter(t=>t.tenantId===tenantId);}
  getTicket(tenantId,id){return this.data.tickets.find(t=>t.id===id&&t.tenantId===tenantId)||null;}
  createTicket(tenantId,{title,description}){
    if(!title||String(title).trim().length<3) throw Object.assign(new Error('Title must be at least 3 characters'),{status:400});
    if(!description||String(description).trim().length<5) throw Object.assign(new Error('Description must be at least 5 characters'),{status:400});
    const ticket={id:'t'+Date.now().toString(36),tenantId,title:String(title).trim(),description:String(description).trim(),
      status:'open',...classifyTicket(title,description),createdAt:new Date().toISOString(),resolvedAt:null};
    this.data.tickets.unshift(ticket);this.save();return ticket;}
  transition(tenantId,id,next){
    const t=this.getTicket(tenantId,id);
    if(!t) throw Object.assign(new Error('Ticket not found'),{status:404});
    if(!TRANSITIONS[t.status].includes(next))
      throw Object.assign(new Error(`Invalid transition ${t.status} -> ${next}`),{status:409});
    t.status=next; if(next==='resolved')t.resolvedAt=new Date().toISOString();
    if(next==='open')t.resolvedAt=null; this.save();return t;}
  analytics(tenantId){
    const tickets=this.listTickets(tenantId);const countBy=k=>tickets.reduce((a,t)=>(a[t[k]]=(a[t[k]]||0)+1,a),{});
    const resolved=tickets.filter(t=>t.resolvedAt);
    const avgResolutionHours=resolved.length?+(resolved.reduce((s,t)=>s+(Date.parse(t.resolvedAt)-Date.parse(t.createdAt))/3600e3,0)/resolved.length).toFixed(2):null;
    return {total:tickets.length,byPriority:countBy('priority'),bySentiment:countBy('sentiment'),
      byStatus:countBy('status'),byCategory:countBy('category'),avgResolutionHours};}
}
module.exports={Store,seedData,TRANSITIONS,ROLES};

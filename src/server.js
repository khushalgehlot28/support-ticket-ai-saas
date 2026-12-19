'use strict';
const http=require('node:http');const fs=require('node:fs');const path=require('node:path');
const {Store}=require('./store');const {verifyPassword,SessionStore}=require('./auth');
const store=new Store(process.env.DATA_FILE||path.join(__dirname,'..','data.json'));
const sessions=new SessionStore();
function send(res,code,obj){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj));}
function body(req){return new Promise((resolve,reject)=>{let d='';req.on('data',c=>{d+=c;if(d.length>1e6)reject(new Error('Body too large'));});
  req.on('end',()=>{try{resolve(d?JSON.parse(d):{});}catch{reject(Object.assign(new Error('Invalid JSON'),{status:400}));}});});}
function auth(req){const h=req.headers.authorization||'';return sessions.get(h.replace('Bearer ',''));}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'||url.pathname==='/index.html'){
      res.writeHead(200,{'Content-Type':'text/html'});return res.end(fs.readFileSync(path.join(__dirname,'..','public','index.html')));}
    if(url.pathname==='/api/health')return send(res,200,{ok:true,service:'support-ticket-ai-saas'});
    if(url.pathname==='/api/login'&&req.method==='POST'){
      const {email,password}=await body(req);const user=store.findUser(email||'');
      if(!user||!verifyPassword(password||'',user.passwordHash))return send(res,401,{error:'Invalid demo credentials'});
      return send(res,200,{token:sessions.create(user),user:{email:user.email,role:user.role,tenantId:user.tenantId}});}
    const session=auth(req); if(!session)return send(res,401,{error:'Login required'});
    if(url.pathname==='/api/tickets'&&req.method==='GET')return send(res,200,{tickets:store.listTickets(session.tenantId)});
    if(url.pathname==='/api/tickets'&&req.method==='POST')return send(res,201,{ticket:store.createTicket(session.tenantId,await body(req))});
    const m=url.pathname.match(/^\/api\/tickets\/([\w-]+)\/status$/);
    if(m&&req.method==='PATCH'){if(session.role==='customer')return send(res,403,{error:'Customers cannot change status'});
      const {status}=await body(req);return send(res,200,{ticket:store.transition(session.tenantId,m[1],status)});}
    if(url.pathname==='/api/analytics'&&req.method==='GET')return send(res,200,store.analytics(session.tenantId));
    return send(res,404,{error:'Not found'});
  }catch(e){return send(res,e.status||500,{error:e.message});}
});
if(require.main===module){const port=process.env.PORT||3000;server.listen(port,()=>console.log(`Support Ticket AI SaaS at http://localhost:${port}`));}
module.exports={server,store,sessions};

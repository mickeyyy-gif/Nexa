import {auth} from './_auth.js';
export default async function handler(req,res){
 const {v,db,owner}=await auth(req);if(!owner)return res.status(404).end();
 const S=v.SUPABASE_SERVICE_ROLE_KEY;
 if(req.method==='POST'){const {action,user_id,days,forever}=req.body;
  if(!/^[0-9a-f-]{36}$/.test(user_id||''))return res.status(400).json({error:'Bad user.'});
  if(action==='give'&&!forever&&!(Number.isInteger(days)&&days>0&&days<=36500))return res.status(400).json({error:'Enter whole days, 1 to 36500.'});
  const until=action==='remove'?null:forever?'9999-12-31T00:00:00Z':new Date(Date.now()+days*864e5).toISOString();
  await db('rpc/set_pro',{u:user_id,until});return res.json({ok:true})}
 const users=(await(await fetch(v.SUPABASE_URL+'/auth/v1/admin/users?per_page=1000',{headers:{apikey:S,Authorization:'Bearer '+S}})).json()).users,plans=Object.fromEntries((await db('plans')).map(p=>[p.user_id,p])),pays=await db('payments?select=*&user_id=not.is.null&order=created_at.asc');
 const now=new Date(),day=now.toISOString().slice(0,10),sum=f=>pays.filter(f).reduce((o,p)=>(o[p.currency]=(o[p.currency]||0)+Number(p.amount),o),{}),first={};pays.forEach(p=>first[p.user_id]??=p.created_at.slice(0,10));
 const isOwner=u=>u.email?.toLowerCase()===v.OWNER_EMAIL?.toLowerCase(),live=u=>isOwner(u)||new Date(plans[u.id]?.premium_until||0)>now;
 res.json({stats:{total:users.length,premium:users.filter(live).length,free:users.filter(u=>!live(u)).length,all:sum(()=>1),month:sum(p=>p.created_at.slice(0,7)===day.slice(0,7)),today:sum(p=>p.created_at.slice(0,10)===day),newToday:Object.values(first).filter(d=>d===day).length,cancelled:users.filter(u=>plans[u.id]?.cancelled&&live(u)).map(u=>u.email)},
  users:users.map(u=>{const p=plans[u.id];return{id:u.id,name:u.user_metadata?.full_name||u.user_metadata?.name||'',email:u.email,plan:isOwner(u)?'owner_unlimited':live(u)?'premium':'free',joined:u.created_at,next:live(u)&&!isOwner(u)?p.premium_until:null}})});
}

export async function auth(req){
 const v=globalThis.Netlify?.env.toObject()||process.env,u=v.SUPABASE_URL,s=v.SUPABASE_SERVICE_ROLE_KEY,t=(req.headers.authorization||'').replace('Bearer ','');
 const a=await fetch(u+'/auth/v1/user',{headers:{apikey:v.SUPABASE_ANON_KEY,Authorization:'Bearer '+t}});if(!a.ok)return{v};
 const user=await a.json(),owner=!!v.OWNER_EMAIL&&user.email.toLowerCase()===v.OWNER_EMAIL.toLowerCase();
 if((owner||user.factors?.some(f=>f.status==='verified'))&&JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).aal!=='aal2')return{v};
 const db=async(p,b)=>{const r=await fetch(u+'/rest/v1/'+p,{method:b?'POST':'GET',headers:{apikey:s,Authorization:'Bearer '+s,'content-type':'application/json'},body:b&&JSON.stringify(b)});if(!r.ok)throw Error('Database error');return r.json()};
 const [p]=await db('plans?user_id=eq.'+user.id);
 return{v,user,db,owner,premium:owner||new Date(p?.premium_until||0)>new Date()};
}

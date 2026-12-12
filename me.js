export default async function handler(req,res){
 const {SUPABASE_URL:u,SUPABASE_ANON_KEY:k,SUPABASE_SERVICE_ROLE_KEY:s,OWNER_EMAIL:o}=(globalThis.Netlify?.env.toObject()||process.env);
 const t=(req.headers.authorization||'').replace('Bearer ','');
 const r=await fetch(u+'/auth/v1/user',{headers:{apikey:k,Authorization:'Bearer '+t}});
 if(!r.ok)return res.status(401).end();
 const user=await r.json(),owner=!!o&&user.email?.toLowerCase()===o.toLowerCase();
 if(req.method==='GET'){const [p]=await(await fetch(u+'/rest/v1/plans?user_id=eq.'+user.id,{headers:{apikey:s,Authorization:'Bearer '+s}})).json();return res.json({owner,plan:owner?'owner_unlimited':null,premium:owner||new Date(p?.premium_until||0)>new Date(),until:p?.premium_until,cancelled:p?.cancelled,provider:p?.provider})}
 if(req.method!=='DELETE')return res.status(405).end();
 const aal=JSON.parse(Buffer.from(t.split('.')[1],'base64url')).aal;
 if((owner||user.factors?.some(f=>f.status==='verified'))&&aal!=='aal2')return res.status(403).end();
 const d=await fetch(u+'/auth/v1/admin/users/'+user.id,{method:'DELETE',headers:{apikey:s,Authorization:'Bearer '+s}});
 res.status(d.ok?204:500).end();
}

import {createHash} from 'node:crypto';
export default async function handler(req,res){
 const v=(globalThis.Netlify?.env.toObject()||process.env),u=v.SUPABASE_URL,s=v.SUPABASE_SERVICE_ROLE_KEY,h={apikey:s,Authorization:'Bearer '+s,'content-type':'application/json'};
 const fail=(c,error)=>res.status(c).json({error});
 if(req.method!=='POST')return fail(405,'Use POST.');
 const db=async(p,b)=>{const r=await fetch(u+p,{method:b?'POST':'GET',headers:h,body:b&&JSON.stringify(b)});if(!r.ok)throw Error('Database error');return r.json()};
 const hash=createHash('sha256').update((req.headers.authorization||'').replace('Bearer ','')).digest('hex');
 const [k]=await db('/rest/v1/api_keys?hash=eq.'+hash);if(!k)return fail(401,'Invalid API key.');
 const [[p],user]=await Promise.all([db('/rest/v1/plans?user_id=eq.'+k.user_id),db('/auth/v1/admin/users/'+k.user_id)]);
 if(!(new Date(p?.premium_until||0)>new Date())&&user.email?.toLowerCase()!==v.OWNER_EMAIL?.toLowerCase())return fail(403,'Premium required.');
 const {model='core',messages}=req.body||{},id={spark:'claude-haiku-5-5',core:'claude-sonnet-5-5'}[model];
 if(!id||!Array.isArray(messages)||!messages.length||JSON.stringify(messages).length>100000)return fail(400,'Send model "spark" or "core" and a messages array.');
 if(!await db('/rest/v1/rpc/use_quota',{u:k.user_id,cost:1,lim:Number(v.PREMIUM_DAILY_LIMIT||200)}))return fail(429,'Daily limit reached.');
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+(model==='spark'?'gemini-3.5-flash-lite':'gemini-3.8-flash')+':generateContent',{method:'POST',headers:{'x-goog-api-key':v.GEMINI_API_KEY,'content-type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:'You are Nexa. If you don’t know, say so. Never invent links.'}]},contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:String(m.content)}]}))})});
 if(!r.ok)return fail(502,'Nexa could not answer.');
 res.json({text:((await r.json()).candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('')});
}

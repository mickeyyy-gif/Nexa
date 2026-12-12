export const env=()=>globalThis.Netlify?.env.toObject()||process.env;
export const hmac=async(algo,key,msg)=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(key),{name:'HMAC',hash:algo},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(msg)))].map(b=>b.toString(16).padStart(2,'0')).join('')};
export const sdb=v=>async(p,b)=>{const r=await fetch(v.SUPABASE_URL+'/rest/v1/'+p,{method:b?'POST':'GET',headers:{apikey:v.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+v.SUPABASE_SERVICE_ROLE_KEY,'content-type':'application/json'},body:b&&JSON.stringify(b)});if(!r.ok)throw Error('Database error');return r.json()};
export const stripe=async(v,path,form)=>{const r=await fetch('https://api.stripe.com/v1/'+path,{method:form?'POST':'GET',headers:{Authorization:'Bearer '+v.STRIPE_SECRET_KEY,'content-type':'application/x-www-form-urlencoded'},body:form&&new URLSearchParams(form)});if(!r.ok)throw Error(await r.text());return r.json()};
const act=(db,a)=>db('rpc/activate',a);
export const fromSub=(db,s,ref,amt,cur)=>act(db,{u:s.metadata.user_id,ref,prov:'stripe',amt,cur,d:null,until:new Date(((s.current_period_end??s.items.data[0].current_period_end)+86400)*1e3).toISOString(),sub:s.id,p_cancel:!!s.cancel_at_period_end});
export const psGrant=async(db,v,d)=>{const days=Number(d.metadata?.days),u=d.metadata?.user_id,need=Number(days>31?v.PAYSTACK_YEARLY:v.PAYSTACK_MONTHLY);
 if(d.status!=='success'||!u||!days||!(d.amount>=need)||d.currency!==(v.PAYSTACK_CURRENCY||'NGN'))return false;
 return act(db,{u,ref:d.reference,prov:'paystack',amt:d.amount,cur:d.currency,d:days,until:null,sub:null,p_cancel:false})};

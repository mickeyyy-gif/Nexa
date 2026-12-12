export default async function handler(req,res){
 const v=globalThis.Netlify?.env.toObject()||process.env,s=v.SUPABASE_SERVICE_ROLE_KEY;
 if(req.method!=='POST'||!v.SELAR_WEBHOOK_SECRET||req.headers['x-nexa-secret']!==v.SELAR_WEBHOOK_SECRET)return res.status(401).end();
 const {email,amount,currency,reference}=req.body,days={19000:31,55000:92,105000:183,195000:366}[Number(String(amount).replace(/,/g,''))];
 if(!email||!reference||!days||currency!=='NGN')return res.status(400).json({error:'Unrecognised payment. Grant it manually.'});
 const r=await fetch(v.SUPABASE_URL+'/rest/v1/rpc/grant_premium',{method:'POST',headers:{apikey:s,Authorization:'Bearer '+s,'content-type':'application/json'},body:JSON.stringify({mail:email,days,ref:String(reference)})});
 const ok=r.ok&&await r.json();res.status(ok?200:422).json({granted:ok});
}

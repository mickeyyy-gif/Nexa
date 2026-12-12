import {env,hmac,sdb,stripe,fromSub,psGrant} from './_pay.js';
export default async function handler(req,res){
 const v=env(),db=sdb(v),h=req.headers;
 try{
  if(req.path.endsWith('/paystack')){if(!v.PAYSTACK_SECRET_KEY||await hmac('SHA-512',v.PAYSTACK_SECRET_KEY,req.raw)!==h['x-paystack-signature'])return res.status(401).end();
   if(req.body.event==='charge.success')await psGrant(db,v,req.body.data);return res.status(200).end()}
  const g=Object.fromEntries((h['stripe-signature']||'').split(',').map(p=>p.split('=')));
  if(!v.STRIPE_WEBHOOK_SECRET||Math.abs(Date.now()/1e3-g.t)>300||await hmac('SHA-256',v.STRIPE_WEBHOOK_SECRET,g.t+'.'+req.raw)!==g.v1)return res.status(401).end();
  const o=req.body.data.object,t=req.body.type;
  if(t==='invoice.paid'){const id=o.subscription??o.parent?.subscription_details?.subscription;if(id)await fromSub(db,await stripe(v,'subscriptions/'+id),o.id,o.amount_paid,o.currency)}
  if(t.startsWith('customer.subscription.')&&o.metadata?.user_id)await fromSub(db,o,null,null,null);
  res.status(200).end();
 }catch(e){console.error(e);res.status(500).end()}
}

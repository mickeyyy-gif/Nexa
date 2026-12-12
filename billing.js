import {auth} from './_auth.js';import {stripe,fromSub,psGrant,sdb} from './_pay.js';
export default async function handler(req,res){
 const {v,user,db,owner}=await auth(req),fail=(c,e)=>res.status(c).json({error:e});
 if(!user)return fail(401,'Log in again.');if(owner)return fail(400,'Owner accounts never pay.');
 const {action,provider,plan}=req.body,days={monthly:31,yearly:366}[plan],ps=h=>fetch('https://api.paystack.co/'+h.p,{method:h.m||'GET',headers:{Authorization:'Bearer '+v.PAYSTACK_SECRET_KEY,'content-type':'application/json'},body:h.b&&JSON.stringify(h.b)}).then(r=>r.json());
 try{
  if(action==='checkout'&&days){
   if(provider==='paystack'){const ref=crypto.randomUUID(),d=await ps({p:'transaction/initialize',m:'POST',b:{email:user.email,amount:Number(plan==='yearly'?v.PAYSTACK_YEARLY:v.PAYSTACK_MONTHLY),currency:v.PAYSTACK_CURRENCY||'NGN',reference:ref,callback_url:v.SITE_URL+'/#/billing',metadata:{user_id:user.id,days}}});
    if(!d.status)return fail(502,'Paystack could not start the payment.');await db('checkouts',{ref,user_id:user.id,provider,plan});return res.json({url:d.data.authorization_url})}
   if(provider==='stripe'){const s=await stripe(v,'checkout/sessions',{mode:'subscription','line_items[0][price]':plan==='yearly'?v.STRIPE_PRICE_YEARLY:v.STRIPE_PRICE_MONTHLY,'line_items[0][quantity]':'1',success_url:v.SITE_URL+'/#/billing',cancel_url:v.SITE_URL+'/#/pricing',client_reference_id:user.id,customer_email:user.email,'subscription_data[metadata][user_id]':user.id});
    await db('checkouts',{ref:s.id,user_id:user.id,provider,plan});return res.json({url:s.url})}}
  if(action==='verify'){let ok=false;
   for(const [c] of await Promise.all(['paystack','stripe'].map(p=>db(`checkouts?user_id=eq.${user.id}&provider=eq.${p}&order=created_at.desc&limit=1`)))){if(!c)continue;
    if(c.provider==='paystack'){const d=await ps({p:'transaction/verify/'+c.ref});ok=d.status&&await psGrant(db,v,d.data)||ok}
    else{const s=await stripe(v,'checkout/sessions/'+c.ref);if(s.payment_status==='paid'&&s.subscription){const sub=await stripe(v,'subscriptions/'+s.subscription);ok=await fromSub(db,sub,sub.latest_invoice,s.amount_total,s.currency)||ok}}}
   return res.json({granted:ok,message:ok?'Premium is now active.':'No new payment found yet. If you paid, wait a minute and try again.'})}
  if(action==='cancel'){const [p]=await db('plans?user_id=eq.'+user.id);if(!p?.stripe_sub)return fail(400,'Nothing to cancel. Paid time simply ends on its date.');await fromSub(db,await stripe(v,'subscriptions/'+p.stripe_sub,{cancel_at_period_end:'true'}),null,null,null);return res.json({ok:true})}
 }catch(e){console.error(e);return fail(502,'Payment service error. Try again.')}
 fail(400,'Bad request.');
}

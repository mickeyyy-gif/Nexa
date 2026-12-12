export const config={maxDuration:300};
const M={spark:'claude-haiku-5-5',core:'claude-sonnet-5-5',max:'claude-opus-5-5',ultra:'claude-fable-5-2'},E={low:'low',medium:'medium',high:'high',extra:'xhigh',max:'max'};
export default async function handler(req,res){
 const v=(globalThis.Netlify?.env.toObject()||process.env),u=v.SUPABASE_URL,s=v.SUPABASE_SERVICE_ROLE_KEY,t=(req.headers.authorization||'').replace('Bearer ','');
 const fail=(c,error)=>res.status(c).json({error});
 const a=await fetch(u+'/auth/v1/user',{headers:{apikey:v.SUPABASE_ANON_KEY,Authorization:'Bearer '+t}});
 if(!a.ok)return fail(401,'Log in again.');
 const user=await a.json(),owner=!!v.OWNER_EMAIL&&user.email.toLowerCase()===v.OWNER_EMAIL.toLowerCase();
 const aal=JSON.parse(Buffer.from(t.split('.')[1],'base64url')).aal;
 if((owner||user.factors?.some(f=>f.status==='verified'))&&aal!=='aal2')return fail(403,'Complete two-step verification.');
 const db=async(path,body)=>{const r=await fetch(u+'/rest/v1/'+path,{method:body?'POST':'GET',headers:{apikey:s,Authorization:'Bearer '+s,'content-type':'application/json'},body:body&&JSON.stringify(body)});if(!r.ok)throw Error('Database error');return r.json()};
 const [p]=await db('plans?user_id=eq.'+user.id),premium=owner||new Date(p?.premium_until||0)>new Date();
 const lim=Number(premium?v.PREMIUM_DAILY_LIMIT||200:v.FREE_DAILY_LIMIT||20);
 if(req.method==='GET'){const [d]=await db(`usage?user_id=eq.${user.id}&day=eq.${new Date().toISOString().slice(0,10)}`);return res.json({premium,left:Math.max(0,lim-(d?.n||0))})}
 let {model='auto',effort='medium',messages=[],persona='',lang='en'}=req.body;
 messages=messages.slice(-39).filter(m=>['user','assistant'].includes(m.role)&&m.content).map(m=>({role:m.role,content:String(m.content)}));
 while(messages[0]?.role==='assistant')messages.shift();
 const last=messages.at(-1)?.content||'';
 if(!last||JSON.stringify(messages).length>200000)return fail(400,'This message or chat is too long, or empty.');
 const files=(req.body.files||[]).slice(0,5);
 if(model==='auto')model=files.length?'core':/```|debug|research|architecture|business plan|novel|step.by.step/i.test(last)||last.length>600?(premium?'max':'core'):last.length<120?'spark':'core';
 if(!M[model]||!E[effort])return fail(400,'Unknown model or effort.');
 if(!premium&&(model==='max'||model==='ultra'||effort==='max'))return fail(403,'That needs Premium.');
 const cost=effort==='max'?5:1,quota=n=>db('rpc/use_quota',{u:user.id,cost:n,lim});
 if(!await quota(cost))return fail(429,'Daily limit reached. It resets at 00:00 UTC.');
 const [pr]=await db('profiles?id=eq.'+user.id);
 let system=`You are Nexa, an AI with the motto Think further: calm, sharp, plain-spoken, practical. Never claim to be human or deny being built on third-party AI models. Write complete code with no placeholders. For websites, give one HTML file with CSS and JS inline. Use Pidgin if asked. Be direct and natural. If you don't know something, say "I don't know". For research or current facts, search the web. Never write a link that did not come from a search result or the user. `+(model==='spark'?'Keep answers short.':model==='core'?'':'Answer in depth, step by step.');
 const PS={serious:'Be serious and concise.',funny:'Be witty and playful, but keep facts right.',genz:'Talk like a Gen Z friend: casual, current slang, still accurate.',professional:'Be formal and professional.',teacher:'Teach step by step and check understanding.',companion:'Be warm and supportive like a friend. Never claim to be human, and encourage real-world connections.'},LG={pidgin:'Nigerian Pidgin',yoruba:'Yoruba',hausa:'Hausa',igbo:'Igbo',french:'French',spanish:'Spanish'};
 if(premium&&PS[persona])system+='\n'+PS[persona];if(LG[lang])system+='\nReply in '+LG[lang]+'.';
 if(pr?.memory&&!pr.memory_blocked)system+='\nWhat the user asked you to remember:\n'+pr.memory.slice(0,4000);
 if(files.length)messages.at(-1).content=[...files.map(f=>({type:f.type==='application/pdf'?'document':'image',source:{type:'base64',media_type:f.type,data:f.data}})),{type:'text',text:last}];
 const stop=new AbortController();res.on('close',()=>stop.abort());
 try{
  const gm=premium&&model!=='spark'?v.GEMINI_PRO_MODEL||'gemini-3.8-flash':v.GEMINI_FREE_MODEL||'gemini-3.5-flash-lite';
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+gm+':streamGenerateContent?alt=sse',{method:'POST',signal:stop.signal,headers:{'x-goog-api-key':v.GEMINI_API_KEY,'content-type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},tools:[{google_search:{}}],generationConfig:{thinkingConfig:{thinkingLevel:effort==='low'?'low':effort==='medium'?'medium':'high'}},contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:typeof m.content==='string'?[{text:m.content}]:m.content.map(c=>c.text?{text:c.text}:{inlineData:{mimeType:c.source.media_type,data:c.source.data}})}))})});
  if(!r.ok){console.error(await r.text());await quota(-cost);return fail(502,'Nexa could not answer. Try again.')}
  res.setHeader('content-type','text/plain; charset=utf-8');res.setHeader('cache-control','no-cache, no-transform');
  let buf='';const src=new Map(),dec=new TextDecoder();
  for await(const chunk of r.body){buf+=dec.decode(chunk,{stream:true});const lines=buf.split('\n');buf=lines.pop();
   for(const l of lines){if(!l.startsWith('data:'))continue;const c=JSON.parse(l.slice(5)).candidates?.[0];
    for(const p of c?.content?.parts||[])if(p.text&&!p.thought)res.write(p.text);
    for(const g of c?.groundingMetadata?.groundingChunks||[])if(g.web)src.set(g.web.uri,g.web.title||'Source')}}
  if(src.size)res.write('\n\n**Sources**\n'+[...src].map(([url,n])=>`- [${n.replace(/[\[\]]/g,'')}](<${url}>)`).join('\n'));
  res.end();
 }catch(e){if(!stop.signal.aborted){console.error(e);res.headersSent?res.end():fail(502,'Connection failed. Try again.')}}
}

import {auth} from './_auth.js';
const b64=async blob=>`data:${blob.type};base64,`+Buffer.from(await blob.arrayBuffer()).toString('base64');
export default async function handler(req,res){
 const {v,user,db,premium}=await auth(req),fail=(c,error)=>res.status(c).json({error});
 if(!user)return fail(401,'Log in again.');
 const {kind,prompt,image}=req.body;if(!prompt||prompt.length>1000)return fail(400,'Enter a prompt under 1000 characters.');
 if(kind==='youtube'){const r=await fetch('https://www.googleapis.com/youtube/v3/search?'+new URLSearchParams({part:'snippet',type:'video',maxResults:8,safeSearch:'strict',q:prompt,key:v.YOUTUBE_API_KEY}));if(!r.ok){console.error(await r.text());return fail(502,'YouTube search failed.')}return res.json({items:(await r.json()).items.map(i=>({id:i.id.videoId,title:i.snippet.title}))})}
 if(!['image','video','music'].includes(kind))return fail(400,'Unknown request.');
 if(kind==='image'&&image&&!premium)return fail(403,'Image editing is Pro.');
 if(kind!=='image'&&!premium)return fail(403,'Premium Only');
 const quota=n=>db('rpc/use_image',{u:user.id,delta:n,lim:3}),counted=kind==='image'&&!premium;
 if(counted&&!await quota(1))return fail(429,'You’ve used your 3 images today.');
 res.setHeader('content-type','text/plain');res.setHeader('cache-control','no-store');
 try{
  if(kind==='music'){const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/lyria-3-clip-preview:generateContent',{method:'POST',headers:{'x-goog-api-key':v.GEMINI_API_KEY,'content-type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});if(!r.ok)throw Error(await r.text());const a=(await r.json()).candidates[0].content.parts.find(p=>p.inlineData).inlineData;res.write(`data:${a.mimeType};base64,${a.data}`)}
  else{const {InferenceClient}=await import('https://esm.sh/@huggingface/inference@4.8.0'),hf=new InferenceClient(v.HF_TOKEN);
   const out=kind==='video'?await hf.textToVideo({provider:'auto',model:'Wan-AI/Wan2.1-T2V-14B',inputs:prompt}):image?await hf.imageToImage({provider:'auto',model:'black-forest-labs/FLUX.1-Kontext-dev',inputs:await (await fetch(image)).blob(),parameters:{prompt}}):await hf.textToImage({provider:'auto',model:'black-forest-labs/FLUX.1-schnell',inputs:prompt},{outputType:'blob'});
   res.write(await b64(out))}
 }catch(e){console.error(e);if(counted)await quota(-1);res.write('ERR:Generation failed. The provider may be out of credit or unavailable.')}
 res.end();
}

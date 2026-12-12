import {Buffer} from 'node:buffer';
import chat from '../../api/chat.js';import me from '../../api/me.js';import v1 from '../../api/v1.js';import media from '../../api/media.js';import selar from '../../api/selar.js';import webhook from '../../api/webhook.js';import billing from '../../api/billing.js';import ownerApi from '../../api/owner.js';import cfg from '../../api/config.js';
globalThis.Buffer=Buffer;
export const config={path:'/api/*'};
export default async request=>{
 const P=new URL(request.url).pathname,run=P.startsWith('/api/webhook/')?webhook:{'/api/chat':chat,'/api/me':me,'/api/config':cfg,'/api/v1':v1,'/api/media':media,'/api/selar':selar,'/api/billing':billing,'/api/owner':ownerApi}[P];
 if(!run)return new Response(null,{status:404});
 const raw=request.method==='POST'?await request.text():'',body=raw?JSON.parse(raw):{};
 return new Promise(resolve=>{
  const ts=new TransformStream(),w=ts.writable.getWriter(),headers=new Headers();let status=200,onClose;
  const send=b=>{if(!res.headersSent){res.headersSent=true;resolve(new Response(b,{status,headers}))}};
  const res={headersSent:false,status(c){status=c;return res},json(o){headers.set('content-type','application/json');send(JSON.stringify(o))},
   setHeader(k,v){headers.set(k,v);if(k==='cache-control')send(ts.readable)},write(t){w.write(new TextEncoder().encode(t)).catch(()=>onClose?.())},
   end(){res.headersSent?w.close().catch(()=>{}):send(null)},on(_,f){onClose=f;w.closed.catch(f)}};
  run({method:request.method,path:P,raw,headers:Object.fromEntries(request.headers),body},res).catch?.(e=>{console.error(e);res.headersSent?res.end():res.status(500).json({error:'Server error'})});
 });
};

const $=s=>document.querySelector(s),app=$('#app');let db,user,me={};
const store=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
const theme=t=>{document.documentElement.dataset.theme=t;store('theme',t)};
theme(store('theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
const go=h=>location.hash===h?render():location.hash=h;
const toggle='<button class="alt" data-act="theme">Light / dark</button>';
const head=()=>`<header><a href="#/"><b><img src="/logo.svg" width="22" alt=""> Nexa</b></a><nav><a href="#/pricing">Pricing</a>${user?'<a href="#/chat">Open Nexa</a>':'<a href="#/login">Log in</a><a class="btn" href="#/signup">Sign up</a>'}${toggle}</nav></header>`;
const foot='<footer><b>Nexa</b><a href="#/features">Features</a><a href="#/pricing">Pricing</a><a href="#/faq">FAQ</a><span>© 2026 Nexa</span></footer>';
const plans=()=>`<section id="pricing"><h2>Pricing</h2><div class="cols">${[['Free','$0','Try Nexa with limited messages each day.','free'],['Premium','$12.99 / month','Everything in Pro, billed monthly.','monthly'],['Premium Yearly','$129.99 / year','Everything in Pro, billed yearly.','yearly']].map(p=>`<div><h3>${p[0]}</h3><p class="price">${p[1]}</p><p>${p[2]}</p><br>${me.owner?'<p>Owner: unlimited</p>':me.premium?'<p>You have Pro</p>':`<a class="btn" href="#/${p[3]=='free'?(user?'chat':'signup'):user?'checkout/'+p[3]:'signup'}">${p[3]=='free'?'Start free':'Go Premium'}</a>`}</div>`).join('')}</div></section>`;
const home=()=>head()+`<section><h1>Think further.</h1><p>Nexa is an AI workspace for working through questions, plans and ideas, with you in control of what it remembers.</p><br><div class="row"><a class="btn" href="#/signup">Create free account</a><a class="btn alt" href="#/pricing">See pricing</a></div><img class="shot" src="/app.png" alt="The Nexa workspace with its sidebar"></section><section id="features"><h2>What you get</h2><div class="cols"><div><h3>A quiet workspace</h3><p>One sidebar, one place to think, in light or dark.</p></div><div><h3>Memory you control</h3><p>Block memory with a single switch.</p></div><div><h3>Your data stays yours</h3><p>Download it or delete it whenever you like.</p></div></div></section>${plans()}${whyPro()}<section id="faq"><h2>Questions</h2>${[['Can I chat with Nexa today?','Yes. Create a free account and start chatting.'],['Can I pay for Premium now?','Yes, through Selar.'],['How do I delete my data?','Open Privacy in your workspace and choose delete.']].map(q=>`<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</section>`+foot;
const field=(n,t,l)=>`<label>${l}<input name="${n}" type="${t}" required ${t=='password'?'minlength="8"':''}></label>`;
const email=field('email','email','Email'),pass=field('password','password','Password');
const forms={signup:['Create your account',email+pass,'Create account','<button type="button" class="alt" data-act="oauth" data-p="google">Continue with Google</button><button type="button" class="alt" data-act="oauth" data-p="github">Continue with GitHub</button><a href="#/login">I already have an account</a>'],login:['Log in',email+pass,'Log in','<button type="button" class="alt" data-act="oauth" data-p="google">Continue with Google</button><button type="button" class="alt" data-act="oauth" data-p="github">Continue with GitHub</button><a href="#/forgot">Forgot password?</a><button type="button" class="alt" data-act="resend">Resend verification email</button>'],forgot:['Reset your password',email,'Send reset link','<a href="#/login">Back to log in</a>'],reset:['Choose a new password',pass,'Save password','']};
const shell=(r,body)=>`<div class="shell"><aside><b>Nexa</b>${[['chat','Chat'],['studio/image','Image'],['studio/video','Video'],['studio/music','Music'],['studio/youtube','YouTube'],['studio/email','Email'],['studio/life','Life'],['billing','Subscription'],['privacy','Privacy'],['api','API keys']].map(x=>`<a href="#/${x[0]}" ${r==x[0]?'aria-current="page"':''}>${x[1]}</a>`).join('')}${me.premium?'<b>Pro</b>':''}${me.owner&&!me.need2fa?'<a href="#/owner">Owner</a>':''}${toggle}<button data-act="logout">Log out</button></aside><main>${body}<p id="msg" role="status"></p></main></div>`;
const say=t=>{const m=$('#msg');if(m)m.textContent=t};
async function load(){user=(await db.auth.getSession()).data.session?.user||null;me={};if(!user)return;
 const {data}=await db.auth.getSession(),r=await fetch('/api/me',{headers:{Authorization:'Bearer '+data.session.access_token}});if(!r.ok)throw Error('Could not check your account. Reload to try again.');me=await r.json();
 const a=(await db.auth.mfa.getAuthenticatorAssuranceLevel()).data;me.need2fa=a.currentLevel!='aal2'&&(me.owner||a.nextLevel=='aal2')}
async function twofa(){const all=(await db.auth.mfa.listFactors()).data.all;let f=all.find(x=>x.status=='verified'),qr='';
 if(!f){for(const x of all)await db.auth.mfa.unenroll({factorId:x.id});const {data,error}=await db.auth.mfa.enroll({factorType:'totp'});if(error)return say(error.message);f=data;qr=`<p>Scan with your authenticator app.</p><img width="200" alt="2FA QR code" src="${data.totp.qr_code}">`}
 app.innerHTML=`<section><h2>Two-step verification</h2><form data-form="2fa" data-id="${f.id}">${qr}${field('code','text','6-digit code')}<button>Verify</button><button type="button" class="alt" data-act="logout">Log out</button><p id="msg" role="status"></p></form></section>`}
async function render(){const r=location.hash.slice(2);
 if(user&&me.need2fa)return twofa();
 if(r.startsWith('share/'))return shareView(r.slice(6));
 if(forms[r]){const f=forms[r];app.innerHTML=head()+`<section><h2>${f[0]}</h2><form data-form="${r}">${f[1]}<button>${f[2]}</button>${f[3]}<p id="msg" role="status"></p></form></section>`;return}
 if(r=='chat'&&user)return chatView();
 if(r.startsWith('checkout/')&&user&&!me.owner)return checkout(r.slice(9));
 if(r=='owner'&&user&&me.owner)return ownerPage();
 if(r=='studio/email'&&user)return emailPage();
 if(r=='studio/life'&&user)return lifePage();
 if(r.startsWith('studio/')&&user)return studio(r.slice(7));
 if(r=='api'&&user)return apiPage();
 if(['chat','billing','privacy','api'].includes(r)){if(!user)return go('#/login');
  let body='<h2>Chat</h2><p>No conversations yet. Chat is not open yet.</p>';
  if(r=='billing')body=billingHtml();
  if(r=='privacy'){const {data}=await db.from('profiles').select('memory_blocked').maybeSingle();body=`<h2>Privacy</h2><div class="panel"><label class="row"><span><input type="checkbox" data-act="memory" ${data?.memory_blocked?'checked':''}> Block memory</span></label><button class="alt" data-act="download">Download my data</button><button data-act="delete">Delete my account and data</button></div>`}
  app.innerHTML=shell(r,body);if(r=='billing')referral();return}
 app.innerHTML=r=='pricing'?head()+plans()+foot:home();document.getElementById(r)?.scrollIntoView()}
addEventListener('submit',async e=>{e.preventDefault();const f=e.target,k=f.dataset.form,v=Object.fromEntries(new FormData(f)),b=f.querySelector('button');b.disabled=true;say('Working…');
 const o={emailRedirectTo:location.origin};
 const {error}=await(k=='signup'?db.auth.signUp({...v,options:{...o,data:{ref:store('ref')}}}):k=='login'?db.auth.signInWithPassword(v):k=='forgot'?db.auth.resetPasswordForEmail(v.email,{redirectTo:location.origin+'/?reset=1'}):k=='reset'?db.auth.updateUser({password:v.password}):db.auth.mfa.challengeAndVerify({factorId:f.dataset.id,code:v.code}));
 b.disabled=false;if(error)return say(error.message);
 if(k=='signup')return say('Check your email and open the verification link.');
 if(k=='forgot')return say('If that email has an account, a reset link is on its way.');
 await load();go('#/chat')});
addEventListener('click',async e=>{const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
 if(a=='theme')return theme(document.documentElement.dataset.theme=='dark'?'light':'dark');
 if(a=='logout'){await db.auth.signOut();user=null;me={};return go('#/')}
 if(a=='resend'){const m=$('[name=email]').value;if(!m)return say('Enter your email first.');const {error}=await db.auth.resend({type:'signup',email:m,options:{emailRedirectTo:location.origin}});return say(error?error.message:'Verification email sent.')}
 if(a=='memory'){const {error}=await db.from('profiles').upsert({id:user.id,memory_blocked:el.checked});if(error)el.checked=!el.checked;return say(error?error.message:'Saved.')}
 if(a=='download'){const {data,error}=await db.from('profiles').select('*');if(error)return say(error.message);const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify({email:user.email,created:user.created_at,profile:data,chats:(await db.from('chats').select('*')).data},null,2)],{type:'application/json'}));l.download='nexa-data.json';l.click();return say('Downloaded.')}
 if(a=='delete'&&confirm('Permanently delete your account and data?')){const t=(await db.auth.getSession()).data.session.access_token,r=await fetch('/api/me',{method:'DELETE',headers:{Authorization:'Bearer '+t}});if(!r.ok)return say('Delete failed. Nothing was removed.');await db.auth.signOut({scope:'local'});user=null;go('#/')}});
(async()=>{try{const c=await(await fetch('/api/config')).json();db=supabase.createClient(c.url,c.key,{auth:{flowType:'pkce'}});const reset=location.search.includes('reset=1');await load();if(location.search)history.replaceState(null,'',location.pathname+(reset&&user?'#/reset':location.hash));addEventListener('hashchange',render);render()}catch(e){app.innerHTML='<section><h2>Nexa couldn’t start</h2><p>Check your connection and reload.</p></section>';console.error(e)}})();

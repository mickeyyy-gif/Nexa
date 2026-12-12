async function studio(k){await getPlan();const name={image:'Image',video:'Video',music:'Music',youtube:'YouTube'}[k],locked=(k=='video'||k=='music')&&!plan.premium;
 app.innerHTML=shell('studio/'+k,`<h2>${name}</h2>`+(locked?'<p>Premium Only</p><a class="btn" href="#/pricing">Upgrade</a>':`<form data-studio="${k}"><label>${k=='youtube'?'Search videos':'Describe it'}<input name="q" required></label>${k=='image'?'<label>Image to edit (optional)<input type="file" name="img" accept="image/png,image/jpeg,image/webp"></label>':''}<button>${k=='youtube'?'Search':'Create'}</button></form><div id="out"></div>`))}
addEventListener('submit',async e=>{const k=e.target.dataset.studio;if(!k)return;e.preventDefault();const f=e.target,b=f.querySelector('button'),out=document.querySelector('#out'),img=f.img?.files[0];
 if(img&&img.size>3e6)return say('Image must be under 3 MB.');b.disabled=true;say('Working. Video can take a few minutes.');
 try{const image=img&&await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(img)});
  const r=await fetch('/api/media',{method:'POST',headers:await auth(),body:JSON.stringify({kind:k,prompt:f.q.value,image})});
  if(!r.ok)throw Error((await r.json()).error);
  if(k=='youtube')out.innerHTML=(await r.json()).items.map(i=>`<p>${i.title}</p><iframe width="100%" style="max-width:560px;aspect-ratio:16/9;border:0" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(i.id)}"></iframe>`).join('')||'No videos found.';
  else{const d=await r.text();if(!d.startsWith('data:'))throw Error(d.slice(4)||'Generation failed.');const tag={image:'img',video:'video',music:'audio'}[k];out.innerHTML=`<${tag} controls style="max-width:100%" src="${d}"></${tag}><p><a download="nexa-${k}" href="${d}">Download</a></p>`}
  say('')}catch(x){say(x.message)}b.disabled=false});

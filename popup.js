const i=document.querySelector('input');i.value=localStorage.site||'';
document.querySelector('button').onclick=async()=>{try{
 const site=new URL(i.value).origin;localStorage.site=site;
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>document.title+'\n'+location.href+'\n\n'+document.body.innerText.slice(0,30000)});
 const n=await chrome.tabs.create({url:site+'/#/chat',active:false});
 await new Promise(ok=>chrome.tabs.onUpdated.addListener(function l(id,c){if(id===n.id&&c.status==='complete'){chrome.tabs.onUpdated.removeListener(l);ok()}}));
 await chrome.scripting.executeScript({target:{tabId:n.id},args:[result],func:text=>{let k=0;const t=setInterval(()=>{const box=document.querySelector('#in');if(box&&!box.disabled){clearInterval(t);box.value='Summarize this page:\n\n'+text;document.querySelector('[data-c=send]').click()}else if(++k>60)clearInterval(t)},250)}});
 chrome.tabs.update(n.id,{active:true});
}catch(e){document.querySelector('p').textContent=e.message}};

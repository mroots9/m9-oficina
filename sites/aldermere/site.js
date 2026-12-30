
{const d=document.getElementById('demo'),t=document.getElementById('demo-t'),p=document.getElementById('demo-p');
const show=(a,b)=>{t.textContent=a;p.textContent=b;d.showModal?d.showModal():d.setAttribute('open','')};window.demo=show;
document.addEventListener('click',e=>{const c=e.target.closest('[data-call]');if(c)show('This button would call you','On your website it dials your number from any phone. This is a concept, so there is no one on the line.')});
document.getElementById('demo-x').addEventListener('click',()=>d.close?d.close():d.removeAttribute('open'));
d.addEventListener('click',e=>{if(e.target===d)d.close()});
const m=document.getElementById('menu'),n=document.getElementById('nav');
if(m)m.addEventListener('click',()=>{const o=m.getAttribute('aria-expanded')!=='true';m.setAttribute('aria-expanded',o);n.classList.toggle('open',o)});
if(n)n.addEventListener('click',e=>{if(e.target.closest('a')){n.classList.remove('open');m&&m.setAttribute('aria-expanded',false)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n&&n.classList.contains('open')){n.classList.remove('open');m.setAttribute('aria-expanded',false);m.focus()}});
window.checkForm=f=>{let bad=null;f.querySelectorAll('[required]').forEach(i=>{const box=i.closest('.fld'),er=box&&box.querySelector('.err');const ok=i.type==='email'?/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value.trim()):i.value.trim()!=='';i.setAttribute('aria-invalid',!ok);if(er)er.hidden=ok;if(!ok&&!bad)bad=i});if(bad)bad.focus();return !bad};
}
{const b=document.getElementById('ba');if(b){const i=b.querySelector('input'),s=()=>b.style.setProperty('--x',i.value+'%');i.addEventListener('input',s);s()}
const g=document.getElementById('gal');if(g){const L=document.getElementById('lb'),im=L.querySelector('img'),cp=L.querySelector('p');let cur=0;const vis=()=>[...g.children].filter(x=>!x.hidden);
const show=n=>{const v=vis();cur=(n+v.length)%v.length;im.src=v[cur].dataset.full;im.alt=v[cur].querySelector('img').alt;cp.textContent=v[cur].dataset.cap};
g.addEventListener('click',e=>{const x=e.target.closest('button');if(x){show(vis().indexOf(x));L.showModal()}});
L.addEventListener('click',e=>{const x=e.target.closest('button');if(!x)return;if('x' in x.dataset)L.close();else show(cur+ +x.dataset.d)});
L.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1)});
const fb=document.querySelectorAll('.filters button'),flt=k=>{fb.forEach(x=>x.setAttribute('aria-pressed',x.dataset.f===k));[...g.children].forEach(x=>x.hidden=k!=='all'&&x.dataset.k!==k)};
fb.forEach(x=>x.addEventListener('click',()=>flt(x.dataset.f)));const hs=()=>{const h=location.hash.slice(1);if(['kitchens','libraries','laundry'].includes(h))flt(h)};addEventListener('hashchange',hs);hs()}
const f=document.getElementById('visit');if(f){const p=document.getElementById('v-pics'),t=document.getElementById('th');p.addEventListener('change',()=>{t.replaceChildren();[...p.files].slice(0,8).forEach(x=>{const i=new Image();i.src=URL.createObjectURL(x);i.alt=x.name;t.append(i)})});
f.addEventListener('submit',e=>{e.preventDefault();if(!checkForm(f))return;f.hidden=true;const d=document.getElementById('done');d.hidden=false;d.focus()})}}

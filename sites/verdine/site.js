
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
{const N={green:'Bottle green',cobalt:'Cobalt',butter:'Butter',clay:'Terracotta'},M={green:'#efd6c8',cobalt:'#eee3cd',butter:'#dfe3d6',clay:'#f0dccb'};
const set=t=>{document.body.dataset.tile=t;document.getElementById('tname').textContent=N[t];document.querySelector('#q-tile strong').textContent=N[t];document.querySelector('meta[name=theme-color]').content=M[t];
document.querySelectorAll('.swap').forEach(s=>s.querySelectorAll('img').forEach(i=>{if(i.dataset.t===t)i.loading='eager'}))};
document.querySelectorAll('input[name=tile]').forEach(i=>i.addEventListener('change',()=>set(i.value)));
const f=document.getElementById('quote');f.addEventListener('submit',e=>{e.preventDefault();if(!checkForm(f))return;f.hidden=true;const d=document.getElementById('done');d.hidden=false;d.focus()});}

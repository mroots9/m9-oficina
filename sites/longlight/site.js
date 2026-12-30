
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
{const D=document.getElementById('day');if(D){const r=document.getElementById('hr'),o=document.getElementById('tm'),im=[...D.querySelectorAll('.im img')],t=D.querySelector('.t'),K=[8,13,18.5,20.5];
const s=()=>{const v=+r.value,h=Math.floor(v),m=Math.round((v-h)*60);o.textContent=((h+11)%12+1)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM');let i=0;while(i<2&&v>K[i+1])i++;let f=Math.min(1,Math.max(0,(v-K[i])/(K[i+1]-K[i])));f=f*f*(3-2*f);im.forEach((x,j)=>x.style.opacity=j<i?0:j===i?1:j===i+1?f:0);t.style.color=v>19.4?'#fff':'#14171a'};r.addEventListener('input',s);s()}
const R=document.getElementById('rooms');if(R){const p=k=>{document.querySelectorAll('.plan [data-r]').forEach(x=>x.classList.toggle('on',x.dataset.r===k));R.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===k))};R.addEventListener('click',e=>{const b=e.target.closest('button');if(b)p(b.dataset.r)});document.querySelector('.plan').addEventListener('click',e=>{const x=e.target.closest('[data-r]');if(x)p(x.dataset.r)})}
const F=document.getElementById('est');if(F){let n=0;const S=[...F.querySelectorAll('fieldset')],P=[...document.querySelectorAll('#prog li')],B=document.getElementById('back'),N=document.getElementById('next'),U=[...document.querySelectorAll('#sum dd')];
const go=(k,fo)=>{n=k;S.forEach((x,i)=>x.hidden=i!==n);P.forEach((x,i)=>x.classList.toggle('on',i<=n));B.hidden=!n;N.textContent=n===3?'Send my request':'Next';if(fo)S[n].querySelector('legend').focus()};
F.addEventListener('change',e=>{const i=S.indexOf(e.target.closest('fieldset'));if(i<3&&e.target.checked){U[i].textContent=e.target.value;S[i].querySelector('.err').hidden=true}});B.addEventListener('click',()=>go(n-1,1));
F.addEventListener('submit',e=>{e.preventDefault();if(n<3){if(!S[n].querySelector('input:checked')){S[n].querySelector('.err').hidden=false;return}go(n+1,1)}else if(checkForm(F)){F.hidden=true;P.forEach(x=>x.classList.add('on'));const d=document.getElementById('done');d.hidden=false;d.focus()}})}
document.addEventListener('click',e=>document.querySelectorAll('#nav details[open]').forEach(d=>{if(!d.contains(e.target))d.open=false}))}

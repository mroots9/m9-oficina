/* Bellyflop. Concept by M9 Oficina. The whole page is one swimming pool, drawn live. */
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],root=document.documentElement;
const C=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=C((x-a)/(b-a));return x*x*(3-2*x)},hex=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,Q=new URLSearchParams(location.search);
// ------------------------------------------------------------ palettes
const PAL={
 lagoon:{n:'Lagoon',t:['#0fa39c','#2cc3b6','#0b8f92'],l:'#fff6df',w:'#04a7b4',ac:'#ff5334',on:'#2b0a04',ink:'#06343a',deep:'#0a5a60',pale:'#d5f3ee'},
 deep:{n:'Deep end',t:['#1c4fd6','#2f6bf2','#163fb4'],l:'#ffdb4d',w:'#0a62e0',ac:'#ffd02b',on:'#14204d',ink:'#0f1f5c',deep:'#142a7a',pale:'#dbe6ff'},
 lime:{n:'Key lime',t:['#a9d32a','#cbea4f','#93c11f'],l:'#0e5b3a',w:'#3cc48e',ac:'#ff4d8d',on:'#3a0419',ink:'#12402a',deep:'#17573a',pale:'#eef9cf'},
 flamingo:{n:'Flamingo',t:['#ff7dab','#ff9dc1','#f45f95'],l:'#fff7ec',w:'#ff9ac6',ac:'#1b49d8',on:'#ffffff',ink:'#5a0f34',deep:'#a31c57',pale:'#ffe1ec'}};
let pal='lagoon',PC=null,PT=null;const flat=p=>({t:p.t.flatMap(hex),l:hex(p.l),w:hex(p.w)});
// ------------------------------------------------------------ world: 1 unit = .62 ft, origin in the middle of the yard
const FT=.62,GW=320,GH=208,CELL=.25,DX=40,DY=26,TILE=.36,LW=224,LH=146,YW=132,YH=112;
const N=GW*GH,h=new Float32Array(N),v=new Float32Array(N),fo=new Float32Array(N),tex=new Float32Array(N*4),wet=new Uint8Array(N),sd=new Float32Array(N),sH=new Float32Array(N),sA=new Float32Array(N),sB=new Float32Array(N),sTex=new Float32Array(N*4);
let W=innerWidth,H=innerHeight,tall=W/H<.9;
const zone=()=>tall?[19,20.5]:[34,19];
function rr(x0,y0,x1,y1,r,n=8){const P=[];for(const [cx,cy,a] of [[x1-r,y1-r,0],[x0+r,y1-r,1],[x0+r,y0+r,2],[x1-r,y0+r,3]])for(let i=0;i<=n;i++){const t=(a+i/n)*Math.PI/2;P.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}return P}
const curve=(f,n=96)=>Array.from({length:n},(_,i)=>f(i/n*Math.PI*2));
const SHAPES={classic:()=>rr(-20,-10,20,10,3),kidney:()=>curve(t=>{const x=Math.cos(t),y=Math.sin(t),r=1+.16*x;return[x*22+2,y*12*r-(y>0?7.5:-2.5)*Math.exp(-((x*22+3)**2)/(y>0?70:120))+1]}),lap:()=>rr(-29,-5,29,5,1.2),corner:()=>[...rr(-24,-13,24,13,2).filter(([x,y])=>!(x>2&&y>0)),].flatMap((p,i,a)=>p[0]>20&&p[1]<0&&a[i+1]===undefined?[p]:[p]),heart:()=>curve(t=>[17*Math.sin(t)**3*1.12,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*1.02+1])};
SHAPES.corner=()=>{const r=2,P=[];const arc=(cx,cy,a0,a1)=>{for(let i=0;i<=7;i++){const t=a0+(a1-a0)*i/7;P.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}},q=Math.PI/2;arc(22,-2,0,q);arc(4,2,3*q,2*q);arc(0,11,0,q);arc(-22,11,q,2*q);arc(-22,-11,2*q,3*q);arc(22,-11,3*q,4*q);return P};
const fitZone=P=>{const[zx,zy]=zone();if(tall)P=P.map(([x,y])=>[y,-x]);const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),k=Math.min(1.12,zx*2/(x1-x0),zy*2/(y1-y0));return P.map(([x,y])=>[(x-(x0+x1)/2)*k,(y-(y0+y1)/2)*k])};
const heroShape=()=>tall?rr(-18,-20,18,20.5,3):rr(-33,-18,33,20,3.5);
// signed distance from a polygon, through a double size mask
const mc=document.createElement('canvas');mc.width=GW*2;mc.height=GH*2;const mx=mc.getContext('2d',{willReadFrequently:true});
function edt(f,w,hh){const n=Math.max(w,hh),d=new Float32Array(n),V=new Int32Array(n),z=new Float32Array(n+1),g=new Float32Array(n);
 const one=(o,st,len)=>{for(let q=0;q<len;q++)g[q]=f[o+q*st];let k=0;V[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<len;q++){let s;do{const r=V[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;V[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const r=V[k];f[o+q*st]=(q-r)*(q-r)+g[r]}};
 for(let x=0;x<w;x++)one(x,w,hh);for(let y=0;y<hh;y++)one(y*w,1,w)}
function sdf(P,out){const w=GW*2,hh=GH*2;mx.fillStyle='#000';mx.fillRect(0,0,w,hh);mx.fillStyle='#fff';mx.beginPath();P.forEach(([x,y],i)=>mx[i?'lineTo':'moveTo']((x+DX)/CELL*2,(y+DY)/CELL*2));mx.closePath();mx.fill('nonzero');
 const D=mx.getImageData(0,0,w,hh).data,a=new Float32Array(w*hh),b=new Float32Array(w*hh);for(let i=0;i<w*hh;i++){const c=D[i*4]>127;a[i]=c?0:1e9;b[i]=c?1e9:0}edt(a,w,hh);edt(b,w,hh);
 for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){let s=0;for(const o of[0,1,w,w+1]){const i=y*2*w+x*2+o;s+=Math.sqrt(a[i])-Math.sqrt(b[i])}out[y*GW+x]=s/4*CELL/2}}
const at=(A,x,y)=>{const fx=C((x+DX)/CELL-.5,0,GW-1.01),fy=C((y+DY)/CELL-.5,0,GH-1.01),i=fx|0,j=fy|0,u=fx-i,w=fy-j,k=j*GW+i;return(A[k]*(1-u)+A[k+1]*u)*(1-w)+(A[k+GW]*(1-u)+A[k+GW+1]*u)*w};
let shape=[],mo=1,uH=1,lastMix=-1;
function setShape(P,now){shape=P;sA.set(now?sA:sd.length&&uH<.02?sd:mo<1?sB:sB);sdf(P,sB);if(now){sA.set(sB);mo=1}else mo=0;letters();upSdf=true;lastMix=-1;stats()}
let upSdf=true;
function blend(){const k=mo<1?mo*mo*(3-2*mo):1,key=k+uH*7;if(key===lastMix)return;lastMix=key;for(let i=0;i<N;i++){const a=sA[i]+(sB[i]-sA[i])*k,s=a+(sH[i]-a)*uH;sd[i]=s;const w=s<-.05?1:0;if(!w&&wet[i]){h[i]=v[i]=fo[i]=0}wet[i]=w}for(let x=0;x<GW;x++)wet[x]=wet[N-1-x]=0;for(let y=0;y<GH;y++)wet[y*GW]=wet[y*GW+GW-1]=0}
// ------------------------------------------------------------ words on the floor, one pixel per tile
let word='JUMP IN';const LT=new Uint8Array(LW*LH*4),lc=document.createElement('canvas');lc.width=LW*4;lc.height=LH*4;const lx=lc.getContext('2d',{willReadFrequently:true});let upL=true;
function put(lines,cx,cy,em,ch){lx.fillStyle='#000';lx.fillRect(0,0,LW*4,LH*4);lx.fillStyle='#fff';lx.textAlign='center';lx.textBaseline='alphabetic';const S=4/TILE;lx.font=`${em*S}px "Bagel Fat One"`;
 lines.forEach((l,i)=>lx.fillText(l,(cx/TILE+LW/2)*4,(LH/2-cy/TILE)*4+em*S*(.36+(i-(lines.length-1)/2)*.86)));
 const D=lx.getImageData(0,0,LW*4,LH*4).data;for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){let s=0;for(let b=0;b<4;b++)for(let a=0;a<4;a++)s+=D[((y*4+b)*LW*4+x*4+a)*4];LT[((LH-1-y)*LW+x)*4+ch]=s>16*118?255:0}}
const wide=(l,em)=>{lx.font='100px "Bagel Fat One"';return lx.measureText(l).width/100*em};
const wraps=t=>{const w=t.split(' ').filter(Boolean),o=[[w.join(' ')]];for(let i=1;i<w.length;i++)o.push([w.slice(0,i).join(' '),w.slice(i).join(' ')]);if(w.length>2)o.push(w.slice(0,3));return o};
function letters(){const t=word.trim()||'JUMP IN',c=heroCam(),vw=W*c.z*(tall?.86:.8),vh=line_()*c.z;let best=null;
 for(const L of wraps(t)){const em=Math.min(vw/Math.max(...L.map(l=>wide(l,1))),vh*.74/(L.length*.86));if(!best||em>best.em)best={L,em}}
 put(best.L,c.x,c.y+(H/2-line_()/2-14)*c.z,Math.min(best.em,15),0);
 best=null;for(const L of wraps(t)){const wd=Math.max(...L.map(l=>wide(l,1)));for(let y=-18;y<=18;y+=1.5)for(let x=-24;x<=24;x+=3){let lo=0,hi=9;for(let k=0;k<6;k++){const e=(lo+hi)/2,a=wd*e/2,b=L.length*.43*e;let ok=true;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-.5,1],[.5,1],[-.5,-1],[.5,-1]])if(at(sB,x+p*a,y+q*b)>-1.3){ok=false;break}ok?lo=e:hi=e}const sc=lo-.004*Math.hypot(x,y);if(!best||sc>best.sc)best={sc,L,em:lo,x,y}}}
 best.em>1.6?put(best.L,best.x,best.y,best.em,1):(()=>{for(let i=1;i<LT.length;i+=4)LT[i]=0})();upL=true}
// ------------------------------------------------------------ water: a wave equation on a grid, on the processor
function step(){const c2=.23;for(let y=1;y<GH-1;y++){let i=y*GW+1;for(const e=i+GW-2;i<e;i++){if(!wet[i])continue;const c=h[i];v[i]=(v[i]+((wet[i-1]?h[i-1]:c)+(wet[i+1]?h[i+1]:c)+(wet[i-GW]?h[i-GW]:c)+(wet[i+GW]?h[i+GW]:c)-4*c)*c2)*.9935}}
 for(let i=0;i<N;i++)if(wet[i]){h[i]=(h[i]+v[i])*.9994;fo[i]*=.984}}
function pack(){for(let y=1;y<GH-1;y++){let i=y*GW+1,k=i*4;for(const e=i+GW-2;i<e;i++,k+=4){if(!wet[i]){tex[k]=tex[k+1]=tex[k+2]=tex[k+3]=0;continue}const c=h[i],l=wet[i-1]?h[i-1]:c,r=wet[i+1]?h[i+1]:c,d=wet[i-GW]?h[i-GW]:c,u=wet[i+GW]?h[i+GW]:c;tex[k]=(r-l)*2;tex[k+1]=(u-d)*2;tex[k+2]=(l+r+u+d-4*c)*4;tex[k+3]=fo[i]}}}
function poke(x,y,r,a,f=0){const cx=(x+DX)/CELL,cy=(y+DY)/CELL,q=r/CELL,n=Math.ceil(q*2.2);for(let j=Math.max(1,cy-n|0);j<Math.min(GH-1,cy+n);j++)for(let i=Math.max(1,cx-n|0);i<Math.min(GW-1,cx+n);i++){const k=j*GW+i;if(!wet[k])continue;const d=((i+.5-cx)**2+(j+.5-cy)**2)/(q*q);h[k]-=a*(1-d)*Math.exp(-d);if(f&&d<3.4)fo[k]=Math.min(1.35,fo[k]+f*Math.exp(-d*1.1))}}
// ------------------------------------------------------------ drops in the air
const DR=[],dr=new Float32Array(900*4);function spray(x,y,n,p){for(let i=0;i<n&&DR.length<900;i++){const a=Math.random()*6.283,s=(.25+Math.random()**2)*p;DR.push({x:x+Math.cos(a)*p*.05,y:y+Math.sin(a)*p*.05,z:0,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:(.5+Math.random())*p*.9,r:.07+Math.random()**3*.26})}}
const LE=[];function lens(p){if(calm||zoom>.3)return;const n=Math.round(3+p*6);for(let i=0;i<n&&LE.length<10;i++)LE.push({x:Math.random()*W,y:Math.random()*H*.75,r:(10+Math.random()**2*46)*(W<700?.7:1),a:0,v:0,w:Math.random()*.9})}
// ------------------------------------------------------------ things that float
const SP=['ring','flam','lemon','ball','frogx','frogt','dig'],HALF=[1.3,1.85,1.3,.875,1.8,1.8,2.45],RAD=[1.18,1.2,1.13,.75,.85];
const K=1.75,fl=[];function floats(){fl.length=0;const p=tall?[[0,-6,-8,.4],[1,6,-13,-.5],[2,-6,14,.2],[3,6,13,0]]:[[0,-14.5,-8,.4],[1,15,-7,-.45],[2,12.5,9,.2],[3,-13,8.5,0]];for(const[s,x,y,a]of p)fl.push({s,x,y,a,vx:0,vy:0,va:0,k:K*(tall?.82:1),r:RAD[s]*K*(tall?.82:1)})}
const frog={on:0,t:0,x:0,y:0,p:.6};let frogF=null,grab=null,shake=0;
function flop(p,x,y){if(frog.on)return;const c=cam;if(x===undefined){let b=null;for(let i=0;i<70;i++){const px=c.x+(Math.random()-.5)*W*c.z*.62,py=c.y+(Math.random()-.5)*H*c.z*.5,s=at(sd,px,py)+Math.hypot(px-c.x,py-c.y)*.05+(py>c.y+H*c.z*.30?9:0);if(!b||s<b[0])b=[s,px,py]}x=b[1];y=b[2]}
 const i=fl.indexOf(frogF);if(i>=0)fl.splice(i,1);frogF=null;Object.assign(frog,{on:1,t:0,x,y,p,a:(Math.random()-.5)*1.2})}
function hit(){const{x,y,p,a}=frog;poke(x,y,2.2+p*2.6,1.1+p*2.3,1.2);poke(x,y,5+p*4,.35+p*.8,.5+p*.5);spray(x,y,Math.round(70+p*260),9+p*15);lens(p);shake=p;splash(p);
 for(const f of fl){const dx=f.x-x,dy=f.y-y,d=Math.hypot(dx,dy)+1,q=(26+p*70)/(d+2);f.vx+=dx/d*q;f.vy+=dy/d*q;f.va+=(Math.random()-.5)*p*9}
 frogF={s:4,x,y,a,vx:0,vy:0,va:0,k:K*(tall?.8:1),r:RAD[4]*K*(tall?.8:1),frog:1,t:0,al:0};fl.push(frogF);const o=$('#high');o.textContent=`That splash went ${Math.round(4+p*15)} ft high`;o.classList.remove('go');void o.offsetWidth;o.classList.add('go')}
const gr=(A,x,y)=>[(at(A,x+.4,y)-at(A,x-.4,y))/.8,(at(A,x,y+.4)-at(A,x,y-.4))/.8];
function float(dt){for(const f of fl){if(f.frog){f.t+=dt;f.al=C((f.t-.9)/.5);const cyc=(f.t*.62)%1;f.s=cyc<.42?5:4;if(f.al>=1&&cyc<.42&&f.c>=.42&&f!==grab?.f){const s=7.5;f.vx+=-Math.sin(f.a)*s;f.vy+=Math.cos(f.a)*s;poke(f.x+Math.sin(f.a)*2,f.y-Math.cos(f.a)*2,1,.16,.25);f.va+=(Math.random()-.5)*1.3}f.c=cyc;const w=at(sd,f.x-Math.sin(f.a)*6,f.y+Math.cos(f.a)*6);if(w>-1)f.va+=(f.turn||=Math.random()<.5?-1:1)*dt*5;else f.turn=0}
  if(grab?.f===f){const tx=grab.x-grab.ox,ty=grab.y-grab.oy;f.vx=mix(f.vx,(tx-f.x)*13,.5);f.vy=mix(f.vy,(ty-f.y)*13,.5)}
  else{const g=gr(h,f.x,f.y);f.vx-=g[0]*34*dt;f.vy-=g[1]*34*dt}
  const sp=Math.hypot(f.vx,f.vy);if(sp>60){f.vx*=60/sp;f.vy*=60/sp}const dr=Math.exp(-dt*(.75+sp*.035));f.vx*=dr;f.vy*=dr;f.va*=Math.exp(-dt*1.1);f.x+=f.vx*dt;f.y+=f.vy*dt;f.a+=f.va*dt;
  if(sp>1.2)poke(f.x+f.vx/sp*f.r*.7,f.y+f.vy/sp*f.r*.7,f.r*.55,-Math.min(.09,sp*.0045),sp>14?.10:0);
  const s=at(sd,f.x,f.y)+f.r;if(s>0){const g=gr(sd,f.x,f.y),l=Math.hypot(...g)||1,nx=g[0]/l,ny=g[1]/l;f.x-=nx*Math.min(s,2.5);f.y-=ny*Math.min(s,2.5);const q=f.vx*nx+f.vy*ny;if(q>0){f.vx-=nx*q*1.6;f.vy-=ny*q*1.6;f.va+=(f.vx*ny-f.vy*nx)*.05;if(q>6)poke(f.x+nx*f.r*.6,f.y+ny*f.r*.6,1.2,.12,.3)}}}
 for(let i=0;i<fl.length;i++)for(let j=i+1;j<fl.length;j++){const a=fl[i],b=fl[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,o=a.r+b.r-d;if(o>0){const nx=dx/d,ny=dy/d;a.x-=nx*o/2;a.y-=ny*o/2;b.x+=nx*o/2;b.y+=ny*o/2;const q=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(q<0){a.vx+=nx*q*.9;a.vy+=ny*q*.9;b.vx-=nx*q*.9;b.vy-=ny*q*.9;a.va-=q*.03;b.va+=q*.03}}}}
// ------------------------------------------------------------ camera follows the page
const cam={x:0,y:0,z:.03};let S={top:0,draw:0,build:0,know:0,ask:0};
const line_=()=>$('.hero').offsetHeight-$('.hero .deck').offsetHeight;
function heroCam(){const z=(tall?23:Math.min(48,40+W/180))/W;return{x:0,y:(tall?-20:-18)+(line_()-H/2)*z,z}}
function yardCam(){const p=$('#draw .panel').getBoundingClientRect();if(tall||W<=820){const free=$('.hero').offsetHeight-54-Math.min(p.height,H*.6),z=Math.max(46/W,47/(free-66));return{x:0,y:((free+62)/2-H/2)*z,z}}const x0=p.right,z=Math.min(Math.max(76/(W-x0),52/(H-76)),YW/W*.99);return{x:-(x0+(W-x0)/2-W/2)*z,y:31*z,z}}
let B=6,night=0,nightT=0,flip=0,zoom=0,prog=0;
function scrolled(){const y=scrollY,vh=H;zoom=sm(0,1,C(y/(S.draw-vh*.35||1)));uH=1-sm(.25,.8,zoom);if(zoom!==scrolled.z){scrolled.z=zoom;root.style.setProperty('--z',C(1-zoom*5).toFixed(3));root.classList.toggle('away',zoom>.2)}const a=heroCam(),b=yardCam();cam.z=Math.exp(mix(Math.log(a.z),Math.log(b.z),zoom));const k=(cam.z-a.z)/(b.z-a.z||1);cam.x=mix(a.x,b.x,k);cam.y=mix(a.y,b.y,k);
 const by=y-S.build;if(by<-vh*.5||y>S.know-vh*.02)B=6;else if(by<0)B=6*(1-sm(-vh*.5,-vh*.02,by));else{prog=C(by/(S.know-S.build-vh*1.15));B=Math.min(6,prog*6.12)}
 const n=y>S.ask-vh*.72?1:0;if(n!==nightT){nightT=n;flip=0}const st=by>=-vh*.3&&y<S.know?Math.min(5,Math.floor(B+.02)):-1;if(st!==scrolled.s&&by>=-4){scrolled.s=st;$$('#build li').forEach((l,i)=>{l.classList.toggle('on',i===st);l.classList.toggle('past',i<st)})}}
// ------------------------------------------------------------ painting
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`,FS=`#version 300 es
precision highp float;precision highp sampler2D;out vec4 O;
uniform vec2 R;uniform vec3 cam;uniform float T,uH,mo,B,ni,dw,dpr;uniform sampler2D S,D,L,Y0,Y1,X,A;uniform vec3 tl[3],let_,wa;uniform vec4 F[6],G[6];uniform int nf,nl;uniform vec4 Le[10];uniform vec2 bx;uniform vec4 Lt[8];
const vec2 DM=vec2(40.,26.),SUN=vec2(.62,.78);
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float nz(vec2 p){return texture(X,p).b;}
float sdf(vec2 p){vec2 q=clamp(p,-DM+.2,DM-.2);vec4 t=texture(D,(q+DM)/(2.*DM));return mix(mix(t.g,t.b,mo),t.r,uH)+length(p-q);}
vec4 bic(vec2 u){vec2 s=vec2(320.,208.);u=u*s-.5;vec2 i=floor(u),f=u-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3;vec2 a=w0+w1,b=w2+w3,c=i-.5+w1/a,d=i+1.5+w3/b;c=(c+.0)/s+.5/s*0.;c=(i-1.+w1/a+.5)/s;d=(i+1.+w3/b+.5)/s;
 return (texture(S,vec2(c.x,c.y))*a.x+texture(S,vec2(d.x,c.y))*b.x)*a.y+(texture(S,vec2(c.x,d.y))*a.x+texture(S,vec2(d.x,d.y))*b.x)*b.y;}
vec2 rip(vec2 p){float t=T;vec2 a=vec2(textureLod(X,p*.034+vec2(t*.009,t*.006),4.6).b,textureLod(X,p*.034+vec2(.37-t*.007,.61+t*.009),4.6).b)-.5,b=vec2(textureLod(X,p*.016+vec2(-t*.004,t*.003)+.2,4.).b,textureLod(X,p*.016+vec2(t*.003,t*.005)+.7,4.).b)-.5;
 vec2 c=vec2(cos(p.x*1.9+p.y*.8+t*2.1)+cos(p.x*.9-p.y*1.7-t*1.7),cos(p.y*2.1-p.x*.6+t*1.9)+cos(p.y*1.1+p.x*1.5-t*2.3))*.018;return a*.50+b*.40+c;}
vec3 stone(vec2 p,float u,out float g){vec2 s=vec2(3.4,2.1),q=p/s;float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 c=floor(q),f=fract(q);vec2 e=min(f,1.-f)*s;float w=max(.035,u*.9);g=smoothstep(w*.5,w*1.5,min(e.x,e.y));float k=h1(c+3.);
 float n=nz(p*.11+k),m=nz(p*.45+k*3.);vec3 a=mix(vec3(.80,.72,.59),vec3(.92,.86,.74),k*.55+.45*n);a*=.93+.16*m;a=mix(a,a*.88,smoothstep(.60,.78,nz(p*.9))*.6);return a*mix(.70,1.,g);}
vec3 floorT(vec2 q,float u,out float gr){vec2 c=floor(q/.36),f=fract(q/.36);float k=h1(c);vec2 e=min(f,1.-f)*.36;float w=max(.022,u*.8);gr=smoothstep(w*.4,w*1.6,min(e.x,e.y));float far=smoothstep(.10,.24,u);
 vec3 a=k<.42?tl[0]:k<.78?tl[1]:tl[2];a*=.92+.16*h1(c+9.);a=mix(a,mix(tl[0],tl[1],.45),far*.7);
 ivec2 i=ivec2(c)+ivec2(112,73);if(i.x>=0&&i.y>=0&&i.x<224&&i.y<146){vec4 t=texelFetch(L,i,0);float hk=h1(c+21.),on=hk<uH*1.9-.9?t.r:hk>uH*1.9?t.g:0.;if(on>.5)a=let_*(.90+.14*k);}
 float hi=smoothstep(.0,.5,f.y-f.x*.2)*.10*(1.-far);return mix(a*.55+.10,a*(1.+hi),mix(gr,.86,far));}
float sweep(vec2 p,float k,float n){return clamp(B-k,0.,1.)*1.5-((p.x+bx.x)/(2.*bx.x)*.95+.12+(n-.5)*.7*.35);}
void main(){vec2 fr=gl_FragCoord.xy;float lh=0.;
 for(int i=0;i<nl;i++){vec2 d=(fr-Le[i].xy)/Le[i].z;d.y*=.9;float r=dot(d,d);if(r<1.){float k=sqrt(1.-r);fr=mix(fr,Le[i].xy-d*Le[i].z*1.7*r,Le[i].w);lh+=(smoothstep(.86,.98,dot(normalize(vec3(d,k)),normalize(vec3(-.5,.6,.65))))*.9-smoothstep(.55,1.,r)*.22*step(d.y,.2))*Le[i].w;}}
 float u=cam.z;vec2 p=cam.xy+(fr-R*.5)*u;float s=sdf(p),n=nz(p*.031),nn=nz(p*.17);vec3 col;
 float day=1.-ni;vec3 sunC=vec3(1.18,1.08,.93)*day,amb=mix(vec3(.80,.90,1.),vec3(.07,.10,.21),ni);
 vec3 glowC=wa*1.1+vec3(.05,.22,.24);float full=step(5.999,B);
 float deckOn=clamp(sweep(p,4.,n)/.10,0.,1.);if(full>0.)deckOn=1.;float DW=dw+(nz(p*.4)-.5)*.0;
 vec2 yu=p/vec2(132.,112.)+.5;vec3 lawn=mix(texture(Y0,yu).rgb,texture(Y1,yu).rgb,ni);lawn=pow(lawn,vec3(2.2));lawn*=mix(.93,1.05,nz(p*.8)*1.);
 lawn+=lawn*glowC*ni*3.2*exp(-max(s-dw,0.)*.22)*step(5.2,B);
 float dug=full>0.?1.:clamp(sweep(p,1.,n)/.05,0.,1.);
 // apron of loose dirt while we work
 float work=(1.-full)*smoothstep(1.02,1.3,B)*(1.-deckOn);float apr=smoothstep(3.6,.4,s+(n-.5)*7.)*dug*work;vec3 dirt=mix(vec3(.30,.17,.085),vec3(.50,.32,.18),n)*(.72+.6*nn);
 col=mix(lawn,dirt*(amb*.35+sunC*.72),apr*.92);
 float ln=(1.-full)*smoothstep(1.9,1.2,B);if(ln>0.){float an=fract(atan(p.y,p.x)/6.28318+.25);float dr_=step(an,clamp(B*1.25,0.,1.));float dash=smoothstep(.34,.12,abs(s)+(nn-.5)*.35);col=mix(col,vec3(1.)*(amb*.5+sunC*.55),dash*dr_*ln*.95);}
 float dk=deckOn*smoothstep(0.,u*1.5,dw-s)*step(0.,s);
 if(s<dw+1.2&&s>-.1){float g;vec3 st=stone(p,u,g);float cp=smoothstep(1.35+u,1.35,s);vec3 cope=mix(vec3(.90,.84,.73),vec3(.97,.93,.85),n)*(.95+.12*nn);cope*=1.-.30*smoothstep(max(.06,u),0.,abs(s-1.35))-.10*smoothstep(.5,0.,s);cope+=.10*smoothstep(.45,.1,abs(s-.45));st=mix(st,cope,cp);
  vec3 lit=amb*.36+sunC*.70;vec3 sp=glowC*ni*(1.5*exp(-s*.42)+.10);st*=lit+sp;col=mix(col*mix(1.,.62,deckOn*smoothstep(1.1,0.,s-dw)*step(dw,s)),st,dk);}
 if(s<0.02){
  float cov=1.,dep=1.;if(full<1.){float t2=length(p-vec2(-bx.x*.7,0.))/(bx.x*1.75)+(n-.5)*.22;float f=clamp(B-5.,0.,1.);cov=smoothstep(0.,.05,f*1.9-t2);dep=clamp(f*1.7-t2*.55,0.06,1.);}
  vec4 w=bic((p+DM)/(2.*DM));vec2 g=(w.xy*.85+rip(p))*cov;float foam=w.a;
  float De=5.2*dep;vec2 q=p+g*De*.62;float sq=sdf(q);
  float gr=1.;vec3 fl=floorT(q,u,gr);
  float wall=smoothstep(-.02,.05,sq);fl=mix(fl,fl*.55,wall);fl=mix(fl,mix(tl[2],let_,.0)*.72,smoothstep(-.78,-.70,sq)*(1.-far(u)));
  float nd=0.;
  // stages before the water
  float rough=0.;if(full<1.){vec3 di=mix(vec3(.25,.135,.065),vec3(.44,.27,.15),n)*(.66+.66*nn);di*=.90+.14*sin(p.x*7.+n*9.)*step(.5,nn);di*=mix(.48,1.,smoothstep(0.,-2.6,s));
   float sl=clamp(sweep(p,2.,n)/.04,0.,1.);vec2 gq=abs(fract(p/1.15)-.5)*1.15;float bar=min(gq.x,gq.y),wd=max(.075,u*.8);vec2 gs=abs(fract((p-SUN*.38)/1.15)-.5)*1.15;di*=1.-.5*sl*smoothstep(wd*2.4,wd*.4,min(gs.x,gs.y));di=mix(di,vec3(.42,.44,.46)*(.8+.4*nn),sl*smoothstep(wd*1.3,wd*.5,bar));
   float ct=clamp(sweep(p,3.,n)/.06,0.,1.);vec3 co=vec3(.60,.59,.56)*(.80+.32*nn+.12*n);co*=mix(.62,1.,smoothstep(0.,-1.8,s));di=mix(di,co,ct);
   float hh=h1(floor(q/.36)+4.);float tt=step(hh*.35,sweep(floor(q/.36)*.36,4.,.5));fl=mix(di,fl,tt);
   fl=mix(lawn/(amb*.36+sunC*.70+.001),fl,dug);}
  float sh=smoothstep(.35,-.55,sdf(q-SUN*2.1*max(dep,.55)));
  float fs=0.;for(int i=0;i<nf;i++){vec2 d=q-SUN*(1.5+G[i].w)-F[i].xy;float c=cos(F[i].z),z=sin(F[i].z);d=vec2(c*d.x+z*d.y,-z*d.x+c*d.y)/F[i].w;if(abs(d.x)<1.&&abs(d.y)<1.){vec2 k=(d*.5+.5+vec2(G[i].x,0.))*vec2(1./7.,1.);fs=max(fs,textureLod(A,k,3.4+G[i].w*.35).a*G[i].y);}}
  sh*=1.-fs*.72;
  vec2 cq=q*.062;float ca=min(texture(X,cq+vec2(T*.010,T*.007)+g*.02).r,texture(X,cq*1.13+vec2(.43-T*.009,.21+T*.006)).r);ca=ca*2.6+max(0.,-w.b)*.55-max(0.,w.b)*.16;ca*=cov;
  vec3 li=amb*.42+sunC*(.52+ca*.85)*sh+sunC*.05;
  if(ni>0.){float pl=0.;for(int i=0;i<8;i++){vec2 d=q-Lt[i].xy;pl+=Lt[i].z/(1.+dot(d,d)*.030);}li+=(vec3(.42,.74,.80)*.7+wa*.7)*pl*ni*(.75+ca*1.0)*(1.-fs*.4)*cov;li+=vec3(1.,.72,.42)*ni*(1.-cov)*.35;}
  vec3 ab=mix(vec3(1.),mix(vec3(.62,.94,.98),wa/max(max(wa.r,wa.g),wa.b)*.4+.6,.34),dep*cov);
  vec3 wc=fl*li*ab;wc=mix(wc,wa*(amb*.42+sunC*.55*(.4+.6*sh)+ni*.35*glowC),.20*dep*cov);
  vec3 N=normalize(vec3(-g*1.15,1.));float sky=clamp(dot(N.xy,vec2(.45,.85))*1.6,0.,1.);wc+=mix(vec3(.62,.82,1.),vec3(.10,.14,.34),ni)*sky*sky*.42*cov*(day*.8+.35);
  float gl=max(dot(N,normalize(vec3(-SUN*.42,1.))),0.);wc+=(sunC*(pow(gl,900.)*2.6+pow(gl,90.)*.13)+vec3(.7,.8,1.)*ni*pow(max(dot(N,normalize(vec3(.26,.30,1.))),0.),700.)*1.2)*cov;
  float bb=texture(X,p*.19+g*.05).g*.62+texture(X,p*.47+g*.1+.3).g*.42;float fm=smoothstep(1.02-foam*1.05,1.16-foam*.95,bb)*smoothstep(.02,.2,foam);wc=mix(wc,vec3(1.)*(amb*.62+sunC*.46+glowC*ni*.55),fm*.93*cov);
  wc*=1.-.42*smoothstep(.55,0.,-s)*mix(.6,1.,cov);wc+=vec3(.9,1.,1.)*smoothstep(max(.10,u*1.4),0.,abs(s+.10))*.25*(day+.25)*cov;
  col=mix(col,wc,smoothstep(u*.7,-u*.7,s)*max(dug,step(1.,full)));
 }
 col+=lh;col=max(col,0.);col=col/(1.+max(max(col.r,col.g),col.b)*.06);O=vec4(pow(col,vec3(1./2.2)),1.);}`.replace('void main(){vec2 fr','float far(float u){return smoothstep(.10,.24,u);}\nvoid main(){vec2 fr'),
VQ=`#version 300 es
in vec2 a;uniform vec4 q;uniform vec2 rt,R;uniform vec3 cam;uniform float id;out vec2 uv;void main(){vec2 d=a*q.z;d=vec2(rt.x*d.x-rt.y*d.y,rt.y*d.x+rt.x*d.y)+q.xy;uv=vec2((id+a.x*.5+.5)/7.,a.y*.5+.5);gl_Position=vec4((d-cam.xy)/cam.z/R*2.,0.,1.);}`,FQ=`#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D A;uniform vec4 tint;uniform float lod;uniform vec3 glw;out vec4 O;void main(){vec4 c=lod>0.?vec4(0.,0.,0.,textureLod(A,uv,lod).a):texture(A,uv);c.rgb=c.rgb*tint.rgb+glw*c.a*(.35+c.rgb);O=vec4(c.rgb,c.a)*tint.a;}`,
VP=`#version 300 es
in vec4 a;uniform vec3 cam;uniform vec2 R;out float k;void main(){gl_Position=vec4((a.xy+vec2(0.,a.z*.25)-cam.xy)/cam.z/R*2.,0.,1.);gl_PointSize=max(1.5,a.w*2./cam.z*(1.+a.z*.09));k=a.z;}`,FP=`#version 300 es
precision mediump float;in float k;uniform float ni;out vec4 O;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float a=smoothstep(1.,.7,r)*.92;vec3 c=mix(vec3(.80,.95,1.),vec3(1.),smoothstep(.5,-.4,d.x+d.y));c*=mix(1.,.55,ni);O=vec4(c*a,a);}`;
const cv=$('#water');let gl=null,P={},TX={},res=1;
function prog_(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(o))}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name.replace('[0]','');u[k]=gl.getUniformLocation(p,k)}return{p,u}}
function mk(unit,o={}){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);const f=o.near?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:f);const w=o.rep===2?gl.MIRRORED_REPEAT:o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);return t}
const pic=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=s});
function data(unit,int,w,hh,fmt,ty,d,first){gl.activeTexture(gl.TEXTURE0+unit);if(first)gl.texImage2D(gl.TEXTURE_2D,0,int,w,hh,0,fmt,ty,d);else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,hh,fmt,ty,d)}
let IM=null,buf,pb;
function setup(){P.w=prog_(VS,FS);P.q=prog_(VQ,FQ);P.p=prog_(VP,FP);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,dr.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);
 mk(0);data(0,gl.RGBA16F,GW,GH,gl.RGBA,gl.FLOAT,tex,1);mk(1);data(1,gl.RGBA16F,GW,GH,gl.RGBA,gl.FLOAT,sTex,1);mk(2,{near:1});data(2,gl.RGBA8,LW,LH,gl.RGBA,gl.UNSIGNED_BYTE,LT,1);
 const[y0,y1,tx,at_]=IM;gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);for(const[u,i]of[[3,y0],[4,y1]]){mk(u,{mip:1,rep:2});gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D)}mk(5,{mip:1,rep:1});gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,tx);gl.generateMipmap(gl.TEXTURE_2D);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);mk(6,{mip:1});gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,at_);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);upSdf=upL=true}
function size(){W=innerWidth;H=cv.clientHeight||innerHeight;tall=W/H<.9;const d=Math.min(devicePixelRatio||1,W<820?1.75:1.5)*res,w=Math.round(W*d),hh=Math.round(H*d);if(cv.width!==w||cv.height!==hh){cv.width=w;cv.height=hh}}
const F4=new Float32Array(24),G4=new Float32Array(24),L4=new Float32Array(40),T4=new Float32Array(32);let T=0,bxv=[30,18];
function sprite(s,x,y,a,k,al,o={}){const{u}=P.q,tn=1-night*.52;gl.uniform4f(u.q,x,y,HALF[s]*k,0);gl.uniform2f(u.rt,Math.cos(a),Math.sin(a));gl.uniform1f(u.id,s);gl.uniform1f(u.lod,o.lod||0);gl.uniform4f(u.tint,mix(1,.42,night),mix(1,.50,night),mix(1,.72,night),al);const g=o.lod||!o.wet?0:night*.30;gl.uniform3f(u.glw,PC.w[0]*g,PC.w[1]*g+.04*g,PC.w[2]*g+.05*g);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function paint(){const w=cv.width,hh=cv.height,k=w/W,sx=shake*Math.sin(T*61)*.5*(calm?0:1),sy=shake*Math.cos(T*53)*.5*(calm?0:1),cx=cam.x+sx,cy=cam.y+sy,z=cam.z/k;gl.viewport(0,0,w,hh);gl.disable(gl.BLEND);
 data(0,0,GW,GH,gl.RGBA,gl.FLOAT,tex);if(upSdf){for(let i=0;i<N;i++){sTex[i*4]=sH[i];sTex[i*4+1]=sA[i];sTex[i*4+2]=sB[i]}data(1,0,GW,GH,gl.RGBA,gl.FLOAT,sTex);upSdf=false;lights()}if(upL){data(2,0,LW,LH,gl.RGBA,gl.UNSIGNED_BYTE,LT);upL=false}
 let{p,u}=P.w;gl.useProgram(p);gl.uniform1i(u.S,0);gl.uniform1i(u.D,1);gl.uniform1i(u.L,2);gl.uniform1i(u.Y0,3);gl.uniform1i(u.Y1,4);gl.uniform1i(u.X,5);gl.uniform1i(u.A,6);
 gl.uniform2f(u.R,w,hh);gl.uniform3f(u.cam,cx,cy,z);gl.uniform1f(u.T,T);gl.uniform1f(u.uH,uH);gl.uniform1f(u.mo,mo*mo*(3-2*mo));gl.uniform1f(u.B,B);gl.uniform1f(u.ni,night);gl.uniform1f(u.dw,mix(5.4,30,uH));gl.uniform2fv(u.bx,bxv);gl.uniform3fv(u.tl,PC.t);gl.uniform3fv(u.let_,PC.l);gl.uniform3fv(u.wa,PC.w);
 const show=C((B-5.72)*5);let n=0;for(const f of fl){if(n>5)break;F4.set([f.x,f.y,f.a,HALF[f.s]*f.k],n*4);G4.set([f.s,show*(f.al??1),0,0],n*4);n++}if(frog.on&&n<6){const q=frog.t/.95,z_=(1-q)*(1-q)*9+(q<1?1.2:0);F4.set([frog.x,frog.y,frog.a,HALF[4]*K*(tall?.8:1)*(1+z_*.05)],n*4);G4.set([4,C(q*1.6),0,z_],n*4);n++}
 gl.uniform4fv(u.F,F4);gl.uniform4fv(u.G,G4);gl.uniform1i(u.nf,B>5?n:0);LE.forEach((d,i)=>L4.set([d.x*k,(H-d.y)*k,d.r*k,C(d.a*8)*C((1.9+d.w-d.a)*1.2)],i*4));gl.uniform4fv(u.Le,L4);gl.uniform1i(u.nl,LE.length);gl.uniform4fv(u.Lt,T4);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);({p,u}=P.q);gl.useProgram(p);gl.uniform1i(u.A,6);gl.uniform2f(u.R,w,hh);gl.uniform3f(u.cam,cx,cy,z);
 if(B>.98&&B<2.15){const q=(B-1)*1.5,x=-bxv[0]+((q-.12)/.95)*2*bxv[0]+3,out=sm(2,2.15,B),y=Math.sin(B*24)*bxv[1]*.42,a=Math.cos(B*24)*.6-1.57+Math.sin(T*5)*.02,X_=mix(x,bxv[0]+34,out);sprite(6,X_+1.6,y+2.1,a,2.1,.42,{lod:3});sprite(6,X_,y,a,2.1,C((B-.98)*20))}
 if(show>0)for(const f of fl){const g=gr(h,f.x,f.y);sprite(f.s,f.x-C(g[0],-1,1)*.4,f.y-C(g[1],-1,1)*.4,f.a,f.k*(1+C(at(h,f.x,f.y),-1.5,1.5)*.05),show*(f.al??1),{wet:1})}
 if(frog.on&&frog.t<.97){const q=frog.t/.95,e=1-q;sprite(4,frog.x+Math.sin(frog.a)*e*e*16,frog.y-Math.cos(frog.a)*e*e*16-Math.sin(q*3.14)*2,frog.a+e*e*1.2,K*(tall?.8:1)*(1+Math.sin(C(q*.9+.1)*3.14)*1.25+e*.9),C(q*8))}
 if(DR.length){({p,u}=P.p);gl.useProgram(p);gl.uniform2f(u.R,w,hh);gl.uniform3f(u.cam,cx,cy,z);gl.uniform1f(u.ni,night);let i=0;for(const d of DR){dr[i++]=d.x;dr[i++]=d.y;dr[i++]=d.z;dr[i++]=d.r}gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,dr.subarray(0,i));gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.POINTS,0,DR.length)}}
function lights(){const Pn=uH>.5?heroShape():shape;let L=0;const n=Pn.length;for(let i=0;i<n;i++)L+=Math.hypot(Pn[(i+1)%n][0]-Pn[i][0],Pn[(i+1)%n][1]-Pn[i][1]);T4.fill(0);let k=0,a=L/16;for(let i=0;i<n&&k<8;i++){const p=Pn[i],q=Pn[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);while(a<l&&k<8){const t=a/l,x=mix(p[0],q[0],t),y=mix(p[1],q[1],t),g=gr(sB,x,y);T4.set([x-g[0]*1.1,y-g[1]*1.1,.95,0],k*4);k++;a+=L/8}a-=l}}
// ------------------------------------------------------------ loop
let last=0,acc=0,frames=0,run=true,idle=0;
// lower the resolution on slow phones, and put it back if that did not help
let pn=0,ps=0,before=0,done=false;function pace(d){if(done||T<2)return;ps+=d;if(++pn<45)return;const a=ps/pn;pn=ps=0;if(before){if(a>before*.9){res=Math.min(1,res/.75);done=true;before=0;return size()}before=0}if(a>23&&res>.45){before=a;res*=.75;size()}}
function tick(t){if(!run)return;requestAnimationFrame(tick);const dt=Math.min(.05,(t-last)/1000||.016);if(!Q.has('q')&&t-last<200)pace(t-last);last=t;const k=$('#know').getBoundingClientRect();if(document.hidden||k.top<=0&&k.bottom>=H)return;frame(dt)}
function frame(dt){T+=dt;scrolled();const want=nightT^flip;night+=(want-night)*(1-Math.exp(-dt*2.6));if(Math.abs(want-night)<.002)night=want;if(want!==frame.n){frame.n=want;$('#sun').setAttribute('aria-pressed',!!want)}if(mo<1){mo=Math.min(1,mo+dt/1.1);if(mo===1){sA.set(sB);upSdf=true}for(let i=0;i<3;i++){const a=Math.random()*6.28,x=Math.cos(a)*bxv[0]*.9,y=Math.sin(a)*bxv[1]*.9;poke(x,y,1.4,.25,.35)}}
 if(uH>.5!==frame.h){frame.h=uH>.5;upSdf=true}blend();if(PT){for(const k in PC){const n=Array.isArray(PC[k])?PC[k].length:0;for(let i=0;i<n;i++)PC[k][i]+=(PT[k][i]-PC[k][i])*(1-Math.exp(-dt*5))}}
 if((idle-=dt)<0&&B>5.8){idle=1.6+Math.random()*2.4;const x=cam.x+(Math.random()-.5)*W*cam.z,y=cam.y+(Math.random()-.5)*H*cam.z;poke(x,y,.8,.10)}
 if(frog.on){frog.t+=dt;if(frog.t>=.95&&frog.on===1){frog.on=2;hit()}if(frog.t>2.1)frog.on=0}shake*=Math.exp(-dt*5);
 acc=Math.min(acc+dt,.05);while(acc>=1/60){step();acc-=1/60}float(dt);pack();
 for(let i=DR.length;i--;){const d=DR[i];d.vz-=34*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.z<0){if(d.r>.13)poke(d.x,d.y,.55,.10+d.r*.3,.12);DR.splice(i,1)}}
 for(let i=LE.length;i--;){const d=LE[i];d.a+=dt;d.v+=dt*(d.r>26?70:14);if(d.a>.35+d.w)d.y+=d.v*dt;if(d.a>1.9+d.w)LE.splice(i,1)}
 if(gl&&!frame.mute)paint();frames++}
// ------------------------------------------------------------ sound, off until asked for
let ac=null,snd=false;function noise(p,len,f0,f1){if(!snd||!ac)return;const n=ac.sampleRate*len|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2.2;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(f0,ac.currentTime);f.frequency.exponentialRampToValueAtTime(f1,ac.currentTime+len);g.gain.value=p;s.connect(f).connect(g).connect(ac.destination);s.start()}
const splash=p=>{noise(.5+p*.4,.7+p*.9,5200,240);if(snd&&ac){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,ac.currentTime);o.frequency.exponentialRampToValueAtTime(42,ac.currentTime+.22);g.gain.setValueAtTime(.7,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.3);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.32)}};
// ------------------------------------------------------------ fingers and mice
const wp=e=>[cam.x+(e.clientX-W/2)*cam.z,cam.y-(e.clientY-H/2)*cam.z],ui=t=>t.closest?.('a,button,input,select,textarea,label,summary,.panel,.deck>*,header,#know,footer,dialog,.m9');
const find=(x,y)=>{let b=null;for(const f of fl){const d=Math.hypot(f.x-x,f.y-y);if(d<f.r*(tall?1.5:1.25)&&(!b||d<b.d))b={f,d}}return b?.f};
let lastP=null,line=null,drawing=false;const inDraw=()=>{const r=$('#draw').getBoundingClientRect();return r.top<H*.35&&r.bottom>H*.75};
const chalk=$('#chalk'),path=$('#chalk path');
function show(){if(!line){chalk.classList.remove('on');return}chalk.classList.add('on');path.setAttribute('d','M'+line.map(([x,y])=>`${((x-cam.x)/cam.z+W/2).toFixed(1)} ${((cam.y-y)/cam.z+H/2).toFixed(1)}`).join('L'))}
function down(e){if(e.button||ui(e.target)||B<5.8)return;const[x,y]=wp(e),f=find(x,y);if(drawing||(inDraw()&&e.pointerType==='mouse'&&!f)){if(!drawing&&at(sd,x,y)<-3&&!e.shiftKey){poke(x,y,1.1,.5,.7);spray(x,y,9,7);lastP=[x,y];return}line=[[x,y]];show();return}
 if(f){grab={f,x,y,ox:x-f.x,oy:y-f.y};document.body.classList.add('hold')}else if(at(sd,x,y)<-.3){poke(x,y,1.05,.55,.75);spray(x,y,10,7.5);noise(.12,.25,3000,700)}lastP=[x,y]}
function move(e){const[x,y]=wp(e);if(line){const[zx,zy]=zone(),q=[C(x,-zx,zx),C(y,-zy,zy)],l=line[line.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>.5){line.push(q);show()}return}if(grab){grab.x=x;grab.y=y}else if(e.pointerType==='mouse')document.body.classList.toggle('can',B>5.8&&!ui(e.target)&&!!find(x,y));
 if(lastP&&B>5.8&&!grab){const d=Math.hypot(x-lastP[0],y-lastP[1]);if(d>.12){const n=Math.min(8,Math.ceil(d/.7));for(let i=1;i<=n;i++)poke(mix(lastP[0],x,i/n),mix(lastP[1],y,i/n),.75,C(d*.10,.02,.17)/Math.sqrt(n)*1.5,d>2.4?.12:0)}}lastP=[x,y]}
function up(){if(line){const L=line;line=null;show();finish(L)}if(grab){grab=null;document.body.classList.remove('hold')}}
function finish(L){if(L.length<8)return say('Go all the way around, like drawing a big circle.');let P=[];for(let i=0;i<72;i++){const f=i/72*L.length,a=f|0,b=(a+1)%L.length;P.push([mix(L[a][0],L[b][0],f-a),mix(L[a][1],L[b][1],f-a)])}for(let k=0;k<3;k++)P=P.map((p,i)=>{const a=P[(i+71)%72],b=P[(i+1)%72];return[(a[0]+p[0]*2+b[0])/4,(a[1]+p[1]*2+b[1])/4]});
 let A=0;for(let i=0;i<72;i++){const a=P[i],b=P[(i+1)%72];A+=a[0]*b[1]-b[0]*a[1]}if(Math.abs(A/2)<95)return say('That one is a bathtub. Try a bigger shape.');if(A<0)P.reverse();pick(null);setShape(P);say('That is your pool. Scroll down and we will build it.');mode(false)}
const say=t=>{$('#say').textContent=t};function mode(on){drawing=on;document.body.classList.toggle('drawing',on);const b=$('#pen');b.setAttribute('aria-pressed',on);b.textContent=on?'Cancel':'Draw it myself';if(on)say('Now draw one loop on the grass, all the way around.')}
function pick(k){$$('[data-shape]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shape===k))}
let ST={a:0,g:0,l:0};function stats(){let n=0;for(let i=0;i<N;i++)if(sB[i]<0)n++;const X=shape.map(p=>p[0]),Y=shape.map(p=>p[1]);bxv=[Math.max(...X.map(Math.abs))+1,Math.max(...Y.map(Math.abs))+1];ST={a:Math.round(n*CELL*CELL*FT*FT/5)*5,l:Math.round(Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y))*FT)};ST.g=Math.round(ST.a*4.5*7.48/500)*500;const f=x=>x.toLocaleString('en-US');$$('[data-a]').forEach(e=>e.textContent=f(ST.a));$$('[data-g]').forEach(e=>e.textContent=f(ST.g));$$('[data-l]').forEach(e=>e.textContent=f(ST.l));
 const x0=Math.min(...X)-2,y0=Math.min(...Y)-2,w=Math.max(...X)-x0+2,hh=Math.max(...Y)-y0+2;$$('.mini').forEach(s=>{s.setAttribute('viewBox',`${x0} ${-y0-hh} ${w} ${hh}`);s.innerHTML=`<path d="M${shape.map(p=>p[0].toFixed(1)+' '+(-p[1]).toFixed(1)).join('L')}Z"/>`})}
function setPal(k){pal=k;const p=PAL[k];PT=flat(p);PC||=flat(p);for(const[a,b]of[['--ac',p.ac],['--on',p.on],['--ink',p.ink],['--deep',p.deep],['--pale',p.pale],['--tile',p.t[0]]])root.style.setProperty(a,b);$('meta[name=theme-color]').content=p.deep;$$('[data-pal]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pal===k));$$('[data-paln]').forEach(e=>e.textContent=p.n);if(frames)for(let i=0;i<5;i++)poke(cam.x+(Math.random()-.5)*W*cam.z*.8,cam.y+(Math.random()-.5)*H*cam.z*.7,2.4,.5,.55)}
function measure(){for(const k of['draw','build']){const s=$('#'+k);s.style.setProperty('--ph',$('.panel',s).offsetHeight+'px')}for(const k in S)S[k]=k==='top'?0:$('#'+k).getBoundingClientRect().top+scrollY}
function layout(first){const w0=W,t0=tall;size();measure();if(first||tall!==t0){sdf(heroShape(),sH);floats();setShape(first||tall!==t0&&!own?fitZone(SHAPES[cur]()):shape,true)}else if(W!==w0)letters();lastMix=-1;scrolled()}
let own=false,cur='kidney';
// ------------------------------------------------------------ page
function wire(){
 $$('[data-pal]').forEach(b=>b.addEventListener('click',()=>setPal(b.dataset.pal)));
 $$('[data-shape]').forEach(b=>b.addEventListener('click',()=>{cur=b.dataset.shape;own=false;mode(false);pick(cur);setShape(fitZone(SHAPES[cur]()));say('This shape goes into your request, at the end of the page.')}));
 $('#pen').addEventListener('click',()=>mode(!drawing));
 let wt;$('#word').addEventListener('input',e=>{clearTimeout(wt);wt=setTimeout(()=>{word=e.target.value.toUpperCase().replace(/[^A-Z0-9 &'.!?-]/g,'');letters();const n=bxv;for(let i=0;i<4;i++)poke((Math.random()-.5)*n[0],(Math.random()-.5)*n[1],1.6,.35,.4)},220)});
 // hold to charge, let go to flop
 const f=$('#flop');let t0=0,raf;const go=()=>{const p=C((performance.now()-t0)/1100);f.style.setProperty('--p',p);if(t0)raf=requestAnimationFrame(go)};const st=()=>{if(t0||frog.on)return;t0=performance.now();f.classList.add('hot');go()},en=()=>{if(!t0)return;const p=.12+.88*C((performance.now()-t0)/1100);t0=0;cancelAnimationFrame(raf);f.classList.remove('hot');f.style.setProperty('--p',0);flop(p)};
 f.addEventListener('pointerdown',e=>{if(!e.button){f.setPointerCapture(e.pointerId);st()}});f.addEventListener('pointerup',en);f.addEventListener('pointercancel',()=>{t0=0;f.classList.remove('hot');f.style.setProperty('--p',0)});f.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();st()}});f.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();en()}});f.addEventListener('contextmenu',e=>e.preventDefault());f.addEventListener('click',e=>{if(e.detail===0&&!t0&&!frog.on)flop(.7)});
 $('#sun').addEventListener('click',e=>{flip^=1;});
 $('#snd').addEventListener('click',e=>{snd=!snd;if(snd){ac||=new(window.AudioContext||window.webkitAudioContext)();ac.resume();noise(.3,.5,3000,400)}e.currentTarget.setAttribute('aria-pressed',snd)});
 if(gl){addEventListener('pointerdown',down);addEventListener('pointermove',move,{passive:true});addEventListener('pointerup',up);addEventListener('pointercancel',()=>{if(line){line=null;show()}grab=null;document.body.classList.remove('hold')});
 addEventListener('touchstart',e=>{if(ui(e.target)||e.touches.length>1||B<5.8)return;const[x,y]=wp(e.touches[0]);if(drawing||find(x,y))e.preventDefault()},{passive:false})}
 addEventListener('resize',()=>{clearTimeout(wire.r);wire.r=setTimeout(()=>layout(),120)});addEventListener('scroll',()=>{if(drawing)mode(false)},{passive:true});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a){const s=$(a.getAttribute('href'));if(s){e.preventDefault();measure();const id=a.getAttribute('href').slice(1);scrollTo({top:id==='main'?0:S[id]+(id==='know'?0:4),behavior:calm?'auto':'smooth'});$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded',false)}}
  if(e.target.closest('[data-call]'))$('#demo').showModal()});
 $('#demo button').addEventListener('click',()=>$('#demo').close());$('#demo').addEventListener('click',e=>{if(e.target===$('#demo'))$('#demo').close()});
 $('#menu').addEventListener('click',e=>{const o=$('#nav').classList.toggle('open');e.currentTarget.setAttribute('aria-expanded',o)});addEventListener('keydown',e=>{if(e.key==='Escape'){$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded',false);if(drawing)mode(false)}});
 $('#quote').addEventListener('submit',e=>{e.preventDefault();let bad;$$('#quote [required]').forEach(i=>{const ok=i.value.trim()!=='';i.setAttribute('aria-invalid',!ok);$('.err',i.parentNode).hidden=ok;if(!ok)bad||=i});if(bad)return bad.focus();$('#quote').hidden=true;const d=$('#done');d.hidden=false;d.focus();if(gl&&!frog.on)flop(1)})}
async function start(){setPal(pal);try{if(!Q.has('off'))gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})}catch{}
 try{await document.fonts.load('40px "Bagel Fat One"','JUMP IN')}catch{}
 if(gl){try{IM=await Promise.all(['yard-day.webp','yard-night.webp','tex.webp','bits.webp'].map(f=>pic(window.IMG?.[f]||'img/'+f)))}catch{gl=null}}
 if(gl)gl.getExtension('OES_texture_float_linear');layout(true);pick(cur);wire();
 if(!gl){root.classList.add('flat');addEventListener('scroll',scrolled,{passive:true});scrolled();return}
 setup();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();run=false;root.classList.add('flat')});cv.addEventListener('webglcontextrestored',()=>{root.classList.remove('flat');setup();run=true;requestAnimationFrame(tick)});
 root.classList.add('live');window.pool={frame,sim(n,d=1/60){frame.mute=true;for(let i=1;i<n;i++)frame(d);frame.mute=false;frame(d)},setB(b){B=b},flop,cam,fl,setShape,frames:()=>frames,get res(){return res},poke,spray};if(Q.has('manual'))return;requestAnimationFrame(t=>{last=t;requestAnimationFrame(tick)});if(!calm)setTimeout(()=>{if(scrollY<H*.4&&!frog.on&&!frogF)flop(.55)},1500)}
start();

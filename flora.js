/* flora.js v1.27.0: built by build.mjs from the original, do not edit by hand */
(() => {
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const cards=()=>{const v=$$('.grid article:not([hidden])');return v.length?v:$$('.grid').slice(0,1)};
const GROWTH='flora:growth',PAGE='flora:page:'+(location.pathname.replace(/[/]+$/,'')||'/'),cw=()=>document.documentElement.clientWidth;let saved=null;
try{const s=JSON.parse(sessionStorage.getItem(GROWTH)||'null');sessionStorage.removeItem(GROWTH);if(s&&Date.now()-s.t<6e4&&s.w===cw())saved=s.g;
else if((performance.getEntriesByType('navigation')[0]||{}).type==='back_forward'){const p=JSON.parse(sessionStorage.getItem(PAGE)||'null');if(p&&p.w===cw())saved=p.g}}catch(_){}
if(!document.getElementById('gl'))return; // no flora canvas on this page: do nothing (the original throws on cv.hidden)
const takeGrowth=()=>{const g=saved;saved=null;return g};
let FT=1e9;const foot=()=>{const e=$('.footer_social');if(!e)return 1e9;return e.getBoundingClientRect().bottom+scrollY+40};
window.MN=window.MN||{on:false};
/* ---------- living plants: WebGL2, every petal and leaf is its own curved sheet ---------- */
const still=matchMedia('(prefers-reduced-motion:reduce)'),cv=$('#gl'),rnd=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0,(s^s>>>14)>>>0)/4294967296);
const mix=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>t*t*(3-2*t),D2R=Math.PI/180;
const VS=`#version 300 es
in vec2 g;in vec4 i0,i1,i2,i3,i4;uniform vec4 uV;out vec2 vP;out vec3 vN;flat out vec2 vC;flat out vec4 vT;
void main(){float a=i2.x,c=i2.y;if(abs(c)<.01)c=.01;float v=g.y-i3.z,th=a+c*v;
vec3 A=normalize(i1.xyz),E=normalize(cross(A,vec3(1,0,0))),F=cross(A,E),R=cos(i1.w)*E+sin(i1.w)*F,T=cross(A,R);
float rd=(cos(a)-cos(th))/c,ax=(sin(th)-sin(a))/c,w=i2.w*i0.w;vec3 N=-cos(th)*R+sin(th)*A;
vec3 P=i0.xyz+A*(i3.w+ax*i0.w)+R*rd*i0.w+T*g.x*w+N*i2.z*g.x*g.x*w;
vN=normalize(N-T*2.*i2.z*g.x);vP=g;vC=i3.xy;vT=i4;
gl_Position=vec4(P.x/uV.x*2.-1.,1.-(P.y-uV.z)/uV.y*2.,-P.z/3000.,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 vP;in vec3 vN;flat in vec2 vC;flat in vec4 vT;uniform sampler2D uA;out vec4 o;
void main(){bool f=vN.z>0.;float c=f?vC.x:vC.y;vec2 u=vec2(vP.x*.5+.5,1.-vP.y)*.96875+.015625;u=(u+vec2(mod(c,8.),floor(c/8.)))/vec2(8.,6.);
vec4 t=texture(uA,u);float a=clamp((t.a-.5)/max(fwidth(t.a),.04)+.5,0.,1.);if(a<.02)discard;
vec3 n=f?vN:-vN;float l=dot(n,normalize(vec3(-.45,-.62,.64)));
float s=(.70+.36*max(l,0.)+.05*l)*mix(vT.a,1.,smoothstep(.05,.62,vP.y))*(f?1.:.95);
vec3 c3=clamp(t.rgb,.001,1.)*vT.rgb,k=pow(c3,vec3(1.+(1.-min(s,1.))*1.9))*mix(1.,s,.28);o=vec4(min(k,1.)*a,a);}`;
const VL=`#version 300 es
in vec4 p0;in vec4 p1;uniform vec4 uV;uniform vec4 uG;uniform float uZ,uT;out vec2 v;out float vH;
void main(){float s=p1.x,r=clamp((uG.x-s)/90.,0.,1.),w=p1.y*pow(r,.55);vec2 q=p0.xy+p0.zw*w*p1.z;float k=s/uG.z;q.x+=uG.y*k*k;vH=fract(p1.w);if(p1.w>0.){w*=smoothstep(-2.,16.,s);q=p0.xy+p0.zw*w*p1.z;q.x+=(sin(uT*1.15+p1.w*6.3+p0.x*.008)*7.+sin(uT*.45+p0.x*.004)*11.)*k*k;}v=vec2(p1.z,uG.x-s);
gl_Position=vec4(q.x/uV.x*2.-1.,1.-(q.y-uV.z)/uV.y*2.,-uZ/3000.,1);}`;
const FL=`#version 300 es
precision highp float;in vec2 v;in float vH;uniform vec3 uC[3];out vec4 o;void main(){if(v.y<0.)discard;float x=v.x+.3;vec3 c=mix(uC[1],uC[2],clamp(1.-x*x*2.2,0.,1.));c=mix(c,uC[0],smoothstep(.45,1.,abs(v.x)));o=vec4(c*(1.+(vH-.5)*.55*step(.001,vH)),1);}`;
let wist=[],grass=[],falls=[],nextFall=9;
let gl,pP,pL,uP,uL,vaP,bI,tex=false,W=0,H=0,D=1,scale=1,ivy=[],flowers=[],ok=false;
const MAXI=9000,buf=new Float32Array(MAXI*20);let nI=0;
const put=(x,y,z,s,ax,ay,az,ph,al,cu,cup,w,c,b,v0,h,r,g,bl,ao)=>{if(nI>=MAXI)return;buf.set([x,y,z,s,ax,ay,az,ph,al,cu,cup,w,c,b,v0,h,r,g,bl,ao],nI++*20)};
let PSC=null,UNI=null;function boot(){
  gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return false;
  PSC=gl.getExtension('KHR_parallel_shader_compile');const prog=(v,f,at)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!PSC&&!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}at.forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(PSC)return p;if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
  pP=prog(VS,FS,['g','i0','i1','i2','i3','i4']);pL=prog(VL,FL,['p0','p1']);
  UNI=()=>{uP={V:gl.getUniformLocation(pP,'uV')};uL={};for(const n of['uV','uG','uZ','uC','uT'])uL[n]=gl.getUniformLocation(pL,n)};if(!PSC)UNI();
  const NX=6,NY=9,v=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)for(const[a,b]of[[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])v.push((i+a)/NX*2-1,(j+b)/NY);
  vaP=gl.createVertexArray();gl.bindVertexArray(vaP);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);vaP.n=v.length/2;
  bI=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bI);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(i+1,1)}
  gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.clearColor(0,0,0,0);
  const SRC=window.FLORA_IMG||'https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.27.0/flora-2k.webp',LO=window.FLORA_IMG_LO||'https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.27.0/flora-lo.webp',T0=[];let hiOn=false;const up=(im,hi)=>{if(hiOn)return;const T=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,hi?5:3);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,hi?5:3);const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameteri(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4);tex=true;T0.forEach(o=>gl.deleteTexture(o));T0.length=0;T0.push(T);if(hi)hiOn=true};const im=new Image;im.crossOrigin='anonymous';const hi=()=>{if(!im.src&&document.documentElement.clientWidth>479)im.src=SRC};const TS=performance.now(),late=f=>{const w=Math.max(0,5200-(performance.now()-TS));setTimeout(()=>(window.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):f()),w)};im.onload=()=>{(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>tex?late(()=>up(im,1)):up(im,1))};const lo=new Image;lo.crossOrigin='anonymous';lo.fetchPriority='high';lo.onload=()=>{up(lo,0);hi()};lo.onerror=hi;lo.src=LO;setTimeout(hi,2500);
  return true}
/* geometry of stems */
const spline=(P,step)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(i-1,0)],b=P[i],c=P[i+1],d=P[Math.min(i+2,P.length-1)],n=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step));for(let j=0;j<n;j++){const t=j/n,f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);o.push([f(0),f(1)])}}o.push(P[P.length-1]);return o};
const arc=P=>{let s=0;return P.map((p,i)=>(i&&(s+=Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])),s))};
const strip=(out,P,S,s0,w0,w1,id=0)=>{const N=P.map((p,i)=>{const a=P[Math.max(i-1,0)],b=P[Math.min(i+1,P.length-1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[-y/l,x/l]}),L=S[S.length-1]||1;
  for(let i=0;i<P.length-1;i++){const q=(k,d)=>out.push(P[k][0],P[k][1],N[k][0],N[k][1],s0+S[k],mix(w0,w1,S[k]/L),d,id);q(i,-1);q(i,1);q(i+1,-1);q(i+1,-1);q(i,1);q(i+1,1)}};
const vao=o=>{const a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o),gl.STATIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}gl.bindVertexArray(null);a.b=b;a.n=o.length/8;return a};
function makeIvy(way,opt){
  const r=rnd(opt.seed),k=opt.k,P=spline(way,9),o=[],leaves=[];
  let S=arc(P);P.forEach((p,i)=>{const s=S[i],f=opt.root?cl((s-40)/160)*.6:1;p[0]+=(Math.sin(s*.021/k+opt.seed)*5+Math.sin(s*.0083/k)*9)*k*f;p[1]+=Math.cos(s*.017/k)*4*k*f});S=arc(P);const L=S[S.length-1];
  const dir=(P,i)=>{const a=P[Math.max(i-2,0)],b=P[Math.min(i+2,P.length-1)];return Math.atan2(b[1]-a[1],b[0]-a[0])};
  const leafAt=(x,y,a,side,s,size,young)=>{const t=a+side*(.75+r()*.65),pl=size*(.22+r()*.22),q=[[x,y],[x+Math.cos(t)*pl*.6,y+Math.sin(t)*pl*.6+1],[x+Math.cos(t)*pl,y+Math.sin(t)*pl+pl*.12]];strip(o,q,arc(q),s,1.5*k,1*k);
    const g=r();leaves.push({x:q[2][0],y:q[2][1],a:t+(r()-.5)*.5+side*.15,s:s+pl,size,c:opt.jas?44:young?11:g<.42?8:g<.76?9:10,z:r()*26,tx:(r()-.5)*.55,ty:(r()-.5)*.5,sh:.84+r()*.22,ph:r()*6.3})};
  const run=(P,S,s0,big,small,gap,yt)=>{let next=gap*(.3+r()*.4),side=r()<.5?-1:1;const L=S[S.length-1];for(let i=1;i<P.length;i++)if(S[i]>=next){const f=S[i]/L,z=mix(big,small,yt?f:r()*.75)*(.8+r()*.35);leafAt(P[i][0],P[i][1],dir(P,i),side,s0+S[i],z,yt&&f>.72);side=r()<.82?-side:side;next+=gap*(.55+r()*.75)*mix(1,.62,yt?f:0)}};
  const J=opt.jas,fl=[],cluster=(x,y,a,s,n,b)=>{const mine=[];for(let m=0;m<n;m++){const bud=m>0&&r()<.55;let t=a+(r()-.5)*1.5;const d=(bud?10+r()*16:16+r()*18)*k,R0=(bud?24:46)*k;if(opt.keep){const bad=u=>opt.keep(x+Math.cos(u)*(d+R0*.7),y+Math.sin(u)*(d+R0*.7));if(bad(t)){t=2*(b??a)-t+Math.PI;if(bad(t))continue}}{const near=u=>mine.some(f=>Math.hypot(x+Math.cos(u)*d-f.x,y+Math.sin(u)*d-f.y)<(R0+(f.bud?24:46)*k)*.62);if(near(t)){const t2=2*a-t;if(!near(t2))t=t2;else if(!bud)continue}}const fx=x+Math.cos(t)*d,fy=y+Math.sin(t)*d,FR=(bud?18+r()*6:34+r()*12)*k;if(opt.seam&&Math.abs(fx-opt.seam)<FR*1.15+4*k)continue;const q=[[x,y],[(x+fx)/2,(y+fy)/2-3*k],[fx,fy]];strip(o,q,arc(q),s,1*k,.6*k);
    fl.push({x:fx,y:fy,s:s+d,R:FR,A:[(r()-.5)*.7,(r()-.5)*.6-.15,1],B:[Math.cos(t)*.9,Math.sin(t)*.9-.35,.5],ph:r()*6.3,z:34+r()*24,bud});mine.push(fl[fl.length-1])}},
   tip=(x,y,t,s,sd)=>{const q=[[x,y]];let u=t,cu=.02;for(let m=0;m<22;m++){u+=sd*cu;cu+=.009;x+=Math.cos(u)*4.6*k;y+=Math.sin(u)*4.6*k;q.push([x,y])}const qs=arc(q);strip(o,q,qs,s,1.1*k,.35*k);
    for(const j of[6,13])leafAt(q[j][0],q[j][1],Math.atan2(q[j+1][1]-q[j][1],q[j+1][0]-q[j][0]),j===6?sd:-sd,s+qs[j],(j===6?22:15)*k,true);
    for(const j of[9,16,21]){const a=Math.atan2(q[j][1]-q[j-1][1],q[j][0]-q[j-1][0])+sd*(j===21?0:-1.1),e=[q[j][0]+Math.cos(a)*9*k,q[j][1]+Math.sin(a)*9*k];strip(o,[q[j],e],[0,9*k],s+qs[j],.6*k,.4*k);fl.push({x:e[0],y:e[1],s:s+qs[j]+9*k,R:(10+r()*4)*k,A:[0,0,1],B:[Math.cos(a)*.9,Math.sin(a)*.9,.45],ph:r()*6.3,z:40,bud:true})}};
  if(J){strip(o,P,S,0,2.9*k,1.1*k);run(P,S,0,58*k,36*k,44*k,false);for(let s=150*k;s<L-120*k;s+=(170+r()*150)*k){const i=S.findIndex(v=>v>=s),a=dir(P,i)+(r()<.5?-1.4:1.4);cluster(P[i][0],P[i][1],a,S[i],1+(r()*3|0),dir(P,i))}
    const n=P.length-1;if(!opt.noTip)tip(P[n][0],P[n][1],dir(P,n),L,r()<.5?-1:1)}
  else{strip(o,P,S,0,(opt.root?2.9:3.6)*k,(opt.root?1.1:2)*k);if(opt.root)run(P,S,0,52*k,21*k,31*k,true);else run(P,S,0,62*k,34*k,33*k,false)}
  let bs=opt.root&&!opt.br?1e9:opt.branch*.35,sd=1;while(bs<L-60){const i=S.findIndex(v=>v>=bs);if(i<0)break;if(opt.skip&&opt.skip(P[i][0],P[i][1])){bs+=opt.branch*.3;continue}const a=dir(P,i),len=(J?90+r()*110:130+r()*150)*k;let x=P[i][0],y=P[i][1],t=a+sd*(.8+r()*.4);const B=[[x,y]];for(let j=0;j<16;j++){t+=(Math.PI/2-t)*.05-sd*.03+(r()-.5)*.22;x+=Math.cos(t)*len/16;y+=Math.sin(t)*len/16;B.push([x,y])}
    const bS=arc(B);if(J){strip(o,B,bS,S[i],1.9*k,1.1*k);run(B,bS,S[i],46*k,26*k,30*k,true);if(r()<.6)cluster(B[8][0],B[8][1],t-sd*1.2,S[i]+bS[8],1+(r()*2|0));tip(B[16][0],B[16][1],t,S[i]+bS[16],-sd)}else{strip(o,B,bS,S[i],2.4*k,1*k);run(B,bS,S[i],46*k,17*k,23*k,true);const e=B[16];leafAt(e[0],e[1],t,.1,S[i]+bS[16],17*k,true)}
    if(r()<.75&&!J){const j=4+(r()*5|0),q=[];let u=t-sd*1.2,c=B[j].slice(),cu=.1;for(let m=0;m<34;m++){q.push(c.slice());u-=sd*cu;cu+=.013;c[0]+=Math.cos(u)*3.4*k;c[1]+=Math.sin(u)*3.4*k}strip(o,q,arc(q),S[i]+bS[j],1.1*k,.6*k)}
    sd=-sd;bs+=opt.branch*(.6+r()*.7)}
  let m=-1e9;const top=P.map(p=>m=Math.max(m,p[1]));
  return{va:vao(o),leaves,P,S,L,top,front:0,k,root:opt.root,fl,col:J?C_STEM:C_WOOD}}
function makeMag(way,opt){const r=rnd(opt.seed),k=opt.k,P=spline(way,8),o=[],leaves=[],tips=[];let S=arc(P);P.forEach((p,i)=>{p[1]+=Math.sin(S[i]*.012/k+1)*5*k});S=arc(P);const L=S[S.length-1];
  strip(o,P,S,0,7.5*k,2.6*k);const end=Math.atan2(P[P.length-1][1]-P[P.length-3][1],P[P.length-1][0]-P[P.length-3][0]);tips.push({x:P[P.length-1][0],y:P[P.length-1][1],s:L,a:end,fl:1});
  for(const[f,side,len,fl]of opt.tw){const i=S.findIndex(v=>v>=f*L),a=Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0]);let x=P[i][0],y=P[i][1],t=-Math.PI/2+side*(.75+r()*.3);const B=[];for(let j=0;j<=12;j++){B.push([x,y]);t+=(-Math.PI/2-t)*.09+(r()-.5)*.1;x+=Math.cos(t)*len*k/12;y+=Math.sin(t)*len*k/12}
    const bS=arc(B);strip(o,B,bS,S[i],3.6*k,1.5*k);tips.push({x:B[12][0],y:B[12][1],s:S[i]+bS[12],a:t,fl});
    for(const j of[4,8,11])if(r()<.75)leaves.push({x:B[j][0],y:B[j][1],a:t+(r()<.5?-1:1)*(.8+r()*.4),s:S[i]+bS[j],size:(30+r()*16)*k,c:44,z:r()*10,tx:(r()-.5)*.4,ty:(r()-.5)*.4,sh:.9+r()*.15,ph:r()*6.3})}
  for(const q of tips)if(!q.fl)leaves.push({x:q.x,y:q.y,a:q.a,s:q.s,size:30*k,c:40,bud:1,z:20,tx:0,ty:0,sh:1,ph:r()*6.3});
  for(let s=90*k;s<L-60;s+=(120+r()*110)*k){const i=S.findIndex(v=>v>=s),a=Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0]);leaves.push({x:P[i][0],y:P[i][1],a:a+(r()<.5?-1:1)*1.3,s,size:(18+r()*8)*k,c:40,bud:1,z:20,tx:0,ty:0,sh:.95,ph:r()*6.3})}
  let m=-1e9;const top=P.map(p=>m=Math.max(m,p[1]));return{va:vao(o),leaves,P,S,L,top,front:0,k,fl:[],tips,col:C_WOOD}}
/* flowers: rings of petals, closed and open poses */
const PEONY=[[7,1,.60,74,.30,.10,1,0],[8,.96,.60,64,.22,.16,1,.10],[9,.88,.58,53,.10,.22,0,.22],[10,.77,.56,42,0,.26,0,.36],[10,.64,.54,31,-.15,.28,0,.5],[9,.5,.5,20,-.3,.3,2,.64],[7,.37,.46,10,-.3,.3,2,.76]],
 RANUN=[[8,1,.62,80,-.15,.16,5,0],[9,.95,.62,73,-.3,.2,5,.06],[9,.88,.62,65,-.4,.24,4,.14],[10,.80,.6,57,-.5,.28,4,.23],[10,.70,.6,49,-.6,.3,4,.33],[10,.60,.58,41,-.7,.32,6,.43],[9,.5,.56,32,-.8,.34,6,.53],[8,.39,.54,23,-.9,.36,6,.63],[7,.28,.52,14,-1,.36,6,.72]];
const petals=(type,seed)=>{const r=rnd(seed),o=[],R=type?RANUN:PEONY;R.forEach(([n,l,w,a,cu,cup,c,d],k)=>{const off=r()*6.3;for(let i=0;i<n;i++){const v=r(),q=k/(R.length-1),pick=type?c:(c===1?(v<.6?1:0):c===0?(v<.65?0:v<.85?1:2):(v<.5?2:0));
   let t=.94+r()*.1,T=[t,t,t];if(type&&k>6)T=[.62*t,.78*t,.45*t];if(!type)T=[t,t*mix(1,.93,q),t*mix(1,.95,q)];
   o.push({ph:off+(i+(r()-.5)*.35)/n*2*Math.PI,l:l*(.93+r()*.14),w:w*(.92+r()*.16),a:(a+(r()-.5)*9)*D2R,cu:cu+(r()-.5)*.22,cup:cup*(.7+r()*.6),c:pick,b:type?7:3,T,ao:mix(.72,.42,q),d,q,j:r()*6.3})}});
   const st=type?16:34;for(let i=0;i<st;i++)o.push({st:1,ph:r()*6.3,l:(type?.17:.33)*(.8+r()*.4),w:.5,a:(type?5+r()*28:6+r()*40)*D2R,cu:.2,cup:0,c:15,b:15,T:type?[.5,.72,.32]:[1,1,1],ao:.7,d:.7,q:1,j:r()*6.3});return o};
/* cosmos and gerbera: flat rays around a golden dome */
const RAYS={2:[[8,1,.345,81,-.16,.10,0]],3:[[17,1,.130,84,-.16,.16,0],[17,.93,.128,77,-.20,.16,.05],[15,.78,.118,68,-.24,.18,.12],[18,.40,.060,60,.10,.2,.34]],4:[[18,1,.138,86,-.10,.14,0],[17,.91,.130,79,-.16,.14,.08]]},
 rays=(kind,seed)=>{const type=kind===5?4:kind,r=rnd(seed),o=[],dark=seed%2,c0=type===4?30:type===2?(dark?26:25):23,b0=type===4?31:type===2?c0:24,gap=[.6,2.3,4.1,5.4][seed/43-1|0],gw=[.7,1.15,.9,1.3][seed/43-1|0],miss=a=>{const d=Math.abs(((a-gap)%6.283+9.425)%6.283-3.1416);return d<gw||r()<.14};RAYS[type].forEach(([n,l,w,a,cu,cup,d],k)=>{const off=r()*6.3;for(let i=0;i<n;i++){const t=(k>2?.80:.93)+r()*.12,pa=off+(i+(r()-.5)*(type===2?.28:type===4?.34:.5))/n*2*Math.PI;if(kind===5&&miss(pa))continue;
   o.push({ph:pa,l:l*(.90+r()*.16),w:w*(.9+r()*.2),a:(a+(r()-.5)*(type===2?16:9))*D2R,cu:cu+(r()-.5)*.26,cup:cup*(.5+r()),c:c0,b:b0,T:[t,t,t],ao:.62,d,q:k*.12,j:r()*6.3})}});
   const n=type===2?46:84,L=type===2?.215:type===4?.26:.27;for(let i=0;i<n;i++){const f=Math.sqrt((i+.5)/n),core=type===3&&f<.52;o.push({st:1,ph:i*2.39996,l:L*(.9+r()*.2),w:type===2?.20:.15,a:(4+f*80)*D2R,cu:.15,cup:0,c:29,b:29,T:core?[.46,.30,.20]:type===3&&f>.88?[1,.72,.55]:[1,.97,.86],ao:.85,d:.5+f*.2,q:1,j:r()*6.3})}return o};
/* magnolia: three whorls of long cupped tepals, white inside, flushed pink outside */
const MAG=[[3,.66,.48,58,-.05,.22,0],[3,1,.50,30,-.30,.34,.08],[3,.94,.46,16,-.42,.36,.18]],
 mag=seed=>{const r=rnd(seed),o=[];MAG.forEach(([n,l,w,a,cu,cup,d],k)=>{const off=k*1.05+r()*.3;for(let i=0;i<n;i++){const t=.96+r()*.07;o.push({ph:off+(i+(r()-.5)*.25)/n*6.283,l:l*(.92+r()*.14),w:w*(.9+r()*.2),a:(a+(r()-.5)*10)*D2R,cu:cu+(r()-.5)*.2,cup:cup*(.7+r()*.6),c:38,b:39,T:[t,t,t],ao:mix(.78,.5,k/2),d,q:k/2,j:r()*6.3})}});
  for(let i=0;i<14;i++)o.push({st:1,ph:r()*6.3,l:.2*(.8+r()*.4),w:.5,a:(6+r()*22)*D2R,cu:.2,cup:0,c:15,b:15,T:[.86,.52,.62],ao:.7,d:.6,q:1,j:r()*6.3});return o};
/* garden rose: cupped wavy petals around a few stamens */
const ROSE=[[6,1,.74,80,-.16,.26,33,0],[6,.95,.72,72,-.06,.28,33,.05],[7,.86,.70,61,.10,.32,32,.13],[7,.74,.66,49,.28,.36,32,.22],[7,.60,.62,37,.46,.40,32,.32],[6,.46,.58,25,.60,.42,34,.43],[5,.33,.54,13,.62,.42,34,.54]],
 rose=seed=>{const r=rnd(seed),o=[];ROSE.forEach(([n,l,w,a,cu,cup,c,d],k)=>{const off=r()*6.3,q=k/6;for(let i=0;i<n;i++){const t=.95+r()*.09;o.push({ph:off+(i+(r()-.5)*.4)/n*6.283,l:l*(.91+r()*.17),w:w*(.9+r()*.2),a:(a+(r()-.5)*13)*D2R,cu:cu+(r()-.5)*.34,cup:cup*(.5+r()*.9),c:r()<.16&&c<34?65-c:c,b:35,T:[t,t*mix(1,.97,q),t*mix(1,.92,q)],ao:mix(.74,.44,q),d,q,j:r()*6.3})}});
  for(let i=0;i<22;i++)o.push({st:1,ph:r()*6.3,l:.30*(.75+r()*.4),w:.5,a:(5+r()*34)*D2R,cu:.2,cup:0,c:15,b:15,T:[1,.94,.72],ao:.75,d:.6,q:1,j:r()*6.3});return o};
const bank=[[1,2,3].map(s=>petals(0,s*97)),[1,2,3].map(s=>petals(1,s*131)),[1,2,3,4].map(s=>rays(2,s*53)),[1,2,3].map(s=>rays(3,s*71)),[1,2,3,4].map(s=>rays(4,s*37)),[1,2,3,4].map(s=>rays(5,s*43)),[1,2,3].map(s=>rose(s*59)),[1,2,3].map(s=>mag(s*67))];
function makeFlower(f){ // f: type,x,y,R,base:[x,y],bend,max,ax,ay,delay,leaves
  const r=rnd(f.seed),[bx,by]=f.base,mx=(bx+f.x)/2+(f.bend||0),my=(by+f.y)/2,P=[];
  const ex=f.x,ey=f.y;if(f.way){const w=spline(f.way,6),sw=arc(w),l=sw[sw.length-1];for(let i=0,j=0;i<=40;i++){while(j<w.length-1&&sw[j]<l*i/40)j++;P.push(w[j].slice())}}else for(let i=0;i<=40;i++){const t=i/40,u=1-t;P.push([u*u*bx+2*u*t*mx+t*t*ex,u*u*by+2*u*t*my+t*t*ey])}
  const S=arc(P),L=S[40],o=[],lv=[];const wild=f.type>1,th=f.stem||(f.type===2?.62:f.type===3?1.15:1);strip(o,P,S,0,(f.R*.034+1.4)*th,(f.R*.026+1)*th);
  if(f.thorns)for(let k=4,d=1;k<37;k+=2+(r()*2|0),d=-d){const a=P[k-1],b=P[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,z=f.thorns*(.8+r()*.5),e=2.2*th,q=[[P[k][0]-ty*d*e,P[k][1]+tx*d*e],[P[k][0]-ty*d*(e+z*.6)-tx*z*.1,P[k][1]+tx*d*(e+z*.6)-ty*z*.1],[P[k][0]-ty*d*(e+z)-tx*z*.45,P[k][1]+tx*d*(e+z)-ty*z*.45]];strip(o,q,arc(q),S[k],z*.34,.2)}
  const n=f.leaves??3;for(let i=0;i<n;i++){const k=f.type===3?3+i*2:Math.round(mix(wild?7:9,30,n<2?.5:i/(n-1))),a=Math.atan2(P[k+1][1]-P[k][1],P[k+1][0]-P[k][0]),sd=(i+(f.seed&1))%2?1:-1;lv.push({k,s:S[k],a:a+sd*(.75+r()*.3),size:f.R*(f.type===3?2.1:f.type===2?2:f.type===6?1.85*(f.lk||1):1)*mix(1.25,.8,i/n)*(.9+r()*.2),c:f.lc??[12,13,27,28,12,12,36,14][f.type],ph:r()*6})}
  if(f.tip){const a=Math.atan2(P[40][1]-P[37][1],P[40][0]-P[37][0]);lv.push({k:39,s:S[39],a,size:f.tip,c:f.lc??44,ph:r()*6,tip:1})}
  return{...f,va:vao(o),P,S,L,lv,pet:bank[f.type][f.seed%bank[f.type].length],front:0,b:0,on:false,wait:f.delay||0,tx:0,ty:0,ang:0,av:0,max:f.max??1,ph:r()*6.3}}
/* wisteria: a woody vine, feathered leaves and hanging racemes of pea flowers */
const up=a=>{const l=Math.hypot(a[1],a[2])||1,e=[0,a[2]/l,-a[1]/l],f=[a[1]*e[2]-a[2]*e[1],-a[0]*e[2],a[0]*e[1]];return Math.atan2(-f[1],-e[1])};
function makeWist(way,opt){ // opt: k size, seed, hang:[[x,length,delay]]
  const r=rnd(opt.seed),k=opt.k,P=spline(way,8),o=[],lf=[],rac=[];
  let S=arc(P);P.forEach((p,i)=>{p[1]+=Math.sin(S[i]*.016/k)*6*k+Math.sin(S[i]*.041/k)*2.4*k;p[0]+=Math.cos(S[i]*.019/k)*3*k});S=arc(P);const L=S[S.length-1];
  strip(o,P,S,0,6.4*k,2.2*k);const tw=P.map((p,i)=>{const a=P[Math.max(i-1,0)],b=P[Math.min(i+1,P.length-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=Math.sin(S[i]*.026/k+1)*8.5*k;return[p[0]-(b[1]-a[1])/l*w,p[1]+(b[0]-a[0])/l*w]});strip(o,tw,arc(tw),30,3*k,1.2*k);
  const comp=(x,y,a,s,len)=>{const n=4+(r()*2|0),q=[];let t=a,X=x,Y=y;for(let i=0;i<=14;i++){q.push([X,Y]);t+=(Math.PI/2-t)*.055;X+=Math.cos(t)*len/14;Y+=Math.sin(t)*len/14}const qs=arc(q);strip(o,q,qs,s,1.5*k,.8*k);
    const add=(i,da,z)=>{const j=Math.min(i,13),t=Math.atan2(q[j+1][1]-q[j][1],q[j+1][0]-q[j][0]);lf.push({x:q[i][0],y:q[i][1],a:t+da,s:s+qs[i],size:z,ph:r()*6,tx:(r()-.5)*.5,ty:(r()-.5)*.5,sh:.86+r()*.2,z:r()*16})};
    for(let i=0;i<n;i++){const j=Math.round(mix(4,12.5,i/(n-1)));for(const d of[-1,1])add(j,d*(1.02-i*.06),len*mix(.40,.33,i/n)*(.9+r()*.2))}add(14,0,len*.40)};
  const yAt=x=>{let b=0;P.forEach((p,i)=>{if(Math.abs(p[0]-x)<Math.abs(P[b][0]-x))b=i});return b};
  for(let s=26*k;s<L-8;s+=(58+r()*46)*k){const i=S.findIndex(v=>v>=s),a=Math.atan2(P[Math.min(i+2,P.length-1)][1]-P[i][1],P[Math.min(i+2,P.length-1)][0]-P[i][0]);comp(P[i][0],P[i][1],a+(r()<.5?-.55:.75)+(r()-.5)*.5,S[i],(84+r()*44)*k)}
  for(const[hx,len,dl]of opt.hang){const i=opt.side?S.findIndex(v=>v>=hx*L):yAt(hx),x0=P[i][0],y0=P[i][1],q=[],bow=(r()-.5)*16*k;for(let j=0;j<=26;j++){const t=j/26;q.push([x0+Math.sin(t*Math.PI)*bow+(1-Math.exp(-t*7))*9*k*(r()<.5?.9:1.1),y0+t*len])}
    const qs=arc(q),RL=qs[26],g=[],fl=[];strip(g,q,qs,0,2.5*k,.9*k);let th=r()*6;const n=Math.round(len/(4.5*k));
    for(let m=0;m<n;m++){const t=mix(.10,.985,m/(n-1)),s=t*RL,j=Math.min(25,qs.findIndex(v=>v>=s)-1),e=Math.max(j,0);th+=2.39996;const sx=Math.sin(th),cz=Math.cos(th),wd=(t<.22?mix(.62,1,(t-.1)/.12):Math.pow(1-(t-.22)/.78,.6))*37*k*(.86+r()*.24)+4*k,x=q[e][0]+sx*wd,y=q[e][1]+wd*.34+4*k;
      const pd=[[q[e][0],q[e][1]],[q[e][0]+sx*wd*.5,q[e][1]+1],[x,y]];if(cz>-.35)strip(g,pd,arc(pd),s,1.05*k,.8*k);
      const A=[sx*.85+(r()-.5)*.3,.26+(r()-.5)*.25,cz*.8+.55];fl.push({dx:x-x0,dy:y-y0,z:70+cz*wd*.9,s,t,A,up:up(A)+(r()-.5)*.3,R:mix(33,19,Math.pow(t,1.3))*k*(.92+r()*.16),max:t<.64?1:cl(1-(t-.64)/.18)*.9,age:0,ph:r()*6.3,sh:.93+r()*.12})}
    rac.push({va:vao(g),x:x0,y:y0,len:RL,s:S[i],fl,front:0,wait:dl,ph:r()*6.3})}
  let m=-1e9;const top=P.map(p=>m=Math.max(m,p[1]));return{va:vao(o),P,S,L,top,front:0,k,lf,rac,h:opt.blue?4:0,y0:Math.min(...P.map(p=>p[1])),bot:Math.max(...P.map(p=>p[1]),...rac.map(q=>q.y+q.len))+60}}
const pea=(x,y,z,R,A,u,o,sh,wob=0,h=0)=>{ // banner, two wings with the keel between them, calyx
  put(x,y,z,R*mix(.80,1.02,o),A[0],A[1],A[2],u+wob,mix(.10,1.42,o),mix(-.25,.42,o),mix(.55,-.12,o),mix(.36,.64,o),16+h,17+h,0,0,sh,sh,sh,.9);
  for(const d of[-1,1])put(x,y,z,R*mix(.74,.80,o),A[0],A[1],A[2],u+Math.PI+d*mix(.9,.46,o),mix(.10,.52,o),mix(-.2,-.5,o),.62,.40,18+h,18+h,0,0,sh,sh,sh,.95);
  if(o<.85||A[2]<.55)for(let j=0;j<3;j++)put(x,y,z,R*.30,A[0],A[1],A[2],u+j*2.09,.75,-.6,.4,.6,14,14,0,-R*.04,.86,.52,.5,.7)};
/* meadow at the very bottom */
function makeGrass(w,base,k,seed){const r=rnd(seed),L=[[],[],[]];L.forEach((o,l)=>{const step=[3.6,4.2,5.4][l]*k;for(let x=-20;x<w+20;x+=step*(.5+r())){const tuft=.72+.28*Math.sin(x*.011+l*2)+.16*Math.sin(x*.031+l),h=[255,200,140][l]*k*tuft*(.6+r()*.6),ln=(r()-.5)*1.25,q=[];let t=-Math.PI/2+ln*.22,X=x,Y=base+14;for(let i=0;i<=7;i++){q.push([X,Y]);t+=ln*.15;X+=Math.cos(t)*h/7;Y+=Math.sin(t)*h/7}strip(o,q,arc(q),0,[3.6,4.1,4.6][l]*k,.3,1+Math.floor(r()*6)+.02+r()*.96)}});return{y:base-300*k,va:L.map(vao),front:0,max:330*k,k,b:base}}
function makeTufts(spots,k,seed){const r=rnd(seed),L=[[],[],[]];for(const[x0,y0,w]of spots)for(let n=0;n<w*.62;n++){const l=n%3,g=(r()+r()+r())/1.5-1,h=[120,92,62][l]*k*(1-Math.abs(g)*.55)*(.55+r()*.6),ln=g*1.1+(r()-.5)*.7,q=[];let t=-Math.PI/2+ln*.3,X=x0+g*w*.5,Y=y0+6+(1-g*g)*9+r()*5;for(let i=0;i<=7;i++){q.push([X,Y]);t+=ln*.14;X+=Math.cos(t)*h/7;Y+=Math.sin(t)*h/7}strip(L[l],q,arc(q),0,[2.8,3.1,3.4][l]*k,.3,1+Math.floor(r()*6)+.02+r()*.96)}const ys=spots.map(s=>s[1]);return{y:Math.min(...ys)-140*k,va:L.map(vao),front:0,max:330*k,k,b:Math.max(...ys)+30}}
const C_WOOD=[.20,.12,.08,.47,.32,.22,.74,.58,.44],C_ROSE=[.15,.14,.07,.40,.36,.19,.66,.60,.38],C_STEM=[.10,.22,.10,.30,.46,.22,.60,.72,.38],C_VINE=[.24,.16,.11,.50,.37,.27,.76,.62,.49],C_GRASS=[[.03,.13,.07,.08,.25,.13,.14,.36,.17],[.06,.19,.08,.16,.38,.15,.30,.54,.22],[.09,.26,.09,.27,.52,.17,.52,.73,.30]];
const meadowD=(add,dh,k,meadow)=>[[0,.040,318,76,1,-.15,-.45,1,40,3,2.1,.9],[3,.098,486,74,1,-.45,-.35,1,-30,2,.4,.95],[2,.152,366,50,1,.35,-.3,1,52,3,5.2,1.1],[1,.196,226,60,1,-.1,-.6,1,-18,2,3.3,1],[2,.226,470,46,1,.75,-.55,.5,-46,4,1.2,.9],[2,.262,292,34,.22,-.3,-.9,1,26,3,7.4,1],
     [3,.300,176,50,1,.25,-.5,1,-40,2,6.1,1.1],[0,.344,104,42,1,-.2,-.6,1,18,1,8.8,1],[2,.372,204,42,1,-.2,-.3,1,44,3,2.8,1.05],[1,.421,84,32,1,.2,-.7,1,-10,1,9.6,1],[2,.452,186,38,1,-.6,-.75,-.6,-34,3,4.3,1],[3,.497,118,42,1,-.3,-.75,1,22,1,7.9,1.1],[2,.541,202,40,1,.3,-.35,1,-38,3,5.7,.95],
     [1,.582,146,46,1,-.15,-.5,1,30,2,1.9,1.05],[2,.623,206,30,.18,.4,-.9,1,-20,3,8.3,1],[0,.662,122,48,1,.2,-.5,1,-26,1,3.9,1.1],[3,.732,252,56,1,.75,-.6,.6,30,2,1.5,.95],[2,.757,438,50,1,-.35,-.3,1,-54,4,6.6,1],[2,.789,318,38,1,.15,-.45,1,28,3,3.1,1.1],
     [0,.817,206,62,1,-.2,-.5,1,-22,2,9.1,.95],[3,.858,520,80,1,.3,-.35,1,34,2,.8,.9],[2,.897,352,46,1,-.6,-.55,.6,-30,3,7.1,1],[1,.934,426,82,1,.2,-.45,1,24,3,2.5,.85],[2,.969,262,42,1,-.25,-.35,1,-36,3,4.9,1.1],[3,.988,136,52,1,-.4,-.6,1,12,1,6.3,1],
     [4,.068,196,40,1,-.1,-.55,1,16,2,3.6,1],[4,.214,128,32,1,.2,-.6,1,-12,1,6.8,1],[4,.392,262,40,1,-.2,-.5,1,22,2,1.6,1],[4,.6,168,34,1,.15,-.6,1,-16,1,8.1,1],[4,.708,110,30,1,-.1,-.65,1,10,1,5.1,1],[4,.873,212,40,1,.2,-.5,1,-20,2,4.4,1],[4,.954,144,32,1,-.2,-.6,1,14,1,7.6,1],
     [2,.02,160,22,1,.1,-.5,1,8,2,5,1,.55],[1,.125,128,24,1,-.1,-.6,1,-6,1,6.5,1,.55],[4,.178,176,22,1,.2,-.6,1,10,1,4,1,.6],[2,.325,150,20,1,-.2,-.5,1,-8,2,7,1,.55],[3,.468,140,24,1,.1,-.6,1,6,1,3,1,.55],[4,.522,190,22,1,-.1,-.55,1,-10,1,8.5,1,.6],[2,.645,168,20,1,.2,-.5,1,8,2,6,1,.55],[1,.77,130,24,1,-.2,-.6,1,-6,1,2,1,.55],[4,.838,172,22,1,.1,-.55,1,10,1,7.2,1,.6],[2,.92,154,20,1,-.1,-.5,1,-8,2,5.5,1,.55]].forEach(([type,x,h,R,max,ax,ay,az,ln,leaves,wait,pace,dim],i)=>add({type,x:W*x,y:dh-h*k,R:R*k,base:[W*x+ln*k,dh+4],bend:-ln*.7*k,max,ax,ay,az,seed:20+i*5,leaves},{wait,pace,trig:meadow,dim}));
const meadowM=(add,dh)=>[[0,.10,236,42,1,-.1,-.45,1,.6,2],[3,.235,330,36,1,-.35,-.35,1,2.2,2],[2,.36,206,25,1,.3,-.3,1,4.8,3],[1,.46,104,30,1,.1,-.6,1,6.4,1],[2,.555,252,25,1,-.6,-.55,.6,1.4,3],[3,.655,158,30,1,.3,-.5,1,5.6,2],[2,.745,296,27,1,.3,-.35,1,3.2,3],[0,.82,176,36,1,-.2,-.5,1,7.3,2],[2,.925,312,25,1,-.2,-.4,1,.9,3],[1,.93,96,32,1,.2,-.5,1,4.1,1],[4,.04,150,24,1,-.1,-.55,1,3.6,1],[4,.30,120,22,1,.2,-.6,1,6.1,1],[4,.60,190,26,1,-.1,-.5,1,2.6,2],[4,.87,140,22,1,.2,-.6,1,5.3,1]].forEach(([type,x,h,R,max,ax,ay,az,wait,leaves],i)=>{const ln=[14,-18,22,-8,-20,16,-24,10,-14,8,12,-10,16,-12][i];add({type,x:W*x,y:dh-h,R,base:[W*x+ln,dh+4],bend:-ln*.7,max,ax,ay,az,seed:20+i*5,leaves},{wait,pace:1,trig:Math.min(dh-70,FT)})});
/* where everything grows, measured from the page itself */
function growthNow(){return [ivy.map(v=>v.front/v.L),flowers.map(f=>[f.front/f.L,f.b,f.on,f.wait]),wist.map(v=>[v.front/v.L,v.rac.map(q=>[q.front/q.len,q.wait,q.fl.map(f=>f.age)])]),grass.map(g=>g.front/g.max),over?over.v.front/over.v.L:0,over&&over.r?over.r.front/over.r.L:0,over&&over.b2?over.b2.front/over.b2.L:0,over&&over.a?over.a.front/over.a.L:0,ferns?ferns.map(F=>F.g):0]}
function plant(){
  for(const a of[...ivy,...(over?[over.v]:[]),...flowers,...wist,...wist.flatMap(v=>v.rac)].map(p=>p.va).concat(grass.flatMap(g=>g.va))){gl.deleteBuffer(a.b);gl.deleteVertexArray(a)}
  const old=takeGrowth()||[ivy.map(v=>v.front/v.L),flowers.map(f=>[f.front/f.L,f.b,f.on,f.wait]),wist.map(v=>[v.front/v.L,v.rac.map(q=>[q.front/q.len,q.wait,q.fl.map(f=>f.age)])]),grass.map(g=>g.front/g.max),over?over.v.front/over.v.L:0,over&&over.r?over.r.front/over.r.L:0,over&&over.b2?over.b2.front/over.b2.L:0,over&&over.a?over.a.front/over.a.L:0,ferns?ferns.map(F=>F.g):0],y0=scrollY,R=s=>{let e=$(s);while(e&&e.parentElement&&!e.getClientRects().length)e=e.parentElement;const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top+y0,b:r.bottom+y0,w:r.width,h:r.height,cx:r.left+r.width/2,cy:r.top+y0+r.height/2}};
  if($('[data-flora="case"]')){const dh=Math.max(document.body.scrollHeight,document.documentElement.scrollHeight),m=W<=479,tb=!m&&W<=991,k=m?.56:cl(W/1440,.72,1.15),meadow=Math.min(dh-120*k,FT=foot());
   ivy=[];flowers=[];wist=[];falls=[];ferns=null;over=null;HB=0;
   const add=(o,x)=>{flowers.push(makeFlower({delay:.1,leaves:2,ax:(o.x/W-.5)*.6,ay:-.45,max:1,bend:0,...o}));Object.assign(flowers[flowers.length-1],x||{})};
   /* a long wisteria branch under the menu, from the right edge to the left, clusters of mixed length */
   const q=m?.5:1,u=m||tb?1:cl(W/1440,.8,1.15),xs=[W+40,W*.95,W*.88,W*.80,W*.70,W*.58,W*.46,W*.34,W*.22,W*.12,W*.065],ys=[6,30,26,46,40,52,44,56,48,62,84],way=xs.map((x,i)=>[x,ys[i]*q]);
   let ht=1e9,hx=0;const he=$('h1');if(he&&he.getClientRects().length){const g=document.createRange();g.selectNodeContents(he);const b=g.getBoundingClientRect();ht=b.top+y0;hx=b.right}
   const HG=m?[[.04,165],[.15,210],[.27,115],[.39,180],[.51,95],[.63,145],[.75,70],[.86,100],[.95,40]]:tb?[[.03,250],[.11,310],[.19,160],[.27,260],[.36,130],[.45,210],[.54,110],[.63,170],[.72,80],[.81,120],[.89,55],[.96,35]]:[[.025,330],[.09,420],[.155,210],[.215,360],[.29,170],[.345,300],[.42,240],[.48,140],[.545,270],[.62,120],[.685,200],[.75,90],[.815,150],[.875,60],[.935,95],[.975,40]];
   const fit=(t,l)=>{const x=mix(W+40,W*.065,t);return x<hx+40*u?Math.max(30,Math.min(l,ht-60*q-36*u)):l};
   wist.push(makeWist(way,{seed:11,k:m?.39:tb?.52:.66*u,side:1,hang:HG.map(([t,l],i)=>[t,fit(t,l*u),.15+((i*7)%5)*.22])}));
   /* the meadow at the bottom, same as on the home page */
   const nm=$('[data-flora-meadow="off"]');grass=nm?[]:[makeGrass(W,dh,m?.62:cl(W/1440,.75,1.1),5)];
   if(nm);else if(m)meadowM(add,dh);else meadowD(add,dh,k,meadow);
   flowers.forEach((f,i)=>{const o=old[1][i];if(o){f.front=o[0]*f.L;f.b=o[1];f.on=o[2];if(f.on)f.wait=o[3]}});
   wist.forEach((v,i)=>{const o=old[2][i];if(!o)return;v.front=o[0]*v.L;v.rac.forEach((r,j)=>{const z=o[1][j];if(z){r.front=z[0]*r.len;r.wait=z[1];r.fl.forEach((f,n)=>f.age=z[2][Math.min(n,z[2].length-1)])}})});
   grass.forEach((g,i)=>g.front=(old[3][i]||0)*g.max);return}
  const hero=R('.hero'),grid=R('.grid'),sv=R('.serv'),pr=R('.proc'),ab=R('.about'),st=R('.stack'),ex=R('.exp'),fq=R('.faq'),fl=R('.faq .side'),mail=R('.mail'),ad=R('#brief'),dh=Math.max(document.body.scrollHeight,document.documentElement.scrollHeight),m=W<=479,tb=!m&&W<=991,cta=R('.hero .cta'),ahd=R('.about h2'),A=q=>$$(q).filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return{e,l:r.left,r:r.right,t:r.top+y0,b:r.bottom+y0,w:r.width,h:r.height,cx:r.left+r.width/2}});
  ivy=[];flowers=[];wist=[];falls=[];const hr=document.createRange();hr.selectNodeContents($('.hero h1 span:last-child'));const h1=R('.hero h1');h1.w=hr.getBoundingClientRect().width;const room=h1.t-hero.t;HB=hero.b;
  const k=m?.56:cl(W/1440,.72,1.15),add=(o,x)=>{flowers.push(makeFlower({delay:.1,leaves:2,ax:(o.x/W-.5)*.6,ay:-.45,max:1,bend:0,...o}));Object.assign(flowers[flowers.length-1],x||{})},meadow=Math.min(dh-120*k,FT=foot());
  /* services: a fern for every row, curled as a fiddlehead; the row in use unrolls its frond */
  let fb;{const sr=A('.serv li'),x0=m?W-6:tb?(q=>q.r+(W-q.r)*.5)(A('.serv li p')[0]):(Math.max(...$$('.serv li h3').map(h=>{const g=document.createRange();g.selectNodeContents(h);return g.getBoundingClientRect().right}))+A('.serv li p')[0].l)/2+12*k,by=sr[sr.length-1].b+(m?30:56*k),kf=m?.95:tb?k*.95:k*1.15,st=m||tb;
   ferns=sr.map((q,i)=>{const d=i%2?1:-1,ty=(q.t+q.b)/2,bx=x0+(i-2.5)*7*kf,T=[x0+d*58*kf,st?ty-10*kf:ty-(by-ty)*.22-30*kf],C=[bx-d*40*kf,mix(by,ty,.62)],o=ferns&&ferns[i];return{e:q.e,st,B:[bx,by],C,T,d,u:st?.97:o?o.u:.6,rest:st?.97:.62,sway:m,g:st?1:o?o.g:(old[8]&&old[8][i])||0,i,ph:i*1.7,k:kf,ps:44*kf,len:Math.hypot(T[0]-bx,T[1]-by),top:Math.min(ty,by)}});
   for(let[dx,h,d,i]of[[-70,150,-1,6],[64,190,1,7],[-30,250,-1,8],[-110,115,-1,9],[105,135,1,10],[25,215,1,11],[-50,185,-1,12],[85,95,1,13],[-130,80,-1,14]]){if(m)dx*=.55;h*=st?1:1.45;const bx=x0+dx*.3*kf,B=[bx,by],T=[x0+dx*kf,by-h*kf];ferns.push({e:null,st,sway:m,B,C:[bx+dx*.15*kf,by-h*.75*kf],T,d,u:.9,rest:.9,g:st?1:0,i,ph:i*1.3,k:kf*.8,ps:34*kf,len:h*kf,top:T[1]})}
   bug={len:m?22:30*k};fb=[[x0,by-4,m?84:150*k],[x0-(m?50:120*k),by-2,m?50:95*k],[x0+(m?-30:125*k),by,m?44:100*k],[x0+(m?-60:30*k),by+3,m?40:80*k]];if(!m&&!tb)fb.push([x0+215*k,by-2,65*k])}
  /* process: seed, seedling, bud, bloom */
  const pl=A('.proc .plot'),spots=[];pl.forEach((q,i)=>{const H=[64,150,205,236][i]*(m?.64:k),x=q.l+(m?q.w*.5:Math.min(q.w*.42,130*k)),b=q.b-10;spots.push([x,b,(m?70:120*k)]);add({type:0,x:x+[5,-6,8,-4][i]*k,y:b-H,R:[46,52,62,70][i]*(m?.64:k),base:[x,b+6],bend:[10,-16,18,-22][i]*k,max:[0,.02,.15,1][i],ax:.08,ay:i===3?-.42:-.8,seed:60+i*3,leaves:[2,3,3,3][i]},{green:i===0,wait:.15+i*.55,pace:2.1,trig:q.b-60})});
  /* stack: a whole daisy for a tool in use, missing petals for one still being learned */
  A('.stack li').forEach((q,i)=>{const half=q.e.classList.contains('half'),ic=q.e.querySelector('h3 svg,h3 i,img').getBoundingClientRect(),R=m?15:20,x=q.l+(m?21:27),y=q.t+(m?21:27);add({type:half?5:4,x,y,R,base:[x,y+3],max:1,ax:((i*37)%10-5)*.028,ay:-.10-((i*23)%7)*.02,seed:80+i*3+(i>>2),leaves:0},{el:q.e,loose:half,wait:(i*7%16)*.13,pace:.8+(i%4)*.1,trig:q.t+60})});
  grass=[makeGrass(W,dh,m?.62:cl(W/1440,.75,1.1),5),makeTufts(spots,m?.5:.62*k,9),makeTufts(fb,m?.5:.66*k,21)];
  if(!m){const g=[...$$('.grid article')].filter(e=>!e.hidden&&e.getClientRects().length&&e.getBoundingClientRect().width>1).map(e=>e.getBoundingClientRect()),gx=g.length>2?(g[1].right+g[2].left)/2:W*.62,g3=g.filter(e=>Math.abs(e.top-g[0].top)<4).pop()||{right:grid.r,bottom:grid.b-y0},rr=g3.right,rb=g3.bottom+y0,u=cl(Math.min(W,hero.h*1.6)/1440,.6,1.15),fit=(x,l)=>W*x<h1.l+h1.w+70*u?Math.min(l*u,room-78*u):Math.min(l*u,hero.h*.86);
    ivy.push(makeIvy([[W*1.012,cta.b+10],[W*.975,cta.b+110*k],[W*.955,hero.b+20*k],[rr+46*k,grid.t-250*k],[rr+18*k,grid.t-150*k],[rr-2*k,grid.t-70*k]],{seed:7,k,branch:300*k,jas:1,noTip:1}));
    ivy.push(makeIvy([[-26,ex.t+40*k],[W*.01,ex.t+170*k],[W*.016,ex.b-80*k],[W*.014,fl.t+90],[W*.03,fl.b+30],[fl.l+fl.w*.34,fl.b+95],[fl.l+fl.w*.60,fl.b+190],[fl.l+fl.w*.34,Math.max(fq.b-90,fl.b+300)],[W*.10,fq.b+40],[W*.05,mail.t+120],[W*.04,ad.t+60*k],[W*.03,ad.cy]],{seed:29,k,branch:270*k,jas:1}));
    ivy.push(makeIvy([[W*1.01,fq.b-60],[W*.95,fq.b+60],[W*.965,mail.t+120],[W*.94,ad.t+40*k],[W*.955,ad.cy]],{seed:33,k:k*.9,branch:230*k,jas:1}));
    wist.push(makeWist([[-30,-24],[W*.035,34],[W*.12,44],[W*.23,26],[W*.36,50],[W*.49,28],[W*.60,48],[W*.70,22],[W*.79,50],[W*.875,26],[W*.95,48],[W*1.03,30]],{seed:11,k:u,hang:[[.075,330,.5],[.155,390,.2],[.245,330,.9],[.335,360,.5],[.43,320,1.2],[.535,560,.6],[.635,720,1],[.735,540,1.6],[.82,660,.3],[.905,480,1.3],[.965,360,.8]].map(([x,l,d])=>[W*x,fit(x,l),d])}));
    wist.push(makeWist([[-16,-20],[W*.012,70],[W*.026,170],[W*.012,room*.62],[W*.03,room*.80]],{seed:17,k:u*.86,side:1,hang:[[.50,150*u,1.4],[.93,120*u,2]]}));
    const at=ab.t,top=at+200*k,ht=R('.about h2').t,sy=R('.about .say').r,bl=(x,l)=>W*x<sy+70*u?Math.min(l*u,ht-top-64*u):l*u;
    /* meadow flowers come up one after another, in no particular order */
    /* 0 peony, 1 buttercup, 2 cosmos, 3 gerbera: a wild patch, nothing in line
       type, x, height, size, bloom, face x, face y, face z, lean, leaves, delay, pace */
    meadowD(add,dh,k,meadow);
  }else{const e=W-7;
    ivy.push(makeIvy([[W+10,cta.b+18],[W-10,cta.b+110],[e,hero.b+40],[e-2,grid.t-160],[e,grid.t],[W-8,grid.cy],[e,grid.b+30]],{seed:7,k:k*.9,branch:330,jas:1}));
    {const fx=R('.facts');ivy.push(makeIvy([[W+10,pr.b-70],[W-10,pr.b+30],[W-6,ahd.t-200],[W*.86,ahd.t-150],[W*.66,ahd.t-124],[W*.46,ahd.t-146],[W*.27,ahd.t-120],[W*.12,ahd.t-96],[34,ahd.t-52],[20,ahd.t+30],[17,fx.b-140],[18,fx.b-30],[26,fx.b+26],[46,fx.b+56],[70,fx.b+48],[74,fx.b+18],[58,fx.b+8],[48,fx.b+22]].map(p=>[W-p[0],p[1]]),{seed:19,k:k*.9,branch:300,jas:1}))}
    ivy.push(makeIvy([[W+8,fq.t+30],[W-10,fq.t+140],[e,fq.b],[W-14,mail.t+60],[e,ad.cy],[W-12,ad.b-10]],{seed:29,k:k*.9,branch:260,jas:1}));
    const u=.44*W/390,f=l=>Math.min(l*.72,room-84);wist.push(makeWist([[-20,-10],[W*.10,60],[W*.30,82],[W*.50,62],[W*.70,84],[W*.86,66]],{seed:11,k:u,hang:[[.10,f(210),.6],[.29,f(330),.2],[.50,f(400),.8],[.70,f(250),1.3],[.84,f(150),1.8]].map(([x,l,d])=>[W*x,l,d])}));
    meadowM(add,dh);}
  ivy.forEach((v,i)=>{if(old[0][i])v.front=old[0][i]*v.L});flowers.forEach((f,i)=>{const o=old[1][i];if(o){f.front=o[0]*f.L;f.b=o[1];f.on=o[2];if(f.on)f.wait=o[3]}});
  wist.forEach((v,i)=>{const o=old[2][i];if(!o)return;v.front=o[0]*v.L;v.rac.forEach((q,j)=>{const z=o[1][j];if(z){q.front=z[0]*q.len;q.wait=z[1];q.fl.forEach((f,n)=>f.age=z[2][Math.min(n,z[2].length-1)])}})});
  {const y=grid.t-(m?70:100*k),h=m?240:grid.b+90*k-y,c=$('#over'),d=W*h*4>16e6?1:Math.min(devicePixelRatio||1,2);c.style.cssText=`top:${y}px;width:${W}px;height:${h}px`;c.width=Math.round(W*d);c.height=Math.round(h*d);const q=m?.58:k,row=[...$$('.grid article')].filter(e=>!e.hidden&&e.getClientRects().length&&e.getBoundingClientRect().width>1).map(e=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top+y0}}).filter((r,i,a)=>Math.abs(r.t-a[0].t)<4),c1=row[0]||{l:grid.l,r:grid.r,t:grid.t},T=c1.t,
      main=ivy[0],E0=main.P[main.P.length-1],f=Math.max(0,main.P.findIndex(p=>p[1]>=T-(m?84:168*k))),f2=(x=>x<0?main.S.length-1:x)(main.S.findIndex(v=>v>=main.S[f]+34*q)),A=main.P[f],B=main.P[f2],way=[A,B,[B[0]-46*q,B[1]+38*q]];
    for(const r of row.slice(1).reverse())for(const[x,d]of[[r.r-90*k,-34],[(r.l+r.r)/2,-30],[r.l+60*k,-24]])if(x<B[0]-130*k)way.push([x,T+(m?d:d-16)*k]);
    {const o=m?0:30*q,u=m?0:16*q;way.push([c1.r-80*q,T-10*q-u],[(c1.l+c1.r)/2,T-9*q-u],[c1.l+64*q,T-9*q-u],[c1.l-2*q-o,T+22*q],[c1.l-(m?14:26*q)-o,T+74*q],[c1.l-5*q-o,T+138*q],[c1.l+5*q-o,T+190*q],[c1.l-(m?10:16*q)-o,T+238*q])}
    const lw=[E0.slice(0,2),[c1.l-12*q,T-34*q],[c1.l-2*q,T+22*q],[c1.l-26*q,T+74*q],[c1.l-5*q,T+138*q],[c1.l+5*q,T+190*q],[c1.l-16*q,T+238*q],[c1.l-8*q,T+300*q],[c1.l-20*q,mix(T+300*q,grid.b,.5)],[c1.l-6*q,grid.b-70*q]];
    const SX=row[1]?(c1.r+row[1].l)/2:c1.r+7;over={c,g:c.getContext('2d'),d,y,h,fd:m?0:70*k,x:SX,v:makeIvy((m?way:way.concat([[c1.l-38*q,T+300*q],[c1.l-48*q,mix(T+300*q,grid.b,.5)],[c1.l-36*q,grid.b-70*q]])).map(p=>p.slice()),{seed:63,k:m?.5:k*.9,root:{v:main,s:main.S[f2]},jas:1,seam:m?0:SX,keep:m?0:(x,yy)=>yy<grid.b&&x>c1.l-14*q&&x<W-c1.l+14*q&&(yy>T+30*q||(x>SX-30*q&&yy>T-40*q))})};over.v.front=(old[4]||0)*over.v.L;
    if(!m){const g=[...$$('.grid article')].filter(e=>!e.hidden&&e.getClientRects().length&&e.getBoundingClientRect().width>1).map(e=>e.getBoundingClientRect()),g3=g.filter(e=>Math.abs(e.top-g[0].top)<4).pop()||{right:grid.r,bottom:grid.b-y0},rr=g3.right,rb=g3.bottom+y0,ah=R('.about h2'),fx=R('.facts'),lx=Math.max(W*.045,ah.l-122*k),E=main.P[main.P.length-1];
      over.r=makeIvy([E,[rr+26*k,T-30*k],[rr+24*k,T+30*k],[rr+20*k,grid.t+120*k],[rr+18*k,rb-170*k],[rr+12*k,rb-70*k],[rr+24*k,rb+30*k],[rr+18*k,Math.max(rb+120*k,grid.b-150*k)],[rr+26*k,grid.b-40*k],[rr+(W-rr)*.4,grid.b+50*k],[rr+(W-rr)*.75,grid.b+170*k],[W*.978,grid.b+320*k],[W*.974,sv.t+sv.h*.42],[W*.968,sv.t+sv.h*.6]],{seed:7,k,branch:300*k,jas:1,br:1,root:{v:main,s:main.L},skip:(x,yy)=>yy>grid.t-120*k&&yy<grid.b+20*k,keep:(x,yy)=>yy<grid.b&&x<rr+14*k&&(yy>T+30*k||(x>g3.left-30*k&&yy>T-40*k))});
      over.r.front=(old[5]||0)*over.r.L;ivy.push(over.r);
      const MX=a=>a.map(p=>[W-p[0],p[1]]);
      over.a=makeIvy(MX(tb?[[W*1.015,pr.b-40*k],[W*.978,pr.b+50*k],[W*.985,ab.t+20*k],[W*.95,ah.t-230*k],[W*.8,ah.t-165*k],[W*.6,ah.t-150*k],[W*.38,ah.t-160*k],[W*.18,ah.t-140*k],[lx+14*k,ah.t-96*k],[lx,ah.t-30*k]]:[[W*1.015,pr.b-60*k],[W*.978,pr.b+30*k],[W*.985,ab.t+40*k],[W*.93,ah.t-205*k],[W*.8,ah.t-150*k],[W*.6,ah.t-118*k],[W*.42,ah.t-108*k],[W*.3,ah.t-94*k],[W*.2,ah.t-58*k],[W*.125,ah.t+18*k],[lx+34*k,ah.t+110*k],[lx+6*k,ah.t+230*k],[lx-2*k,fx.b-120*k],[lx+6*k,fx.b-50*k],[lx+34*k,fx.b+4*k],[lx+80*k,fx.b+2*k],[lx+104*k,fx.b-40*k],[lx+86*k,fx.b-80*k],[lx+58*k,fx.b-70*k],[lx+56*k,fx.b-44*k]]),{seed:9,k,branch:300*k,jas:1,skip:(x,yy)=>yy>ah.t-380*k});
      over.a.front=(old[7]||0)*over.a.L;ivy.push(over.a);
      {const v=over.a;let j=0,dm=1e9,jb=0,db=1e9;v.P.forEach((p,i)=>{const d=Math.hypot(p[0]-W*.2,p[1]-(ah.t-165*k)),e=Math.hypot(p[0]-W*.7,p[1]-(ah.t-148*k));if(d<dm){dm=d;j=i}if(e<db){db=e;jb=i}});over.bs=v.S[jb];
       over.b2=makeIvy([v.P[j].slice(0,2),...MX([[W*.74,ah.t-212*k],[W*.67,ah.t-222*k],[W*.61,ah.t-188*k],[W*.565,ah.t-176*k],[W*.52,ah.t-214*k],[W*.475,ah.t-282*k],[W*.44,ah.t-325*k]])],{seed:19,k,branch:300*k,jas:1,root:{v,s:v.S[j]}});over.b2.front=(old[6]||0)*over.b2.L;ivy.push(over.b2)}}}
  grass.forEach((g,i)=>g.front=(m||tb)&&i===2?g.max:(old[3][i]||0)*g.max)}
let VH=0,drawn=-1;function size(){drawn=-1;const w=document.documentElement.clientWidth,changed=w!==W;W=w;VH=innerHeight;H=VH+2*Math.round(VH*.18);D=Math.min(devicePixelRatio||1,W<=991?1.5:1.25)*scale;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.width=W+'px';cv.style.height=H+'px';gl.viewport(0,0,cv.width,cv.height);if(changed||!ivy.length)plant()}
const mo={x:-1e4,y:-1e4};if(matchMedia('(hover:hover)').matches){addEventListener('pointermove',e=>{mo.x=e.clientX;mo.y=e.clientY},{passive:true});document.addEventListener('pointerleave',()=>{mo.x=mo.y=-1e4})}
let HB=0;let over=null,bug=null,ferns=null;
const stems=(top,l)=>{gl.useProgram(pL);gl.uniform4f(uL.uV,W,H,top,0);gl.uniform1f(uL.uZ,0);for(const v of l){if(v.front<=0)continue;gl.uniform3fv(uL.uC,v.col||C_WOOD);gl.uniform1f(uL.uZ,v.root?-6:0);gl.uniform4f(uL.uG,v.front,0,1,0);gl.bindVertexArray(v.va);gl.drawArrays(gl.TRIANGLES,0,v.va.n)}};
const leaves=(top,nI,buf)=>{if(nI){gl.useProgram(pP);gl.uniform4f(uP.V,W,H,top,0);gl.bindVertexArray(vaP);gl.bindBuffer(gl.ARRAY_BUFFER,bI);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,nI*20);gl.drawArraysInstanced(gl.TRIANGLES,0,vaP.n,nI)}gl.bindVertexArray(null)};
const half=(a,b)=>{if(b===undefined)gl.disable(gl.SCISSOR_TEST);else{gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.round(a*D),0,Math.round(b*D)-Math.round(a*D),cv.height)}};
let prev=0,slow=0,fr=0;
function frame(now){
  requestAnimationFrame(frame);if(!ok||!tex||document.hidden)return;if(PSC&&UNI){if(!gl.getProgramParameter(pP,PSC.COMPLETION_STATUS_KHR)||!gl.getProgramParameter(pL,PSC.COMPLETION_STATUS_KHR))return;if(!gl.getProgramParameter(pP,gl.LINK_STATUS)||!gl.getProgramParameter(pL,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pP)||gl.getProgramInfoLog(pL));ok=false;cv.hidden=true;return}UNI();UNI=null}
  const rm=still.matches,t=rm?0:now/1000,dt=Math.min(.05,(now-prev)/1000||.016),raw=now-prev;prev=now;const y=scrollY;if(rm&&drawn===y&&window.MN.on===window.MN.was)return;drawn=y;window.MN.was=window.MN.on;
  if(!rm&&fr++>30&&raw<400){slow=raw>30?slow+1:Math.max(0,slow-.5);if(slow>28&&scale>.7){scale*=.78;slow=0;fr=0;size()}}
  const doc=document.documentElement.scrollHeight,top=Math.max(0,Math.min(y-(H-VH)/2,doc-H)),lo=top-60,hi=top+H+60,mx=mo.x,my=mo.y+y;
  cv.style.transform=`translate3d(0,${top}px,0)`;nI=0;
  const vine=(v,skip)=>{const yy=y+VH*.86;let a=0,b=v.top.length-1;while(a<b){const m=a+b+1>>1;v.top[m]<=yy?a=m:b=m-1}const goal=v.top[0]>yy||(v.root&&v.root.v.front<v.root.s)?0:v.S[a]+(a>=v.S.length-1?400:0);
    if(rm)v.front=v.L+400;else if(!skip&&goal>v.front)v.front+=Math.min((goal-v.front)*dt*1.1+90*dt,Math.max(1100,(goal-v.front)*1.2)*dt);
    for(const l of v.leaves){if(l.y<lo||l.y>hi||l.s>v.front)continue;const g=ease(cl((v.front-l.s)/(230*v.k))),dx=l.x-mx,dy=l.y-my,d2=dx*dx+dy*dy,p=d2<32400?Math.exp(-d2/9000):0,fl=Math.sin(t*1.25+l.ph)*.055+Math.sin(t*.5+l.y*.006)*.07;
      const a=l.a+fl+p*.5*Math.sign(dx*Math.sin(l.a)-dy*Math.cos(l.a)||1)*-1,s=l.sh;
      if(l.bud)put(l.x,l.y,l.z+10,l.size*mix(.2,1,g),Math.cos(l.a)*.6,Math.sin(l.a)*.6,.8,l.ph,.18,.3,.25,.5,40,40,0,0,s,s,s,.9);
      else put(l.x,l.y,l.z+10,l.size*1.35*mix(.12,1,g),l.tx+fl*.8,l.ty-p*.35,1,a-Math.PI/2,mix(.25,1.42,g)+p*.2,mix(-.9,.36+l.tx*.4,g),-.16-.1*l.ty,.5,l.c,l.c,.285,0,s,s,s,.92)}
    for(const f of v.fl){if(f.y<lo||f.y>hi||f.s>v.front)continue;const g=ease(cl((v.front-f.s)/(140*v.k))),o=f.bud?0:ease(cl((v.front-f.s-50*v.k)/(260*v.k))),dx=f.x-mx,dy=f.y-my,p=dx*dx+dy*dy<16900?Math.exp(-(dx*dx+dy*dy)/6000)*.45:0,fl=Math.sin(t*1.3+f.ph)*.07,R=f.R*mix(.25,1,g),A0=f.A[0]+fl+Math.sign(dx||1)*p;
      if(o<.06){const B=f.B;for(let j=0;j<3;j++)put(f.x,f.y,f.z,R*1.15,B[0]+A0*.3,B[1],B[2],j*2.09+f.ph,.1,.32,.25,.28,45,45,0,0,1,1,1,.9)}
      else{for(let j=0;j<5;j++){const w=j*1.2566+f.ph,qx=-Math.cos(w)*R*.2*o,qy=-Math.sin(w)*R*.2*o;put(f.x+qx,f.y+qy,f.z,R*mix(.6,1,o),A0,f.A[1]-p*.3,1,w,mix(.3,1.3,o),mix(.6,-.12,o),.12,.43,41,42,0,R*.14,1,1,1,.95);put(f.x,f.y,f.z+1,R*.5,A0,f.A[1]-p*.3,1,w+.63,mix(.2,.7,o),-.2,.3,.2,46,46,0,R*.04,1,1,1,.92)}}}};
  /* the open menu: one mandevilla grows down its right edge, the page plants rest */
  if(!window.MN.on&&window.MN.v){gl.deleteBuffer(window.MN.v.va.b);gl.deleteVertexArray(window.MN.v.va);window.MN.v=null}
  if(window.MN.on){if(!window.MN.v){const s=W<=479?1:1.3,e=W-8,y0=y;window.MN.v=makeIvy([[W+14,y0-24],[W-16*s,y0+VH*.1],[e,y0+VH*.22],[W-34*s,y0+VH*.34],[e-4,y0+VH*.46],[W-24*s,y0+VH*.57]],{seed:41,k:(W<=479?.56:.74)*.95,branch:240,jas:1});window.MN.v.front=0}
    const v=window.MN.v;v.front=rm?v.L+400:Math.min(v.L+400,v.front+(v.L+400)*dt/1.5);vine(v,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);stems(top,[v]);leaves(top,nI,buf);gl.bindVertexArray(null);return}
  if(over&&over.y<hi&&over.y+over.h>lo){vine(over.v);const n1=nI;if(over.r)vine(over.r,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);over.b=buf.slice(0,n1*20);if(over.v.front>0){half(0,over.x);stems(top,[over.v]);leaves(top,n1,buf);half()}if(over.r&&over.r.front>0){stems(top,[over.r]);leaves(top,nI-n1,buf.subarray(n1*20))}
    const g=over.g,sy=Math.max(over.y,top),ey=Math.min(over.y+over.h,top+H),c=over.c;g.clearRect(0,0,c.width,c.height);if(ey>sy){g.drawImage(cv,0,(sy-top)*D,cv.width,(ey-sy)*D,0,(sy-over.y)*over.d,c.width,(ey-sy)*over.d);if(over.fd){const H2=c.height,b=over.fd*over.d,t2=b*.6,G=g.createLinearGradient(0,0,0,H2);G.addColorStop(0,'#000');G.addColorStop(t2/H2,'rgba(0,0,0,0)');G.addColorStop(1-b/H2,'rgba(0,0,0,0)');G.addColorStop(1,'#000');g.globalCompositeOperation='destination-out';g.fillStyle=G;g.fillRect(0,0,c.width,H2);g.globalCompositeOperation='source-over'}}nI=0}
  for(const v of ivy)vine(v);
  for(const v of wist){if(v.y0-120>hi||v.bot<lo||(!v.front&&!rm&&v.y0>y+VH*.82))continue;v.front=rm?v.L+400:Math.min(v.L+400,v.front+Math.max(300,(v.L-v.front)*.75)*dt);
    for(const l of v.lf){if(l.s>v.front)continue;const g=ease(cl((v.front-l.s)/(150*v.k))),f=Math.sin(t*1.1+l.ph)*.06,dx=l.x-mx,dy=l.y-my,p=Math.exp(-(dx*dx+dy*dy)/8000)*.4,s=l.sh;put(l.x,l.y,l.z+12,l.size*mix(.1,1,g),l.tx+f,l.ty-p,1,l.a+f-Math.PI/2,mix(.2,1.4,g),mix(-.8,.35,g),-.16,.46,19,19,0,0,s,s,s*.96,.9)}
    for(const q of v.rac){if(v.front<q.s)continue;if(rm)q.front=q.len+60;else if(q.wait>0)q.wait-=dt;else q.front=Math.min(q.len+60,q.front+Math.max(105,q.len*.62)*dt);
      const pd=mx>-999?cl(1-Math.abs(mx-q.x)/130)*cl(1-Math.abs(my-q.y-q.len*.6)/(q.len*.6))*Math.sign(q.x-mx||1)*16:0;q.push=(q.push||0)+(pd-(q.push||0))*(1-Math.exp(-dt*3));q.sw=(Math.sin(t*.62+q.ph)*9+Math.sin(t*1.37+q.ph*2)*3)*q.len/330+q.push;
      for(const f of q.fl){if(f.s>q.front)continue;f.age=rm?99:f.age+dt*1.8;const g=ease(cl(f.age/1.1)),o=ease(cl((f.age-.8)/2.6))*f.max,kk=f.s/q.len,x=q.x+f.dx+q.sw*kk*kk,y=q.y+f.dy,fl=Math.sin(t*1.3+f.ph)*.05;f.X=x;f.Y=y;f.o=o;
        const A=[f.A[0]+fl+q.sw*.004,mix(1.35,f.A[1],o),f.A[2]];pea(x,y,f.z,f.R*mix(.15,1,g)*mix(.80,1,o),A,o<.05?up(A):mix(up(A),f.up,o),o,f.sh,fl,v.h)}}}
  if(!rm&&wist.length){nextFall-=dt;if(nextFall<0&&falls.length<7){nextFall=2.6+Math.random()*3.4;const vs=wist.filter(v=>v.y0<y+VH*.7&&v.bot>y+60),w0=vs.length?vs.reduce((a,b)=>a.rac.length>b.rac.length?a:b):wist[0],q=w0.rac[Math.random()*w0.rac.length|0],c=q.fl.filter(f=>f.o>.85&&f.Y>y-40&&f.Y<y+VH*.8),f=c[Math.random()*c.length|0];if(f){falls.push({h:w0.h,end:y+VH*1.9,x:f.X,y:f.Y,z:170,R:f.R*.95,A:f.A.slice(),u:f.up,v:8,ph:Math.random()*6.3,a:0,sp:(Math.random()<.5?-1:1)*(.5+Math.random()*.7),one:Math.random()<.35,w:22+Math.random()*26});f.age=-5}}
    falls=falls.filter(p=>{p.a+=dt;p.v+=(58-p.v)*dt*.9;const s=Math.sin(p.a*1.5+p.ph);p.y+=p.v*(1-.28*Math.abs(s))*dt;p.x+=(s*p.w+7)*dt;const c=p.a*p.sp,A=[Math.sin(c)*.9+s*.3,Math.sin(p.a*.9+p.ph)*.9,Math.cos(c*.8)*.8+.5],e=cl((y+VH+60-p.y)/90);
      if(p.one)put(p.x,p.y,p.z,p.R,A[0],A[1],A[2],p.u+c,1.25,.5,-.2,.62,16+p.h,17+p.h,.4,0,1,1,1,.95);else pea(p.x,p.y,p.z,p.R,A,p.u+c*.7,1,1,0,p.h);return e>0&&p.y<p.end})}
  for(const f of flowers){if(f.y-f.R*1.6>hi||Math.max(f.base[1],f.y)<lo-60)continue;
    if(!f.on&&(f.par?f.par.v.front>=f.par.s:f.trig?f.trig<y+VH:f.y<y+VH*.9))f.on=true;if(rm){f.front=f.L+200;f.b=f.max}else if(f.on){if(f.wait>0)f.wait-=dt;else{f.front=Math.min(f.L+120,f.front+Math.max(f.L*.62,90)*(f.pace||1)*dt);if(f.front>f.L*.9){const to=f.el&&f.el.lit?1:f.max;f.b=f.b<to?Math.min(to,f.b+dt*(f.el?.62:.23)*(f.pace||1)):Math.max(to,f.b-dt*.4)}}}
    if(f.front<=0)continue;let sw=(Math.sin(t*.7+f.ph)*5+Math.sin(t*1.7+f.ph*2)*1.6)*f.R/110,gr=cl(f.front/f.L),k=ease(gr);if(f.still)sw=0;f.sw=sw;
    let i=40;while(i>0&&f.S[i]>f.front)i--;const q=i/40,hx=f.P[i][0]+sw*(f.S[i]/f.L)**2,hy=f.P[i][1];
    const lift=f.el&&f.none?f.b:0;for(const l of f.lv){if(l.s>f.front)continue;const g=ease(cl((f.front-l.s)/(f.L*.4+40))),lf=l.tip?lift:lift*.4;put(f.P[l.k][0]+sw*(l.s/f.L)**2,f.P[l.k][1],38,l.size*mix(.1,1,g)*(1+.22*lf),.1,-.1-lf*.25,1,l.a+Math.sin(t*.9+l.ph)*.05-Math.PI/2-lf*.18,mix(.2,1.38,g)-lf*.12,mix(-.8,.4,g),-.12,.5,l.c,l.c,0,0,f.dim||1,f.dim||1,f.dim||1,.85)}
    if(f.none)continue;
    if(f.loose){const g=ease(cl((f.b-.45)/.5));if(g>.02)for(const[a,b,ph,h]of[[[1.42,.55,2.2,.2],[1.80,.84,4.4,-.3]],[[1.36,.80,3.6,.1],[1.86,.62,5.5,.3]],[[1.50,.86,1.1,-.2],[1.30,.42,2.9,.3]],[[1.40,.72,5.0,.3],[1.92,.88,3.3,-.1]]][f.seed%4])put(f.x+f.R*a,f.y+f.R*b-(1-g)*f.R*.5,20,f.R*.92*g,h,-.3,1,ph+(1-g)*1.5,1.42,-.25,.2,.138,30,31,0,0,.96,.97,.98,.7)}
    const dx=mx-hx,dy=my-hy,dd=Math.hypot(dx,dy),p=cl(1-dd/(f.R*3.4)),e=1-Math.exp(-dt*4);f.tx+=((dd?dx/dd:0)*p*.5-f.tx)*e;f.ty+=((dd?dy/dd:0)*p*.5-f.ty)*e;
    const o=ease(cl(f.b/.7)),ax=f.ax*mix(.8,1,o)+f.tx+sw*.006,ay=mix(-1.5,f.ay,o)+f.ty,az=mix(1,f.az??1,o),se=f.type>1?.62:1,R=f.R*mix(.28,1,k)*mix(.86,1,o),z=130+f.R*.2,B=f.b;
    const rs=f.type===6,mg=f.type===7,dm=f.dim||1;if(mg)for(let j=0;j<3;j++)put(hx,hy,z,R*mix(.5,.36,B),ax,ay,az,j*2.09+f.ph,mix(.3,.7,B),-.35,.3,.6,40,40,0,-R*.05,1,1,1,.85);else if(rs)for(let j=0;j<5;j++){const c=ease(cl(B*1.6));put(hx,hy,z,R*mix(1.16,.78,c),ax,ay,az,j/5*6.283+f.ph,mix(.80,1.95,c),mix(-1.02,.5,c),.34,mix(.27,.26,c),37,37,0,-R*.06,1,1,1,.85)}
    else for(let j=0;j<5;j++){const c=ease(cl(B*2.2));put(hx,hy,z,R*mix(.60,.50*se,c),ax,ay,az,j/5*6.283+f.ph+f.ang,mix(1.12,1.9,c),mix(-1.75,.35,c),.35,.62,14,14,0,-R*.06,.8*dm,.92*dm,.8*dm,.85)}
    const br=Math.sin(t*.8+f.ph)*.02;if(f.spin){f.av+=((f.el.spin||0)-f.av)*(1-Math.exp(-dt*2.6));f.ang+=f.av*dt}
    for(const c of f.pet){const u=ease(cl(B*1.75-c.d*.75));if(c.st&&u<.02)continue;const l=R*c.l;
      if(c.st)put(hx,hy,z,l*mix(.3,1,u),ax,ay,az,c.ph+f.ang,c.a*u,c.cu,0,c.w,c.c,c.b,0,R*.03,c.T[0]*dm,c.T[1]*dm,c.T[2]*dm,c.ao);
      else put(hx,hy,z,l*mix(rs?1.02:mg?.86:.60,1,u),ax,ay,az,c.ph+f.ang,mix(rs?.60-c.q*.40:mg?.10+c.q*.04:.78-c.q*.35,c.a,u)+br*u+Math.sin(t*1.1+c.j)*.012,mix(rs?-1.02:mg?-.15:-1.62,c.cu,u),mix(.42,c.cup,u),c.w*mix(rs?.46:mg?.7:.86,1,u),f.green?14:c.c,f.green?14:c.b,0,R*.02*c.q,c.T[0]*dm,c.T[1]*dm,c.T[2]*dm,c.ao)}}
  if(ferns){let tx=null,ty,ta;for(const F of ferns){if(F.top>hi||F.B[1]<lo)continue;
      if(F.g<1&&y+VH>F.T[1]+80*F.k)F.g=rm?1:Math.min(1,F.g+dt*.55*(F.g>0||F.i*.25<(F.w=(F.w||0)+dt)?1:0));if(F.g<=0)continue;
      const on=!F.st&&F.e&&F.e.lit,tu=on?1:F.rest,tw=F.st&&!F.sway?0:t;F.u=rm?tu:F.u+(tu-F.u)*(1-Math.exp(-dt*(on?2:1.4)));const u=F.u*ease(F.g),G=ease(F.g),N=34,P=[F.B.slice()];let a=0,E=0,px=F.B[0],py=F.B[1];
      const bz=(t,j)=>{const s=1-t;return s*s*F.B[j]+2*s*t*F.C[j]+t*t*F.T[j]};
      for(let i=1;i<=N;i++){const t0=(i-1)/N,t1=i/N,dx=bz(t1,0)-bz(t0,0),dy=bz(t1,1)-bz(t0,1),s=i/N;E+=F.d*(1-u)*.95*s*s*s+Math.sin(tw*.8+F.ph)*.0025*s;a=Math.atan2(dy,dx)+E;const l=Math.hypot(dx,dy)*(1-(1-u)*.62*s*s)*G;px+=Math.cos(a)*l;py+=Math.sin(a)*l;P.push([px,py,a,l])}
      for(let i=1;i<=N;i++){const[x1,y1,a1,l1]=P[i],[x0_,y0_]=P[i-1],s=i/N,th=mix(4.4,1.2,s)*F.k;put(x0_,y0_,54,l1*1.3+.5,0,0,1,a1-Math.PI/2,1.5708,.01,0,th/(2*(l1*1.3+.5)),38,38,0,0,1,1,1,1);
        if(i>3){const op=cl((u-s*.62)/.38),sz=F.ps*Math.pow(Math.sin(Math.PI*Math.min(1,s*1.08)),.7)*(1-.5*s)*mix(.3,1,op)*G*Math.pow(F.len/520,.25);
          for(const sd of[-1,1])put(x0_,y0_,50+sd,sz,0,0,1,a1+sd*mix(.22,1.18,op)+Math.sin(tw*1.2+i+F.ph)*.03*op-Math.PI/2,1.5708,.14*sd,.08,.24,43,43,0,0,1,1,1,1)}}
      }
    }
  if(0&&over&&over.r&&over.bs&&over.r.front>over.bs+140*over.r.k){const v=over.r,ph=t*.2,s=over.bs+(rm?0:Math.sin(ph)*80*v.k),S=v.S;let a=0,b=S.length-1;while(a<b){const c=a+b+1>>1;S[c]<=s?a=c:b=c-1}a=Math.min(a,S.length-2);const q=cl((s-S[a])/((S[a+1]-S[a])||1)),p0=v.P[a],p1=v.P[a+1],bx=mix(p0[0],p1[0],q),by=mix(p0[1],p1[1],q),fw=rm||Math.cos(ph)>=0,th=Math.atan2(p1[1]-p0[1],p1[0]-p0[0])+(fw?0:Math.PI)+(rm?0:Math.sin(t*14)*.05),L=bug.len;
    if(by>lo&&by<hi)put(bx-Math.cos(th)*L*.5,by-Math.sin(th)*L*.5,62,L,0,0,1,th-Math.PI/2,1.5708,.01,0,.5,47,47,0,0,1,1,1,1)}

  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(over&&over.b&&over.v.front>0&&over.y<hi&&over.y+over.h>lo){half(over.x,W);stems(top,[over.v]);leaves(top,over.b.length/20,over.b);half()}
  stems(top,ivy);
  gl.uniform1f(uL.uT,t);gl.uniform3fv(uL.uC,C_VINE);gl.uniform1f(uL.uZ,2);for(const v of wist){if(v.front<=0||lo>v.bot||v.y0-120>hi)continue;gl.uniform4f(uL.uG,v.front,0,1,0);gl.bindVertexArray(v.va);gl.drawArrays(gl.TRIANGLES,0,v.va.n)}
  for(const G of grass){if(G.y>hi||G.b<lo)continue;G.front=rm?G.max:y+VH>Math.min(G.y+60,FT)?Math.min(G.max,G.front+G.max*.42*dt):G.front;if(G.front>0)for(let i=0;i<3;i++){gl.uniform3fv(uL.uC,C_GRASS[i]);gl.uniform1f(uL.uZ,[-30,20,290][i]);gl.uniform4f(uL.uG,G.front,0,G.max*.7,0);gl.bindVertexArray(G.va[i]);gl.drawArrays(gl.TRIANGLES,0,G.va[i].n)}}
  gl.uniform3fv(uL.uC,C_STEM);gl.uniform1f(uL.uZ,66);for(const v of wist)if(lo<v.bot&&v.y0-120<hi)for(const q of v.rac){if(q.front<=0)continue;gl.uniform4f(uL.uG,q.front,q.sw||0,q.len,0);gl.bindVertexArray(q.va);gl.drawArrays(gl.TRIANGLES,0,q.va.n)}
  gl.uniform1f(uL.uZ,45);for(const f of flowers){if(f.front<=0||f.y-f.R*2>hi||f.base[1]<lo-60)continue;gl.uniform3fv(uL.uC,f.col||(f.type===6?C_ROSE:f.type===7?C_WOOD:C_STEM));gl.uniform4f(uL.uG,f.front,f.sw||0,f.L,0);gl.bindVertexArray(f.va);gl.drawArrays(gl.TRIANGLES,0,f.va.n)}
  leaves(top,nI,buf);
  gl.bindVertexArray(null)}
try{ok=boot()}catch(e){console.warn(e)}
if(ok){size();const T0F=performance.now(),DH=()=>Math.max(document.body.scrollHeight,document.documentElement.scrollHeight),HK=()=>{const e=$('.hero h1');if(!e)return'';const r=e.getBoundingClientRect();return Math.round(r.width)+','+Math.round(r.height)+','+Math.round(r.top+scrollY)};let bh=DH(),hk=HK();const chk=()=>{const h=DH();if(h===bh)return;const k=HK();if(k===hk&&performance.now()-T0F<6500&&scrollY<innerHeight*.5)return;bh=h;hk=k;W=0;size()},ro=new ResizeObserver(chk);ro.observe(document.body);ro.observe(document.documentElement);[...document.body.children].forEach(e=>ro.observe(e));setInterval(chk,600);addEventListener('resize',size);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;cv.hidden=true});requestAnimationFrame(frame)}else cv.hidden=true;
document.addEventListener('flora:relayout',()=>{if(ok){W=0;size()}});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[hreflang]');if(a&&ok)try{sessionStorage.setItem(GROWTH,JSON.stringify({t:Date.now(),w:cw(),g:growthNow()}))}catch(_){}},true);
addEventListener('pagehide',()=>{if(ok)try{sessionStorage.setItem(PAGE,JSON.stringify({w:cw(),g:growthNow()}))}catch(_){}});
})();

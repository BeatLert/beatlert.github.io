// BeatLert zone model, running fully in the browser. No ECG leaves the device.
let W=null,T=0,MU,SD;
const f16=h=>{const s=h>>15?-1:1,e=h>>10&31,m=h&1023;return e?s*2**(e-15)*(1+m/1024):s*2**-14*(m/1024)};
function conv(x,ci,L,w,b,co,k,s,p){const Lo=Math.floor((L+2*p-k)/s)+1,y=new Float32Array(co*Lo);
 for(let o=0;o<co;o++){const oo=o*Lo;for(let t=0;t<Lo;t++)y[oo+t]=b[o];
  for(let i=0;i<ci;i++){const io=i*L,wo=(o*ci+i)*k;for(let j=0;j<k;j++){const v=w[wo+j],d=j-p;let a=Math.max(0,Math.ceil(-d/s)),z=Math.min(Lo-1,Math.floor((L-1-d)/s));for(let t=a,q=io+a*s+d;t<=z;t++,q+=s)y[oo+t]+=v*x[q]}}}return[y,Lo]}
const relu=y=>{for(let i=0;i<y.length;i++)if(y[i]<0)y[i]=0};
function net(x){let[h,L]=conv(x,12,1000,W[0],W[1],64,15,2,7);relu(h);let n=2,ci=64;
 for(const[co,s]of[[64,1],[128,2],[128,2],[256,2]]){let[a,La]=conv(h,ci,L,W[n],W[n+1],co,9,s,4);relu(a);[a]=conv(a,co,La,W[n+2],W[n+3],co,9,1,4);const[c]=conv(h,ci,L,W[n+4],W[n+5],co,1,s,0);for(let i=0;i<a.length;i++)a[i]+=c[i];relu(a);h=a;L=La;ci=co;n+=6}
 const g=new Float32Array(256);for(let c=0;c<256;c++){let v=0;for(let t=0;t<L;t++)v+=h[c*L+t];g[c]=v/L}
 return Array.from({length:W[n+1].length},(_,o)=>{let v=W[n+1][o];for(let c=0;c<256;c++)v+=W[n][o*256+c]*g[c];return v})}
const soft=z=>{const m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b);return e.map(v=>v/s)};
const zone=p=>p[2]>=T?2:p[0]>=p[1]?0:1;
function norm(mv){const x=new Float32Array(12000);for(let c=0;c<12;c++)for(let t=0;t<1000;t++)x[c*1000+t]=(mv[c*1000+t]-MU[c])/SD[c];return x}
const sig=v=>1/(1+Math.exp(-v));
function read(mv){const z=net(norm(mv)),p=soft(z.slice(0,3));return{p,zone:zone(p),d:z.slice(3).map(sig)}}
function why(mv,k){ // hide one lead at a time and see how far the answer drops
 const x=norm(mv),z0=net(x),j=zone(soft(z0.slice(0,3)));
 const m=z=>k>=0?z[3+k]:z[j]-Math.max(...z.slice(0,3).filter((_,i)=>i!=j)),b=m(z0),imp=[];
 for(let c=0;c<12;c++){const y=x.slice();y.fill(0,c*1000,c*1000+1000);imp.push(b-m(net(y)))}return{imp}}
function setup(j,buf){T=j.threshold;MU=j.mean;SD=j.std;const u=new Uint16Array(buf);let o=0;W=j.sizes.map(n=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f16(u[o++]);return a})}
if(typeof self!='undefined'&&self.postMessage)self.onmessage=async e=>{try{if(!W){const[j,b]=await Promise.all([fetch('model.json').then(r=>{if(!r.ok)throw 0;return r.json()}),fetch('model.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})]);setup(j,b)}
 const t=performance.now(),r=e.data.why?why(e.data.mv,e.data.k):read(e.data.mv);self.postMessage({id:e.data.id,why:!!e.data.why,ms:performance.now()-t,...r})}catch(_){self.postMessage({id:e.data.id,error:true})}};
if(typeof self!='undefined'&&self.postMessage)setInterval(()=>self.postMessage({tick:1}),1000);
if(typeof module!='undefined')module.exports={setup,read,why};

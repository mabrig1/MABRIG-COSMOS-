'use strict';
const C=299792.458;
const rows=[[.295,7.94167639,'DV'],[.51,13.58758434,'DM'],[.51,21.86294686,'DH'],[.706,17.35069094,'DM'],[.706,19.45534918,'DH'],[.934,21.57563956,'DM'],[.934,17.64149464,'DH'],[1.321,27.60085612,'DM'],[1.321,14.17602155,'DH'],[1.484,30.51190063,'DM'],[1.484,12.81699964,'DH'],[2.33,8.631545674846294,'DH'],[2.33,38.988973961958784,'DM']];
const diag=[.00578998687,.0283473742,.183928040,.0323752442,.111469198,.0261732816,.0404183878,.105336516,.0504233092,.583020277,.268336193,.0102136194,.282685779];
const off=[-.0326062007,-.0237445646,-.011293806,-.0290308418,-.195215562,-.0231395216];
function E(z,p){return Math.sqrt(p.om*(1+z)**3+(1-p.om)*(1+z)**(3*(1+p.w)));}
function omz(a,p){return p.om*a**-3/E(1/a-1,p)**2;}
function dc(z,p){let n=240, h=z/n,s=1/E(0,p)+1/E(z,p);for(let i=1;i<n;i++)s+=(i%2?4:2)/E(i*h,p);return C/p.h0*h*s/3;}
function pred(z,k,p){let m=dc(z,p),h=C/(p.h0*E(z,p));return (k==='DM'?m:k==='DH'?h:Math.cbrt(z*m*m*h))/p.rd;}
function bao(p){let v=rows.map(([z,y,k])=>pred(z,k,p)-y),chi=v[0]**2/diag[0];for(let i=1;i<13;i+=2){let a=diag[i],b=diag[i+1],c=off[(i-1)/2];chi+=(b*v[i]**2-2*c*v[i]*v[i+1]+a*v[i+1]**2)/(a*b-c*c);}return chi;}
function growth(p,eps=0,power=2,N=1600){let x=Math.log(.01),dx=-x/N,y=[.01,.01],out=[];function f(t,v){let a=Math.exp(t),m=omz(a,p),dln=-1.5*(m+(1+p.w)*(1-m));return [v[1],-(2+dln)*v[1]+1.5*m*(1+eps*a**power)*v[0]];}function add(v,k,s){return v.map((q,i)=>q+s*k[i]);}for(let i=0;i<=N;i++){out.push([x,...y]);if(i===N)break;let k1=f(x,y),k2=f(x+dx/2,add(y,k1,dx/2)),k3=f(x+dx/2,add(y,k2,dx/2)),k4=f(x+dx,add(y,k3,dx));y=y.map((q,j)=>q+dx/6*(k1[j]+2*k2[j]+2*k3[j]+k4[j]));x+=dx;}return out;}
function at(g,z,j=2){let t=-Math.log1p(z),i=Math.max(0,Math.min(g.length-2,Math.floor((t-g[0][0])/(g[1][0]-g[0][0]))));let r=(t-g[i][0])/(g[i+1][0]-g[i][0]);return g[i][j]*(1-r)+g[i+1][j]*r;}
function experiment(p,eps,power,noise){let base=growth(p),alt=growth(p,eps,power),norm=.81/base.at(-1)[1];let grid=Array.from({length:101},(_,i)=>{let z=i*.025,b=at(base,z)*norm,a=at(alt,z)*norm;return {z,H:p.h0*E(z,p),base:b,alt:a,score:Math.abs(a-b)/noise};});return {grid,best:grid.filter(q=>q.z>=.1).reduce((a,b)=>a.score>b.score?a:b),chi:bao(p),norm};}
const api={E,dc,pred,bao,growth,at,experiment,rows,diag,off};if(typeof module!=='undefined')module.exports=api;

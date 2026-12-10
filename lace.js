// The three closed bands share a sector parameter. Lattice endpoints therefore
// stay attached when the silhouette, sector count or curvature changes.
function generateLace(p, ink, axes=false) {
  const tau=2*Math.PI, n=p.count, fmt=x=>Number(x.toFixed(2));
  const polar=(a,r)=>[Math.sin(a)*r,-Math.cos(a)*r];
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const xy=v=>v.map(fmt).join(' ');
  const parts=[];
  function path(d,w,extra=''){parts.push('<path d="'+d+'" stroke-width="'+fmt(w)+'" '+extra+'/>')}
  function point(t,band){
    const wave=(1+Math.cos(tau*t))/2;
    const petal=wave**([0.85,1.8,0.62][p.family]);
    const skew=Math.sin(tau*t)*p.bend/100 + p.twist/100*(1-wave);
    const a=tau/n*(t+skew*[0.06,.18,.31,.17][band]);
    const r=[29+9*(1-wave),73+29*petal,147+(50+p.depth*.58)*petal,230+51*petal][band];
    return polar(a,r);
  }
  function spline(points,closed){
    const m=points.length,at=i=>points[closed?(i+m)%m:Math.max(0,Math.min(m-1,i))];
    let d='M'+xy(points[0]);
    for(let i=0;i<m-(closed?0:1);i++){
      const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);
      d+='C'+xy(b.map((v,k)=>v+(c[k]-a[k])/6))+' '+xy(c.map((v,k)=>v-(e[k]-b[k])/6))+' '+xy(c);
    }return d+(closed?'Z':'');
  }
  function band(fn, length, width, closed){
    const steps=Math.ceil(length*12), offsets=p.weave<4?[-1,1]:p.weave<9?[-1,0,1]:[-1,-.48,0,.48,1];
    function edge(t,k){
      const c=fn(t),a=fn(closed?t-.0001:Math.max(0,t-.0001)),b=fn(closed?t+.0001:Math.min(length,t+.0001));
      const dx=b[0]-a[0],dy=b[1]-a[1],h=Math.hypot(dx,dy)||1;
      return [c[0]-dy/h*width*k/2,c[1]+dx/h*width*k/2];
    }
    for(const k of axes?[0]:offsets){
      const pts=Array.from({length:steps+(closed?0:1)},(_,i)=>edge(i*length/steps,k));
      path(spline(pts,closed),axes?1.5:Math.abs(k)===1?1.05:.56);
    }
    if(axes || p.weave===0)return;
    // Arc-length lookup keeps the transverse weave evenly spaced at turns.
    const total=steps*6, arc=[0];let last=fn(0);
    for(let i=1;i<=total;i++){const q=fn(i*length/total);arc.push(arc[i-1]+Math.hypot(q[0]-last[0],q[1]-last[1]));last=q}
    const stitches=Math.max(4,Math.round(arc[total]/(24*Math.pow(.82,p.weave-1)))), L=arc[total];let j=1,d='';
    for(let i=0;i<=stitches*2;i++){const s=L*i/(stitches*2);while(j<total&&arc[j]<s)j++;
      const t=(j-1+(s-arc[j-1])/(arc[j]-arc[j-1]||1))*length/total;d+=(i?'L':'M')+xy(edge(t,i%2?1:-1));}
    path(d,.62);
  }
  function net(low,high,cols,rows){
    const pt=(t,u)=>lerp(point(t,low),point(t,high),u);
    let d='',grains='';
    for(let r=0;r<rows;r++)for(let i=0;i<n*cols;i++){
      const t=(i+(r%2)*.5)/cols, a=pt(t,r/rows);
      for(const sign of [-1,1]){const b=pt(t+sign*.5/cols,(r+1)/rows);d+='M'+xy(a)+'L'+xy(b)}
      if(r && p.grains && i%p.grains===0){
        const prev=pt(t,(r-.15)/rows),next=pt(t,(r+.15)/rows),dx=next[0]-prev[0],dy=next[1]-prev[1],l=Math.hypot(dx,dy)||1;
        const side=sign=>[a[0]-sign*dy/l*1.6,a[1]+sign*dx/l*1.6];
        grains+='M'+xy(prev)+'Q'+xy(side(1))+' '+xy(next)+'Q'+xy(side(-1))+' '+xy(prev)+'Z';
      }
    }
    path(d,.76);if(grains)path(grains,.5,'fill="'+ink+'"');
  }
  if(!axes){const balance=(p.center??100)/100;
    net(0,1,Math.max(1,Math.round(p.links*balance)),Math.max(1,Math.round(p.level*balance)));net(2,3,p.links,p.level);net(1,2,Math.max(1,p.links-1),1)}
  // A mirrored pair of curling stems in each petal. The local frame
  // interpolates between bands, so the scroll follows the petal's shape.
  for(let k=0;k<n;k++)for(const side of [-1,1].slice(0,p.scrolls)){
    function stem(u){
      const a=-Math.PI*.50+u*(Math.PI*1.24+p.curl*.021);
      const radius=(1-u)*.86+.14;
      const x=.205+.178*Math.cos(a)*radius;
      const h=.61+.52*Math.sin(a)*radius;
      const t=k+side*x;return lerp(point(t,1),point(t,2),h-.09*(1-u)**5);
    }
    band(u=>stem(u/2),2,p.width*.52,false);
  }
  for(let b=0;b<4;b++)band(t=>point(t,b),n,p.width*[.75,1,1,.65][b],true);
  const petals=Math.round(n*(p.center??100)/100);
  if(!axes && petals){
    let d='';
    const hub=5;
    for(let i=0;i<petals;i++){
      const a=tau*i/petals,base=xy(polar(a,hub)),tip=xy(point(i*n/petals,0));
      d+='M'+base+'Q'+xy(polar(a+.48*tau/n,15))+' '+tip+'Q'+xy(polar(a-.48*tau/n,15))+' '+base;
    }
    path(d,1);
  }
  return '<g fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round">'+parts.join('')+'</g>';
}

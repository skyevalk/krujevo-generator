// Normalized motifs are built once, then repeated by rotation. A superellipse
// maps the circular drawing to a rounded square for the four-sided panel.
function generateScrollwork(p, ink, axes) {
  const square=p.family===4, n=square?4:p.count, tau=2*Math.PI;
  const half=206*Math.sin(Math.PI/n), radius=190, width=p.width;
  const format=n=>Number(n.toFixed(2)), xy=q=>q.map(format).join(' ');
  const warp=([x,y])=>{
    if(!square)return [x,y];
    const r=Math.hypot(x,y);
    if(!r)return [0,0];
    const scale=.81*r/(Math.abs(x)**8+Math.abs(y)**8)**.125;
    return [x*scale,y*scale];
  };
  function toWorld(k,x,y){
    const a=k*tau/n;
    return warp([x*Math.cos(a)+y*Math.sin(a),x*Math.sin(a)-y*Math.cos(a)]);
  }
  const line=pts=>'M'+pts.map(xy).join('L');
  const ground=[],ribbons=[],spokes=[];
  function tape(fn,w,closed=false){
    const pts=Array.from({length:121},(_,i)=>fn(i/120));
    const d=line(pts)+(closed?'Z':'');
    if(axes){ribbons.push('<path d="'+d+'" stroke-width="1.5"/>');return}
    const lengths=[0];
    for(let i=1;i<pts.length;i++)lengths.push(lengths[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const total=lengths.at(-1),steps=Math.max(2,Math.round(total/(24*Math.pow(.80,Math.max(0,p.weave-1)))));
    let j=1,stitch='',picot='';
    for(let i=0;i<=2*steps;i++){
      const s=total*i/(2*steps);while(j<120&&lengths[j]<s)j++;
      const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
      const t=(s-lengths[j-1])/len,x=a[0]+dx*t,y=a[1]+dy*t,side=i%2?1:-1;
      const offset=(along,out)=>[x+(along*dx-out*dy)/len,y+(along*dy+out*dx)/len];
      if(p.weave>0)stitch+=(i?'L':'M')+xy(offset(0,side*w*.46));
      if(p.picot&&i%(2*(8-p.picot))===0)picot+='M'+xy(offset(-1.4,w*.45))+'Q'+xy(offset(0,w*.45+3.8))+' '+xy(offset(1.4,w*.45));
    }
    // Parallel linen threads and transverse weave leave transparent openings.
    const offsets=p.weave<4?[-.48,.48]:p.weave<9?[-.48,0,.48]:[-.48,-.30,0,.30,.48];
    const rails=offsets.map(f=>{
      const rail=pts.map((q,i)=>{
        const a=pts[i===0&&closed?119:Math.max(0,i-1)],b=pts[i===120&&closed?1:Math.min(120,i+1)];
        const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
        return [q[0]-dy/l*w*f,q[1]+dx/l*w*f];
      });return line(rail)+(closed?'Z':'');
    }).join('');
    ribbons.push('<path d="'+rails+'" stroke-width="1.12"/><path d="'+stitch+picot+'" stroke-width=".78"/>');
  }
  // A hexagonal ground of circular spiders. Adjacent wheels share their
  // six outer junctions. Petaloid nasnovki fill selected spokes.
  const extent=radius+12,cell=extent/(p.level+1.7),gap=cell*Math.sqrt(3);
  const outline=Array.from({length:360},(_,i)=>{
    const a=tau*i/360,r=radius+5+14*Math.cos(n*a);return warp([r*Math.sin(a),-r*Math.cos(a)]);
  });
  const clip='<defs><clipPath id="lace-ground"><path d="'+line(outline)+'Z"/></clipPath></defs>';
  if(!axes){
    const limit=Math.ceil(extent/cell)+2;
    for(let row=-limit;row<=limit;row++)for(let col=-limit;col<=limit;col++){
      const cx=(col+row*.5)*gap,cy=row*1.5*cell;
      if(Math.hypot(cx,cy)>extent+cell)continue;
      const flower=(a,r)=>warp([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);
      const balance=(p.center??100)/100;
      const dist=Math.hypot(cx,cy)/extent;
      const local=balance+(1-balance)*Math.min(1,dist/.72);
      const sides=6, directions=p.links>4&&local>.72?12:6;
      for(let i=0;i<directions;i++){
        const a=tau*i/directions+Math.PI/6, b=a+tau/directions;
        const reach=i%2&&directions===12?cell*.866:cell;
        const start=flower(a,0),end=flower(a,reach);
        if(local>.12)ground.push('M'+xy(start)+'L'+xy(end));
        const ring=cell*(.34+p.links*.045);
        if(local>.45)ground.push('M'+xy(flower(a,ring))+'Q'+xy(flower((a+b)/2,ring*1.20))+' '+xy(flower(b,ring)));
        if(local>.68&&p.grains&&((Math.abs(row)+Math.abs(col))%p.grains===0)&&i%(directions/sides)===0){
          const tip=flower(a,cell*.48);spokes.push('M'+xy(start)+'Q'+xy(flower(a+.27,cell*.28))+' '+xy(tip)+'Q'+xy(flower(a-.27,cell*.28))+' '+xy(start)+'Z');
        }
      }
      ground.push(line(Array.from({length:6},(_,i)=>flower(Math.PI/6+tau*i/6,cell)))+'Z');
    }
  }
  for(let k=0;k<n;k++){
    const H=half*.48, V=30+p.depth*.39;
    for(let side of [-1,1].slice(0,p.scrolls)){
      // Spiral expands from the eye to a shared foot. Its turn count and
      // radial growth independently control curl and openness.
      tape(u=>{
        const r=.10+.9*u**(.82+p.bend*.006);
        const a=Math.PI-(1-u)*(tau*(1.05+p.curl*.0055));
        const x=side*(H+H*r*Math.cos(a)),y=radius+V*r*Math.sin(a);
        return toWorld(k,x+(y-radius)*p.twist/310,y);
      },width);
    }
    function leaf(fanIndex,angle,length,base,w){
      tape(t=>{
        const a=tau*t,u=(1-Math.cos(a))*.5;
        const x=Math.sin(a)*w*(.52+.48*u), y=u*length;
        return toWorld(fanIndex,x*Math.cos(angle)+y*Math.sin(angle),base+y*Math.cos(angle)-x*Math.sin(angle));
      },width*.70,true);
    }
    // An inward-facing trefoil touches the junction of the two volutes.
    for(const angle of [-.57,0,.57])leaf(k,Math.PI+angle,angle?27:36,radius,7);
    // Outer fans bridge the gap between adjacent mirrored pairs.
    const base=radius*Math.cos(Math.PI/n)+half*.18;
    for(let j=0;j<p.fan;j++){
      const q=p.fan===1?0:2*j/(p.fan-1)-1;
      leaf(k+.5,q*1.05,(47+p.depth*.23)*(1-.22*Math.abs(q)),base,Math.min(10,half*.13));
    }
  }
  return clip+'<g fill="none" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#lace-ground)"><path d="'+ground.join('')+'" stroke-width="1"/><path d="'+spokes.join('')+'" fill="'+ink+'" stroke-width=".45"/></g>'+ribbons.join('')+'</g>';
}

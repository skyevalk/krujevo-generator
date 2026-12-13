// A repeat spans -100..100 in the angular direction. Both sides of a
// returning scroll follow one spine. Its tip is a semicircle.
function generateScrollwork(p, ink, axes) {
  const tau = 2 * Math.PI;
  const square = p.family === 4;
  const count = square ? 4 : p.count;
  const angle = tau / count;
  const width = Math.min(p.width, 72 / count);
  const number = x => Math.round(x * 100) / 100;
  const xy = q => q.map(number).join(' ');
  const path = (points, close = false) => 'M' + points.map(xy).join('L') + (close ? 'Z' : '');
  const stroke = (d, w) => '<path d="' + d + '" stroke-width="' + number(w) + '"/>';
  const ties = [], bands = [], net = [], flowers = [], holes = [];
  const polar = (a, r) => {
    const x = Math.sin(a), y = -Math.cos(a);
    const scale = square ? .86 / Math.pow(x**8 + y**8, 1/8) : 1;
    return [x*r*scale, y*r*scale];
  };
  function local(k, x, r) {
    return polar(angle*(k + x/200 + p.twist/1600*(r-170)/110), r);
  }
  function offset(points, i, amount, closed = true) {
    const n = points.length, q = points[i];
    const a = points[i ? i-1 : closed ? n-1 : 0];
    const b = points[i<n-1 ? i+1 : closed ? 0 : n-1];
    const dx = b[0]-a[0], dy = b[1]-a[1], length = Math.hypot(dx,dy) || 1;
    return [q[0]-dy*amount/length, q[1]+dx*amount/length];
  }
  function ribbon(points, w) {
    if (axes) {
      bands.push(stroke(path(points,true),1.25));
      return;
    }
    const rails = [-.5,.5].map(f => points.map((_,i) => offset(points,i,w*f)));
    // Keep the entire tape clear of the background, including in SVG export.
    holes.push('<path d="'+path(points,true)+'" fill="black" stroke="black" stroke-width="'+w+'" stroke-linejoin="round"/>');
    bands.push(stroke(rails.map(r=>path(r,true)).join(''),1.45));
    if (p.weave>=6) bands.push(stroke(path(points,true),.68));
    let thread='', loops='', distance=0, next=0, picot=0, side=0;
    for(let i=0;i<points.length;i++){
      const q=points[i], b=points[(i+1)%points.length];
      const length=Math.hypot(b[0]-q[0],b[1]-q[1]);
      if(!length)continue;
      while(p.weave && next<distance+length){
        const edge=rails[side], start=edge[i], end=edge[(i+1)%points.length];
        const fraction=(next-distance)/length;
        thread+=(thread?'L':'M')+xy(start.map((v,j)=>v+(end[j]-v)*fraction));
        side=1-side;
        next+=12*Math.pow(.86,p.weave-1);
      }
      if(p.picot && distance>=picot){
        const edge=rails[1][i], tip=offset(points,i,w/2+4);
        const dx=(b[0]-q[0])*1.6/length,dy=(b[1]-q[1])*1.6/length;
        loops+='M'+xy([edge[0]-dx,edge[1]-dy])+'Q'+xy(tip)+' '+xy([edge[0]+dx,edge[1]+dy]);
        picot+=19-1.8*p.picot;
      }
      distance+=length;
    }
    if(thread || loops)bands.push(stroke(thread+loops,.7));
  }
  function returningScroll(k) {
    const spine=[];
    const reach=41+p.depth*.105;
    const turn=tau*(.74+p.curl*.0018);
    const size=38+p.bend*.035;
    const sides=[-1,1];
    for(const sign of sides){
      const half=[];
      for(let j=0;j<=100;j++){
        const t=j/100, a=turn*t, radius=1-.65*t;
        half.push(local(k,sign*(44+size*radius*Math.sin(a)),193-reach*radius*Math.cos(a)));
      }
      if(sign===1 && spine.length){
        for(let i=1;i<48;i++)spine.push(local(k,44*(i/24-1),193-reach));
      }
      spine.push(...(sign<0?half.reverse():half));
    }

    const gap=Math.min(9,60/count);
    const strand = sign=>spine.map((_,i)=>offset(spine,i,sign*gap,false));
    function cap(i,sign){
      const q=spine[i], edge=offset(spine,i,sign*gap,false);
      const x=edge[0]-q[0],y=edge[1]-q[1];
      return Array.from({length:15},(_,j)=>{
        const a=-(j+1)*Math.PI/16;
        return [q[0]+x*Math.cos(a)-y*Math.sin(a),q[1]+y*Math.cos(a)+x*Math.sin(a)];
      });
    }
    ribbon([...strand(1),...cap(spine.length-1,1),...strand(-1).reverse(),...cap(0,-1)],width);
  }
  function fan(k, base, length, num, span, inward) {
    if(!num)return;
    const step=span/num;
    const points=[];
    const direction=inward?-1:1;
    const unit=angle*base/200;

    const dx=Math.min(step*.265, length*.30/unit);
    const rise=dx*unit;
    const add=(x,h)=>points.push(local(k,x,base+direction*h));
    const end=span/2-step/2+dx;
    const corner=Math.min(10,dx*unit);
    for(let j=0;j<num;j++){
      const mid=(j+.5)*step-span/2;
      const height=length*(1-.23*(2*mid/span)**2);
      const valley=step*.5-dx;
      if(j)for(let i=0;i<=16;i++){
        const a=i*Math.PI/32;
        const x=mid-step/2+valley*Math.sin(a);
        add(x,rise*(1-Math.cos(a)));
      }
      for(let i=0;i<=32;i++){
        const a=i*Math.PI/32;
        add(mid-dx*Math.cos(a),height-rise+rise*Math.sin(a));
      }
      if(j<num-1)for(let i=16;i>=0;i--){
        const a=i*Math.PI/32;
        const x=mid+step/2-valley*Math.sin(a);
        add(x,rise*(1-Math.cos(a)));
      }
    }
    for(const sign of [1,-1]){
      for(let i=0;i<=16;i++){
        const a=(sign===1?i:16-i)*Math.PI/32;
        add(sign*(end-corner/unit*(1-Math.cos(a))),corner-10-corner*Math.sin(a));
      }
      if(sign===1)for(let i=1;i<60;i++)add((end-corner/unit)*(1-i/30),-10);
    }
    // Sample straight sides, so stitches always land on the two rails.
    const dense=[];
    points.forEach((q,i)=>{
      const b=points[(i+1)%points.length];
      const n=Math.ceil(Math.hypot(b[0]-q[0],b[1]-q[1])/2);
      for(let j=0;j<n;j++)dense.push(q.map((x,h)=>x+(b[h]-x)*j/n));
    });
    ribbon(dense,Math.min(width*.80,dx*unit*.86,6));
  }
  function blossom(k,r,size,leaves){
    const c=local(k,0,r);
    let d='';
    for(let i=0;i<leaves;i++){
      const a=i*tau/leaves+k*angle;
      const pt=(u,v)=>xy([c[0]+size*(u*Math.cos(a)-v*Math.sin(a)),c[1]+size*(u*Math.sin(a)+v*Math.cos(a))]);
      d+='M'+pt(.08,0)+'Q'+pt(.55,.35)+' '+pt(1,0)+'Q'+pt(.55,-.35)+' '+pt(.08,0)+'Z';
    }
    flowers.push('<path d="'+d+'" stroke-width=".65" fill="'+ink+'"/>');
  }
  // A triangular ground with a small six-petal rosette at each junction.
  const extent = square ? 290 : 250;
  const edge=Array.from({length:360},(_,i)=>{
    const a=i*tau/360;
    return polar(a,p.fan?218-15*Math.cos(count*a):188-14*Math.cos(count*a));
  });
  const clip='<clipPath id="ground-edge"><path d="'+path(edge,true)+'"/></clipPath>';
  if(!axes){
    const step=300/(4+p.level+p.links*.6);
    const dy=step*Math.sqrt(3)/2;
    const n=Math.ceil(extent/dy);
    for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
      const x=(i+(j%2)*.5)*step,y=j*dy;
      const r=Math.hypot(x,y);
      const inner=r<84;
      const scale=inner?p.center/100:.47;
      for(let l=0;l<3;l++){
        const a=tau*l/6,dx=step*Math.cos(a),dy=step*Math.sin(a);
        if(!p.center && (!r || Math.hypot(x+dx,y+dy)<1))continue;
        net.push(path([[x,y],[x+dx,y+dy]]));
      }
      if(scale && r>1 && r<extent && (i-Math.trunc(j/2)+2*j)%3===0){
        const len=step*(.15+.36*scale);
        let d='';
        for(let l=0;l<6;l++){
          const a=tau*(l+.5)/6;
          const pt=(u,v)=>xy([x+len*(u*Math.cos(a)-v*Math.sin(a)),y+len*(u*Math.sin(a)+v*Math.cos(a))]);
          d+='M'+pt(0,0)+'Q'+pt(.52,.38)+' '+pt(1,0)+'Q'+pt(.52,-.38)+' '+pt(0,0);
        }
        net.push(d);
      }
    }
    if(p.center)blossom(0,0,step*(.22+.004*p.center),6);
    net.push(path(edge,true));
  }
  for(let k=0;k<count;k++){
    returningScroll(k);
    if(!axes && p.fan){
      const cross=[];
      for(let j=-4;j<=4;j++){
        const a=angle*(k+.5+j*.042);
        cross.push(j%2?local(k+.5,j*8.4,239):polar(a,218-15*Math.cos(count*a)));
      }
      ties.push(path(cross));
    }
    fan(k,119,27+p.depth*.12,3,116,true);
    fan(k+.5,249,26+p.depth*.14,p.fan,126,false);
    if(!axes && p.grains){
      blossom(k+.5,135,18-p.grains,6);
      if(p.grains<=3 && p.center)blossom(k,63,11-p.grains,6);
    }
  }
  const mask='<defs><mask id="thread-clearance" maskUnits="userSpaceOnUse" x="-300" y="-300" width="600" height="600"><rect x="-300" y="-300" width="600" height="600" fill="white"/>'+holes.join('')+'</mask></defs>';
  const ground=axes?'':clip+mask+'<g mask="url(#thread-clearance)"><g clip-path="url(#ground-edge)">'+stroke(net.join(''),.78)+flowers.join('')+'</g>'+stroke(ties.join(''),.78)+'</g>';
  return '<g fill="none" stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round">'+ground+bands.join('')+'</g>';
}

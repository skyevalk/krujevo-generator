// Each tier is one closed ribbon. The same cubic path bounds its mesh,
// defines both edges of the tape and supplies stations for pin marks.
function generateDraft(p, ink, axes) {
  const tau = 2 * Math.PI;
  const number = x => Number(x.toFixed(2));
  const xy = point => point.map(number).join(' ');
  const polar = (radius, angle) => [radius * Math.sin(angle), -radius * Math.cos(angle)];
  const line = points => 'M' + points.map(xy).join('L');
  const pieces = [];
  const defs = [];
  const path = (d, width, extra = '') =>
    '<path d="' + d + '" stroke-width="' + number(width) + '" ' + extra + '/>';
  const grid = p.ground;
  const count = p.count;
  const core = 49;
  const pitch = (269 - core) / p.tiers;
  const tape = Math.min(p.width, pitch * .21);
  const spacing = 23 - 2 * p.links;
  const petal = p.family === 5;
  function groundPattern(kind) {
    if (kind === 1) return path('M0 0L1 1M-0.5 0.5L0.5 -0.5M0.5 1.5L1.5 0.5M0 1L1 0', .68/spacing);
    if (kind === 2) return path('M0 .5Q.25 0 .5 .5T1 .5M.5 0Q0 .25 .5 .5T.5 1', .78/spacing);
    let star = '';
    for (let i=0;i<8;i++) {
      const a=i*tau/8;
      const end=[.5+.5*Math.cos(a),.5+.5*Math.sin(a)];
      star+='M.5 .5L'+xy(end);
    }
    return path(star, .65/spacing) + path('M0 .5L.5 0 1 .5 .5 1Z', .65/spacing);
  }
  for(let k=1;k<=3;k++){
    const step = k===3 ? spacing*1.6 : spacing;
    defs.push('<pattern id="grid'+k+'" width="'+step+'" height="'+step+'" patternUnits="userSpaceOnUse" viewBox="0 0 1 1"><g fill="none" stroke="'+ink+'">'+groundPattern(k)+'</g></pattern>');
  }
  function ring(tier) {
    const outer=core+(tier+1)*pitch;
    const inner=outer-pitch*(.20+.0067*p.depth);
    const sectors=petal?count:Math.max(4,count-tier%2*2);
    const angle=tau/sectors;
    const rotation=(p.twist/160 + tier*.5)*angle;
    const position=(sector, u, r)=>polar(r,rotation+(sector+u)*angle);
    const points=[];
    let d='M'+xy(position(0,-.5,inner));
    function cubic(a,b,c,e){
      d+='C'+xy(b)+' '+xy(c)+' '+xy(e);
      for(let j=0;j<20;j++){
        const t=j/20,v=1-t;
        points.push(a.map((x,i)=>v*v*v*x+3*v*v*t*b[i]+3*v*t*t*c[i]+t*t*t*e[i]));
      }
    }
    for(let i=0;i<sectors;i++){
      const q=(u,r)=>position(i,u,r);
      const valley=q(-.5,inner),crown=q(0,outer),next=q(.5,inner);
      const cap = petal ? .29 : .42;
      const neck = petal ? .42 : .49;
      cubic(valley,q(-neck,inner),q(-cap,outer/Math.cos(cap*angle)),crown);
      cubic(crown,q(cap,outer/Math.cos(cap*angle)),q(neck,inner),next);
    }
    return {d:d+'Z',points};
  }
  let previous='M0 -'+core+'A'+core+' '+core+' 0 1 1 0 '+core+'A'+core+' '+core+' 0 1 1 0 -'+core+'Z';
  const bands=[];
  const clearances=[];
  function drawTape(shape){
    if(axes)return path(shape.d,1.3);
    const edges=[[],[]],pins=[];
    const pts=shape.points, total=pts.length;
    let distance=0;
    for(let i=0;i<total;i++){
      const a=pts[(i+total-1)%total],q=pts[i],b=pts[(i+1)%total];
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
      for(let side=0;side<2;side++){
        const offset=(side-.5)*tape;
        edges[side].push([q[0]-dy/length*offset,q[1]+dx/length*offset]);
      }
      distance+=Math.hypot(q[0]-a[0],q[1]-a[1]);
      if(p.pins && distance>=16-p.pins){
        for(const edge of edges){
          const at=edge.at(-1);
          pins.push('<circle cx="'+number(at[0])+'" cy="'+number(at[1])+'" r=".9" fill="'+ink+'"/>');
        }
        distance%=16-p.pins;
      }
    }
    // Clip the ground geometrically so an exported tape is transparent.
    const outline=edges.map(edge=>line(edge)+'Z').join('');
    clearances.push('<path d="'+outline+'" fill-rule="evenodd" fill="black"/>');
    return path(outline,1.15)+pins.join('');
  }
  // Intersect a spoke with the actual ribbons so every cross-thread
  // terminates on a contour, including on the staggered inner tier.
  function radiusAt(points, angle) {
    if (!points) return core;
    const [x,y] = polar(1,angle);
    for(let i=0;i<points.length;i++){
      const a=points[i], b=points[(i+1)%points.length];
      const sa=x*a[1]-y*a[0], sb=x*b[1]-y*b[0];
      if(sa*sb>0 || sa===sb)continue;
      const t=sa/(sa-sb);
      const r=x*(a[0]+t*(b[0]-a[0]))+y*(a[1]+t*(b[1]-a[1]));
      if(r>0)return r;
    }
    return core;
  }
  function fittedMesh(inside,outside,tier){
    const columns=count*(p.links+2), rows=2+tier;
    const nodes=[];
    for(let row=0;row<=rows;row++){
      const points=[];
      for(let j=0;j<columns;j++){
        const angle=(j+(row%2)*.5)*tau/columns;
        const low=radiusAt(inside,angle), high=radiusAt(outside,angle);
        points.push(polar(low+(high-low)*row/rows,angle));
      }
      nodes.push(points);
    }
    let d='';
    for(let row=1;row<=rows;row++)for(let j=0;j<columns;j++){
      const other=(j+(row%2?1:-1)+columns)%columns;
      d+=line([nodes[row-1][j],nodes[row][j],nodes[row-1][other]]);
    }
    return path(d,.72);
  }
  let innerPoints=null;
  for(let i=0;i<p.tiers;i++){
    const shape=ring(i);
    const kind=grid||1+(i%3);
    if(!axes && (grid===4 || (grid===0 && i%2===0)))pieces.push(fittedMesh(innerPoints,shape.points,i));
    else if(!axes)pieces.push('<path d="'+shape.d+previous+'" fill-rule="evenodd" stroke="none" fill="url(#grid'+kind+')"/>');
    bands.push(drawTape(shape));
    previous=shape.d;
    innerPoints=shape.points;
  }
  const spokes=2*Math.round(count*(p.center??100)/100);
  for(let i=0;i<spokes;i++){
    const a=tau*i/spokes;
    pieces.push(path(line([polar(7,a),polar(core,a)]),.8));
    if(i%2===0 && !axes){
      const leaf='M'+xy(polar(11,a))+'Q'+xy(polar(30,a+.22))+' '+xy(polar(43,a))+'Q'+xy(polar(30,a-.22))+' '+xy(polar(11,a))+'Z';
      pieces.push(path(leaf,.9));
    }
  }
  for(const r of (spokes?[7,core]:[core]))pieces.push('<circle r="'+r+'" stroke-width="1.25"/>');
  if(!axes)defs.push('<mask id="clear-tape" maskUnits="userSpaceOnUse" x="-300" y="-300" width="600" height="600"><rect x="-300" y="-300" width="600" height="600" fill="white"/>'+clearances.join('')+'</mask>');
  return '<defs>'+defs.join('')+'</defs><g stroke="'+ink+'" fill="none" stroke-linejoin="round"><g'+(axes?'':' mask="url(#clear-tape)"')+'>'+pieces.join('')+'</g>'+bands.join('')+'</g>';
}

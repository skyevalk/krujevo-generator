const $=id=>document.getElementById(id);
const presets=[
 {count:10,scrolls:2,depth:66,bend:68,twist:0,width:8,curl:66,links:4,level:3,weave:6,grains:3},
 {count:15,scrolls:1,depth:75,bend:24,twist:22,width:6,curl:38,links:3,level:2,weave:7,grains:2},
 {count:7,scrolls:2,depth:85,bend:87,twist:65,width:10,curl:82,links:5,level:4,weave:5,grains:4}];
presets.push({...presets[0],count:6,width:10,level:5,weave:3,links:4,grains:4,curl:72,depth:80,fan:5,picot:4},
 {...presets[0],count:4,width:10,level:5,weave:3,links:4,grains:2,curl:68,depth:89,fan:5,picot:5});
presets.push({count:12,tiers:2,depth:84,width:6,links:2,twist:0,pins:3,ground:0},
 {count:8,tiers:3,depth:58,width:5,links:3,twist:24,pins:4,ground:0});
for (const preset of presets) preset.center = 35;
const groups=[
 ['Силуэт',[['count','Число повторов',4,18],['depth','Глубина изгиба',5,95],['center','Заполнение центра, %',0,100],['tiers','Вложенные ярусы',1,4],['bend','Изгиб вилюшки',0,100],['scrolls','Завитков на повтор',0,2],['curl','Закрутка завитков',0,100],['twist','Наклон мотива',-80,80],['fan','Петель в веере',0,7]]],
 ['Решётка и соединения',[['links','Соединений на сектор',1,8],['level','Глубина решётки, рядов',1,6],['grains','Насновка через N узлов',0,8]]],
 ['Полотнянка',[['width','Ширина ленты',4,13],['weave','Плотность стежков',0,12],['picot','Частота пико',0,7],['pins','Частота точек на контуре',0,10]]]];
const palettes=[['Хвоя','#233f36','#f0efda'],['Индиго','#29364d','#f7edda'],['Бумага','#f7f5e9','#202722'],['Вишня','#562f3a','#faeddf'],['Белый лист','#ffffff','#111111']];
let p={...presets[3],family:3}, palette=4,axes=false,zoom=100,frame=0;
function render(){
  const [name,bg,ink]=palettes[palette];
  $('stage').style.setProperty('--cloth',bg);$('stage').style.setProperty('--ink',ink);
  $('art').innerHTML=(p.family>=5?generateDraft:p.family>=3?generateScrollwork:generateLace)(p,ink,axes);
  $('motif').textContent=$('preset').options[p.family].text;
  $('summary').textContent=p.count+' сект. / '+(p.tiers ? p.tiers+' яр.' : p.level+' ряд.');
  let hash=2166136261;
  for(const c of JSON.stringify(p))hash=Math.imul(hash^c.charCodeAt(0),16777619);
  $('serial').textContent='№ '+(hash>>>0).toString(16).slice(0,6).toUpperCase();
  document.querySelectorAll('#swatches button').forEach((b,i)=>{b.classList.toggle('active',i===palette);b.setAttribute('aria-pressed',i===palette)});
  document.querySelectorAll('.modes button').forEach((b,i)=>{b.classList.toggle('active',!!i===axes);b.setAttribute('aria-pressed',!!i===axes)});
}
function update(){cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}
function sync(){
  for(const [,fields] of groups)for(const [key] of fields){const draft=p.family>=5;
    const visible=Object.hasOwn(presets[p.family],key) && !(p.family===4&&key==='count') && !([3,4].includes(p.family)&&key==='scrolls');
    $(key).closest('.control').hidden=!visible;
    if(key==='count')$(key).max=!draft && p.family>=3?9:18;
    if(key==='grains')$(key).labels[0].firstChild.textContent=p.family>=3?'Уменьшение насновок (0 выкл.)':'Насновка через N узлов';
    if(key==='links')$(key).labels[0].firstChild.textContent=draft?'Плотность сетки':'Соединений на сектор';
    $(key).value=p[key]??0;$('out-'+key).textContent=p[key]}
  $('ground-choice').hidden=p.family<5;
  $('ground').selectedIndex=p.ground??0;
  $('preset').selectedIndex=p.family;update();
}
for(const [i,[title,fields]] of groups.entries()){
  const box=document.createElement('details');box.open=i===0;box.innerHTML='<summary>'+title+'</summary>';
  for(const [key,label,min,max] of fields){
    const row=document.createElement('div');row.className='control';row.innerHTML='<label for="'+key+'">'+label+'<output class="readout" id="out-'+key+'" for="'+key+'"></output></label><input type="range" id="'+key+'" min="'+min+'" max="'+max+'">';
    row.querySelector('input').oninput=e=>{p[key]=Number(e.target.value);$('out-'+key).textContent=p[key];update()};box.append(row);
  }$('sections').append(box)
}
const modes=document.createElement('div');modes.className='modes';
for(const [i,label] of ['Кружево','Оси'].entries()){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{axes=!!i;update()};modes.append(b)}$('sections').append(modes);
for(const [i,[name,bg]] of palettes.entries()){const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.style.background=bg;b.onclick=()=>{palette=i;update()};$('swatches').append(b)}
$('preset').onchange=e=>{const family=e.target.selectedIndex;p={...presets[family],family};if(family>=5)palette=4;sync()};
$('ground').onchange=e=>{p.ground=e.target.selectedIndex;update()};
function randomMotif(){
  const int=(lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1));
  const pick=list=>list[int(0,list.length-1)];
  const family=pick([3,3,3,3,4]);
  const base={...presets[family],family,center:int(32,74)};
  const count=family===4?4:int(5,8);
  return {...base,count,depth:int(52,85),twist:int(-22,22),curl:int(46,80),
    bend:int(35,78),fan:count>=8?3:pick([3,5]),width:int(7,Math.min(10,Math.floor(72/count))),
    links:int(2,5),level:int(3,6),grains:int(2,6),weave:int(0,4),picot:int(0,4)};
}
$('random').onclick=()=>{p=randomMotif();sync()};
function setZoom(value){zoom=Math.max(50,Math.min(value,250));const h=33000/zoom;$('art').setAttribute('viewBox',[-h,-h,2*h,2*h].join(' '));$('scale').textContent=zoom+'%'}
$('plus').onclick=()=>setZoom(zoom+25);$('minus').onclick=()=>setZoom(zoom-25);$('scale').onclick=()=>setZoom(100);
$('reset').onclick=()=>{p={...presets[3],family:3};axes=false;palette=4;setZoom(100);sync()};
$('info').onclick=()=>$('notes').showModal();$('close').onclick=()=>$('notes').close();
$('save').onclick=()=>{render();const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="-300 -300 600 600"><title>'+ $('motif').textContent+'</title><metadata>'+JSON.stringify(p)+'</metadata>'+ $('art').innerHTML+'</svg>';const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='vilyushka-'+$('serial').textContent.slice(2)+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)};
for(let i=0;i<8;i++)$('mark').innerHTML+='<path transform="rotate('+45*i+')" d="M0 -2 C-8 -10 -4 -17 0 -18 C4 -17 8 -10 0 -2Z"/>';
sync();

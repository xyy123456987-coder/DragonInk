'use strict'
const $=id=>document.getElementById(id)
function icon(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([k,v])=>k+'="'+v+'"').join(' ')+' />').join('')+'</svg>'
}
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)))
let toastTimer
function say(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
function modal(title,html,ok,fn){
 $('heading').textContent=title;$('body').innerHTML=html;$('ok').textContent=ok
 const d=$('dialog');d.returnValue='cancel';d.onclose=()=>{if(d.returnValue==='ok')fn()}
 d.showModal()
}
let docs=[],doc,tool='pen',color='#7954d8',pan,stroke,space=false,playing=false,player=false,pos=0,speed=1,durations=[],duration=0,raf=0
const colors=['#38354F','#425D9A','#7954D8','#AC87F5','#ED709F','#EA5361','#F6A25A','#F7D062','#61C994','#37B9AC','#60B0F5','#FFFFFF']
const tools={pen:['Pencil','铅笔','B',7,100],marker:['Highlighter','荧光笔','H',40,35],eraser:['Eraser','橡皮','E',45,100],line:['Minus','直线','L',5,100],text:['Type','手写字','T',6,100],hand:['Hand','抓手','V',7,100]}
const paper=$('paper'),ink=$('ink'),pointer=$('pointer'),view=$('view'),sheet=$('sheet')
const ctx=ink.getContext('2d'),tmp=pointer.getContext('2d')
function paint(c,s,points=s.points){
 if(!points.length)return
 c.save();c.strokeStyle=s.color;c.lineWidth=s.width;c.lineCap=c.lineJoin='round';c.globalAlpha=s.opacity
 if(s.kind==='eraser')c.globalCompositeOperation='destination-out'
 const n=points.length;c.beginPath();c.moveTo(...points[0])
 if(n===1)c.lineTo(points[0][0]+.01,points[0][1])
 for(let i=1;i<n;i++){
 const [x,y]=points[i]
 if(s.kind==='line'||i===n-1)c.lineTo(x,y)
 else c.quadraticCurveTo(x,y,(x+points[i+1][0])/2,(y+points[i+1][1])/2)
 }
 c.stroke();c.restore()
}
function range(e){e.style.setProperty('--p',100*(e.value-e.min)/(e.max-e.min)+'%')}
function brush(){
 const t=tools[tool];t[3]=+$('size').value;t[4]=+$('opacity').value
 $('widthVal').textContent=t[3]+' px';$('alphaVal').textContent=t[4]+'%'
 range($('size'));range($('opacity'))
 $('pick').value=color;$('hex').textContent=color.toUpperCase()
 for(let b of $('colors').children)b.classList.toggle('chosen',b.title===color.toUpperCase())
 const c=$('sample').getContext('2d');c.clearRect(0,0,500,116)
 c.save();c.strokeStyle=tool==='eraser'?'#cebfed':color;c.globalAlpha=t[4]/100;c.lineCap='round';c.lineWidth=Math.min(80,t[3]*1.6)
 c.beginPath();c.moveTo(53,77);c.bezierCurveTo(210,-68,270,177,447,37);c.stroke();c.restore()
}
function select(id){
 tool=id;let t=tools[id]
 for(let b of $('tools').children)b.classList.toggle('active',b.dataset.tool===id)
 $('size').value=t[3];$('opacity').value=t[4];$('brushTitle').textContent=id==='text'?'手写笔画':id==='hand'?'画笔设置':t[1]+'设置'
 pointer.style.cursor=id==='hand'?'grab':id==='text'?'text':'none'
 brush()
}
for(const [id,[symbol,name,key]] of Object.entries(tools)){
 let b=document.createElement('button');b.dataset.tool=id;b.innerHTML=icon(symbol)+name;b.title=name+' ('+key+')';b.onclick=()=>select(id);$('tools').append(b)
}
for(const hex of colors){
 let b=document.createElement('button');b.title=hex;b.style.background=hex;b.style.setProperty('--sel',hex==='#FFFFFF'?'#bea7ee':hex);b.onclick=()=>{color=hex;if(['hand','eraser'].includes(tool))select('pen');brush()};$('colors').append(b)
}
$('size').oninput=$('opacity').oninput=brush
$('pick').oninput=e=>{color=e.target.value;brush()}
$('reset').onclick=()=>{color='#7954d8';tools.pen[3]=7;tools.pen[4]=100;select('pen')}
$('showGirl').onchange=e=>document.querySelector('aside').classList.toggle('off',!e.target.checked)
function paperRender(){
 const {w,h,paper:type,image}=doc,c=paper.getContext('2d')
 c.fillStyle='#fff';c.fillRect(0,0,w,h)
 if(image){c.drawImage(image,0,0,w,h);return}
 if(type==='plain')return
 c.strokeStyle='#e9e6f6';c.fillStyle='#dbd4ec';c.lineWidth=1.3;c.beginPath()
 const gap=type==='lines'?64:40
 for(let x=gap;x<w;x+=gap){
 if(type==='dots'){for(let y=gap;y<h;y+=gap)c.fillRect(x,y,3,3)}
 if(type==='grid'){c.moveTo(x,0);c.lineTo(x,h)}
 }
 if(type!=='dots')for(let y=gap;y<h;y+=gap){c.moveTo(0,y);c.lineTo(w,y)}
 c.stroke()
}
function thumbs(){
 $('list').replaceChildren()
 for(const [key,canvas,name] of [['ink',ink,'手写笔迹'],['paper',paper,doc.image?'试卷原图':$('paperType').selectedOptions[0].textContent]]){
 const hidden=doc[key+'Off'];canvas.style.visibility=hidden?'hidden':''
 const div=document.createElement('div'),mini=document.createElement('canvas'),b=document.createElement('button')
 div.className='layer'+(key==='ink'?' active':'')
 mini.width=96;mini.height=68;const k=Math.min(96/doc.w,68/doc.h)
 mini.getContext('2d').drawImage(canvas,(96-k*doc.w)/2,(68-k*doc.h)/2,k*doc.w,k*doc.h)
 b.innerHTML=icon(hidden?'EyeOff':'Eye');b.title=(hidden?'显示':'隐藏')+name
 div.onclick=()=>{doc[key+'Off']=!hidden;thumbs()}
 div.append(mini,Object.assign(document.createElement('span'),{textContent:name}),b);$('list').append(div)
 }
}
function redraw(){
 ctx.clearRect(0,0,doc.w,doc.h);tmp.clearRect(0,0,doc.w,doc.h)
 doc.strokes.forEach(s=>paint(ctx,s));thumbs()
}
function tabs(){
 $('tabs').replaceChildren()
 bookUI();docs.forEach(d=>{
 if(d.book&&d!==d.book.current)return
 const el=document.createElement('div');el.className='tab'+(d===doc?' active':'')
 const title=document.createElement('span');title.textContent=d.name+((d.book?d.book.pages.some(v=>v.dirty):d.dirty)?' •':'');title.title=d.name
 el.innerHTML=icon(d.image?'Image':'PenTool');el.append(title)
 const b=document.createElement('button');b.innerHTML=icon('X');b.title='关闭'
 b.onclick=e=>{e.stopPropagation();const close=()=>{docs=docs.filter(v=>v!==d&&(!d.book||d.book!==v.book));if(doc===d){if(!docs.length)addDoc(blank());else activate(docs.at(-1))}else tabs()}
 if(d.book?d.book.pages.some(v=>v.dirty):d.dirty)modal('关闭画布','未导出的笔迹会丢失，确定关闭这张画布吗？','关闭',close);else close()}
 el.append(b);el.onclick=()=>activate(d);$('tabs').append(el)
 if(d===doc)el.scrollIntoView({block:'nearest',inline:'nearest'})
 })
 $('undo').disabled=!doc.past.length;$('redo').disabled=!doc.future.length
 $('clear').disabled=$('replay').disabled=!doc.strokes.length
}
function changed(){const first=!doc.dirty;doc.dirty=true;if(first||!doc.book||doc.strokes.length<2||doc.future.length)tabs();else{$("undo").disabled=!doc.past.length;$("redo").disabled=!doc.future.length};if(!doc.book||doc.strokes.length%28===0||first)thumbs()}
function edit(add,clear=false){
 endPlayer()
 let before=clear?doc.strokes:[],at=clear?0:doc.strokes.length
 if(clear)doc.strokes=[]
 doc.strokes.push(...add)
 doc.past.push({at,before,add});doc.future=[];doc.inkOff=false
 if(clear)redraw();else for(const s of add)paint(ctx,s)
 changed()
}
function undo(redo=false){
 endPlayer()
 const src=redo?doc.future:doc.past,dest=redo?doc.past:doc.future
 if(!src.length)return
 const op=src.pop();doc.strokes.length=op.at;doc.strokes.push(...(redo?op.add:op.before));dest.push(op);redraw();changed()
}
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true)
$('clear').onclick=()=>{edit([],true);say('笔迹已清空，可撤销')}
$('paperType').onchange=e=>{doc.paper=e.target.value;paperRender();changed()}
function position(){
 let d=doc,w=view.clientWidth,h=view.clientHeight,W=d.w*d.z,H=d.h*d.z
 d.x=Math.max(Math.min(d.x,w-65),65-W);d.y=Math.max(Math.min(d.y,h-65),65-H)
 Object.assign(sheet.style,{width:W+'px',height:H+'px',left:d.x+'px',top:d.y+'px'})
 $('ratio').textContent=Math.round(100*d.z)+'%'
}
function fit(wide=false){
 const w=view.clientWidth,h=view.clientHeight
 doc.z=Math.max(.01,Math.min((w-64)/doc.w,wide?5:(h-92)/doc.h,5))
 doc.x=(w-doc.w*doc.z)/2;doc.y=wide?25:(h-36-doc.h*doc.z)/2;position()
}
function zoom(m,x=view.clientWidth/2,y=view.clientHeight/2){
 const z=Math.min(12,Math.max(Math.min(.04,doc.z),doc.z*m))
 doc.x=x-(x-doc.x)*z/doc.z;doc.y=y-(y-doc.y)*z/doc.z;doc.z=z;position()
}
$('minus').onclick=()=>zoom(1/1.2);$('plus').onclick=()=>zoom(1.2);$('fit').onclick=$('ratio').onclick=()=>fit();$('wide').onclick=()=>fit(true)
view.onwheel=e=>{
 e.preventDefault();const r=view.getBoundingClientRect()
 if(!e.ctrlKey&&!e.altKey&&doc.h*doc.z>view.clientHeight+1){doc.y=Math.max(view.clientHeight-doc.h*doc.z-60,Math.min(30,doc.y-e.deltaY));position()}
 else zoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)
}
function activate(d){
 endPlayer();doc=d;if(d.book)d.book.current=d;stroke=pan=null
 for(const c of [paper,ink,pointer]){c.width=d.w;c.height=d.h}
 $('paperRow').hidden=!!d.image;$('paperType').value=d.paper
 $('resolution').textContent=d.w+' × '+d.h+' px'
 paperRender();redraw();tabs()
 if(d.z)position();else if(d.book&&d.page===1)fit();else fit(!!d.image&&d.h>d.w)
}
function blank(w=1600,h=1000){return {w,h,name:'空白画布 '+(docs.length+1),paper:'grid',strokes:[]}}
function addDoc(d){d.past=[];d.future=[];docs.push(d);activate(d)}
$('new').onclick=()=>modal('新建画布','<select id="preset"><option>1600 × 1000</option><option>1920 × 1080</option><option>2480 × 3508</option><option>1080 × 1920</option></select>','新建',()=>addDoc(blank(...$('preset').value.split(' × ').map(Number))))
$('focus').onclick=$('exit').onclick=()=>{let v=document.body.classList.toggle('clean');$('exit').hidden=!v;fit()}
window.onresize=()=>fit()
function point(e){const r=sheet.getBoundingClientRect();return [(e.clientX-r.left)/doc.z,(e.clientY-r.top)/doc.z]}
function writeText(text,x,y,h){
 const r=lettering(text,x,y,h,color,tools.text[3],1)
 if(r.strokes.length){r.strokes.forEach(s=>s.opacity=tools.text[4]/100);edit(r.strokes)}
 if(r.missing.length)say('未收录的字符：'+r.missing.join(' '))
}
view.onpointerdown=e=>{
 if(e.button===1)e.preventDefault()
 if(e.button===2||stroke||pan)return
 if(e.button===1||space||tool==='hand'||e.target!==pointer){pan=[e.clientX-doc.x,e.clientY-doc.y,e.pointerId];view.setPointerCapture(e.pointerId);return}
 endPlayer()
 const [x,y]=point(e)
 if(tool==='text'){
 modal('逐笔手写','<textarea id="words" placeholder="输入中文或算式，例如 令 x = 0" rows="3" required maxlength="500"></textarea>字高（像素）<input id="font" type="number" min="12" max="400" value="'+Math.min(400,Math.max(18,Math.round(36/doc.z)))+'">','写入',()=>writeText($('words').value,x,y,+$('font').value));$('words').focus();return}
 if(doc.inkOff){doc.inkOff=false;thumbs()}
 view.setPointerCapture(e.pointerId)
 stroke={kind:tool,id:1,color,width:tools[tool][3],opacity:tools[tool][4]/100,points:[[x,y]]}
 stroke.pid=e.pointerId;previewStroke()
}
function previewStroke(){
 if(stroke.kind==='eraser'){
 const pts=stroke.points;paint(ctx,stroke,pts.slice(-2));return
 }
 tmp.clearRect(0,0,doc.w,doc.h);paint(tmp,stroke)
}
view.onpointermove=e=>{
 if(pan&&pan[2]===e.pointerId){doc.x=e.clientX-pan[0];doc.y=e.clientY-pan[1];position();return}
 if(!stroke||stroke.pid!==e.pointerId)return
 const pt=point(e)
 const batch=e.getCoalescedEvents?.()||[]
 if(stroke.kind==='line')stroke.points[1]=pt
 else if(batch.length)for(const item of batch)stroke.points.push(point(item))
 else stroke.points.push(pt)
 previewStroke()
}
function finish(e){
 if(pan&&e.pointerId===pan[2])pan=null
 if(!stroke||e.pointerId!==stroke.pid)return
 const s=stroke;stroke=null;delete s.pid
 tmp.clearRect(0,0,doc.w,doc.h);edit([s]);if(s.kind==='eraser')redraw()
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=finish
function validate(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>16384||h>16384||w*h>32000000)throw Error('图片过大，请分成单页（每页不超过 3200 万像素，单边 ≤ 16384）')}
function source(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}
async function load(d){
 validate(d.w,d.h)
 if(!Array.isArray(d.strokes)||d.strokes.length>50000||d.strokes.some(s=>!Array.isArray(s.points)||!s.points.length||!s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||!Number.isFinite(s.width)||!Number.isFinite(s.opacity)||typeof s.color!=='string'))throw Error('笔迹格式有误')
 const clean={w:d.w,h:d.h,strokes:d.strokes,name:String(d.name||'手写工程'),paper:['dots','grid','lines','plain'].includes(d.paper)?d.paper:'plain'}
 if(d.src){
 if(!/^data:image\/(png|jpeg|webp);base64,/i.test(d.src))throw Error('仅支持内嵌 PNG、JPG 或 WebP')
 clean.src=d.src;clean.image=new Image();clean.image.src=d.src;await clean.image.decode()
 }
 addDoc(clean)
}
async function openFiles(files){
 for(const f of files)try{
 if(/\.pdf$/i.test(f.name)){await loadPDF(f);continue}
 if(/\.json$/i.test(f.name)){const data=JSON.parse(await f.text());if(data.type==='DragonInk.PDF')await loadPDF(f,data);else await load(data);continue}
 if(!/^image\/(png|jpeg|webp)$/.test(f.type))throw Error('请选择 PNG、JPG、WebP 或笔迹工程')
 const src=await source(f),image=new Image();image.src=src;await image.decode()
 const w=image.naturalWidth,h=image.naturalHeight;validate(w,h)
 addDoc({w,h,name:f.name,src,image,paper:'plain',strokes:[]})
 }catch(e){say('打开失败 · '+e.message)}
}
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{openFiles([...e.target.files]);e.target.value=''}
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();openFiles(e.dataTransfer.files)}
window.onpaste=e=>{if(!$('dialog').open&&e.clipboardData.files.length)openFiles(e.clipboardData.files)}



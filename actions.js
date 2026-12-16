'use strict'
function project(){
 const {w,h,name,src,paper,strokes}=doc
 return {w,h,name,src,paper,strokes}
}
function saveAs(blob,ext){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=doc.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_')+'-龙墨'+ext;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function save(kind){
 endPlayer()
 try{
 if(doc.book&&['pdf','json'].includes(kind))return await exportBook(doc.book,kind)
 if(kind==='json'){saveAs(new Blob([JSON.stringify(project())],{type:'application/json'}),'.json');doc.dirty=false;tabs();return}
 if(kind==='ink'){ink.toBlob(b=>saveAs(b,'-笔迹.png'));return}
 const canvas=document.createElement('canvas');canvas.width=doc.w;canvas.height=doc.h
 const c=canvas.getContext('2d')
 if(!doc.paperOff)c.drawImage(paper,0,0)
 if(!doc.inkOff)c.drawImage(ink,0,0)
 if(kind==='png')canvas.toBlob(b=>saveAs(b,'.png'))
 else{
 const psd=PSD.writePsd({width:doc.w,height:doc.h,canvas,children:[{name:'试卷 / 画纸',canvas:paper,hidden:!!doc.paperOff},{name:'手写笔迹',canvas:ink,hidden:!!doc.inkOff}]})
 saveAs(new Blob([psd],{type:'image/vnd.adobe.photoshop'}),'.psd')
 }
 }catch(e){say('导出失败 · '+e.message);console.error(e)}
}
$('export').onclick=e=>{e.stopPropagation();$('exports').hidden=!$('exports').hidden}
document.addEventListener('click',()=>$('exports').hidden=true)
document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>save(b.dataset.save))
function clock(t){return String(Math.floor(t/60000)).padStart(2,'0')+':'+String(Math.floor(t/1000)%60).padStart(2,'0')}
let index=0,t0=0
function setPlay(on){
 playing=on;cancelAnimationFrame(raf);$('play').innerHTML=icon(on?'Pause':'Play')
 if(on){t0=performance.now();raf=requestAnimationFrame(tick)}
}
function tick(t){
 if(!player||!playing)return
 pos=Math.min(duration,pos+Math.max(0,t-t0)*speed);t0=t
 frame()
 if(pos>=duration)setPlay(false)
 else raf=requestAnimationFrame(tick)
}
function frame(reset=false){
 if(reset){index=0;ctx.clearRect(0,0,doc.w,doc.h)}
 tmp.clearRect(0,0,doc.w,doc.h)
 while(index<durations.length&&durations[index].end<=pos)paint(ctx,doc.strokes[index++])
 if(index<durations.length){
 const s=doc.strokes[index],{start,total,dist}=durations[index]
 const path=s.points,f=Math.min(1,(pos-start)/total),d=f*dist.at(-1)
 let n=dist.findIndex(v=>v>=d);if(n<1)n=1
 const partial=path.slice(0,n)
 if(path[n]){
 const a=path[n-1],b=path[n],k=(d-dist[n-1])/(dist[n]-dist[n-1]||1)
 partial.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])
 }
 if(s.kind!=='eraser')paint(tmp,s,partial)
 const [x,y]=partial.at(-1)
 tmp.beginPath();tmp.arc(x,y,Math.max(4,5/doc.z),0,Math.PI*2);tmp.fillStyle=s.color;tmp.fill()
 tmp.strokeStyle='white';tmp.lineWidth=1.5/doc.z;tmp.stroke()
 if(doc.h*doc.z>view.clientHeight&& (doc.y+y*doc.z>view.clientHeight-90||doc.y+y*doc.z<20)){doc.y=Math.min(20,view.clientHeight*.35-y*doc.z);position()}
 }
 $('time').textContent=clock(pos);$('scrub').value=duration?pos/duration*1000:0;range($('scrub'))
}
function replay(){
 if(!doc.strokes.length)return
 player=true;duration=pos=0;doc.inkOff=false;thumbs()
 durations=doc.strokes.map(s=>{
 const dist=[0]
 for(let i=1;i<s.points.length;i++)dist.push(dist[i-1]+Math.hypot(s.points[i][0]-s.points[i-1][0],s.points[i][1]-s.points[i-1][1]))
 const start=duration,total=Math.max(44,dist.at(-1)*1.45)
 duration+=total+38
 return {start,total,end:duration,dist}
 })
 $('total').textContent=clock(duration);$('transport').hidden=false;document.body.classList.add('playing');frame(true);setPlay(true)
}
function endPlayer(){
 if(!player)return
 setPlay(false);player=false;$('transport').hidden=true;document.body.classList.remove('playing');redraw()
}
$('replay').onclick=replay;$('closePlayer').onclick=endPlayer
$('play').onclick=()=>{if(pos===duration){pos=0;frame(true)}setPlay(!playing)}
$('back').onclick=()=>{pos=0;frame(true)}
$('scrub').oninput=e=>{setPlay(false);pos=duration*e.target.value/1000;frame(true)}
$('speed').onclick=()=>{speed=speed===4?.5:speed*2;$('speed').textContent=speed+'×'}
window.onkeydown=e=>{
 if($('dialog').open)return
 const k=e.key.toLowerCase()
 if(e.ctrlKey||e.metaKey){
 if(['z','y','o','s','0'].includes(k))e.preventDefault()
 if(k==='z'||k==='y')undo(k==='y'||e.shiftKey)
 if(k==='o')$('file').click()
 if(k==='s')save('json')
 if(k==='0')fit()
 return
 }
 if(k==='escape'){endPlayer();if(document.body.classList.contains('clean'))$('exit').click();$('exports').hidden=true}
 if(k===' '){e.preventDefault();if(player&&!e.repeat)$('play').click();else space=true}
 if(k==='f'&&!e.repeat)$('focus').click()
 for(const [id,t] of Object.entries(tools))if(t[2].toLowerCase()===k)select(id)
 if(k==='['||k===']'){$('size').value=+$('size').value+(k==='['?-1:1);brush()}
}
window.onkeyup=e=>{if(e.key===' ')space=false}
window.onblur=()=>space=false
window.onbeforeunload=e=>{if(docs.some(d=>d.dirty)){e.preventDefault();e.returnValue=''}}
window.DragonInk={load,project,write:writeText,replay,save,stroke(points,opts={}){
 edit([{points,color:opts.color||color,width:opts.width||7,kind:opts.kind||'pen',opacity:opts.opacity??1}])
}}
select('pen');if(location.search.includes('exam'))addDoc({...blank(),name:'空白画布',paper:'plain',empty:true});else addDoc(example())


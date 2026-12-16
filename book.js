// A PDF is one tab. Each page keeps its own zoom, history and pen strokes.
const shelf=document.createElement('div')
shelf.id='folio';$('tabs').after(shelf)
function bookUI(){
 const b=doc.book
 shelf.hidden=!b
 $('savepdf').hidden=!b
 document.querySelector('.area').classList.toggle('book',!!b)
 if(!b)return
 shelf.replaceChildren()
 const title=document.createElement('span')
 title.textContent='页码'
 shelf.append(title)
 for(const [idx,d] of b.pages.entries()){
 const btn=document.createElement('button')
 btn.id='folio'+(idx+1);btn.title='第 '+(idx+1)+' 页';btn.textContent=idx+1
 btn.classList.toggle('now',d===doc)
 btn.onclick=()=>{if(doc!==d)activate(d)}
 shelf.append(btn)
 }
}
async function loadPDF(file,backup){
 const bytes=backup?Uint8Array.from(atob(backup.pdf),c=>c.charCodeAt(0)):new Uint8Array(await file.arrayBuffer())
 const name=backup?String(backup.name):file.name
 const reader=await pdfjsLib.getDocument({data:bytes.slice(),isEvalSupported:false,useWorkerFetch:false,useSystemFonts:true,disableFontFace:true}).promise
 const b={bytes,pages:[],name}
 try {
 for(let i=1;i<=reader.numPages;i++){
 const pg=await reader.getPage(i),base=pg.getViewport({scale:1})
 const v=pg.getViewport({scale:Math.min(2,Math.max(1,1300/base.width))})
 const w=Math.ceil(v.width),h=Math.ceil(v.height)
 validate(w,h)
 const image=document.createElement('canvas');image.width=w;image.height=h
 await pg.render({canvasContext:image.getContext('2d'),viewport:v,background:'white'}).promise
 const saved=backup?.marks[i-1]
 if(saved&&(!Array.isArray(saved)||saved.some(s=>!s.points?.length||!Number.isFinite(s.width)||!s.points.every(p=>p.length===2&&p.every(Number.isFinite)))))throw Error('笔迹格式有误')
 b.pages.push({w,h,image,name,book:b,page:i,paper:'plain',strokes:saved||[],past:[],future:[]})
 }
 }finally{await reader.destroy()}
 if(doc.empty&&!doc.dirty)docs=docs.filter(v=>v!==doc)
 docs.push(...b.pages)
 activate(b.pages[0])
}
async function exportBook(b,kind){
 const marks=b.pages.map(d=>d.strokes.slice())
 if(kind==='json'){
 const pdf=await source(new Blob([b.bytes],{type:'application/pdf'}))
 saveAs(new Blob([JSON.stringify({type:'DragonInk.PDF',name:b.name,pdf:pdf.split(',')[1],marks})],{type:'application/json'}),'.json')
 }else{
 const result=await PDFLib.PDFDocument.load(b.bytes,{updateMetadata:false})
 for(let i=0;i<marks.length;i++){
 const strokes=marks[i],d=b.pages[i]
 if(!strokes.length)continue
 const page=result.getPage(i),box=page.getCropBox()
 let scale=box.width/d.w
 const ang=(page.getRotation().angle%360+360)%360
 if(ang===90||ang===270)scale=box.height/d.w
 let origin={x:box.x,y:box.y},rotate=PDFLib.degrees(ang)
 if(ang===90)origin.x+=box.width
 if(ang===180){origin.x+=box.width;origin.y+=box.height}
 if(ang===270)origin.y+=box.height
 if(strokes.some(s=>s.kind==='eraser')||ang){
 const c=document.createElement('canvas');c.width=d.w;c.height=d.h
 strokes.forEach(s=>paint(c.getContext('2d'),s))
 const png=await result.embedPng(c.toDataURL())
 page.drawImage(png,{...origin,width:d.w*scale,height:d.h*scale,rotate})
 continue
 }
 const num=x=>Math.round(x*1000)/1000
 for(const s of strokes){
 const pts=s.points
 const to=p=>num(p[0]*scale)+' '+num(p[1]*box.height/d.h)
 let path='M '+to(pts[0])
 if(pts.length===1)path+=' l .01 0'
 for(let j=1;j<pts.length;j++){
 const p=pts[j],q=pts[j+1]
 path+=q&&s.kind!=='line'?' Q '+to(p)+' '+to([(p[0]+q[0])/2,(p[1]+q[1])/2]):' L '+to(p)
 }
 const col=parseInt(s.color.slice(1),16)
 page.drawSvgPath(path,{x:box.x,y:box.y+box.height,borderColor:PDFLib.rgb((col>>16&255)/255,(col>>8&255)/255,(col&255)/255),borderWidth:s.width*scale,borderOpacity:s.opacity,borderLineCap:1})
 }
 }
 saveAs(new Blob([await result.save()],{type:'application/pdf'}),'.pdf')
 }
 if(kind==='json')b.pages.forEach((p,i)=>{if(p.strokes.length===marks[i].length&&p.strokes.every((s,j)=>s===marks[i][j]))p.dirty=false})
 tabs()
}
window.addEventListener('keydown',e=>{
 if(!doc.book||$('dialog').open||stroke)return
 const shift={PageDown:1,PageUp:-1}[e.key]
 if(shift){e.preventDefault();$('folio'+(doc.page+shift))?.click()}
})


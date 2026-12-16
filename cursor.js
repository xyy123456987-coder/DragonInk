// Draw the nib as a UI element, so it never ends up on the paper.
const nib=document.createElement('div')
nib.id='nib';nib.hidden=true
view.append(nib)
view.addEventListener('pointermove',e=>{
 const r=view.getBoundingClientRect()
 const hide=space||pan||player||tool==='text'||tool==='hand'||(!stroke&&e.target!==pointer)
 nib.hidden=!!hide
 if(hide)return
 let d=Math.max(7,doc.z*tools[tool][3])
 Object.assign(nib.style,{left:(e.clientX-r.left)+'px',top:(e.clientY-r.top)+'px',width:d+'px',height:d+'px',borderColor:tool==='eraser'?'#373343':color})
})
view.addEventListener('pointerleave',()=>nib.hidden=true)
view.addEventListener('pointerdown',()=>{if(!doc.book)nib.hidden=true})
window.addEventListener('blur',()=>nib.hidden=true)


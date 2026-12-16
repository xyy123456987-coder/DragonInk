// Glyphs use a 60 x 100 design space. Each slash lifts the pencil.
const math={':':'22,42 24,44/22,83 24,85',
'0':'40,8 20,10 5,37 5,77 17,94 35,92 51,65 54,30 40,8 32,6',
'1':'8,31 33,9 32,92/8,93 50,92','2':'4,26 17,9 42,8 56,24 49,46 6,91 54,90',
'3':'6,18 29,5 51,12 50,32 26,49 46,48 58,64 46,89 23,96 4,86',
'4':'43,94 43,7 2,66 60,66','5':'55,9 10,10 7,49 34,39 54,54 53,75 33,94 13,94 3,82',
'6':'49,7 24,16 4,59 8,86 31,98 56,78 53,55 35,44 8,59',
'7':'2,11 54,9 22,94','8':'36,48 5,70 10,91 39,94 57,74 38,49 8,29 16,9 44,7 53,24 28,52',
'9':'51,45 25,56 7,41 10,20 28,5 52,10 53,46 37,81 9,95',
'x':'3,35 12,32 26,50 44,84 55,89/57,32 46,37 12,85 2,90',
'y':'5,33 5,62 13,79 30,72 52,30 46,78 28,116 5,128 -6,119',
'z':'5,36 53,34 4,89 52,86','a':'50,46 37,32 14,44 1,78 11,93 33,74 54,33 50,85 59,89',
'b':'9,3 5,89 21,42 38,33 56,45 50,70 25,91 8,85',
'c':'54,43 42,31 16,38 3,70 18,93 50,82','f':'56,12 45,1 28,17 19,97 10,112 2,109/4,48 47,43',
'=':'4,42 57,40/4,68 56,67','+':'3,55 57,54/31,27 31,84','-':'4,54 57,53',
'±':'3,48 57,47/30,20 31,74/0,91 60,90','(':'43,0 22,21 16,63 38,101',')':'10,1 39,39 32,76 11,103',
'⇒':'0,44 56,43/0,65 55,64/34,26 62,53 34,86',
',':'22,83 15,104','.':'22,85 24,86','!':'30,4 27,64/25,90 26,92',
'√':'0,57 15,49 27,89 51,5 99,5','×':'4,30 54,83/53,31 5,85',
'π':'0,46 14,34 59,34/20,35 16,77 7,91/46,36 41,81 52,91 60,86',
'∴':'28,32 29,34/5,80 7,81/53,79 55,80','∵':'28,81 29,83/5,30 7,31/53,29 55,30'
}
function lettering(str,x,y,h,color,w,id) {
 const strokes=[], missing=new Set(),start=x
 for(let c of str){
  if(c==='\n'){x=start;y+=h*1.5;continue}
  if(c===' '){x+=h*.34;continue}
  c=({'：':':','，':',','。':'.','＋':'+','−':'-','（':'(', '）':')'})[c]||c
  const superNum='⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c),isSuper=superNum>=0
  const paths=math[isSuper?superNum:c],ch=hanzi[c]
  const size=isSuper?h*.58:h
  const segs=paths?paths.split('/').map(s=>s.split(' ').map(p=>p.split(',').map(Number))):ch
  if(!segs){missing.add(c);x+=h*.8;continue}
  const drift=Math.sin(.094*x)*h*.022
  for(const pts of segs){
    const points=pts.map(([a,b])=>{
     const u=paths?a/100:a/1024,v=paths?b/100:(900-b)/1024
     return [x+(u+(.55-v)*(paths?.11:.079))*size,y+drift+(isSuper?-h*.18:0)+v*size]
    })
    strokes.push({id,points,color,width:w*(ch?.82:isSuper?.8:1),opacity:1,kind:'pen'})
  }
  x+=ch?h*1.08:(',('.includes(c)?.49:c==='√'?1.02:.76)*size
 }
 return {strokes,missing:[...missing],end:x}
}
function heart(x,y,r){
 return Array.from({length:101},(_,i)=>{
 const t=i*Math.PI/50
 return [x+r*Math.sin(t)**3,y-r*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16]
 })
}
function star(x,y,r){
 return Array.from({length:9},(_,i)=>[x+Math.sin(i*Math.PI/4)*r*(i%2?.35:1),y+Math.cos(i*Math.PI/4)*r*(i%2?.4:1)*1.2])
}
function example(){
 const violet='#7954d8',ink='#453d68',pink='#ed709f',gold='#f6b048',mint='#37b9ac'
 const strokes=[]
 function path(points,color=ink,width=6,opacity=1,kind='pen'){strokes.push({id:1,points,color,width,opacity,kind})}
 function write(str,x,y,h,c=ink,w=7){const r=lettering(str,x,y,h,c,w,1);strokes.push(...r.strokes);return r.end}
 path([[133,194],[290,188],[541,182]],'#d5bbff',51,.68)
 write('爱心函数',119,85,106,violet,10)
 path(heart(635,142,38).map(([x,y])=>[x-(y-142)*.2,y+(x-635)*.17]),pink,8)
 path([[663,85],[679,62]],gold,7);path([[687,105],[710,96]],gold,7)
 write('(x² + y² - 1)³ = x²y³',116,295,61,ink,7)
 path([[127,386],[297,381],[803,383]],'#f6a4c5',5)
 const a=write('令 x = 0',121,476,57,ink,6)
 write('⇒',a+18,475,56,violet,5.8)
 write('y = ±1',a+97,477,57,ink,6)
 const b=write('令 y = 0',121,615,57,ink,6)
 write('⇒',b+18,616,56,violet,5.8);write('x = ±1',b+97,615,57,ink,6)
 path([[162,848],[422,841],[622,842]],'#9ce9d9',35,.52)
 path([[117,809],[139,835],[175,782]],mint,8)
 write('关于 y 轴对称',198,784,65,violet,6.6)
 const cx=1170,cy=543,r=197
 path([[853,545],[1162,542],[1487,541]],ink,5.5)
 path([[1458,526],[1487,541],[1460,555]],ink,5,'line')
 path([[1170,850],[1171,521],[1168,185]],ink,5.5)
 path([[1154,212],[1168,184],[1183,213]],ink,5,'line')
 write('x',1498,535,46,ink,5);write('y',1109,153,46,ink,5);write('0',1120,558,41,ink,4)
 for(const s of [-1,1]){
  path([[cx+s*r,542],[cx+s*r,529]],ink,5)
  path([[1170,cy+s*r],[1182,cy+s*r]],ink,5)
 }
 // The radius satisfies r² − r^(5/3) |cos t|^(2/3) sin t = 1.
 let curve=[]
 for(let i=0;i<=400;i++){
  let t=Math.PI*(.5+i/200),a=Math.cos(t),b=Math.sin(t),lo=0,hi=2
  for(let j=0;j<20;j++){let k=(lo+hi)/2;if(k*k-1>Math.cbrt(a*a)*b*k**(5/3))hi=k;else lo=k}
  curve.push([cx+lo*r*a,cy-lo*r*b])
 }
 path(curve,pink,10)
 for(let p of [[cx+r,cy],[cx-r,cy],[cx,cy-r],[cx,cy+r]])path([p,[p[0]+.1,p[1]]],violet,18)
 path(star(1420,228,26),gold,6);path(star(1474,294,12),gold,5)
 path(star(909,735,19),violet,5)
 path([[929,336],[905,313]],pink,6);path([[909,367],[879,361]],pink,6)
 return {w:1600,h:1000,name:'爱心函数 · 手写笔记',paper:'grid',layers:[{id:1,name:'手写笔迹'},{id:0,name:'方格纸'}],strokes}
}



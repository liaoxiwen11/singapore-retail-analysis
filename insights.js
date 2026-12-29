;(()=>{
const colors=['#244871','#aa506c','#28766e','#546279']
const years=id=>{
 for(let i=2026;i>=2020;i--)$(id).add(new Option(i===2026?'2026 · Jan–Oct':String(i),i))
 $(id).value=2025
}
years('mapYear');years('byear')
let focus=0,page=0
const line=(x,y,X,Y,c='#d6e1ea',dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-dasharray="'+dash+'"/>'
const label=(x,y,v,a='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="#304d67" font-size="14">'+v+'</text>'
function scatter(){
 const y=+$('mapYear').value,o=(y-2019)*12,n=y===2026?10:12
 const pts=short.map((s,i)=>[rate(volume[i],o,n),rate(nominal[i],o,n)])
 const span=Math.ceil(Math.max(...pts.flat().map(Math.abs))/5)*5
 const X=v=>243+180*v/span,Y=v=>185-150*v/span
 let svg='<svg viewBox="0 0 470 394" aria-label="Volume growth horizontally and sales value growth vertically, percent">'+label(12,18,'Sales value growth ↑','start')+label(244,390,'Volume growth →')
 for(let t of [-span,-span/2,0,span/2,span]){
 svg+=line(63,Y(t),423,Y(t),t?'#dce5ef':'#8499ab')+line(X(t),35,X(t),335,t?'#dce5ef':'#8499ab')+label(54,Y(t)+5,t+'%','end')+label(X(t),356,t+'%')
 }
 const [bx,by]=pts[3]
 svg+=line(X(bx),35,X(bx),335,'#8e5b31','4 4')+line(63,Y(by),423,Y(by),'#8e5b31','4 4')
 const pos=[]
 for(let i=0;i<4;i++){
 const [x,v]=pts[i],cx=X(x),cy=Y(v)
 let tx=cx,ty=cy
 for(let j=0;j<60&&pos.some(([a,b])=>Math.hypot(a-tx,b-ty)<29);j++){
 tx=cx+Math.cos(j*2.4)*(30+j);ty=cy+Math.sin(j*2.4)*(30+j)
 if(tx<55||tx>430||ty<30||ty>328){tx=cx;ty=cy}
 }
 pos.push([tx,ty])
 svg+='<circle cx="'+cx+'" cy="'+cy+'" r="3" fill="'+colors[i]+'"/>'+line(cx,cy,tx,ty,colors[i])+'<g data-i="'+i+'" role="button" tabindex="0" aria-label="'+names[i]+'"><circle cx="'+tx+'" cy="'+ty+'" r="'+(i===focus?15:12)+'" fill="'+colors[i]+'"/><text x="'+tx+'" y="'+(ty+5)+'" fill="white" text-anchor="middle" font-size="14">'+(i+1)+'</text></g>'
 }
 $('scatter').innerHTML=svg+'</svg>'
 for(const g of $('scatter').querySelectorAll('g')){
 g.onclick=()=>{focus=+g.dataset.i;scatter()}
 g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();g.onclick();$('scatter').querySelectorAll('g')[focus].focus()}}
 }
 group('pick',short,i=>{focus=i;scatter();$('pick').children[i].focus()})
 Array.from($('pick').children).forEach((b,i)=>{b.style.color=colors[i];b.innerHTML='<b>'+(i+1)+' · '+short[i]+'</b><span>'+pct(pts[i][1])+' value / '+pct(pts[i][0])+' vol.</span>'})
 active('pick',focus)
 const [x,v]=pts[focus]
 const wins=nominal[focus].slice(o,o+n).filter((a,i)=>a/nominal[focus][o+i-12]>nominal[3][o+i]/nominal[3][o+i-12]).length
 $('take').textContent=focus===3?'The benchmark excludes vehicles, parts and accessories. Its growth rates set the dotted reference lines.':names[focus]+' beat retail on value growth in '+wins+' of '+n+' months. '+(x>bx&&v>by?'Both measures outpaced retail. Check which subcategories sustained the lead.':x<=bx&&v>by?'Only value outpaced retail. Check pricing and mix before expanding stock.':x>bx?'Volume outpaced retail. Check discounting and margin before buying deeper.':'Neither measure beat retail. Review sell-through before increasing orders.')
 $('inspect').hidden=focus===3
 $('inspect').onclick=()=>{cat=focus;mode=0;year=y;selected=9;$('period').value=y;render()}
}
$('mapYear').onchange=scatter;scatter()
const {rows,cats,pages,dax}=pbModel
cats.forEach((s,i)=>$('bcat').add(new Option(short[i],i)))
for(const [k,v] of Object.entries(dax)){
 const b=document.createElement('b'),pre=document.createElement('pre')
 b.textContent=k;pre.textContent=v.replaceAll(' VAR ','\nVAR ').replace(' RETURN ','\nRETURN ')
 $('dax').append(b,pre)
}
group('pages',['01   Monthly growth','02   Index levels'],i=>{
 page=i
 if(i&&$('byear').options.length===7)$('byear').add(new Option('2019','2019'))
 if(!i&&$('byear').options.length===8){if($('byear').value==='2019')$('byear').value='2020';$('byear').remove(7)}
 plot()
})
function plot(){
 active('pages',page)
 const c=+$('bcat').value,y=$('byear').value,r=rows.filter(a=>a[1]===y&&a[2]===cats[c])
 $('btitle').textContent=cats[c]+' · '+y+(y==='2026'?' through October':'')+(page?' · 2025 = 100':' · year on year')
 $('cursor').max=r.length-1
 const j=+$('cursor').value,fmt=a=>page?a.toFixed(2):pct(a),read=[months[j]+' '+y]
 const W=Math.max(290,Math.round($('plots').clientWidth)),H=W<430?148:178
 $('plots').innerHTML=pages[page].map((k,i)=>{
 const a=r.map(row=>page?row[3+i]:delta(row[3+i],row[5+i]))
 read.push(k+' '+fmt(a[j]))
 const lo=Math.floor(Math.min(...a,page?Infinity:0)),hi=Math.ceil(Math.max(...a,page?-Infinity:0))
 const X=t=>55+(W-75)*t/(a.length-1),Y=t=>14+(hi-t)/(hi-lo||1)*(H-44)
 let s='<h3>'+k+'</h3><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+k+' monthly trend">'
 for(let t of [lo,(hi+lo)/2,hi])s+=line(55,Y(t),W-20,Y(t))+label(50,Y(t)+4,t+(page?'':'%'),'end')
 if(!page)s+=line(55,Y(0),W-20,Y(0),'#95a6b9')
 s+=line(X(j),8,X(j),H-30,'#687f99','4 3')+'<polyline fill="none" stroke="'+colors[i]+'" stroke-width="2.5" points="'+a.map((t,m)=>X(m)+','+Y(t)).join(' ')+'"/>'
 a.forEach((t,m)=>{s+='<circle cx="'+X(m)+'" cy="'+Y(t)+'" r="'+(m===j?5:2.8)+'" fill="'+colors[i]+'"><title>'+months[m]+' '+fmt(t)+'</title></circle>';if(W>490||m%3===0)s+=label(X(m),H-6,months[m])})
 return s+'</svg>'
 }).join('')
 $('values').textContent=read.join(' · ')
 for(const el of $('plots').querySelectorAll('svg'))el.onclick=e=>{const q=el.getBoundingClientRect();$('cursor').value=Math.round(((e.clientX-q.left)*W/q.width-55)/(W-75)*(r.length-1));plot()}
}
$('cursor').oninput=$('byear').onchange=$('bcat').onchange=plot
window.addEventListener('resize',plot);plot()
})()

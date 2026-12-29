'use strict'
const $=id=>document.getElementById(id),[archive,nominal,volume]=series
const names=['Watches & jewellery','Cosmetics, toiletries & medical goods','Apparel & footwear','Retail benchmark']
const short=['Jewellery','Cosmetics group','Apparel','Benchmark'],months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const delta=(x,y)=>100*(x/y-1),pct=(n,s='%')=>(n<0?'−':n>0?'+':'')+Math.abs(n).toFixed(2)+s
const yoy=a=>a.slice(12).map((n,i)=>delta(n,a[i]))
const rate=(a,offset,n=12,omit=-1)=>{
 const avg=i=>mean(a.slice(i,i+n).filter((_,j)=>j!==omit))
 return delta(avg(offset),avg(offset-12))
}
function table(id,headers,rows){
 $(id).innerHTML='<table><thead><tr>'+headers.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((x,i)=>i?'<td>'+x+'</td>':'<th scope="row">'+x+'</th>').join('')+'</tr>').join('')+'</tbody></table>'
}
let cat=0,mode=0,year=2025,selected=9
function group(id,labels,fn){
 $(id).replaceChildren(...labels.map((label,i)=>{const btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>fn(i);return btn}))
}
function active(id,i){Array.from($(id).children).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))}
group('tabs',['Watches & jewellery','Cosmetics group','Apparel & footwear'],n=>{cat=n;render()})
group('mode',['Value vs volume','Value vs retail','Annual trend'],n=>{mode=n;selected=n===2?year-2020:9;render()})
for(let y=2026;y>=2020;y--)$('period').add(new Option(y===2026?'2026 · Jan–Oct':String(y),y))
$('period').value=year
$('period').onchange=e=>{year=+e.target.value;if(mode===2)selected=year-2020;render()}
document.querySelectorAll('[data-cat]').forEach(a=>a.onclick=()=>{cat=+a.dataset.cat;mode=0;year=2025;selected=9;render()})
let interact
function render(){
 active('tabs',cat);active('mode',mode)
 const annual=mode===2,offset=(year-2019)*12,count=year===2026?10:12
 const a=nominal[cat],b=mode===1?nominal[3]:volume[cat],v=rate(a,offset,count),u=rate(b,offset,count)
 const keys=['Value',mode===1?'Retail':'Volume']
 const xlabels=annual?Array.from({length:7},(_,j)=>String(2020+j)):months.slice(0,count)
 const data=[a,b].map(row=>annual?xlabels.map(y=>rate(row,(+y-2019)*12,y==='2026'?10:12)):yoy(row).slice(offset-12,offset-12+count))
 const last=xlabels.length-1
 selected=Math.min(selected,last)
 $('period').value=year
 $('categoryName').textContent=names[cat]+'   /   '+(annual?'Annual':'Monthly')+' growth, year on year'
 $('yearTitle').textContent=(year===2026?'Jan–Oct ':'')+year+' vs '+(year-1)
 $('metrics').innerHTML=[...keys,'Gap'].map((label,i)=>'<div class="metric">'+label+'<b>'+pct([v,u,v-u][i],i===2?' pp':'%')+'</b></div>').join('')
 $('reading').textContent=mode===1?'The category grew faster than the benchmark in '+data[0].filter((n,i)=>n>data[1][i]).length+' of '+count+' months.':v>0&&u<0?'Value rose as volume fell. Check prices and the mix of purchases before adding inventory.':v<0&&u>0?'Volume rose while sales value fell. Check discounting and mix.':'Sales value and volume both '+(v>=0?'rose':'fell')+'. '+(v>u?'Value growth exceeded volume growth.':'Volume growth exceeded value growth.')
 $('legend').innerHTML='<span>Current prices</span><span>'+(mode===1?'Retail excl. vehicles':'Chained volume')+'</span>'
 $('chartNote').textContent=(annual?'2026 compares January–October only. Other years compare twelve months. Select a year to update the figures.':'Drag across the chart or use the slider. Period figures compare average index levels for matching months.')+' Gap = value growth minus '+keys[1].toLowerCase()+' growth, in percentage points.'
 const W=Math.max(260,$('graph').clientWidth),H=W<470?240:Math.min(390,W*.46),L=42,R=W-17,T=22,B=H-34
 let values=data.flat(),step=[1,2,5,10,20,25,50].find(s=>(Math.max(0,...values)-Math.min(0,...values))/s<=6)||100
 let low=Math.floor(Math.min(0,...values)/step)*step,high=Math.ceil(Math.max(0,...values)/step)*step
 const X=i=>L+i*(R-L)/last,Y=n=>B-(B-T)*(n-low)/(high-low)
 let svg='<svg viewBox="0 0 '+W+' '+H+'" aria-label="Year-on-year percentage changes. Exact values available in the table below." role="img" font-size="12" fill="#43577a">'
 for(let k=low;k<=high;k+=step)svg+='<path stroke="'+(k===0?'#7996c5':'#d7e5f7')+'" d="M'+L+' '+Y(k)+'H'+R+'"/><text text-anchor="end" x="'+(L-6)+'" y="'+(Y(k)+4)+'">'+k+'%</text>'
 xlabels.forEach((l,i)=>{if(W>=490||i%2===0)svg+='<text x="'+X(i)+'" y="'+(H-8)+'" text-anchor="middle">'+l+'</text>'})
 data.forEach((row,j)=>{
 const col=['#305982','#a54d69'][j]
 svg+='<path d="M'+row.map((z,i)=>X(i)+' '+Y(z)).join('L')+'" stroke="'+col+'" fill="none" stroke-width="2.6" '+(j?'stroke-dasharray="6 4"':'')+'/>'
 svg+=row.map((z,i)=>'<circle cx="'+X(i)+'" cy="'+Y(z)+'" fill="'+col+'" r="3"/>').join('')
 })
 $('graph').innerHTML=svg+'<g id="marker"></g></svg>'
 const bar=$('month');bar.max=last
 function point(i){
 selected=i;bar.value=i
 $('marker').innerHTML='<path stroke="#1c3263" d="M'+X(i)+' '+T+'V'+B+'"/>'+data.map((d,j)=>'<circle cx="'+X(i)+'" cy="'+Y(d[i])+'" fill="'+(j?'#a54d69':'#305982')+'" r="5.5" stroke="white" stroke-width="2"/>').join('')
 $('readout').textContent=xlabels[i]+(annual?(i===last?' YTD':''):' '+year)+'  ·  '+keys[0]+' '+pct(data[0][i])+'  /  '+keys[1]+' '+pct(data[1][i])
 bar.setAttribute('aria-valuetext',$('readout').textContent)
 }
 point(selected)
 interact=i=>{if(annual&&year!==2020+i){selected=i;year=2020+i;render()}else point(i)}
 bar.oninput=()=>interact(+bar.value)
 const inspect=e=>{const box=$('graph').getBoundingClientRect();interact(Math.min(last,Math.max(0,Math.round(((e.clientX-box.left)*W/box.width-L)*last/(R-L)))))}
 $('graph').onpointermove=e=>{if(e.pointerType==='mouse'&&!annual)inspect(e)}
 $('graph').onclick=inspect
 table('points',[annual?'Year':'Month',...keys,'Gap (pp)'],xlabels.map((l,i)=>[annual&&i===6?'2026 YTD':l,pct(data[0][i]),pct(data[1][i]),pct(data[0][i]-data[1][i],'')]))
}
render()
let width=$('graph').clientWidth
new ResizeObserver(()=>{if($('graph').clientWidth!==width){width=$('graph').clientWidth;render()}}).observe($('graph'))
const legacy=archive.map(yoy)
$('calendar').innerHTML='<div class="cal head"><span></span><i>2024</i><i>2025</i></div>'
legacy.slice(0,3).forEach((a,i)=>{
 const row=document.createElement('div');row.className='cal';row.innerHTML='<span>'+short[i]+'</span>'
 a.forEach((v,j)=>{
 const b=document.createElement('button'),other=legacy[3][j],desc=short[i]+' · '+months[j%12]+' '+(2024+Math.floor(j/12))+' · '+pct(v)+' vs '+pct(other)+' ('+pct(v-other,' pp')+')'
 b.setAttribute('aria-label',desc);b.className=v>other?'win':'';b.title=desc
 b.onclick=()=>{document.querySelectorAll('.cal button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('cellInfo').textContent=desc}
 row.append(b)
 })
 row.insertAdjacentHTML('beforeend','<b>'+a.filter((v,j)=>v>legacy[3][j]).length+' / 24</b>');$('calendar').append(row)
})
document.querySelectorAll('.cal button')[21].click()
$('omit').add(new Option('None',-1));months.forEach((m,i)=>$('omit').add(new Option(m,i)));$('omit').value=9
function stress(){
 const j=+$('omit').value,updated=archive.map(a=>rate(a,24,12,j))
 table('compare',['Series','Full year',j<0?'All months':'Excl. '+months[j]],archive.map((a,i)=>[short[i],pct(rate(a,24)),pct(updated[i])]))
 $('stress').textContent='Jewellery leads the benchmark by '+(updated[0]-updated[3]).toFixed(2)+' percentage points'+(j<0?'.':' without '+months[j]+'.')
}
$('omit').onchange=stress;stress()
table('annual',['Series','2024 YoY','2025 YoY','2 yrs','SD (pp)'],archive.map((a,i)=>[short[i],pct(rate(a,12)),pct(rate(a,24)),pct(delta(mean(a.slice(24)),mean(a.slice(0,12)))),Math.sqrt(mean(legacy[i].map(x=>(x-mean(legacy[i]))**2))).toFixed(2)]))
$('decisions').innerHTML=[
 ['Watches & jewellery','Did higher tickets offset fewer purchases?','Separate transaction count from average ticket, then compare price bands and client segments.'],
 ['Cosmetics group','Which subcategory drove the volume gain?','Split beauty, toiletries and medical goods. Within beauty, check repeat purchases and new launches.'],
 ['Apparel & footwear','Did discounting protect unit sales?','Compare full-price sell-through, markdown depth and stock cover for the same collections.']
].map(([n,q,a])=>'<div class="decision"><h3>'+n+'</h3><div><small>Question</small><p>'+q+'</p></div><div><small>Evidence to request</small><p>'+a+'</p></div></div>').join('')

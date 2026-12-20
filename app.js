const $=s=>document.querySelector(s), id=s=>$('#'+s)
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const playIcon='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4L20 12L6 20Z"/></svg>'
id('random').insertAdjacentHTML('afterbegin',icon('M3 6h3c5 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4'))
id('loop').insertAdjacentHTML('afterbegin',icon('M3 11V9q0-4 4-4h13l-3-3m3 3-3 3m4 5v2q0 4-4 4H4l3 3m-3-3 3-3'))
id('undo').insertAdjacentHTML('afterbegin',icon('M8 5 3 10l5 5M3 10h11a6 6 0 0 1 6 6v2'))
id('reset').insertAdjacentHTML('afterbegin',icon('M3 4v6h6M3 10a9 9 0 1 1 1 7'))
id('speaker').innerHTML=icon('M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14')
$('.bars').innerHTML=[10,18,29,16,24,12,18,8].map(h=>'<i style="height:'+h+'px"></i>').join('')
const names=['はい','西','山','ダディ','どすこい','わっしょい','ピーポー','ダディーーー']
const colors=['#ceb9ff','#daff6d','#80e7be','#ff86bd','#ffae68','#ffe377','#85cdff','#ff86bd']
const base=[0,1,2,3,3,4,5,6,6,1,2,3,7],slots=base.map((_,i)=>i)
const pick=a=>a[Math.floor(Math.random()*a.length)], width=n=>n===7?4:1
const original=(take=1)=>base.map((n,j)=>({n,j,take}))
function variant(n,old=-1){
 let allowed=[0,1,2,3,4,5].filter(k=>k!==old)
 if([4,5,6].includes(n))allowed=allowed.filter(k=>k!==4&&k!==5)
 return {n,j:pick(slots.filter(i=>base[i]===n)),take:pick(allowed)}
}
const cells=a=>a.flatMap(e=>Array(width(e.n)).fill(e))
const collapse=a=>a.filter((e,i)=>a[i-1]!==e)
const pen=$('canvas').getContext('2d'),video=$('video'),volume=$('input')
let order=original(),tool=-1,historyStack=[],looping=false,run,ctx,gain,raf,key=0,decoded,displayed
const images=Array.from({length:6},()=>new Image())
function draw(e,f=0){
 const i=e.j*8+f,img=images[e.take]
 if(img.naturalWidth)pen.drawImage(img,(i%16)*252,Math.floor(i/16)*448,252,448,0,0,252,448)
}
const ready=Promise.all([1,0,2,3,4,5].map(async k=>{images[k].src='t'+k+'.webp';await images[k].decode();if(k===1&&!run)draw(order[5]||order[0])}))
const wav=fetch('bank.wav').then(r=>r.arrayBuffer())
const pad=(parent,fn)=>{const b=document.createElement('button');b.onclick=fn;id(parent).append(b);return b}
const fmt=i=>String(i).padStart(2,'0')
const tools=names.map((name,n)=>{
 const b=pad('sounds',()=>{select(n);play('preview',[variant(n)])})
 b.style.setProperty('--c',colors[n]);b.textContent=n===7?'ダディー ×4':name;return b
})
function select(n){
 tool=n;tools.forEach((b,i)=>{b.classList.toggle('chosen',i===n);b.setAttribute('aria-pressed',i===n)})
 id('cancel').disabled=n===-1
 id('hint').textContent=n<0?'音を選んでマスに置こう。番号は自動で選ばれるテイクです。':n===7?'開始マスを押すと4マス分を上書き。足りない分は自動で追加。':'好きなマスを押して「'+names[n]+'」を配置。続けて何度でも置けます。'
}
function save(){historyStack.push(order);if(historyStack.length>80)historyStack.shift()}
function render(a=order){
 displayed=cells(a)
 id('length').textContent=displayed.length+'マス'
 id('steps').innerHTML=''
 displayed.forEach((e,i)=>{
 const b=pad('steps',()=>edit(i)),tail=i&&displayed[i-1]===e
 b.className='pad'+(tail?' tail':'');b.style.setProperty('--c',colors[e.n])
 b.innerHTML='<small>'+fmt(i+1)+'</small>'+(tail?'ー':e.n===7?'ダディー':names[e.n])+'<em>#'+fmt(e.take+1)+'</em>'
 b.setAttribute('aria-label',(i+1)+'マス目 '+names[e.n]+' テイク'+(e.take+1))
 })
 id('undo').disabled=!historyStack.length;id('minus').disabled=displayed.length<=4
}
function removePartial(arr,l,r){
 for(const e of new Set(arr.slice(l,r)))if(e.n===7)arr.forEach((v,i)=>{if(v===e)arr[i]=variant(3)})
}
function edit(i){
 const current=displayed[i]
 if(tool<0){play('preview',[current],displayed.indexOf(current));return}
 stop();save();let a=cells(order),e=variant(tool,current.take),end=i+width(tool)
 removePartial(a,i,end)
 while(a.length<end)a.push(variant(3))
 a.fill(e,i,end);order=collapse(a);render();play('preview',[e],i)
}
function resize(n){
 stop();save();let a=cells(order)
 if(n<0){n=-Math.min(4,a.length-4);removePartial(a,a.length+n,a.length);a.splice(n)}
 else if(n===16)a.push(...cells(original(pick([0,1,2,3]))))
 else a.push(...[1,2,3,3].map(n=>variant(n)))
 order=collapse(a);render();id('steps').scrollTop=id('steps').scrollHeight
}
function mix(a){
 let list=a.map(e=>variant(e.n,e.take))
 for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 if(list.every((e,i)=>e.n===a[i].n))list.push(list.shift())
 return list
}
function syncVol(){
 id('movie').textContent=video.hidden?'▶ 元動画を全編再生（2:04）':'■ 元動画を閉じる'
 $('output').textContent=volume.value+'%';video.volume=volume.value/100
 if(gain)gain.gain.setTargetAtTime(volume.value/100,ctx.currentTime,.01)
}
volume.oninput=syncVol
function stop(){
 key++;cancelAnimationFrame(raf)
 if(run)run.queue.forEach(q=>q.src.stop())
 run=null;video.pause();video.hidden=true;syncVol()
 id('play').innerHTML=playIcon+'再生';id('status').innerHTML='<i></i>READY';id('status').className='label'
 id('infinite').textContent='∞ ランダム無限'
 $('.pad.active')?.classList.remove('active')
}
function schedule(a,time){
 const len=Math.round(.33*ctx.sampleRate),all=cells(a),buf=ctx.createBuffer(1,len*all.length,ctx.sampleRate)
 const map=[]
 let i=0
 for(const e of a){
 const off=(16*e.take+e.j)*len,w=width(e.n)
 buf.copyToChannel(decoded.getChannelData(0).subarray(off,off+w*len),0,i*len)
 for(let h=0;h<w;h++)map.push({e,h})
 i+=w
 }
 const src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=run.rate;src.connect(gain)
 const start=Math.max(ctx.currentTime,time);src.start(start)
 run.queue.push({src,start,end:start+buf.duration/run.rate,map,a})
}
function tick(){
 const r=run,now=ctx.currentTime
 let q=r.queue[0]
 if(r.mode!=='preview'&&(r.mode==='infinite'||looping)&&r.queue.length===1&&now>q.end-.2)
 schedule(r.mode==='infinite'?mix(q.a):q.a,q.end)
 if(now>=q.end){
 r.queue.shift();if(!r.queue.length){stop();return}
 q=r.queue[0];if(r.mode==='infinite'){order=q.a;render()}
 }
 const pos=Math.max(0,(now-q.start)*r.rate/.33),i=Math.min(q.map.length-1,Math.floor(pos))
 const {e,h}=q.map[i],idx=r.mode==='preview'?(r.slot<0?-1:r.slot+h):i
 if(r.last!==i||r.q!==q){
 r.last=i;r.q=q
 id('caption').textContent=names[e.n];id('caption').style.color=colors[e.n]
 id('count').textContent='#'+fmt(e.take+1)+(idx<0?'':' · '+fmt(idx+1)+' / '+fmt(displayed.length))
 $('.pad.active')?.classList.remove('active')
 const box=id('steps'),b=box.children[idx]
 if(b){b.classList.add('active');const y=b.getBoundingClientRect().top-box.getBoundingClientRect().top
 if(y<0||y+b.offsetHeight>box.clientHeight)box.scrollTop+=y-4}
 }
 id('progress').firstChild.style.width=Math.min(100,pos*100/q.map.length)+'%'
 draw(e,h*8+Math.min(7,Math.floor((pos-i)*8)))
 raf=requestAnimationFrame(tick)
}
async function play(mode,a=order,slot=-1){
 stop();const k=key
 if(mode==='random'||mode==='infinite'){save();order=mix(a);a=order;render()}
 if(mode!=='preview'){select(-1);id('play').innerHTML=icon('M5 5H19V19H5Z')+'停止'}
 id('status').textContent='読込中'
 try{
 if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();gain.connect(ctx.destination);syncVol()}
 await ctx.resume()
 decoded??=ctx.decodeAudioData((await wav).slice(0))
 const result=await decoded;decoded=result;await ready
 if(k!==key)return
 run={mode,rate:Number(id('speed').value),queue:[],slot}
 id('status').innerHTML='<i></i>'+({preview:'SAMPLE',infinite:'∞ RANDOM',random:'RANDOM',normal:'PLAY'})[mode]
 id('status').className='label live'
 if(mode==='infinite')id('infinite').textContent='■ 無限を停止'
 schedule(a,ctx.currentTime+.02);tick()
 }catch(err){if(k===key){stop();id('hint').textContent='再生できませんでした。ページを再読み込みしてください。'}console.error(err)}
}
id('play').onclick=()=>run&&run.mode!=='preview'||id('status').textContent==='読込中'?stop():play('normal')
id('random').onclick=()=>play('random')
id('infinite').onclick=()=>run?.mode==='infinite'?stop():play('infinite')
id('loop').onclick=()=>{looping=!looping;id('loop').classList.toggle('on',looping);id('loop').setAttribute('aria-pressed',looping);if(!looping&&run?.mode!=='infinite'&&run?.queue.length>1)run.queue.pop().src.stop()}
id('speed').onchange=()=>{video.playbackRate=Number(id('speed').value);if(run&&run.mode!=='preview')play(run.mode==='infinite'?'infinite':'normal')}
id('movie').onclick=()=>{if(!video.hidden){stop();return}stop();video.hidden=false;video.currentTime=0;video.playbackRate=+id('speed').value;syncVol();video.play().catch(()=>{})}
video.onended=stop
id('cancel').onclick=()=>{stop();select(-1)}
id('plus').onclick=()=>resize(4);id('minus').onclick=()=>resize(-4);id('extend').onclick=()=>resize(16)
function resetScreen(){select(-1);render();id('steps').scrollTop=0;draw(order[0]);id('caption').textContent=names[order[0].n];id('caption').style.color=colors[order[0].n];id('count').textContent=displayed.length+' BEATS';id('progress').innerHTML='<i></i>'}
id('reset').onclick=()=>{stop();save();order=original();resetScreen()}
id('undo').onclick=()=>{if(historyStack.length){stop();order=historyStack.pop();resetScreen()}}
document.onkeydown=e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();id('play').click()}if(e.key==='Escape'){stop();select(-1)}}
stop();resetScreen();id('caption').textContent='西山';id('caption').style.color=colors[1]

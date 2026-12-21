// Telefon kamerası testi: yanda kamera, yanda telsizci karakteri. Takip zinciri oyundakiyle AYNI kod:
// bodycam.js (MediaPipe, süzgeç) → body.js (Body.solve) → world.js'teki drive() (karakter kemikleri).
// drive/makeActor/makeHands world.js'in içinden olduğu gibi okunur (kopya yok); world.js değişirse test de değişir.
// Bu sayfa oyun paketine girmez (pack.py'de yok); ağ sunucusu sunar: https://<ip>:8443/kamera-test.html
// 0.41: büyük "Kamerayı başlat" düğmesi (iOS dokunuş şartı), model ilerleme çubuğu, adım adım tanı paneli + "Tanıyı kopyala".
// Adres seçenekleri: ?kamera=arka  ?poz=tam  ?islemci=cpu|gpu (varsayılan: önce GPU, sorun olursa kendiliğinden CPU)
// bodycam.js'in beklediği oyun değişkenleri (tek kişilik test: telsizci, uçuşta).
var menu=false,r=1,net=false,raw=null,cache='',s={stage:'fly',time:0}
function msg(t){const e=document.getElementById('durum');if(e)e.textContent=t}
function update(){if(typeof kt!=='undefined'&&kt)kt.paint()}
var kt=(()=>{
const T=THREE,$=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
cam.testPage=true;cam.host=$('stage');cam.facing=params.get('kamera')==='arka'?'environment':'user';cam.model=params.get('poz')==='tam'?'full':'lite'
cam.delegate={cpu:'CPU',gpu:'GPU'}[params.get('islemci')]||'auto'
let showDots=true,actor=null,hands=null,drive=null,ready=false,started=false,closeUp=false
const lat=[],cost={pose:[],hand:[],face:[],solve:[]},push=(a,x,n=30)=>{a.push(x);if(a.length>n)a.shift()},avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0
let pending=null,lastRes=null,capKind='',vfc=0,vfcAt=performance.now(),vfps=0,lastDraw=0
const diag={drawFps:0,draws:0,drawAt:performance.now(),glLost:false,glErr:'',driveErr:'',charErr:'',bodyRate:0,lastBody:null,lastBodyAt:0,startAt:0}
window.ktDiag=diag
// --- Karakter: world.js'teki telsizci stüdyosu ile aynı çizim. WebGL yoksa sayfa yine çalışır, panel kırmızı yazar. ---
const canvas=$('charCanvas')
let renderer=null
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
}catch(e){diag.glErr='3B çizim (WebGL) açılamadı: '+(e?.message||e)}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();diag.glLost=true})
canvas.addEventListener('webglcontextrestored',()=>{diag.glLost=false})
const scene=new T.Scene(),view=new T.PerspectiveCamera(34,1,.05,20)
scene.background=new T.Color(0x18313b)
scene.add(new T.HemisphereLight(0xfff3e0,0x2d3d58,2.3))
{const d=new T.DirectionalLight(0xffe6c4,2.1);d.position.set(-1.4,2.6,-3);scene.add(d)}
const group=(p,x=0,y=0,z=0)=>{const m=new T.Group();p.add(m);m.position.set(x,y,z);return m}
async function loadDrive(){
 const r=await fetch('world.js',{cache:'no-store'});if(!r.ok)throw Error('world.js inmedi (HTTP '+r.status+')')
 const src=await r.text()
 const fn=name=>{const i=src.indexOf('function '+name+'(');if(i<0)throw Error('world.js: '+name+' yok');let d=0,j=src.indexOf('{',i);for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)break}return src.slice(i,j+1)}
 const line=name=>{const i=src.indexOf('const '+name+'=');if(i<0)throw Error('world.js: '+name+' yok');return src.slice(i,src.indexOf('\n',i))}
 const code=[line('fingerBar'),fn('makeHands'),fn('makeActor'),line('CHAIN'),line('_bq'),line('fingerPts'),fn('drive')].join('\n')
 const {skeleton,library,material:makeMat}=Look.build(T)
 return new Function('T','V','group','skeleton','library','makeMat','Look','Body',code+'\nreturn {makeActor,makeHands,drive}')(T,T.Vector3,group,skeleton,library,makeMat,Look,Body)
}
function size(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(w&&h&&renderer){
  if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
  view.aspect=w/h
  const y=closeUp?1.33:1.12,extent=closeUp?Math.max(.54,.59/view.aspect):Math.max(1.16,1.41/view.aspect)
  view.fov=2*Math.atan(extent/2.8)*180/Math.PI
  view.position.set(0,y,-2.8);view.lookAt(0,y,0);view.updateProjectionMatrix()
 }
 // Kamera görüntüsü: kendi en-boy oranıyla bölmeye sığar.
 const v=cam.video,st=$('stage'),cp=$('camPane'),cs=getComputedStyle(cp),pw=cp.clientWidth,ph=cp.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)
 const ar=v?.videoWidth?v.videoWidth/v.videoHeight:4/3,sw=Math.max(1,Math.min(pw,ph*ar))
 st.style.width=sw+'px';st.style.height=sw/ar+'px'
}
// --- İskelet noktaları (kamera görüntüsünün üstünde) ---
const dotsCanvas=$('iskelet'),g=dotsCanvas.getContext('2d')
const POSE=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[7,0],[0,8]]
const HAND=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]]
const FACE=[33,133,263,362,1,10,152,13,14,61,291]
function drawDots(res){
 const v=cam.video;if(!v)return
 if(dotsCanvas.width!==v.videoWidth||dotsCanvas.height!==v.videoHeight){dotsCanvas.width=v.videoWidth;dotsCanvas.height=v.videoHeight}
 const W=dotsCanvas.width,H=dotsCanvas.height;g.clearRect(0,0,W,H);if(!showDots||!res)return
 const line=(pts,pairs,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const [a,b] of pairs){if(!pts[a]||!pts[b])continue;g.moveTo(pts[a].x*W,pts[a].y*H);g.lineTo(pts[b].x*W,pts[b].y*H)}g.stroke()}
 const dot=(p,c,rad)=>{g.fillStyle=c;g.beginPath();g.arc(p.x*W,p.y*H,rad,0,7);g.fill()}
 if(res.pose){const I=res.pose.image;line(I,POSE,'#7fe0ff',3);for(const i of [0,7,8,11,12,13,14,15,16])if((I[i].visibility??1)>.45)dot(I[i],'#7fe0ff',4)}
 res.hands.forEach((h,k)=>{line(h.image,HAND,k?'#ffb14a':'#9cff6a',2.5);h.image.forEach(p=>dot(p,'#fff',2.5))})
 if(res.face)for(const i of FACE)dot(res.face.lm[i],'#ff7ad0',2.5)
}
// bodycam her işlenen karede çağırır: aynı karenin karaktere çizildiği an ölçülür.
window.camProbe=(res,raw,body,now,meta)=>{
 lastRes=res
 const valid=t=>Number.isFinite(t)&&t>0&&t<=now
 const cap=meta?.captureTime,pres=meta?.presentationTime
 const kind=valid(cap)?'çekim':valid(pres)?'kare gelişi':'işlem başı'
 if(kind!==capKind){lat.length=0;capKind=kind}
 pending=res.observed===false?null:valid(cap)?cap:valid(pres)?pres:now
 if(!res.observed)drawDots(res)
 for(const k in cost)push(cost[k],cam.t?.[k]||0)
}
function frame(){
 requestAnimationFrame(frame)
 size()
 if(!ready||!renderer)return
 const b=bodyView()
 if(b){try{actor.root.scale.x=cam.on&&cam.facing!=='user'?1:-1;drive(actor,hands,b.v);diag.driveErr=''}catch(e){diag.driveErr='Karakter kemikleri sürülemedi: '+(e?.message||e)}}
 renderer.render(scene,view)
 diag.draws++;const n=performance.now();if(n-diag.drawAt>=1000){diag.drawFps=diag.draws*1000/(n-diag.drawAt);diag.draws=0;diag.drawAt=n}
 if(pending!=null){
  if(cam.on&&b&&!diag.driveErr&&!diag.glLost){push(lat,n-pending);lastDraw=n;drawDots(lastRes)}
  pending=null
 }
}
// --- Tanı paneli ---
const SIMD=(()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch{return false}})()
const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])
const side=(v,k)=>{
 if(!v[Body.SEEN+k]&&!v[Body.SEEN+2+k])return 'görünmüyor'
 const f=v[Body.SEEN+2+k]?Body.fingers(v,k).n+' parmak':'parmak görünmüyor'
 return f+', '+Body.where(v,k)
}
const DN={face:'Yüz',pose:'Poz',hand:'El'}
let lastText=''
let resultAt=0,lastProfile=null
function scanStatus(){
 const scan=cam.scan,p=cam.profile,box=$('tarama'),pane=$('charPane')
 if(lastProfile!==p){lastProfile=p;resultAt=performance.now()}
 const show=cam.on&&!cam.loading&&!cam.error&&(scan||p&&performance.now()-resultAt<6500)
 $('tara').disabled=!cam.on||cam.loading
 box.hidden=!show;pane.classList.toggle('scan',!!show)
 if(!show)return
 $('adim').textContent=scan?'TARAMA  '+(scan.step+1)+' / 3':cam.scanResult.toLocaleUpperCase('tr')
 const cm=x=>Math.round(x*100),mean=a=>(a[0]+a[1])/2
 $('yonerge').textContent=scan?Body.scanSteps[scan.step]:'Omuz ~'+cm(p.width)+' cm · Kol ~'+cm(mean(p.upper)+mean(p.lower))+' cm · El ~'+cm(mean(p.hand))+' cm'
 $('sure').hidden=!scan;$('sure').style.display=scan?'block':'none'
 if(scan)$('sure').value=(scan.step+scan.progress)/3
 $('uyari').textContent=scan?scan.warning:'Kamera eğimi ~'+Math.round(p.camera.pitch)+'° · Uzaklık ~'+p.camera.distance.toFixed(1).replace('.',',')+' m'
 pane.style.setProperty('--scan-height',box.offsetTop+box.offsetHeight+'px')
}
function report(){
 scanStatus()
 const v=myBody,tr=cam.video?.srcObject?.getVideoTracks?.()[0],st=tr?.getSettings?.()||{},now=performance.now()
 const a=Body.headAngles(v),deg=x=>(x>=0?'+':'')+Math.round(x)+'°'
 const det=avg(cost.pose)+avg(cost.hand)+avg(cost.face),l=cam.on&&lat.length&&now-lastDraw<1500?avg(lat):null
 const filt=l!==null&&Number.isFinite(bodySmooth.lag)?bodySmooth.lag:null
 // Body çıktısı değişiyor mu: son ölçümden bu yana vektördeki toplam değişim (saniyede).
 if(diag.lastBody){let d=0;for(let i=0;i<Body.N;i++)if(i<Body.SEEN||i>=Body.BASE)d+=Math.abs(v[i]-diag.lastBody[i]);diag.bodyRate=d/Math.max(.05,(now-diag.lastBodyAt)/1000)}
 diag.lastBody=Float32Array.from(v);diag.lastBodyAt=now
 const ok=t=>'<span class="yesil">'+t+'</span>',bad=t=>'<span class="kirmizi">'+esc(t)+'</span>',warn=t=>'<span class="sari">'+esc(t)+'</span>'
 const rows=[],plain=[]
 const add=(h,p)=>{rows.push(h);plain.push(p??h.replace(/<[^>]+>/g,''))}
 // 1) Kamera
 if(cam.error)add(bad('✖ '+cam.error))
 else if(!started)add('1 Kamera: başlatılmadı (düğmeye dokun)')
 else if(cam.on)add(ok('✔ 1 Kamera açık')+' '+(st.width||cam.video?.videoWidth||'?')+'×'+(st.height||cam.video?.videoHeight||'?')+' @'+Math.round(st.frameRate||0)+' fps • gelen '+(cam.video&&!cam.video.requestVideoFrameCallback?'? (rVFC yok, yedek döngü)':vfps.toFixed(0)+'/sn')+' • işlenen '+cam.fps.toFixed(0)+'/sn • '+(cam.facing==='user'?'ön':'arka'))
 else add(cam.loading?'1 Kamera: izin bekleniyor…':warn('1 Kamera kapalı'))
 if(cam.notice&&(!cam.error||!cam.notice.endsWith(cam.error)))add(warn('! '+cam.notice))
 // 2) Kütüphane + modeller
 if(started&&cam.gl)add('Grafik: '+cam.gl.webgl+' • '+esc(cam.gl.renderer.slice(0,70))+(cam.gl.soft?' '+warn('(yazılım)'):''))
 if(started&&['face','pose','hand'].every(k=>cam.det[k].state==='hata')){
  const e=['face','pose','hand'].map(k=>cam.det[k].err).join(' ')
  add(bad('✖ Hiçbir algılayıcı çalışmıyor: '+(/activeTexture|webgl|gl_context|kGpuService/i.test(e)?'MediaPipe bu tarayıcıda WebGL açamıyor (Chrome\'u güncelle; Ayarlar → Sistem → donanım hızlandırma açık olsun).':/indirilemedi|fetch|network/i.test(e)?'modeller inmedi (internet bağlantısı?).':e)))
 }
 if(started)add((cam.lib==='hazır'?ok('✔ 2 MediaPipe'):cam.lib==='hata'?bad('✖ 2 MediaPipe'):'2 MediaPipe: '+cam.lib)+' • WASM SIMD '+(SIMD?'var':'yok')+' • '+(cam.worker?'Web Worker':'ana iş parçacığı')+' • '+(cam.delegate==='auto'?'oto (GPU→CPU)':cam.delegate)+(cam.step?' • '+esc(cam.step):''))
 for(const k of ['face','pose','hand']){
  const d=cam.det[k];if(!started)break
  const stt=d.state==='çalışıyor'?ok('✔ '+DN[k]):d.state==='hata'?bad('✖ '+DN[k]):d.state==='yükleniyor'||d.state==='yeniden kuruluyor'?warn('… '+DN[k]):DN[k]
  let s=stt+' '+d.state+(d.delegate?' ['+d.delegate+']':'')
  if(d.state==='yükleniyor'&&!d.buf)s+=' indirme %'+Math.round(d.load*100)
  if(d.state==='çalışıyor'||d.run)s+=' • son 1 sn: '+d.runHz.toFixed(0)+' kare, '+(d.hz>0?ok(d.hz.toFixed(0)+' sonuç'):'0 sonuç')+' • '+(cam.t[k]?cam.t[k].toFixed(1)+' ms':'bu kare atlandı')
  if(d.errs)s+=' • '+bad('hata ×'+d.errs+': '+d.err)
  else if(d.state==='hata'&&d.err)s+=' • '+bad(d.err)
  if(d.fell)s+=' • '+warn(d.fell)
  add(s)
 }
 if(cam.fellAll)add(warn('! '+cam.fellAll))
 // 3) Çözüm ve karakter
 if(cam.solveErr)add(bad('✖ Çözüm hatası: '+cam.solveErr))
 if(diag.glErr)add(bad('✖ '+diag.glErr))
 if(diag.glLost)add(bad('✖ 3B çizim bağlamı kaybedildi (telefonun grafik belleği doldu). Sayfayı yenile.'))
 if(diag.charErr)add(bad('✖ '+diag.charErr))
 if(diag.driveErr)add(bad('✖ '+diag.driveErr))
 const moving=diag.bodyRate>.02
 add('<b>Karakter</b> çizim '+diag.drawFps.toFixed(0)+' fps • vücut çıktısı '+(cam.on?(moving?ok('değişiyor ('+diag.bodyRate.toFixed(2)+'/sn)'):lastRes?.observed?ok('sabit'):warn('algılama bekleniyor')):'—')+' • çözülen kare '+cam.solveOk)
 if(cam.on&&l!==null){
  add('<b>Algılama</b> '+det.toFixed(1)+' ms (poz '+avg(cost.pose).toFixed(1)+', el '+avg(cost.hand).toFixed(1)+', yüz '+avg(cost.face).toFixed(1)+', çözüm '+avg(cost.solve).toFixed(1)+')')
  add('<b>Gecikme</b> '+capKind+' → çizim '+Math.round(l)+' ms • kol süzgeci '+(filt===null?'—':'≈ '+Math.round(filt)+' ms')+' • ekran süresi hariç')
 }
 add('<b>Sol el</b> '+side(v,0)+' • <b>Sağ el</b> '+side(v,1))
 add('<b>Baş</b> '+(v[Body.SEEN+4]?'yüz ':'omuz ')+'dönüş '+deg(a.yaw)+' • eğim '+deg(a.pitch)+' • yatma '+deg(a.roll)+' • göz '+Math.round(v[Body.BLINK]*100)+'/'+Math.round(v[Body.BLINK+1]*100)+'% kapalı • ağız '+Math.round(v[Body.JAW]*100)+'%')
 const pct=i=>Math.round(100*v[i]),pair=i=>pct(i)+'/'+pct(i+1)
 add('<b>Yüz</b> gülüş sol/sağ '+pair(Body.SMILE)+' • büzme '+pct(Body.ROUND)+' • yana '+pct(Body.SHIFT)+' • bakış x/y '+pair(Body.LOOK))
 add('<b>Omuz</b> sol/sağ • yukarı '+pair(Body.LIFT)+' • arkaya '+pair(Body.DEPTH))
 $('tani').innerHTML=rows.join('\n')
 const problem=cam.error||cam.solveErr||diag.glErr||diag.charErr||diag.driveErr||Object.values(cam.det).some(d=>d.state==='hata')
 $('durum').textContent=problem?($('tani').classList.contains('kapali')?'Takip hatası • Ayrıntılar için Tanı’yı aç':'Takip hatası'):
  !cam.on?(cam.loading?'Kamera izni bekleniyor…':'Kamera kapalı'):cam.loading?'Kamera açık • Modeller hazırlanıyor':
  lastRes?.observed===false&&cam.solveOk?'Takip kesildi • Dinlenme duruşuna dönülüyor':
  !v.subarray(Body.SEEN,Body.BASE).some(Boolean)?'Başın, kolların ve ellerin görünsün':l===null?'Kare bekleniyor…':
  (cam.facing==='user'?'Ayna':'Arka kamera')+(cam.fps?'  •  '+cam.fps.toFixed(0)+' kare/sn':'')+'  •  '+capKind+' → çizim '+Math.round(l)+' ms'
 $('durum').classList.toggle('kirmizi',!!problem)
 lastText=plain.join('\n')+(cam.libErr?'\n'+cam.libErr:'')
 // İlerleme çubuğu
 const pb=$('ilerleme'),showBar=started&&cam.loading&&cam.progress<1&&!cam.error
 pb.style.display=showBar?'':'none';$('ilerlemeDolu').style.width=Math.round(cam.progress*100)+'%';$('ilerlemeYazi').textContent=(cam.step||'Yükleniyor…')+' %'+Math.round(cam.progress*100)
 window.ktOlcum={on:cam.on,gpu:cam.gpu,model:cam.model,fps:cam.fps,vfps,det,pose:avg(cost.pose),hand:avg(cost.hand),face:avg(cost.face),solve:avg(cost.solve),lat:l,filt,total:l===null?null:l+(filt||0),capKind,head:a,left:side(v,0),right:side(v,1),seen:[...v.subarray(Body.SEEN,Body.BASE)],drawFps:diag.drawFps,bodyRate:diag.bodyRate}
}
function copyText(){
 const t='MAYDAY kamera tanısı '+new Date().toISOString()+'\n'+navigator.userAgent+'\nekran '+innerWidth+'×'+innerHeight+' dpr '+devicePixelRatio+'\n'+lastText
 const done=()=>{$('bKopya').textContent='Kopyalandı ✔';setTimeout(()=>$('bKopya').textContent='Tanıyı kopyala',1800)}
 const old=()=>{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.focus();ta.select();try{document.execCommand('copy');done()}catch{};ta.remove()}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(done,old);else old()
 return t
}
// Kameranın kendi kare hızı (işlenmeyen kareler dahil).
function countFrames(ep){const v=cam.video;if(ep!==cam.epoch||!cam.on||!v?.requestVideoFrameCallback)return
 v.requestVideoFrameCallback(()=>{if(ep!==cam.epoch)return;vfc++;const n=performance.now();if(n-vfcAt>1000){vfps=vfc*1000/(n-vfcAt);vfc=0;vfcAt=n}countFrames(ep)})}
function paint(){
 $('bAc').textContent=cam.on||cam.loading?'Durdur':'Kamerayı aç';$('bAc').classList.toggle('off',cam.on)
 $('bYon').textContent=cam.facing==='user'?'Ön kamera':'Arka kamera'
 $('bModel').textContent='Poz: '+(cam.model==='full'?'tam':'hafif')
 $('bIslem').textContent='İşlemci: '+(cam.delegate==='auto'?'oto':cam.delegate)
 $('bNokta').textContent='Noktalar: '+(showDots?'açık':'kapalı')
 $('stage').classList.toggle('mirror',cam.facing==='user')
 $('basla').style.display=started?'none':''
 if(!showDots||!cam.on)g.clearRect(0,0,dotsCanvas.width,dotsCanvas.height)
}
async function restart(){
 if(cam.on||cam.loading)stopCam()
 started=true;diag.startAt=vfcAt=performance.now();vfps=vfc=lastDraw=0
 lat.length=0;pending=lastRes=null;for(const a of Object.values(cost))a.length=0
 paint();await toggleCam();paint()
}
async function start(){
 try{
  ({drive}=await loadDrive().then(x=>{const {makeActor,makeHands}=x;let style=Look.CREW[1]
   try{if(localStorage.maydayLook)style=Look.mine}catch{}
   actor=makeActor(scene,style);hands=makeHands(actor.root,actor.materials['Ten • Kayısı']);return x}))
  ready=true
 }catch(e){diag.charErr='Karakter yüklenemedi: '+(e?.message||e);console.warn(e)}
 msg('Kamerayı başlat düğmesine dokun.');paint()
}
let counted=-1
cam.onStatus=()=>{if(cam.on&&counted!==cam.epoch){counted=cam.epoch;countFrames(counted)}}
setInterval(report,250);requestAnimationFrame(frame);addEventListener('load',start)
return {paint,copy:copyText,rescan:()=>{camRescan();scanStatus()},
 // Başlat düğmesi: dokunuşun içinde kamerayı ister (iOS / Android).
 go:()=>restart(),
 toggle:async()=>{if(cam.on||cam.loading){stopCam();paint()}else await restart()},
 flip:async()=>{cam.facing=cam.facing==='user'?'environment':'user';paint();if(cam.on||cam.loading)await restart()},
 model:async()=>{cam.model=cam.model==='full'?'lite':'full';paint();if(cam.on||cam.loading)await restart()},
 // İşlemci: oto → CPU → GPU → oto. Algılayıcılar yeni tercihle yeniden kurulur.
 delegate:async()=>{cam.delegate={auto:'CPU',CPU:'GPU',GPU:'auto'}[cam.delegate];cam.gpuBroken=false;cam.fellAll='';cam.fellBack=false
  for(const k of ['face','pose','hand']){try{cam[k]?.close?.()}catch{};cam[k]=null;const b=cam.det[k].buf,p=cam.det[k].bufPath;cam.det[k]=camNewDet();cam.det[k].buf=b;cam.det[k].bufPath=p}
  paint();if(cam.on||cam.loading)await restart()},
 dots:()=>{showDots=!showDots;paint()},
 zoom:()=>{closeUp=!closeUp;$('kadraj').textContent=closeUp?'Tüm vücut':'Yüze yaklaş'},
 panel:()=>{const e=$('tani');e.classList.toggle('kapali');$('bPanel').textContent=e.classList.contains('kapali')?'Tanı: aç':'Tanı: kapat'},
 debug:{get actor(){return actor},get hands(){return hands}},
 help:()=>{const e=$('nasil');e.style.display=e.style.display==='none'?'':'none'}}
})()

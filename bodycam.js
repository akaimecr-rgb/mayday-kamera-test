// Telsizcinin kamerası: baş, gözler, kollar, eller ve parmaklar MediaPipe ile okunur (yalnız telsizcinin cihazında).
// Kamera yoksa tuş ve fareyle hazır işaretler (desk.js). Görüntü gönderilmez; ağa 216 karakterlik vücut duruşu gider.
// facing: 'user' ön / 'environment' arka kamera; host: görüntünün konacağı yer; model: poz modeli 'lite' veya 'full'.
// t: son karede model başına süre (ms); meta: kameranın kare bilgisi (çekim anı) — kamera-test.html ölçer.
// 0.41 (telefonda karakter kıpırdamıyordu): üç algılayıcı ayrı ayrı denenir; biri hata atarsa diğerleri çalışır.
//  GPU ile kurulan algılayıcı çalışırken hata atarsa ya da diğerleri kişiyi görürken hep boş dönerse CPU ile yeniden kurulur.
//  Önce kamera açılır (dokunuşun hemen ardından; iOS play() şartı), sonra modeller sırayla ve ilerlemeyle iner.
//  cam.det: algılayıcı başına durum (state, delegate, err, hz…), cam.step/progress/error: test sayfasının tanı paneli okur.
//  delegate: 'auto' (önce GPU, sorun olursa CPU) | 'GPU' | 'CPU'.
const cam={on:false,loading:false,video:null,pose:null,hand:null,face:null,n:0,busy:false,lastRun:0,faceRes:null,cost:[],fps:0,frames:0,fpsAt:0,gpu:true,
 facing:'user',host:null,model:'lite',poseModel:'',t:{pose:0,hand:0,face:0,solve:0},meta:null,seenAt:[0,0,0,0],
 delegate:'auto',gpuBroken:false,det:null,step:'',progress:0,error:'',notice:'',solveErr:'',solveOk:0,ref:null,epoch:0,onStatus:null,stream:null,
 lib:'bekliyor',fellAll:'',processed:0}
// MediaPipe kendi bilgi satırlarını ("INFO: Created TensorFlow Lite …", "W1220 …") console.error'a yazar; hata değildir.
if(typeof console!=='undefined'&&!console.__mp){const e=console.error.bind(console);console.error=(...a)=>typeof a[0]==='string'&&/^(INFO|I\d{4}|W\d{4})[: ]/.test(a[0])?console.info(...a):e(...a);console.__mp=1}
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const MODEL='https://storage.googleapis.com/mediapipe-models/'
// Sıra: yüz önce (en küçük, baş hemen oynar), sonra poz, sonra el. mb: ilerleme çubuğunun ağırlığı.
const CAM_DET={
 face:{kind:'FaceLandmarker',name:'yüz',mb:()=>3.7,path:()=>'face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  opt:()=>({numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true})},
 pose:{kind:'PoseLandmarker',name:'poz',mb:()=>cam.model==='full'?9.4:5.8,path:()=>'pose_landmarker/pose_landmarker_'+cam.model+'/float16/1/pose_landmarker_'+cam.model+'.task',
  opt:()=>({numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5})},
 hand:{kind:'HandLandmarker',name:'el',mb:()=>7.8,path:()=>'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  opt:()=>({numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5})}
}
const camNewDet=()=>({state:'bekliyor',delegate:'',err:'',errs:0,errRun:0,load:0,run:0,hits:0,hz:0,runHz:0,cnt:0,hitCnt:0,hzAt:0,
 since:0,hitsSince:0,otherSince:0,verified:false,fell:'',buf:null,bufPath:'',rebuilding:false,cpuRetried:false,lastHitAt:0})
cam.det={face:camNewDet(),pose:camNewDet(),hand:camNewDet()}
let myBody=Body.neutral(),bodySide=1,bodyAt=0,bodySent='',remoteBody=null,remoteAt=0,shownBody=Body.neutral(),shownAt=0
const bodySmooth=Body.filter()
const camErrText=e=>(e?.message||e?.name||String(e)||'bilinmeyen hata').replace(/\s+/g,' ').slice(0,220)
function camStatus(light){
 // İlerleme: kütüphane 1 birim, her model kendi MB'ı kadar (indirme) + 0,6 (kurulum).
 let done=cam.lib==='hazır'?1:0,all=1
 for(const k in CAM_DET){const d=cam.det[k],w=CAM_DET[k].mb();all+=w+.6;done+=w*(d.buf?1:d.load)+(['hazır','çalışıyor'].includes(d.state)||d.state==='hata'?.6:0)}
 cam.progress=Math.min(1,done/all)
 cam.gpu=Object.values(cam.det).some(d=>d.delegate==='GPU')
 try{cam.onStatus?.()}catch{}
 if(!light&&typeof update==='function'&&typeof menu!=='undefined'&&!menu){cache='';update()}
}
// Model dosyası ilerlemeyle indirilir (önbellekteyse anında); yeniden kurulumda tekrar inmez.
async function camFetch(url,onp){
 const r=await fetch(url);if(!r.ok)throw Error('Model indirilemedi (HTTP '+r.status+')')
 const total=+r.headers.get('content-length')||0
 if(!r.body?.getReader||!total){const b=new Uint8Array(await r.arrayBuffer());onp(1);return b}
 const rd=r.body.getReader(),parts=[];let got=0
 for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp(Math.min(.99,got/total))}
 const b=new Uint8Array(got);let o=0;for(const p of parts){b.set(p,o);o+=p.length};onp(1);return b
}
// Tarayıcının WebGL'i hangi grafik işlemcide? Yazılımla (SwiftShader/llvmpipe) çalışıyorsa MediaPipe'ın "GPU"su CPU'dan
// kat kat yavaş (ölçüm: algılama 361 ms/kare, CPU ile ~50 ms) — o zaman doğrudan CPU.
function camGpuInfo(){
 if(cam.gl)return cam.gl
 let info={webgl:'yok',renderer:'?',soft:false}
 try{
  const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl')
  if(gl){
   info.webgl=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext?'WebGL2':'WebGL1'
   const x=gl.getExtension('WEBGL_debug_renderer_info');info.renderer=String(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))
   info.soft=/swiftshader|llvmpipe|software|basic render/i.test(info.renderer)
   gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
 }catch{}
 return cam.gl=info
}
function camWant(forceCPU){
 if(forceCPU||cam.delegate==='CPU')return ['CPU']
 if(cam.delegate==='GPU')return ['GPU']
 return cam.gpuBroken?['CPU']:['GPU','CPU']
}
// Tek algılayıcıyı kurar. Hata verirse yalnız o algılayıcı "hata" olur; diğerleri etkilenmez.
async function camBuild(k,forceCPU=false){
 const d=cam.det[k],c=CAM_DET[k]
 d.state=d.rebuilding?'yeniden kuruluyor':'yükleniyor';if(!d.rebuilding)d.err='';camStatus()
 try{
  if(!d.buf||d.bufPath!==c.path()){d.buf=null;d.load=0;cam.step=c.name+' modeli iniyor…';camStatus();d.buf=await camFetch(MODEL+c.path(),p=>{d.load=p;camStatus(true)});d.bufPath=c.path()}
  cam.step=c.name+' modeli kuruluyor…';camStatus()
  let inst=null,last=null
  for(const dg of camWant(forceCPU)){
   try{inst=await cam.vision[c.kind].createFromOptions(cam.files,{baseOptions:{modelAssetBuffer:d.buf,delegate:dg},runningMode:'VIDEO',...c.opt()});d.delegate=dg;break}
   catch(e){last=e;if(dg==='GPU'){cam.gpuBroken=true;d.fell='GPU kurulamadı → CPU ('+camErrText(e)+')'}}
  }
  if(!inst)throw last||Error('kurulamadı')
  const old=cam[k];cam[k]=inst;if(old&&old!==inst)try{old.close?.()}catch{}
  if(k==='pose')cam.poseModel=cam.model
  Object.assign(d,{state:'hazır',msSum:0,msN:0,errRun:0,since:0,hitsSince:0,otherSince:0,missRun:0,otherMiss:0,verified:false})
 }catch(e){d.state='hata';d.err='Kurulamadı: '+camErrText(e)}
 camStatus()
}
function camRebuild(k,why,cpu=true){
 const d=cam.det[k];if(d.rebuilding)return
 d.rebuilding=true;d.fell=why;cam.notice=CAM_DET[k].name+': '+why
 camBuild(k,cpu).finally(()=>{d.rebuilding=false;if(!cam.loading)cam.step='Hazır';camStatus()})
}
async function camModels(ep){
 const gi=camGpuInfo()
 if(gi.soft&&cam.delegate==='auto'&&!cam.gpuBroken){cam.gpuBroken=true;cam.notice='Grafik işlemci yazılımla çalışıyor ('+gi.renderer.slice(0,60)+') → algılama CPU ile'}
 if(!cam.vision){
  cam.lib='yükleniyor';cam.step='MediaPipe kütüphanesi iniyor…';camStatus()
  try{cam.vision=await import(MP+'/vision_bundle.mjs');cam.files=await cam.vision.FilesetResolver.forVisionTasks(MP+'/wasm');cam.lib='hazır'}
  catch(e){cam.lib='hata';cam.error='MediaPipe kütüphanesi yüklenemedi (internet?): '+camErrText(e);camStatus();return}
 }
 if(cam.pose&&cam.poseModel!==cam.model){try{cam.pose.close?.()}catch{};cam.pose=null;const b=cam.det.pose;cam.det.pose=camNewDet();cam.det.pose.fell=b.fell}
 for(const k of ['face','pose','hand']){
  if(ep!==cam.epoch)return
  if(cam[k]&&cam.det[k].state!=='hata')continue
  await camBuild(k)
 }
 const bad=['face','pose','hand'].filter(k=>cam.det[k].state==='hata')
 if(bad.length===3)cam.error='Hiçbir algılayıcı kurulamadı: '+cam.det.face.err
 cam.step=bad.length?'Hazır (çalışmayan: '+bad.map(k=>CAM_DET[k].name).join(', ')+')':'Hazır'
 camStatus()
}
async function toggleCam(){
 if(cam.on||cam.loading){stopCam();return}
 if(!navigator.mediaDevices?.getUserMedia){
  cam.error=window.isSecureContext===false?'Kamera için sayfa https ile açılmalı.':'Bu tarayıcı kamerayı açamıyor.';camStatus()
  return msg(cam.error+' Tuş ve fareyle işaret yap.')
 }
 const ep=++cam.epoch
 cam.loading=true;cam.error='';cam.notice='';cam.step='Kamera izni bekleniyor…';camStatus()
 msg('Kamera açılıyor… (ilk açılış birkaç saniye sürer)');cache='';update()
 // 1) Kamera — dokunuşun hemen ardından (iOS: play() kullanıcı dokunuşuna bağlı). 640×480 yeterli: modeller girdiyi 256 px'e küçültür.
 let stream
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:cam.facing},width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false})}
 catch(e){
  const n=e?.name
  cam.error=n==='NotAllowedError'||n==='SecurityError'?'Kamera izni verilmedi. Adres çubuğundaki kilit → İzinler → Kamera: İzin ver, sonra sayfayı yenile.'
   :n==='NotFoundError'||n==='OverconstrainedError'?'Kamera bulunamadı.'
   :n==='NotReadableError'||n==='AbortError'?'Kamera başka bir uygulamada açık (ya da telefon kamerayı vermedi). Diğer uygulamaları kapatıp tekrar dene.'
   :'Kamera açılamadı: '+camErrText(e)
  if(ep===cam.epoch){cam.loading=false;stopCam()}
  camStatus();msg(n==='NotAllowedError'?'Kamera izni verilmedi. Tuş ve fareyle işaret yap.':'Kamera açılamadı. Tuş ve fareyle işaret yap.');cache='';update();return
 }
 if(ep!==cam.epoch){stream.getTracks().forEach(t=>t.stop());return}
 const v=cam.video||document.createElement('video')
 v.id='camview';v.muted=true;v.playsInline=true;v.autoplay=true;for(const a of ['muted','playsinline','autoplay'])v.setAttribute(a,'')
 cam.video=v;cam.stream=stream;v.srcObject=stream;(cam.host||document.body).appendChild(v)
 stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(cam.stream===stream){cam.notice='Kamera kapandı (telefon kamerayı geri aldı). Sayfaya dönünce yeniden açılır.';camStatus()}})
 try{await v.play()}
 catch(e){
  // iOS düşük güç kipi / dokunuşsuz açılış: bir sonraki dokunuşta oynat.
  cam.notice='Görüntü oynatılamadı ('+(e?.name||'?')+'): ekrana bir kez dokun.';camStatus()
  const go=()=>{v.play().then(()=>{cam.notice='';camStatus()}).catch(()=>{})};addEventListener('pointerdown',go,{once:true})
 }
 cam.on=true;cam.cost=[];cam.seenAt=[0,0,0,0];cam.lastRun=0;camStatus()
 msg('Kamera açık. Başın, kolların ve ellerin görünsün.')
 camLoop()
 // 2) Modeller sırayla (telefon belleği: üçü aynı anda kurulmaz). Hazır olan hemen çalışmaya başlar.
 await camModels(ep)
 if(ep===cam.epoch){cam.loading=false;camStatus()}
 cache='';update()
}
function stopCam(){
 cam.epoch++
 cam.on=cam.loading=false
 if(cam.video){cam.video.srcObject?.getTracks().forEach(t=>t.stop());cam.video.srcObject=null;cam.video.remove()}
 cam.stream=null
 if(typeof update==='function'&&!menu){cache='';update()}
 try{cam.onStatus?.()}catch{}
}
// Sekme arka plandan dönünce: kamera kapanmışsa yeniden aç, durmuşsa oynat.
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{
 if(document.hidden||!cam.on||!cam.video)return
 const tr=cam.stream?.getVideoTracks?.()[0]
 if(!tr||tr.readyState==='ended'){cam.notice='Kamera yeniden açılıyor…';stopCam();toggleCam()}
 else cam.video.play?.().catch(()=>{})
})
// Her yeni kamera karesinde çalışır, en fazla saniyede 30 kare. Yüz pahalıysa her iki karede bir.
// 0.40: eşik 30 → 25 ms. 30 fps kameranın kareleri 33 ms ± titreme ile gelir; 30 ms eşik geç gelen bir kareden
// sonrakini atlıyor, hız 15 kareye düşüp gecikme 33 ms artıyordu.
// 0.41: requestVideoFrameCallback yoksa requestAnimationFrame + aynı kareyi iki kez işlememe.
function camLoop(){
 const v=cam.video,ep=cam.epoch;if(!cam.on||!v)return
 let lastT=-1
 const next=()=>{if(!cam.on||ep!==cam.epoch)return;if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(camFrame);else requestAnimationFrame(t=>camFrame(t,null))}
 function camFrame(_,meta){
  if(!cam.on||ep!==cam.epoch)return
  const now=performance.now()
  if(now-cam.lastRun>=25&&v.readyState>=2&&v.videoWidth&&!document.hidden&&(meta||v.currentTime!==lastT)){
   cam.lastRun=now;cam.meta=meta||null;lastT=v.currentTime
   camProcess(v,now,meta)
  }
  next()
 }
 next()
}
// Tek algılayıcıyı çalıştırır; hata kendi içinde kalır.
function camRun(k,v,now){
 const d=cam.det[k],det=cam[k]
 if(!det||d.rebuilding||(d.state!=='hazır'&&d.state!=='çalışıyor'))return null
 const t=performance.now()
 try{const r=det.detectForVideo(v,now);cam.t[k]=performance.now()-t;d.errRun=0;d.run++;d.cnt++;d.state='çalışıyor';return r}
 catch(e){
  cam.t[k]=performance.now()-t;d.errs++;d.errRun++;d.err=camErrText(e)
  if(d.delegate==='GPU'){cam.gpuBroken=true;camRebuild(k,'GPU çalışırken hata verdi → CPU ile yeniden kuruldu ('+d.err+')')}
  else if(d.errRun>=10){if(!d.cpuRetried){d.cpuRetried=true;camRebuild(k,'CPU üst üste 10 kez hata verdi → yeniden kuruldu')}else{d.state='hata'}}
  return null
 }
}
function camProcess(v,now,meta){
 const D=cam.det,pw=v.videoWidth,ph=v.videoHeight
 const pose=camRun('pose',v,now),hands=camRun('hand',v,now)
 const slow=cam.cost.length>8&&cam.cost.reduce((a,b)=>a+b)/cam.cost.length>24
 let faceRan=false
 if(!slow||cam.n%2===0){
  const f=camRun('face',v,now)
  if(f){faceRan=true;cam.faceRes=f.faceLandmarks?.[0]?{lm:f.faceLandmarks[0],m:f.facialTransformationMatrixes?.[0]?.data||null,bs:Object.fromEntries((f.faceBlendshapes?.[0]?.categories||[]).map(c=>[c.categoryName,c.score]))}:null}
  else if(!cam.face||D.face.state==='hata'||D.face.rebuilding)cam.faceRes=null
 }
 cam.n++;cam.processed++
 // Sonuç sayacı ve "GPU boş dönüyor" denetimi: başka bir algılayıcı kişiyi görürken bu hiç bulmuyorsa CPU'ya geç.
 const I=pose?.landmarks?.[0],inside=p=>p&&(p.visibility??0)>.7&&p.x>.05&&p.x<.95&&p.y>.05&&p.y<.95
 const hit={pose:pose?!!pose.worldLandmarks?.[0]:null,hand:hands?!!hands.landmarks?.length:null,face:faceRan?!!cam.faceRes:null}
 const other={pose:hit.face===true,face:faceRan&&!!I&&inside(I[0]),hand:!!I&&(inside(I[15])||inside(I[16]))}
 for(const k of ['pose','hand','face']){
  const d=D[k];if(hit[k]===null)continue
  if(hit[k]){d.hitCnt++;d.hits++;d.lastHitAt=now;d.missRun=d.otherMiss=0}else{d.missRun=(d.missRun||0)+1;if(other[k])d.otherMiss=(d.otherMiss||0)+1}
  if(d.rebuilding)continue
  // Boş sonuç yüzünden CPU'ya geçildiyse ve CPU da aynı şekilde boşsa sorun GPU değildi (ör. yakın çekimde poz modeli
  // gövdeyi bulamıyor): bir kez GPU'ya dön, bu algılayıcıda boş-sonuç kuralını kapat.
  if(d.delegate==='CPU'&&d.emptySwitch&&!d.emptyOff&&d.missRun>=60&&d.otherMiss>=45){d.emptyOff=true;camRebuild(k,'CPU da sonuç bulmadı → sorun GPU değil, GPU\'ya geri dönüldü',false);continue}
  if(d.delegate!=='GPU')continue
  // Poz ve yüz birbirini doğrular (poz modeli kişiyi yüzünden bulur): biri 2 sn boyunca kişiyi görürken diğeri GPU'da hiç
  // bulmuyorsa GPU bozuk olabilir. Bu denetim sürekli: GPU sonradan bozulursa da yakalanır.
  if(k!=='hand'&&!d.emptyOff&&d.missRun>=60&&d.otherMiss>=45){d.emptySwitch=true;camRebuild(k,'GPU boş sonuç veriyordu (diğer algılayıcı kişiyi görürken) → CPU denendi');continue}
  // El: el modeli eli kaçırabilir; yalnız kurulduğundan beri hiç sonuç yokken poz bilekleri net görüyorsa.
  if(d.verified)continue
  d.since++;if(hit[k]){d.hitsSince++;if(d.hitsSince>=3)d.verified=true}
  if(other[k])d.otherSince++
  if(k==='hand'&&!d.emptyOff&&d.since>=90&&d.hitsSince===0&&d.otherSince>=60){d.emptySwitch=true;camRebuild(k,'GPU hiç sonuç vermedi (poz bilekleri görürken) → CPU')}
 }
 // Üçü de GPU'da ve 10 sn'dir hiçbiri hiçbir şey bulmuyorsa bir kez CPU dene. CPU da 10 sn hiçbir şey bulamazsa
 // sorun GPU değil (kimse kadrajda değil): bir kez GPU'ya geri dön (CPU telefonda daha yavaş).
 const ks=['pose','hand','face'],all=dg=>ks.every(k=>D[k].delegate===dg&&D[k].state==='çalışıyor'&&!D[k].rebuilding&&(D[k].missRun||0)>=300)
 if(!cam.fellAll&&cam.delegate==='auto'&&all('GPU')){
  cam.fellAll='GPU ile 10 sn hiç sonuç yok → üç algılayıcı CPU ile yeniden kuruldu';cam.gpuBroken=true;cam.fellAllT=now
  for(const k of ks)camRebuild(k,'CPU (aşağıdaki not)');cam.notice=''
 }else if(cam.fellAll&&!cam.fellBack&&cam.delegate==='auto'&&now-cam.fellAllT>10000&&ks.every(k=>D[k].delegate==='CPU'&&D[k].state==='çalışıyor'&&D[k].lastHitAt<cam.fellAllT)){
  cam.fellBack=true;cam.gpuBroken=false;cam.fellAll='CPU ile de 10 sn sonuç yok (kadrajda kimse yok?) → GPU\'ya geri dönüldü'
  for(const k of ks)camRebuild(k,'GPU (aşağıdaki not)',false);cam.notice=''
 }
 if(now-(cam.hzAt||0)>=1000){const dt=(now-(cam.hzAt||now-1000))/1000;for(const k of ks){const d=D[k];d.hz=d.hitCnt/dt;d.runHz=d.cnt/dt;d.hitCnt=d.cnt=0}cam.hzAt=now}
 // Çözüm: ayrı try. Görülen yüz yalnız-el karelerinde referans olur.
 try{
  const t=performance.now()
  if(cam.faceRes)cam.ref=Body.faceRef(cam.faceRes.lm,pw,ph)
  const res={w:pw,h:ph,face:cam.faceRes,keep:cam.seenAt.map(a=>now-a<250),ref:cam.ref,
   pose:pose?.worldLandmarks?.[0]?{world:pose.worldLandmarks[0],image:pose.landmarks[0]}:null,
   hands:hands?(hands.worldLandmarks||[]).map((w,i)=>({world:w,image:hands.landmarks[i]})):[]}
  const raw=Body.solve(res,myBody)
  raw.fresh?.forEach((f,i)=>{if(f&&i<4)cam.seenAt[i]=now})
  myBody=Float32Array.from(bodySmooth(raw,now/1000));bodyAt=now;cam.t.solve=performance.now()-t;cam.solveOk++
  if(window.camProbe)camProbe(res,raw,myBody,now,meta)
 }catch(e){cam.solveErr=camErrText(e)}
 const spent=performance.now()-now;cam.cost.push(spent);if(cam.cost.length>30)cam.cost.shift()
 cam.frames++;if(now-cam.fpsAt>1000){cam.fps=cam.frames*1000/(now-cam.fpsAt);cam.frames=0;cam.fpsAt=now}
}
// Tuş / fare: hazır işaret seçilen kola uygulanır.
function bodySign(i){
 if(cam.on)return msg('Kamera açıkken vücudun konuşur. K ile kamerayı kapatırsan tuş ve fare işaretleri çalışır.')
 const v=Float32Array.from(myBody);Body.sign(v,bodySide,i);myBody=v;bodyAt=performance.now();bodyTouched=performance.now()
}
function pickSide(i){bodySide=i;cache='';update()}
let bodyTouched=0
// Bot telsizci (tek oyuncuda) kuleyi kollarıyla anlatır: kaç bin fit parmakla, yön kolla.
function botBody(){
 const v=Body.neutral(),o=(!net&&raw?.event)||s.order,t=s.time
 if(!o||s.stage!=="fly")return v
 const thousands=Math.min(5,Math.floor(o.alt/1000)),half=o.alt%1000>=500
 const beat=Math.floor(t*.6)%3
 if(beat===0){Body.armPreset(v,1,'show',[0,2,6,14,30,31][thousands]);Body.armPreset(v,0,'show',half?31:0)}
 else if(beat===1){Body.armPreset(v,o.x<0?0:1,o.x===0?'front':'side',2)}
 else Body.armPreset(v,1,o.alt>=Flight.feet(s.h)?'up':'down',2)
 return v
}
// Dünya çizerken sorar: hangi vücut, ayna mı?
function bodyView(){
 if(menu||r<0||!s||!['fly','roll'].includes(s.stage))return null
 const now=performance.now(),dt=Math.min(.1,(now-shownAt)/1000);shownAt=now
 let target
 if(r===1)target=myBody
 else if(net)target=remoteBody&&now-remoteAt<4000?remoteBody:Body.neutral()
 else target=botBody()
 // Uzak vücut: paketler arası boşluğu yumuşak doldur (≈45 ms).
 const k=r===1&&cam.on?1:1-Math.exp(-dt/.045)
 if(target[0]*shownBody[0]+target[1]*shownBody[1]+target[2]*shownBody[2]+target[3]*shownBody[3]<0)for(let i=0;i<4;i++)shownBody[i]=-shownBody[i]
 for(let i=0;i<Body.N;i++)shownBody[i]+=(target[i]-shownBody[i])*(i>=Body.SEEN?1:k)
 return {v:shownBody,mirror:r===1}
}
function takeBody(b){if(typeof b==='string'&&b){const v=Body.unpack(b);if(v){remoteBody=v;remoteAt=performance.now()}}}
function bodyPacket(){if(r!==1)return '';const p=Body.pack(myBody);if(p===bodySent&&performance.now()-bodyAt>1500)return '';bodySent=p;return p}

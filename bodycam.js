// Telsizcinin kamerası: baş, gözler, kollar, eller ve parmaklar MediaPipe ile okunur (yalnız telsizcinin cihazında).
// Kamera yoksa tuş ve fareyle hazır işaretler (desk.js). Görüntü gönderilmez; ağa 216 karakterlik vücut duruşu gider.
// facing: 'user' ön / 'environment' arka kamera; host: görüntünün konacağı yer; model: poz modeli 'lite' veya 'full'.
// t: son karede model başına süre (ms); meta: kameranın kare bilgisi (çekim anı) — kamera-test.html ölçer.
const cam={on:false,loading:false,video:null,pose:null,hand:null,face:null,n:0,busy:false,lastRun:0,faceRes:null,cost:[],fps:0,frames:0,fpsAt:0,gpu:true,
 facing:'user',host:null,model:'lite',poseModel:'',t:{pose:0,hand:0,face:0,solve:0},meta:null,seenAt:[0,0,0,0]}
const MP='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const MODEL='https://storage.googleapis.com/mediapipe-models/'
let myBody=Body.neutral(),bodySide=1,bodyAt=0,bodySent='',remoteBody=null,remoteAt=0,shownBody=Body.neutral(),shownAt=0
const bodySmooth=Body.filter()
async function toggleCam(){
 if(cam.on||cam.loading){stopCam();return}
 if(!navigator.mediaDevices?.getUserMedia)return msg('Bu tarayıcı kamerayı açamıyor. Tuş ve fareyle işaret yap.')
 cam.loading=true;msg('Kamera açılıyor… (ilk açılış birkaç saniye sürer)');cache='';update()
 try{
  if(!cam.pose||cam.poseModel!==cam.model){
   const v=cam.vision||=await import(MP+'/vision_bundle.mjs'),files=cam.files||=await v.FilesetResolver.forVisionTasks(MP+'/wasm')
   const make=async(kind,path,extra)=>{
    const o=d=>({baseOptions:{modelAssetPath:MODEL+path,delegate:d},runningMode:'VIDEO',...extra})
    if(cam.gpu)try{return await v[kind].createFromOptions(files,o('GPU'))}catch{cam.gpu=false}
    return await v[kind].createFromOptions(files,o('CPU'))
   }
   // Hafif poz modeli: abinin oyununu yavaşlatmasın. Test sayfası 'full' seçebilir.
   cam.pose?.close?.()
   cam.pose=await make('PoseLandmarker','pose_landmarker/pose_landmarker_'+cam.model+'/float16/1/pose_landmarker_'+cam.model+'.task',{numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5})
   cam.poseModel=cam.model
   cam.hand||=await make('HandLandmarker','hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',{numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5})
   cam.face||=await make('FaceLandmarker','face_landmarker/face_landmarker/float16/1/face_landmarker.task',{numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true})
  }
  // 640×480 yeterli: modeller girdiyi zaten 256 px'e küçültür; büyük kare yalnız GPU'ya yükleme süresi ekler.
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:cam.facing},width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false})
  if(!cam.loading){stream.getTracks().forEach(t=>t.stop());return}
  const v=cam.video||Object.assign(document.createElement('video'),{muted:true,playsInline:true,id:'camview'})
  cam.video=v;v.srcObject=stream;(cam.host||document.body).appendChild(v);await v.play()
  cam.on=true;cam.loading=false;cam.cost=[];cam.seenAt=[0,0,0,0];msg('Kamera açık. Başın, kolların ve ellerin görünsün.')
  camLoop()
 }catch(e){
  cam.loading=false;stopCam()
  msg(e?.name==='NotAllowedError'?'Kamera izni verilmedi. Tuş ve fareyle işaret yap.':'Kamera açılamadı (internet veya kamera yok). Tuş ve fareyle işaret yap.')
 }
 cache='';update()
}
function stopCam(){
 cam.on=cam.loading=false
 if(cam.video){cam.video.srcObject?.getTracks().forEach(t=>t.stop());cam.video.remove()}
 if(typeof update==='function'&&!menu){cache='';update()}
}
// Her yeni kamera karesinde çalışır, en fazla saniyede 30 kare. Yüz pahalıysa her iki karede bir.
// 0.40: eşik 30 → 25 ms. 30 fps kameranın kareleri 33 ms ± titreme ile gelir; 30 ms eşik geç gelen bir kareden
// sonrakini atlıyor, hız 15 kareye düşüp gecikme 33 ms artıyordu.
function camLoop(){
 const v=cam.video;if(!cam.on||!v)return
 const next=()=>v.requestVideoFrameCallback?v.requestVideoFrameCallback(camFrame):setTimeout(camFrame,33)
 function camFrame(_,meta){
  if(!cam.on)return
  const now=performance.now()
  if(now-cam.lastRun>=25&&v.readyState>=2&&!document.hidden){
   cam.lastRun=now;cam.meta=meta||null
   try{
    let t=performance.now()
    const pose=cam.pose.detectForVideo(v,now),t1=performance.now(),hands=cam.hand.detectForVideo(v,now),t2=performance.now()
    cam.t.pose=t1-t;cam.t.hand=t2-t1
    const slow=cam.cost.length>8&&cam.cost.reduce((a,b)=>a+b)/cam.cost.length>24
    if(!slow||cam.n%2===0){const f=cam.face.detectForVideo(v,now);cam.faceRes=f.faceLandmarks?.[0]?{lm:f.faceLandmarks[0],m:f.facialTransformationMatrixes?.[0]?.data||null,bs:Object.fromEntries((f.faceBlendshapes?.[0]?.categories||[]).map(c=>[c.categoryName,c.score]))}:null;cam.t.face=performance.now()-t2}
    cam.n++;t=performance.now()
    const res={w:v.videoWidth,h:v.videoHeight,face:cam.faceRes,keep:cam.seenAt.map(a=>now-a<250),
     pose:pose.worldLandmarks?.[0]?{world:pose.worldLandmarks[0],image:pose.landmarks[0]}:null,
     hands:(hands.worldLandmarks||[]).map((w,i)=>({world:w,image:hands.landmarks[i]}))}
    const raw=Body.solve(res,myBody)
    raw.fresh?.forEach((f,i)=>{if(f&&i<4)cam.seenAt[i]=now})
    myBody=Float32Array.from(bodySmooth(raw,now/1000));bodyAt=now;cam.t.solve=performance.now()-t
    if(window.camProbe)camProbe(res,raw,myBody,now,meta)
   }catch(e){console.warn(e)}
   const spent=performance.now()-now;cam.cost.push(spent);if(cam.cost.length>30)cam.cost.shift()
   cam.frames++;if(now-cam.fpsAt>1000){cam.fps=cam.frames*1000/(now-cam.fpsAt);cam.frames=0;cam.fpsAt=now}
  }
  next()
 }
 next()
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

// Telefon kamerası testi: yanda kamera, yanda telsizci karakteri. Takip zinciri oyundakiyle AYNI kod:
// bodycam.js (MediaPipe, süzgeç) → body.js (Body.solve) → world.js'teki drive() (karakter kemikleri).
// drive/makeActor/makeHands world.js'in içinden olduğu gibi okunur (kopya yok); world.js değişirse test de değişir.
// Bu sayfa oyun paketine girmez (pack.py'de yok); ağ sunucusu sunar: https://<ip>:8443/kamera-test.html
// bodycam.js'in beklediği oyun değişkenleri (tek kişilik test: telsizci, uçuşta).
var menu=false,r=1,net=false,raw=null,cache='',s={stage:'fly',time:0}
function msg(t){const e=document.getElementById('durum');if(e)e.textContent=t}
function update(){kt.paint()}
// MediaPipe kendi bilgi satırlarını ("INFO: Created TensorFlow Lite …") console.error'a yazar; hata değildir.
{const e=console.error.bind(console);console.error=(...a)=>typeof a[0]==='string'&&/^(INFO|I\d{4}|W\d{4})[: ]/.test(a[0])?console.info(...a):e(...a)}
const kt=(()=>{
const T=THREE,$=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
cam.host=$('stage');cam.facing=params.get('kamera')==='arka'?'environment':'user';cam.model=params.get('poz')==='tam'?'full':'lite'
let showDots=true,actor=null,hands=null,drive=null,ready=false
const lat=[],cost={pose:[],hand:[],face:[],solve:[]},push=(a,x,n=30)=>{a.push(x);if(a.length>n)a.shift()},avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0
let pending=null,lastRes=null,capKind='',vfc=0,vfcAt=performance.now(),vfps=0
// --- Karakter: world.js'teki telsizci stüdyosu ile aynı çizim ---
const canvas=$('charCanvas'),renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
const scene=new T.Scene(),view=new T.PerspectiveCamera(34,1,.05,20)
scene.background=new T.Color(0x18313b)
scene.add(new T.HemisphereLight(0xfff3e0,0x2d3d58,2.3))
{const d=new T.DirectionalLight(0xffe6c4,2.1);d.position.set(-1.4,2.6,-3);scene.add(d)}
{const m=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x23424c,roughness:.72}));m.scale.set(2.6,.04,1.2);m.position.set(0,.48,.25);scene.add(m)}
const group=(p,x=0,y=0,z=0)=>{const m=new T.Group();p.add(m);m.position.set(x,y,z);return m}
async function loadDrive(){
 const src=await (await fetch('world.js',{cache:'no-store'})).text()
 const fn=name=>{const i=src.indexOf('function '+name+'(');if(i<0)throw Error('world.js: '+name+' yok');let d=0,j=src.indexOf('{',i);for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)break}return src.slice(i,j+1)}
 const line=name=>{const i=src.indexOf('const '+name+'=');if(i<0)throw Error('world.js: '+name+' yok');return src.slice(i,src.indexOf('\n',i))}
 const code=[line('fingerBar'),fn('makeHands'),fn('makeActor'),line('CHAIN'),line('_bq'),line('fingerPts'),fn('drive')].join('\n')
 const {skeleton,library,material:makeMat}=Look.build(T)
 return new Function('T','V','group','skeleton','library','makeMat','Look','Body',code+'\nreturn {makeActor,makeHands,drive}')(T,T.Vector3,group,skeleton,library,makeMat,Look,Body)
}
function size(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
 if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
 view.aspect=w/h;view.fov=2*Math.atan(Math.max(.98,1.12/view.aspect)/2.8)*180/Math.PI
 view.position.set(0,1.27,-2.8);view.lookAt(0,1.27,0);view.updateProjectionMatrix()
 // Kamera görüntüsü: kendi en-boy oranıyla bölmeye sığar.
 const v=cam.video,st=$('stage'),cp=$('camPane'),cs=getComputedStyle(cp),pw=cp.clientWidth,ph=cp.clientHeight-parseFloat(cs.paddingTop)
 const ar=v?.videoWidth?v.videoWidth/v.videoHeight:4/3,sw=Math.min(pw,ph*ar)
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
 const cap=meta?.captureTime||null,pres=meta?.presentationTime||null
 capKind=cap?'çekim':pres?'kare geliş':'işlem başı'
 pending=cap||pres||now
 for(const k in cost)push(cost[k],cam.t?.[k]||0)
}
function frame(){
 requestAnimationFrame(frame)
 if(!ready)return
 size()
 const b=bodyView()
 if(b){actor.root.scale.x=cam.on&&cam.facing!=='user'?1:-1;drive(actor,hands,b.v)}
 renderer.render(scene,view)
 if(pending!=null){push(lat,performance.now()-pending);pending=null;drawDots(lastRes)}
}
// --- Ölçüm satırı ---
const side=(v,k)=>{
 if(!v[Body.SEEN+k]&&!v[Body.SEEN+2+k])return 'görünmüyor'
 const f=v[Body.SEEN+2+k]?Body.fingers(v,k).n+' parmak':'parmak görünmüyor'
 return f+', '+Body.where(v,k)
}
function report(){
 const v=myBody,tr=cam.video?.srcObject?.getVideoTracks?.()[0],st=tr?.getSettings?.()||{}
 const a=Body.headAngles(v),deg=x=>(x>=0?'+':'')+Math.round(x)+'°'
 const det=avg(cost.pose)+avg(cost.hand)+avg(cost.face),moved=Number.isFinite(bodySmooth.lag),filt=moved?bodySmooth.lag:0,l=avg(lat)
 const rows=[]
 if(!cam.on){rows.push(cam.loading?'Kamera / modeller yükleniyor…':'Kamera kapalı. Karakter dinlenme duruşunda.')}
 else{
  rows.push('<b>Kamera</b> '+(st.width||'?')+'×'+(st.height||'?')+' @'+Math.round(st.frameRate||0)+' fps • kare '+vfps.toFixed(0)+'/sn • işlenen '+cam.fps.toFixed(0)+'/sn • '+(cam.gpu?'GPU':'CPU')+' • poz '+(cam.model==='full'?'tam':'hafif'))
  rows.push('<b>Algılama</b> '+det.toFixed(1)+' ms (poz '+avg(cost.pose).toFixed(1)+', el '+avg(cost.hand).toFixed(1)+', yüz '+avg(cost.face).toFixed(1)+', çözüm '+avg(cost.solve).toFixed(1)+')')
  rows.push('<b>Gecikme</b> ≈ '+Math.round(l+filt+16)+' ms toplam (kamera→karakter '+Math.round(l)+' ['+capKind+'], süzgeç '+(moved?Math.round(filt):'— hareket yok')+', ekran ~16)')
 }
 rows.push('<b>Sol el</b> '+side(v,0)+' • <b>Sağ el</b> '+side(v,1))
 rows.push('<b>Baş</b> '+(v[Body.SEEN+4]?'yüz ':'omuz ')+'dönüş '+deg(a.yaw)+' • eğim '+deg(a.pitch)+' • yatma '+deg(a.roll)+' • göz '+Math.round(v[Body.BLINK]*100)+'/'+Math.round(v[Body.BLINK+1]*100)+'% kapalı • ağız '+Math.round(v[Body.JAW]*100)+'%')
 $('olcum').innerHTML=rows.join('\n')
 window.ktOlcum={on:cam.on,gpu:cam.gpu,model:cam.model,fps:cam.fps,vfps,det,pose:avg(cost.pose),hand:avg(cost.hand),face:avg(cost.face),solve:avg(cost.solve),lat:l,filt,total:l+filt+16,capKind,head:a,left:side(v,0),right:side(v,1),seen:[...v.subarray(Body.SEEN,Body.N)]}
}
// Kameranın kendi kare hızı (işlenmeyen kareler dahil).
function countFrames(){const v=cam.video;if(!cam.on||!v?.requestVideoFrameCallback)return setTimeout(countFrames,300)
 v.requestVideoFrameCallback(()=>{vfc++;const n=performance.now();if(n-vfcAt>1000){vfps=vfc*1000/(n-vfcAt);vfc=0;vfcAt=n}countFrames()})}
function paint(){
 $('bAc').textContent=cam.on?'Durdur':cam.loading?'Açılıyor…':'Kamerayı aç';$('bAc').classList.toggle('off',cam.on)
 $('bYon').textContent=cam.facing==='user'?'Ön kamera':'Arka kamera'
 $('bModel').textContent='Poz: '+(cam.model==='full'?'tam':'hafif')
 $('bNokta').textContent='Noktalar: '+(showDots?'açık':'kapalı')
 $('stage').classList.toggle('mirror',cam.facing==='user')
 if(!showDots||!cam.on)g.clearRect(0,0,dotsCanvas.width,dotsCanvas.height)
}
async function restart(){if(cam.on||cam.loading)stopCam();await toggleCam();countFrames()}
async function start(){
 try{
  ({drive}=await loadDrive().then(x=>{const {makeActor,makeHands}=x;let style=Look.CREW[1]
   try{if(localStorage.maydayLook)style=Look.mine}catch{}
   actor=makeActor(scene,style);hands=makeHands(actor.root,actor.materials['Ten • Kayısı']);return x}))
  ready=true
 }catch(e){msg('Karakter yüklenemedi: '+e.message);console.warn(e);return}
 paint();await restart()
}
setInterval(report,250);requestAnimationFrame(frame);addEventListener('load',start)
return {paint,
 toggle:async()=>{if(cam.on||cam.loading){stopCam();paint()}else await restart()},
 flip:async()=>{cam.facing=cam.facing==='user'?'environment':'user';paint();if(cam.on)await restart()},
 model:async()=>{cam.model=cam.model==='full'?'lite':'full';paint();if(cam.on)await restart()},
 dots:()=>{showDots=!showDots;paint()},
 debug:{get actor(){return actor},get hands(){return hands}},
 help:()=>{const e=$('nasil');e.style.display=e.style.display==='none'?'':'none'}}
})()

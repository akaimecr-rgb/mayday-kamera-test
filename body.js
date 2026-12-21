// Telsizcinin 3B vücudu: kamera → MediaPipe (poz + iki el + yüz) → vücut vektörü → oyundaki karakter.
// Görüntü gönderilmez. İlk 161 bayt 07 düzeninde, ayrıntılar isteğe bağlı sonda.
// Vektör karakter uzayındadır: x karakterin sağı, y yukarı, z arkası (karakter -z yönüne bakar).
const Body=(()=>{
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sc=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2])
const norm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const orth=(a,b)=>norm(sub(a,sc(b,dot(a,b))))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Yerleşim: baş dörtlüsü, göz, çene, kaş, gövde, iki kol (üst kol, ön kol, parmak yönü, avuç enine), iki elin 20 noktası.
const HEAD=0,BLINK=4,LOOK=6,JAW=8,BROW=9,TORSO=10,ARM=[12,24],HAND=[36,96],SEEN=156,BASE=161
const SMILE=161,ROUND=163,STRETCH=164,SHIFT=165,PUFF=166,BROW_DIFF=167,LIFT=168,DEPTH=170,NECK=172,N=173
const lo=new Float32Array(N).fill(-1),hi=new Float32Array(N).fill(1)
for(const i of [BLINK,BLINK+1,JAW])lo[i]=0
for(const h of HAND)for(let i=h;i<h+60;i++){lo[i]=-2.6;hi[i]=2.6}
for(let i=SEEN;i<=PUFF;i++)if(i!==SHIFT)lo[i]=0
// Elin kendi çerçevesi: başlangıç bilek, y orta parmak köküne, x serçeden işaret parmağına, z=x×y.
// Sağ elde z avucun baktığı yöndür; sol elde tersi. Ölçü birimi: bilekten orta parmak köküne uzaklık.
const ROOT=[[.3,.2,.08],[.33,.98,0],[.05,1,0],[-.2,.95,0],[-.42,.84,0]]
const SEG=[[.32,.27,.22],[.45,.28,.22],[.5,.3,.23],[.46,.28,.22],[.36,.22,.2]]
// mask: bit0 başparmak … bit4 serçe açık. Kapalı parmak avuca kıvrılır.
function shape(mask,left=false){
 const out=[]
 // Başparmak: açıkken yana-yukarı, kapalıyken avucun önünden serçeye doğru kapanır.
 out.push(...(mask&1?[[.3,.2,.08],[.55,.4,.12],[.75,.58,.14],[.92,.74,.15]]:[[.3,.2,.08],[.4,.45,.25],[.22,.6,.4],[0,.64,.44]]))
 for(let f=1;f<5;f++){
  const open=mask>>f&1
  let p=ROOT[f].slice(),dir=[0,1,0],bend=open?[.06,.08,.06]:[1.45,1.6,1.2]
  out.push(p.slice())
  for(let j=0;j<3;j++){
   // Kıvrılma: avuç yönüne (z) doğru döner.
   const ax=[1,0,0],c=Math.cos(bend[j]),s=Math.sin(bend[j])
   const k=cross(ax,dir),d=dot(ax,dir)
   dir=norm([dir[0]*c+k[0]*s+ax[0]*d*(1-c),dir[1]*c+k[1]*s+ax[1]*d*(1-c),dir[2]*c+k[2]*s+ax[2]*d*(1-c)])
   p=[p[0]+dir[0]*SEG[f][j],p[1]+dir[1]*SEG[f][j],p[2]+dir[2]*SEG[f][j]];out.push(p.slice())
  }
 }
 // Sol el: aynı biçimin z'si ters (çerçeve tanımı gereği).
 return left?out.map(p=>[p[0],p[1],-p[2]]):out
}
// Karakterin ölçüleri (kök uzayında). Kollar vücut modunda 1,5 kat uzar ki el başa yetişsin.
// Baş saç ve kulaklıkla birlikte bir elipstir (ölçüldü: rig.js baş parçaları).
const ARMK=1.5,AV={sh:[[-.246,1,0],[.246,1,0]],a:.281*ARMK,b:.272*ARMK,head:[0,1.39,-.02],hr:[.43,.42,.34],mid:[0,1,0],w:.492}
const rotY=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)]
const rotZ=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]]
// İki kemikli ters kinematik: omuzdan hedefe; dirsek "pole" yönüne bükülür. Gövde uzayında üst kol ve ön kol yönü döner.
function reach(side,T,pole){
 const A=AV.sh[side],delta=sub(T,A)
 // Yukarı uzanırken dirseğe başın çevresinden dolanacak pay bırak.
 // drive aynı uzamayı yönlerden geri kurar, pakete yeni alan gerekmez.
 const dy=delta[1],D=dy>.52?sc(delta,(.52+(dy-.52)/1.65)/dy):delta
 const n=norm(D),d=clamp(len(D),Math.abs(AV.a-AV.b)+.01,AV.a+AV.b-.002)
 // Neredeyse düz kolda küçük ölçüm hataları dirseği ters çevirmesin.
 const perp=sub(pole,sc(n,dot(pole,n))),bias=clamp(1-len(perp)/.16,0,1)
 const guide=Math.abs(n[1])>.7?[side?1:-1,0,.25]:[0,-1,.15]
 const p=norm(sub(perp,sc(orth(guide,n),-.12*bias)))
 const ca=clamp((AV.a*AV.a+d*d-AV.b*AV.b)/(2*AV.a*d),-1,1),sa=Math.sqrt(1-ca*ca)
 const u=norm([n[0]*ca+p[0]*sa,n[1]*ca+p[1]*sa,n[2]*ca+p[2]*sa]),E=[A[0]+u[0]*AV.a,A[1]+u[1]*AV.a,A[2]+u[2]*AV.a]
 const end=[A[0]+n[0]*d,A[1]+n[1]*d,A[2]+n[2]*d]
 return [u,norm(sub(end,E))]
}
function armScale(v,side){
 const o=ARM[side],dy=norm(v.slice(o,o+3))[1]*AV.a+norm(v.slice(o+3,o+6))[1]*AV.b
 return dy>.52?1+.65*(dy-.52)/dy:1-.31*clamp((-dy-.46)/.32,0,1)
}
// Başa göre konum: elips uzayında (1 = baş yüzeyi).
const inHead=p=>[(p[0]-AV.head[0])/AV.hr[0],(p[1]-AV.head[1])/AV.hr[1],(p[2]-AV.head[2])/AV.hr[2]]
const outHead=q=>[AV.head[0]+q[0]*AV.hr[0],AV.head[1]+q[1]*AV.hr[1],AV.head[2]+q[2]*AV.hr[2]]
// Başın içine giren el yüzeye itilir (yüz önündeki işaret görünür kalsın).
function clearHead(T){const q=inHead(T),l=len(q);return l<1.08?outHead(sc(q,1.08/(l||1))):T}
// Kol başın tepesine yetişmezse el baş yüzeyinde omza doğru kayar: "elini başına koydu" yine okunur.
function onReach(side,T){
 const A=AV.sh[side],max=(AV.a+AV.b)*.98
 if(len(sub(T,A))<=max||len(inHead(T))>1.6)return T
 const a=inHead(T),b=norm(inHead(A))
 for(let k=1;k<=20;k++){const P=outHead(sc(norm([a[0]+(b[0]-a[0])*k/20,a[1]+(b[1]-a[1])*k/20,a[2]+(b[2]-a[2])*k/20]),1.08));if(len(sub(P,A))<=max)return P}
 return T
}
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
// İnsan eli başa göre çok daha büyük. Temas noktasını orta parmak kökünden
// ölç, karakterin avuç uzunluğunu geri çıkar. Bileği doğrudan büyütmek
// parmakları ağızdan çeneye, kulaktan omza kaydırıyordu.
function handTarget(dh,base,hand,ru,local,close=false,palm){
 if(!hand)return base
 const w=hand.world[0],m=hand.world[9],p=local([w.x-m.x,w.y-m.y,m.z-w.z])
 if(len(p)<.025)return base
 const y=norm(p),q=sub(dh,sc(y,-clamp((palm||len(p))/ru,.7,1.35)))
 const front=clamp(1.35-Math.abs(q[0]),0,1)*clamp(1.25-Math.abs(q[1]),0,1)
 if(close)q[2]=-.32-front
 const r=[q[0],q[1]/1.52,q[2]/1.4],d=len(r)
 const blend=clamp((2.25-d)/.65,0,1)
 if(!blend)return base
 const surface=outHead(sc(norm(r),1.06))
 // Saç üstünde yatay el, kulaklıkta dik el ve yüz önünde avuç.
 surface[1]+=.045-.055*clamp(q[1],0,1)
 surface[2]=Math.min(surface[2],-.095-.27*front)
 const target=sub(surface,sc(y,.139))
 return mix(base,target,blend)
}
// Duruş kalıpları (fare ve bot telsizci): sağ el için hedef, dirsek yönü, parmak yönü ve avuç yönü. Sol el aynalanır.
const FWD=[0,0,-1]
const ARMS={
 rest:{t:[.3,.58,-.36],e:[.4,0,.6],y:[.02,-.2,-.98],n:[-1,0,0]},
 up:{t:[.6,1.95,-.06],e:[1,0,.3],y:[0,1,0],n:FWD},
 side:{t:[1.05,1.08,-.06],e:[0,-1,.2],y:[1,0,0],n:FWD},
 front:{t:[.18,1.12,-.78],e:[1,-.6,0],y:[0,0,-1],n:[-1,0,0]},
 stop:{t:[.3,1.32,-.62],e:[1,-.8,0],y:[0,1,-.1],n:FWD},
 show:{t:[.4,1.5,-.55],e:[1,-1,.3],y:[0,1,-.12],n:FWD},
 head:{t:[.1,1.88,-.04],e:[1,.4,0],y:[-.85,.3,.2],n:[0,-1,0]},
 down:{t:[.4,.38,-.4],e:[1,0,.3],y:[.05,-.9,-.4],n:[-1,0,0]}
}
function armPreset(v,side,name,mask){
 const a=ARMS[name],m=side?1:-1,mir=p=>[p[0]*m,p[1],p[2]]
 const [u,f]=reach(side,onReach(side,clearHead(mir(a.t))),mir(a.e)),y=norm(mir(a.y)),n=norm(mir(a.n))
 // Sağ elde z=avuç, x=y×z; sol elde z=-avuç.
 const z=side?n:sc(n,-1),x=orth(cross(y,z),y)
 v.set([...u,...f,...y,...x],ARM[side]);v[SEEN+side]=1
 // Vektörde bilek dışındaki 20 nokta tutulur (MediaPipe sırası: başparmak 1-4 … serçe 17-20).
 const pts=shape(mask,!side);for(let i=0;i<20;i++)v.set(pts[i],HAND[side]+i*3)
 v[SEEN+2+side]=1
}
function neutral(){
 const v=new Float32Array(N);v[HEAD+3]=1
 armPreset(v,0,'rest',30);armPreset(v,1,'rest',30)
 v[SEEN]=v[SEEN+1]=v[SEEN+2]=v[SEEN+3]=0
 return v
}
// Hazır işaretler (fare). Her biri bir kolu ve elini değiştirir.
const SIGNS=[
 ['Kol indir','rest',30],['Yukarı','up',2],['Aşağı','down',2],['Yana göster','side',2],['Öne göster','front',2],
 ['Başa koy','head',31],['Başparmak','show',1],['Yumruk','show',0],['1','show',2],['2','show',6],['3','show',14],['4','show',30],['5','show',31],['Dur','stop',31]
]
function sign(v,side,i){const [,arm,mask]=SIGNS[i];armPreset(v,side,arm,mask)}
// MediaPipe yüz ve el noktalarında kullanılmayan visibility alanını topluca
// sıfır döndürebiliyor. Poz modelinde ise sıfır gerçek bir güven ölçüsü.
const inside=(p,m=.01)=>p&&p.x>=m&&p.x<=1-m&&p.y>=m&&p.y<=1-m
const visible=(p,min=.5)=>inside(p)&&(p.visibility??1)>=min&&(p.presence??1)>=min
function region(points,ids){
 if(!points)return false
 const scored=points.some(p=>p?.visibility>0)
 return ids.every(i=>inside(points[i])&&(points[i].presence??1)>=.5&&(!scored||(points[i].visibility??1)>=.5))
}
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)
const point=p=>[-p.x,-p.y,p.z]
const distance=(a,b)=>len(sub(point(a),point(b)))
const median=xs=>{const a=xs.slice().sort((x,y)=>x-y),i=a.length>>1;return (a[i]+a[(a.length-1)>>1])/2}
const sides=[0,1]
const rotate=(q,p)=>{
 const t=sc(cross(q,p),2)
 return sub(sub(p,sc(t,-q[3])),sc(cross(q,t),-1))
}
const inverse=q=>[-q[0],-q[1],-q[2],q[3]]
const axes=[[1,0,0],[0,1,0],[0,0,1]]
const scanSteps=['Dik dur, kollarını indir ve yüzünü gevşet.','Kollarını omuz hizasında iki yana aç.','Avuçlarını kameraya çevir, parmaklarını aç.']
function validProfile(c){
 const size=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
 const pair=a=>size(a,2)&&a.every(x=>x>.02&&x<.65)
 return c?.version===1&&c.width>.15&&c.width<.8&&c.radius>.03&&c.radius<.17&&
  c.neck>.05&&c.neck<.5&&pair(c.upper)&&pair(c.lower)&&pair(c.palm)&&pair(c.hand)&&
  sides.every(j=>size(c.fingers?.[j],5)&&c.fingers[j].every(x=>x>.015&&x<.2))&&
  size(c.camera?.q,4)&&Math.abs(Math.hypot(...c.camera.q)-1)<.01&&
  [c.camera.x,c.camera.y,c.camera.pitch,c.camera.distance,c.camera.scale,c.head,c.gap,c.depth,c.lean,c.twist,c.line,c.zLine,c.neckZ].every(Number.isFinite)&&
  c.bs&&typeof c.bs==='object'&&Object.values(c.bs).every(x=>Number.isFinite(x)&&x>=0&&x<=1)
}
// Tarama yalnız özet sayıları tutar. Üç aşama bitmeden kayıt yenilenmez.
function scanner(){
 const state={step:0,progress:0,warning:'',profile:null,push}
 const measurements=[],rows=[]
 let last=-Infinity
 function retry(reason){rows.length=0;state.progress=0;state.warning=reason}
 function push(r,now,light){
  if(state.profile||now<=last)return
  if(now-last>500)retry('')
  last=now
  const step=state.step,F=r.face,W=r.pose?.world,I=r.pose?.image
  if(light<38)return retry('Işık az. Yüzüne ve ellerine ışık ver.')
  if(r.faceSkipped)return
  if(!F?.m||!F.bs||!F.lm||F.lm.length<468||![10,152,234,454,13,14,33,263].every(i=>inside(F.lm?.[i],.025)))
   return retry('Yüzünü aydınlat ve başını kadraja al.')
  if(![7,8,11,12,13,14,15,16].every(i=>visible(I?.[i],.6)&&finite(W?.[i])))
   return retry('Biraz uzaklaş. Omuz, dirsek ve bileklerin görünsün.')
  const pose=solve({...r,calibration:null,hands:[]}),angles=headAngles(pose)
  const ref=faceRef(F.lm,r.w,r.h),width=distance(W[11],W[12])
  const span=Math.hypot((I[11].x-I[12].x)*r.w,(I[11].y-I[12].y)*r.h)
  if(span<45||ref.ru<10||span<ref.ru*3||width<.15||width>.8)return retry('Başın ve omuzların net görünecek kadar yaklaş.')
  if(Math.abs(angles.yaw)>18||Math.abs(angles.roll)>20||Math.abs(angles.pitch)>40)return retry('Başını düz tut ve karşıya bak.')
  const b=F.bs
  if(!step&&Math.max(b.jawOpen||0,b.eyeBlinkLeft||0,b.eyeBlinkRight||0,b.mouthSmileLeft||0,b.mouthSmileRight||0)>.45)
   return retry('Gözlerini açık, yüzünü ifadesiz tut.')
  const q=Array.from(pose.slice(0,4)),A=W.map(p=>rotate(inverse(q),point(p)))
  const mid=mix(A[11],A[12],.5),ears=mix(A[7],A[8],.5),sv=sub(A[12],A[11])
  const hip=finite(W[23])&&finite(W[24])&&visible(I[23],.45)&&visible(I[24],.45)?mix(A[23],A[24],.5):null
  const lean=sub(hip?mid:ears,hip||mid),dz=hip?mid[2]-hip[2]:mid[2]-ears[2]
  const row={now,width,span,x:ref.x,y:ref.y,pitch:angles.pitch,roll:angles.roll,yaw:angles.yaw,
   radius:distance(W[7],W[8])/2,neck:len(sub(ears,mid)),head:Math.abs(F.lm[10].y-F.lm[152].y)*r.h*width/span,
   gap:(ears[1]-mid[1])/width,neckZ:(ears[2]-(hip||mid)[2])/width,depth:dz/width,
   lean:Math.atan2(-lean[0],Math.max(.15,lean[1])),twist:Math.atan2(-Math.sign(sv[2])*Math.max(0,Math.abs(sv[2])-2*Math.abs(dz)),sv[0]),
   line:sv[1]/width,zLine:sv[2]/width}
  q.forEach((v,i)=>row['q'+i]=v)
  for(const [key,val] of Object.entries(b))row['bs.'+key]=val
  const hands=(r.hands||[]).filter(h=>h.image?.[0]).sort((a,b)=>b.image[0].x-a.image[0].x)
  for(const j of sides){
   const upper=sub(A[13+j],A[11+j]),lower=sub(A[15+j],A[13+j])
   row['upper'+j]=len(upper);row['lower'+j]=len(lower)
   row['wx'+j]=I[15+j].x;row['wy'+j]=I[15+j].y
   if(!step&&[upper,lower].some(p=>norm(p)[1]>-.65))return retry('Kollarını iki yanında serbest bırak.')
   if(step===1&&[upper,lower].some(p=>norm(p)[0]*(j?1:-1)<.85))return retry('İki dirseğini düzleştir. Eller omuz hizasında olsun.')
   if(step!==2)continue
   const h=hands[j],H=h?.world,D=h?.image
   if(!H||H.length!==21||!H.every(finite)||D?.length!==21||!D.every(p=>inside(p,.018))||
    Math.hypot((D[0].x-I[15+j].x)*r.w,(D[0].y-I[15+j].y)*r.h)>.48*span)
    return retry('İki elini de göster. Parmak uçların kadrajda kalsın.')
   const palm=distance(H[0],H[9]),normal=norm(cross(sub(point(H[5]),point(H[0])),sub(point(H[17]),point(H[0]))))
   if(normal[2]*(j?-1:1)<.55||D[9].y>=D[0].y)return retry('Avuç içlerini kameraya, parmaklarını yukarı çevir.')
   row['palm'+j]=palm;row['hand'+j]=distance(H[0],H[12])
   for(let i=0;i<5;i++){
    const k=i*4+1,L=[0,1,2].reduce((s,n)=>s+distance(H[k+n],H[k+n+1]),0)
    if(distance(H[k],H[k+3])<.85*L||i===0&&distance(H[4],H[5])<.45*palm)return retry('Başparmakların dahil tüm parmaklarını aç.')
    row['finger'+j+i]=L
   }
  }
  state.warning='';rows.push(row)
  const duration=step?1200:1800
  state.progress=Math.min(1,rows.length/12,(now-rows[0].now)/duration)
  if(state.progress<1)return
  const m={},keys=Object.keys(row)
  for(const k of keys){
   const values=rows.map(v=>v[k]??0),center=m[k]=median(values)
   const tol=/^(pitch|roll|yaw)$/.test(k)?3:/^(x|y|wx.|wy.)$/.test(k)?.018:
    /^(width|radius|neck$|upper|lower|palm|hand|finger|span)/.test(k)?Math.abs(center)*.09:
    /^bs\.(jawOpen|eyeBlink|browInnerUp|mouthSmile)/.test(k)&&!step?.07:Infinity
   if(!Number.isFinite(center)||median(values.map(x=>Math.abs(x-center)))>tol)return retry('Hareket algılandı. Aynı duruşta sabit kal.')
  }
  if(step&&Math.abs(m.span/measurements[0].span-1)>.28)return retry('İlk durduğun yere dön. Kamerayı sabit tut.')
  measurements.push(m);rows.length=0
  state.progress=0;state.step++
  if(step<2)return
  finish(r.w)
 }
 function finish(pixels){
  const [n,t,h]=measurements,bs={}
  for(const k in n)if(k.startsWith('bs.'))bs[k.slice(3)]=n[k]
  const {width,radius,neck,head,gap,neckZ,depth,lean,twist,line,zLine,x,y,pitch}=n
  const camera={x,y,pitch,scale:n.span/width,distance:pixels*.866*width/n.span,q:[n.q0,n.q1,n.q2,n.q3]}
  const profile={version:1,camera,width,radius,neck,head,gap,neckZ,depth,lean,twist,line,zLine,bs,
   upper:sides.map(j=>t['upper'+j]),lower:sides.map(j=>t['lower'+j]),
   hand:sides.map(j=>h['hand'+j]),palm:sides.map(j=>h['palm'+j]),
   fingers:sides.map(j=>Array.from({length:5},(_,i)=>h['finger'+j+i]))}
  if(validProfile(profile))state.profile=profile
  else{state.step=0;measurements.length=0;retry('Ölçüler tutarsız. Işığı ve kadrajı kontrol edip yeniden başla.')}
 }
 return state
}
// Kamera sonucu → vektör. res: {pose:{world,image}, hands:[{world,image}], face:{lm,bs}, w, h}
// res.keep (isteğe bağlı): [sol kol, sağ kol, sol el, sağ el] kısa süre önce görüldüyse true; tek karelik kayıpta
// kol dinlenmeye düşüp titremesin diye önceki duruş korunur. Gerçekten görülenler v.fresh'te döner.
function solve(res,prev){
 const cal=res.calibration,correct=cal?p=>rotate(inverse(cal.camera.q),p):p=>p
 const v=prev?new Float32Array(N):neutral()
 if(prev)v.set(prev)
 const seen=[0,0,0,0,0],fresh=[0,0,0,0,0],keep=res.keep||[]
 const a=p=>[-p.x,-p.y,p.z],pw=res.w||1,ph=res.h||1
 const I=res.pose?.image,ref=faceRef(res.face?.lm,pw,ph)
 // Yakın çekimde poz modeli omuzları yüzün içine yerleştirebiliyor.
 // Bu durumda dünya derinliği ve dirsekler güvenilmez. El modeli varsa
 // yüz referanslı çözümü kullan, yoksa yalnız bileğin başa yakınlığına bak.
 const collapsed=ref?.ru>4&&I?.[11]&&I[12]&&
  ((I[11].y+I[12].y)*.5-ref.y)*ph<ref.ru&&
  Math.hypot((I[11].x-I[12].x)*pw,(I[11].y-I[12].y)*ph)<2.8*ref.ru
 const P=collapsed?null:res.pose
 const hands=(res.hands||[]).filter(h=>h.world?.length>=21&&h.image?.length>=21&&h.world.every(finite)&&
  (!res.tracking&&!cal||region(h.image,[0,5,9,17])&&distance(h.world[0],h.world[9])>.02))
 if(prev&&(!P&&!hands.length&&!res.face||res.observed===false)){
  v.fresh=fresh;v.lost=true;return v
 }
 // Elleri kollara bağla: elin bilek görüntüsü hangi poz bileğine yakınsa (iki elde toplam uzaklık en az olan eşleşme).
 const owner=[null,null]
 if(P?.image?.length>=17){
  const d=(h,i)=>{
   const w=P.image[i],p=cal&&!visible(w,.5)?P.image[i-4]:w
   return Math.hypot((p.x-h.image[0].x)*pw,(p.y-h.image[0].y)*ph)
  }
  if(hands.length>=2){const [h0,h1]=hands;if(d(h0,15)+d(h1,16)<=d(h0,16)+d(h1,15)){owner[0]=h0;owner[1]=h1}else{owner[0]=h1;owner[1]=h0}}
  else if(hands.length)owner[d(hands[0],15)<=d(hands[0],16)?0:1]=hands[0]
 }else{
  // Poz yoksa (telefon yüze yakın: gövde kadrajda değil) yüzün ortası ayırır: görüntüde yüzün sağındaki el kişinin solu.
  // 0.41: yüz de yoksa son görülen yüzün yeri (res.ref), o da yoksa görüntünün ortası.
  const F=res.face?.lm,mx=F?.length>=468?(F[234].x+F[454].x)/2:res.ref?res.ref.x:.5
  if(hands.length===2){
   const left=hands[0].image[0].x>hands[1].image[0].x?0:1
   owner[0]=hands[left];owner[1]=hands[1-left]
  }else if(hands.length)owner[hands[0].image[0].x>mx?0:1]=hands[0]
 }
 if(P&&P.world?.length>=17){
  const W=P.world.map(a),vis=i=>(res.tracking||cal)&&!inside(I?.[i])?0:(I?.[i]?.visibility??1)
  const inferred=[false,false]
  // El modelinin bileği poz modelininkinden isabetli: görüntüdeki yeri omuz ölçeğiyle poz uzayına taşınır.
  // Dirsek ya da bilek kadraj dışındayken (telefon yüze yakın) bile el görünüyorsa kol çözülür.
  if(P.image?.length>=17){
   const I=P.image,px=i=>[I[i].x*pw,I[i].y*ph],w11=P.world[11],w12=P.world[12]
   const dpx=Math.hypot(px(11)[0]-px(12)[0],px(11)[1]-px(12)[1]),dw=Math.hypot(w11.x-w12.x,w11.y-w12.y)
   if(dpx>8&&dw>.05&&(!cal||vis(11)>.45&&vis(12)>.45)){
    const k=dw/dpx,cx=(px(11)[0]+px(12)[0])/2,cy=(px(11)[1]+px(12)[1])/2,wx=(w11.x+w12.x)/2,wy=(w11.y+w12.y)/2
    for(const side of [0,1]){const h=owner[side];if(!h)continue
     const wi=15+side,z=P.world[wi].z
     const wrist=a({x:wx+(h.image[0].x*pw-cx)*k,y:wy+(h.image[0].y*ph-cy)*k,z})
     if(cal){
      const A=W[11+side],E=W[13+side],u=cal.upper[side],l=cal.lower[side],L=u+l
      const delta=sub(wrist,A),xy=Math.hypot(delta[0],delta[1])
      if(xy>1.32*L){owner[side]=null;inferred[side]=true;continue}
      // Bilek modelden, derinlik güvenilir ise pozdan gelir. Aksi halde
      // görülen dirseğin çevresindeki ön kol küresini kullan.
      const elbow=visible(I[13+side],.55)&&Math.abs(len(sub(E,A))-u)<u*.38
      const badDepth=!visible(I[wi],.5)||len(delta)>1.14*L||!Number.isFinite(z)
      if(badDepth){
       const origin=elbow?E:A,radius=elbow?l:L,d=sub(wrist,origin)
       const dz=Math.sqrt(Math.max(0,radius*radius-d[0]*d[0]-d[1]*d[1]))
       // Düşük kamerada yukarıdaki el kameradan uzaktır. Kürenin
       // daima ön yarısını seçmek dik kolu göğse devirir.
       const plane=rotate(cal.camera.q,[0,0,1])
       const neutralZ=-(plane[0]*d[0]+plane[1]*d[1])/Math.max(.5,plane[2])
       const forward=norm(correct(sub(a(h.world[9]),a(h.world[0]))))[2]<-.75
       wrist[2]=origin[2]+(forward?-dz:clamp(neutralZ,-dz,dz))
      }
      inferred[side]=!elbow||Math.abs(len(sub(wrist,E))-l)>.4*l
     }
     W[wi]=wrist}
   }
  }
  if(cal)W.forEach((p,i)=>W[i]=correct(p))
  // Omuz çizgisindeki her eğim gövde dönüşü değildir. Kalça ortası ile
  // omuz ortası yana yatışı verir. Zıt derinlik hareketi dönüş, kalanı omuzdur.
  const sv=sub(W[12],W[11]),mid=mix(W[11],W[12],.5),ears=mix(W[7],W[8],.5)
  const hips=W[24]&&vis(23)>.45&&vis(24)>.45?mix(W[23],W[24],.5):null
  const spine=hips&&sub(mid,hips),trunk=spine&&spine[1]>.15
  if(vis(11)>.45&&vis(12)>.45&&len(sv)>.12){
   const lean=trunk?spine:sub(ears,mid)
   const dz=trunk?mid[2]-hips[2]:mid[2]-ears[2]
   const twist=Math.sign(sv[2])*Math.max(0,Math.abs(sv[2])-2*Math.abs(dz))
   v[TORSO]=clamp(Math.atan2(-twist,sv[0])-(cal?.twist||0),-.8,.8)
   v[TORSO+1]=clamp(Math.atan2(-lean[0],Math.max(.15,lean[1]))-(cal?.lean||0),-.55,.55)
   const span=Math.max(.2,Math.hypot(sv[0],twist)),line=rotZ(rotY(sv,-v[TORSO]),-v[TORSO+1])
   const gap=rotZ(sub(ears,mid),-v[TORSO+1])[1]/span
   const rise=vis(7)>.45&&vis(8)>.45 ? (cal?.gap??.55)-gap : 0
   const dead=x=>Math.sign(x)*clamp((Math.abs(x)-.012)*5,0,1)
   // Tek omuz öne geldiğinde kulakları geri çekme. Kalça varsa omuzların
   // gövdeden bağımsız hareketini referanstan çıkar.
   if(vis(7)>.45&&vis(8)>.45)v[NECK]=dead((ears[2]-(trunk?hips:mid)[2])/span-(cal?.neckZ??-.047))
   for(const j of [0,1]){
    const side=(j-.5)/span
    v[LIFT+j]=dead(rise+side*(line[1]-(cal?.line||0)*span))
    v[DEPTH+j]=dead(dz/span-(cal?.depth||0)+side*(line[2]-(cal?.zLine||0)*span))
   }
  }else if(cal){
   // Tek omuz kalırsa ötekinin güvenilmez konumunu referans alma.
   for(const j of sides)if(vis(11+j)>.45){
    const p=W[11+j],k=j-.5
    if(vis(7)>.45&&vis(8)>.45)v[LIFT+j]=clamp(5*(cal.gap+(p[1]-ears[1])/cal.width-k*cal.line),-1,1)
    if(hips)v[DEPTH+j]=clamp(5*((p[2]-hips[2])/cal.width-cal.depth-k*cal.zLine),-1,1)
   }
  }
  // Elin yeri kullanıcının başına ve omuzlarına göre ölçülür, karakterin başına ve omuzlarına taşınır.
  // Baş yakınındaki el başa göre (elini başına koyunca karakterin eli de başına gelir), uzaktaki el omuzlara göre.
  const yaw=v[TORSO],roll=v[TORSO+1],toBody=p=>rotZ(rotY(p,-yaw),-roll),toRoot=d=>rotY(rotZ(d,roll),yaw)
  const B=W.map(toBody),Su=sc([B[11][0]+B[12][0],B[11][1]+B[12][1],B[11][2]+B[12][2]],.5),wu=Math.max(.2,len(sub(B[12],B[11])))
  const Hu=[(B[7][0]+B[8][0])/2,(B[7][1]+B[8][1])/2,(B[7][2]+B[8][2])/2-.02],ru=cal?.radius??Math.max(.05,len(sub(B[8],B[7]))/2)
  ;[[11,13,15],[12,14,16]].forEach(([s,e,w],side)=>{
   if(!owner[side]&&(vis(w)<.45||cal&&(inferred[side]||!visible(I[w])||!visible(I[e])||
     len(sub(B[w],B[s]))>1.2*(cal.upper[side]+cal.lower[side]))))return
   const dh=sc(sub(B[w],Hu),1/ru),ds=sc(sub(B[w],Su),1/wu),near=clamp((2.6-len(dh))/1.2,0,1)
   const Th=outHead(dh),Ts=[AV.mid[0]+ds[0]*AV.w,AV.mid[1]+ds[1]*AV.w,AV.mid[2]+ds[2]*AV.w]
   // Omuz oranından bağımsız olarak düz bir insan kolu, karakterde de düz olsun.
   const delta=sub(B[w],B[s]),span=len(sub(B[e],B[s]))+len(sub(B[w],B[e]))
   const L=cal?cal.upper[side]+cal.lower[side]:span
   const straight=vis(e)>=.5?clamp((len(delta)/(span||1)-.88)/.115,0,1):0
   const high=clamp((ds[1]-.6)*2,0,1)
   const extended=sub(AV.sh[side],sc(norm(delta),-(AV.a+AV.b)))
   const far=cal?sub(AV.sh[side],sc(delta,-(AV.a+AV.b)/L)):mix(Ts,extended,straight*clamp((len(delta)/wu-.85)*2,0,1))
   if(cal){
    // Düz yukarı uzanırken iri kulaklığı ancak gerektiği kadar dolaş.
    if(far[1]>1.52){
     const extra=clamp((far[1]-1.52)/.18,0,1)
     far[0]+=(side?1:-1)*extra*Math.max(0,.435-Math.abs(far[0]))
     // reach yukarıdaki hedefi kısaltır, drive aynı payı geri ekler.
     // Düz insan kolu için bu payı baştan hesaba kat.
     const rise=far[1]-1,stretch=1+.65*(rise-.52)/rise
     for(let i=0;i<3;i++)far[i]=AV.sh[side][i]+(far[i]-AV.sh[side][i])*stretch
    }
   }else{
    far[0]+=(side?1:-1)*high*.26
    far[1]+=high*.095
   }
   const T=handTarget(dh,clearHead(mix(far,Th,near)),owner[side],ru,p=>toBody(correct(p)),false,cal?.palm[side])
   // Dirsek görünmüyorsa doğal yön: aşağı ve dışarı.
   let pole=vis(e)>=.5&&!inferred[side]?norm(sub(B[e],B[s])):[side?.7:-.7,-.6,.25]
   if(cal&&inferred[side]){
    // Kişinin iki kol kemiğinin kesişim çemberinde doğal dirsek yönü.
    const a=cal.upper[side],b=cal.lower[side],d=clamp(len(delta),Math.abs(a-b)+.001,a+b-.001)
    const n=norm(delta),along=(a*a+d*d-b*b)/(2*d)
    pole=norm(sub(sc(n,along),sc(orth(pole,n),-Math.sqrt(Math.max(0,a*a-along*along)))))
   }
   const [u,f]=reach(side,T,pole)
   v.set(toRoot(u),ARM[side]);v.set(toRoot(f),ARM[side]+3);seen[side]=fresh[side]=1
   // El görünmezse avuç ön kolun devamıdır.
   const fr=toRoot(f);v.set(fr,ARM[side]+6);v.set(orth([v[ARM[side]+9],v[ARM[side]+10],v[ARM[side]+11]],fr),ARM[side]+9)
  })
  if(!res.face){
   const mid=sc([W[7][0]+W[8][0],W[7][1]+W[8][1]+.07,W[7][2]+W[8][2]],.5),X=norm(sub(W[8],W[7]))
   const Z=sc(orth(sub(W[0],mid),X),-1),Y=cross(Z,X);v.set(quat(X,Y,Z),HEAD)
  }
 }else if(res.face?.lm?.length>=468||hands.length){
  // Poz modeli kişiyi bulamadı ama yüz ve el var (yakın çekim): el yüze göre yerleştirilir.
  // Ölçü yüz genişliği; omuzlar başın altında varsayılır (ortalama insan: omuz ortası 2,7, omuz genişliği 4,8 yarım baş).
  // 0.41: yüz de yoksa (yalnız el) son görülen yüzün yeri ve ölçüsü (res.ref: x,y görüntü oranı, ru piksel);
  // o da yoksa yüz görüntünün üst ortasında, yarım yüz genişliği ≈ bilek→orta parmak kökü × 0,8 varsayılır.
  const F=res.face?.lm?.length>=468?res.face.lm:null
  let cx,cy,ru
  if(F){cx=(F[234].x+F[454].x)/2*pw;cy=(F[234].y+F[454].y)/2*ph;ru=Math.max(4,Math.hypot((F[234].x-F[454].x)*pw,(F[234].y-F[454].y)*ph)/2)}
  else if(res.ref){cx=res.ref.x*pw;cy=res.ref.y*ph;ru=Math.max(4,res.ref.ru)}
  else{const h=hands[0].image;cx=.5*pw;cy=.32*ph;ru=Math.max(4,Math.hypot((h[9].x-h[0].x)*pw,(h[9].y-h[0].y)*ph)*.8)}
  for(const side of [0,1]){const h=owner[side];if(!h)continue
   const dh=[-(h.image[0].x*pw-cx)/ru,-(h.image[0].y*ph-cy)/ru,-.4],ds=[dh[0]/4.8,(dh[1]+2.7)/4.8,dh[2]/4.8]
   const near=clamp((2.6-len(dh))/1.2,0,1),Th=outHead(dh),Ts=[AV.mid[0]+ds[0]*AV.w,AV.mid[1]+ds[1]*AV.w,AV.mid[2]+ds[2]*AV.w]
   // Yakın çekimde derinlik belirsiz. Yüzün yanında gösterilen elleri
   // kulaklığın önüne al, aradaki boşluğu daraltma.
   Ts[0]*=1.68;Ts[1]=1.39+dh[1]*.15;Ts[2]=-.4
   const T=handTarget(dh,clearHead(mix(Ts,Th,near)),h,cal?.radius||.08,correct,true,cal?.palm[side])
   const [u,f]=reach(side,T,[side?.7:-.7,-.6,.25])
   v.set(u,ARM[side]);v.set(f,ARM[side]+3);seen[side]=fresh[side]=1
  }
 }
 for(const side of [0,1]){
  const h=owner[side];if(!h)continue
  const W=h.world.map(p=>correct(a(p))),w0=W[0],ym=sub(W[9],w0),y=norm(ym),x=orth(sub(W[5],W[17]),y),z=cross(x,y),k=1/(len(ym)||1)
  v.set(y,ARM[side]+6);v.set(x,ARM[side]+9)
  for(let i=1;i<=20;i++){const q=sub(W[i],w0);v.set([dot(q,x)*k,dot(q,y)*k,dot(q,z)*k],HAND[side]+(i-1)*3)}
  seen[2+side]=fresh[2+side]=1
 }
 if(res.face?.lm?.length>=468){
  const F=res.face.lm,f=i=>[-F[i].x*pw,-F[i].y*ph,F[i].z*pw]
  // Göz köşelerinin ortası (dış+iç) tek noktadan daha az titrer.
  // Baş duruşu: varsa MediaPipe'ın yüz dönüşüm matrisi (478 noktanın tamamına oturtulmuş kanonik yüz; dört noktadan
  // daha az titremesi, ağız/kaş oynayınca kaymaması beklenir; gerçek yüzle henüz ölçülmedi). Yoksa eski dört nokta.
  // Matris sütun düzenli 4×4, kamera uzayı
  // (x görüntünün sağı, y yukarı, z kameraya). Karakter uzayı y ekseninde 180° döndürülmüş hâlidir: S·R·S, S=diag(-1,1,-1).
  const M=res.face.m
  if(M?.length>=11){
   const c=i=>norm([M[i],M[i+1],M[i+2]]),S=p=>[-p[0],p[1],-p[2]]
   const X=sc(S(c(0)),-1),Y0=S(c(4)),Z0=sc(S(c(8)),-1),Y=orth(Y0,X),Z=cross(X,Y)
   v.set(quat(X,Y,dot(Z,Z0)<0?sc(Z,-1):Z),HEAD)
  }else{
   const eye=(o,i)=>sc([f(o)[0]+f(i)[0],f(o)[1]+f(i)[1],f(o)[2]+f(i)[2]],.5)
   const X=norm(sub(eye(33,133),eye(263,362))),Y=orth(sub(f(10),f(152)),X),Z=cross(X,Y)
   v.set(quat(X,Y,Z),HEAD)
  }
  seen[4]=fresh[4]=1
  if(cal)v.set(quat(...axes.map(p=>correct(rotate(v,p)))),HEAD)
  const b=res.face.bs||{},g=k=>{
   const base=cal?.bs[k]||0
   return clamp(((b[k]||0)-base)/Math.max(.1,1-base),0,1)
  }
  for(const [j,k] of ['Left','Right'].entries()){
   const blink=g('eyeBlink'+k)
   v[BLINK+j]=clamp(blink+(1-blink)*.65*g('eyeSquint'+k),0,1)
   v[SMILE+j]=g('mouthSmile'+k)
  }
  v[LOOK]=clamp((g('eyeLookInLeft')-g('eyeLookOutLeft')+g('eyeLookOutRight')-g('eyeLookInRight'))/2,-1,1)
  v[LOOK+1]=clamp((g('eyeLookUpLeft')+g('eyeLookUpRight')-g('eyeLookDownLeft')-g('eyeLookDownRight'))/2,-1,1)
  v[JAW]=clamp(g('jawOpen'),0,1);v[BROW]=clamp(g('browInnerUp')-(g('browDownLeft')+g('browDownRight'))/2,-1,1)
  v[BROW_DIFF]=(g('browDownLeft')-g('browDownRight'))/2
  v[ROUND]=Math.max(g('mouthPucker'),g('mouthFunnel'))
  v[STRETCH]=(g('mouthStretchLeft')+g('mouthStretchRight'))/2
  v[SHIFT]=g('mouthRight')-g('mouthLeft')
  v[PUFF]=g('cheekPuff')
 }
 // Görünmeyen kol dinlenme duruşuna döner (filtre yumuşatır); az önce görüldüyse bir an eski yerinde kalır.
 const rest=neutral()
 for(const side of [0,1]){
  if(!seen[side]){if(keep[side]&&prev)seen[side]=prev[SEEN+side]>.5?1:0;else for(let i=0;i<12;i++)v[ARM[side]+i]=rest[ARM[side]+i]}
  if(!seen[2+side]){
   if(keep[2+side]&&prev&&prev[SEEN+2+side]>.5){
    seen[2+side]=1
    const o=ARM[side]+6;v.set(prev.subarray(o,o+6),o)
   }else v.set(rest.subarray(HAND[side],HAND[side]+60),HAND[side])
  }
 }
 for(let i=0;i<5;i++)v[SEEN+i]=seen[i]
 v.fresh=fresh
 // Süzgeç, ters kinematikte büyüyen piksel hatasını giriş uzayında ayırır.
 v.source={pose:P,hands:owner,face:res.face,w:pw,h:ph,ref,calibrated:!!cal}
 if(!cal&&collapsed&&!hands.length)v.source.temple=[0,1].map(side=>{
  const p=I[15+side]
  if(!p||(p.visibility??1)<.45)return false
  const x=(p.x-ref.x)*pw/ref.ru*(side?-1:1)
  return x>.65&&x<1.7&&Math.abs(p.y-ref.y)*ph<ref.ru
 })
 return v
}
// Yüzün görüntüdeki yeri ve ölçüsü (yalnız el göründüğü karelerde res.ref olarak geri verilir).
function faceRef(lm,w=1,h=1){if(!(lm?.length>=468))return null;return {x:(lm[234].x+lm[454].x)/2,y:(lm[234].y+lm[454].y)/2,ru:Math.hypot((lm[234].x-lm[454].x)*w,(lm[234].y-lm[454].y)*h)/2}}
// Elin açık parmakları (vektörden): bit0 başparmak … bit4 serçe. Ölçü bilekten orta parmak köküne.
function fingers(v,side){
 const H=HAND[side],p=i=>i?[v[H+(i-1)*3],v[H+(i-1)*3+1],v[H+(i-1)*3+2]]:[0,0,0],d=(i,j)=>len(sub(p(i),p(j)))
 let mask=0
 for(let f=1;f<5;f++){const m=f*4+1,path=d(m,m+1)+d(m+1,m+2)+d(m+2,m+3)||1;if(d(m,m+3)/path>.8&&d(0,m+3)>d(0,m+1)*1.12)mask|=1<<f}
 if(d(4,17)>d(2,17)*1.05&&d(4,5)>.42)mask|=1
 let n=0;for(let f=0;f<5;f++)n+=mask>>f&1
 return {mask,n}
}
// Karakterin bileği (kök uzayında).
function shoulder(v,side){
 return [side?.245976:-.245976,.39114+.10*(v[LIFT+side]||0),.135*(v[DEPTH+side]||0)]
}
function wrist(v,side){
 const o=ARM[side],A=rotY(rotZ(shoulder(v,side),v[TORSO+1]),v[TORSO])
 A[1]+=.61541
 const u=norm(v.slice(o,o+3)),f=norm(v.slice(o+3,o+6))
 const scale=armScale(v,side)
 return A.map((a,k)=>a+(u[k]*AV.a+f[k]*AV.b)*scale)
}
// Elin yeri, okunur adla: başta, kulakta, ağızda, yüzde, yukarıda, yanda, önde, göğüste, aşağıda.
function where(v,side){
 const p=wrist(v,side),q=inHead(p),l=len(q)
 if(p[1]>1.74&&Math.abs(p[0])>.4&&v[ARM[side]+7]>.6)return 'yukarıda'
 if(l<1.45){
  if(q[1]>.5)return 'başta'
  if(Math.abs(q[0])>.7&&q[1]>-.6&&q[2]>-.86)return 'kulakta'
  if(q[1]<-.2&&q[2]<0&&Math.abs(q[0])<.8)return 'ağızda'
  return 'yüzde'
 }
 if(p[1]>AV.head[1]+.35)return 'yukarıda'
 if(Math.abs(p[0])>.72)return 'yanda'
 if(p[2]<-.55)return 'önde'
 if(p[1]<.72)return 'aşağıda'
 return 'göğüste'
}
// Başın dönüşü (derece): yaw + karakterin sağına, pitch + yukarı, roll + sağ omza yatık.
function headAngles(v){
 const [x,y,z,w]=[v[HEAD],v[HEAD+1],v[HEAD+2],v[HEAD+3]]
 const rot=p=>{const t=sc(cross([x,y,z],p),2);const c=cross([x,y,z],t);return [p[0]+w*t[0]+c[0],p[1]+w*t[1]+c[1],p[2]+w*t[2]+c[2]]}
 const f=rot([0,0,-1]),u=rot([0,1,0]),D=180/Math.PI
 const rt=norm(cross(f,[0,1,0]))
 return {yaw:Math.atan2(f[0],-f[2])*D,pitch:Math.asin(clamp(f[1],-1,1))*D,roll:Math.asin(clamp(dot(u,rt),-1,1))*D}
}
// Dönme matrisi sütunları (X,Y,Z) → dörtlü [x,y,z,w].
function quat(X,Y,Z){
 const m00=X[0],m10=X[1],m20=X[2],m01=Y[0],m11=Y[1],m21=Y[2],m02=Z[0],m12=Z[1],m22=Z[2],t=m00+m11+m22
 let q
 if(t>0){const s=.5/Math.sqrt(t+1);q=[(m21-m12)*s,(m02-m20)*s,(m10-m01)*s,.25/s]}
 else if(m00>m11&&m00>m22){const s=2*Math.sqrt(1+m00-m11-m22);q=[.25*s,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}
 else if(m11>m22){const s=2*Math.sqrt(1+m11-m00-m22);q=[(m01+m10)/s,.25*s,(m12+m21)/s,(m02-m20)/s]}
 else{const s=2*Math.sqrt(1+m22-m00-m11);q=[(m02+m20)/s,(m12+m21)/s,.25*s,(m10-m01)/s]}
 const l=Math.hypot(...q)||1;return q.map(x=>x/l)
}
// Son kabul edilen iskelete göre karşılaştır. İki uçta ±2 piksel hata
// olabilir. Bir önceki kareye bakmak yavaş ve sürekli hareketi yutardı.
function moved(a,b,part){
 if(!a||a.w!==b.w||a.h!==b.h||a.w<=1||a.h<=1)return true
 const far=(p,q,px=4.1)=>!p||!q||Math.abs(p.x-q.x)*b.w>px||Math.abs(p.y-q.y)*b.h>px
 if(part===HEAD){
  if(!a.face||!b.face)return a.face!==b.face
  return [10,33,133,263,362].some(i=>far(a.face.lm[i],b.face.lm[i]))
 }
 // Pozun z tahmini sabit görüntüde bile bütün kol boyunca kayıyor.
 // Görüntüde ekleme göre pay bırak, derinliği komşu kemiğe göre ölç.
 if(!!a.pose!==!!b.pose)return true
 if(b.pose){
  const p=a.pose.image,q=b.pose.image
  if(!p||!q||!q[12])return true
  const span=Math.hypot((q[11].x-q[12].x)*b.w,(q[11].y-q[12].y)*b.h)
  for(const [i,parent,tol,depthTol] of POSE_POINTS[part]){
   if(!p[i]&&!q[i])continue
   if(far(p[i],q[i],Math.max(4.1,span*tol))||((p[i].visibility??1)>.45)!==((q[i].visibility??1)>.45))return true
   const depth=w=>w?.[i]?.z-w?.[parent]?.z
   if(Math.abs(depth(a.pose.world)-depth(b.pose.world))>depthTol)return true
  }
 }
 if(part===TORSO)return false
 const side=part===ARM[0]?0:1,p=a.hands[side],q=b.hands[side]
 if(!p||!q)return p!==q
 if(!p.image||!q.image)return true
 for(let i=0;i<21;i++){
  if(far(p.image[i],q.image[i])||Math.abs(p.image[i].z-q.image[i].z)*b.w>4.1)return true
  const u=p.world?.[i],v=q.world?.[i]
  if(u&&v&&Math.max(Math.abs(u.x-v.x),Math.abs(u.y-v.y),Math.abs(u.z-v.z))>.018)return true
 }
 // Yakın çekim kol çözümü yalnız yüz merkezini ve yarıçapı kullanır.
 return !b.pose&&(a.ref&&b.ref?
  far(a.ref,b.ref)||Math.abs(a.ref.ru-b.ref.ru)>4.1:!!a.ref!==!!b.ref)
}
// Nokta, derinlik referansı, omuz genişliğinin oranı, metre.
const POSE_POINTS={
 [TORSO]:[[7,11,.08,.05],[8,12,.08,.05],[11,23,.035,.05],[12,24,.035,.05],[23,24,.08,.05],[24,23,.08,.05]],
 [ARM[0]]:[[13,11,.12,.08],[15,13,.12,.08]],
 [ARM[1]]:[[14,12,.12,.08],[16,14,.12,.08]]
}
// Büzme puanı dudaklar kapalı ve hareketsizken bile 0,7 oynayabiliyor.
// Dudak açıklığı ve enini yüz genişliğine göre karşılaştır.
function lips(src){
 const F=src?.face?.lm,r=src?.ref?.ru
 if(!F?.[291]||!F[61]||!F[13]||!F[14]||!r)return null
 return {width:Math.abs(F[61].x-F[291].x)*src.w/r,gap:Math.abs(F[13].y-F[14].y)*src.h/r,
  funnel:src.face.bs?.mouthFunnel||0}
}
// Küçük bir kısma da kapakların birbirine yaklaştığı görülüyorsa geçer.
function lidGap(src,side){
 const F=src?.face?.lm,r=src?.ref?.ru
 const top=F?.[side?159:386],bottom=F?.[side?145:374]
 return top&&bottom&&r?Math.abs(top.y-bottom.y)*src.h/r:NaN
}
function expressionMoved(i,v,target,lipAnchor,lip,lids){
 const d=Math.abs(v[i]-target[i])
 if(d<=.035)return false
 if(i===ROUND&&lip&&lipAnchor)return Math.abs(lip.width-lipAnchor.width)>.13||
  Math.abs(lip.gap-lipAnchor.gap)>.04||Math.abs(lip.funnel-lipAnchor.funnel)>.1||
  (v[i]>.9)!==(target[i]>.9)
 if(i===BLINK||i===BLINK+1){
  const side=i-BLINK
  return d>.21||Math.abs(lidGap(v.source,side)-lids[side])>.03
 }
 if(i===LOOK||i===LOOK+1||i===BROW||i===BROW_DIFF)return d>.12
 return i===JAW||d>.09
}
// Omuzları kaybolan yakın çekimde kararsız bilek tek karede kol kaldırmasın.
// Baş yanında kalırsa yaklaşık kulaklık konumu. Parmak algılandı sayılmaz.
function nearTemple(v,side){
 const s=side?1:-1,[u,f]=reach(side,[s*.46,1.38,-.16],[s*.85,-.6,.2])
 const y=norm([-s*.24,1,0]),x=orth([s*.6,0,.8],y)
 v.set([...u,...f,...y,...x],ARM[side])
 v[SEEN+side]=1
}
// Kol ve parmak blokları ayrı ayrı sol, sağ sırasındadır (12–155).
const armSide=i=>i<HAND[0]?Number(i>=ARM[1]):Number(i>=HAND[1])
// Titremeyi alır, hızlı harekette gecikme bırakmaz (One Euro süzgeci).
// f.lag: kol oynarken süzgecin gecikmesi (ms; hızla ağırlıklı), test sayfası gösterir. Hareket görülmeden NaN.
function filter(minCut=2.4,beta=3){
 let x=null,dx=null,t0=0,postureAnchor,faceAnchor,target,lipAnchor
 const armAnchor=[null,null],armMove=[false,false]
 const votes=[0,0],contact=[false,false],lids=[NaN,NaN]
 const alpha=(c,dt)=>1/(1+1/(2*Math.PI*c*dt))
 const f=(v,t,live)=>{
  if(v.lost){f.lag=NaN;return x||v}
  const src=v.source,lip=lips(src),start=!x||t-t0>.5
  for(let j=0;j<2;j++){
   armMove[j]=false
   if(start||!src?.temple){votes[j]=0;contact[j]=false}
   if(!src?.temple)continue
   if(src.temple[j]===contact[j])votes[j]=0
   else if(++votes[j]>=3){contact[j]=src.temple[j];votes[j]=0;armMove[j]=true}
   if(contact[j])nearTemple(v,j)
  }
  if(start){
   x=Float32Array.from(v);target=x.slice();dx=new Float32Array(N);t0=t;f.lag=NaN
   for(let j=0;j<2;j++)lids[j]=lidGap(src,j)
   postureAnchor=faceAnchor=src;armAnchor.fill(src);lipAnchor=lip;return x
  }
  const dt=Math.max(.008,t-t0);t0=t
  // Dörtlünün işareti çevrilirse aynı dönüş: en kısa yoldan git.
  if(v[0]*x[0]+v[1]*x[1]+v[2]*x[2]+v[3]*x[3]<0)for(let i=0;i<4;i++)v[i]=-v[i]
  // El, dirsek ve temas değişimi omuz/boyun gürültüsünü hedefe geçirmesin.
  const postureMove=!src||moved(postureAnchor,src,TORSO)
  if(postureMove)postureAnchor=src
  for(const j of sides){
   // Kısa kayıpta kolu son güvenilir el ile karşılaştırmaya devam et.
   if(live&&!live[ARM[j]]&&!contact[j]){
    armMove[j]=false
    if(postureMove)armAnchor[j]=null
    continue
   }
   armMove[j]=armMove[j]||postureMove||v.resume?.[ARM[j]]||moved(armAnchor[j],src,ARM[j])||
    v[SEEN+j]!==x[SEEN+j]||v[SEEN+2+j]!==x[SEEN+2+j]
   if(armMove[j])armAnchor[j]=src
  }
  const turn=Math.hypot(v[0]-target[0],v[1]-target[1],v[2]-target[2],v[3]-target[3])
  const headMove=!src||(!src.face?postureMove:turn>.032||
   (!src.face.m||turn>.012)&&moved(faceAnchor,src,HEAD))
  if(headMove)faceAnchor=src
  const ad=alpha(1,dt)
  for(let i=0;i<N;i++){
   if(i>=SEEN&&i<BASE){x[i]=v[i];continue}
   let move=!src||v.resume?.[i]
   if(!move){
    if(i<BLINK)move=headMove
    else if(i<TORSO||i>=SMILE&&i<LIFT)move=expressionMoved(i,v,target,lipAnchor,lip,lids)
    else if(i<ARM[0]||i>=LIFT)move=postureMove
    else move=armMove[armSide(i)]
   }
   if(move){
    target[i]=v[i]
    if(i===ROUND)lipAnchor=lip
    if(i===BLINK||i===BLINK+1)lids[i-BLINK]=lidGap(src,i-BLINK)
   }
   const delta=target[i]-x[i],d=delta/dt;dx[i]+=ad*(d-dx[i])
   // Gürültü tabanının üzerindeki sürekli hareketi ve hızlı göz kırpmayı izle.
   const speed=Math.abs(dx[i]),boost=clamp((speed-.35)*1.5,0,1)
   const arm=src?.calibrated&&i>=ARM[0]&&i<ARM[1]+6&&(i<ARM[0]+6||i>=ARM[1])
   const c=minCut+beta*speed*(1+(arm?1.9:1.6)*boost)+(i===BLINK||i===BLINK+1?9:0)
   x[i]+=Math.abs(delta)<.001?delta:alpha(c,dt)*delta
   if(i>=ARM[0]&&i<ARM[1]+6&&(i<ARM[0]+6||i>=ARM[1])){const m=Math.abs(dx[i])+.05;lag+=m*1000/(2*Math.PI*c);wsum+=m}
  }
  // Yalnız kol oynarken güncellenir; dururken süzgecin gecikmesi görünmez (titreme bastırılır).
  f.lag=wsum>2?lag/wsum:NaN;lag=wsum=0
  const q=Math.hypot(x[0],x[1],x[2],x[3])||1
  for(let i=0;i<4;i++)x[i]/=q
  return x
 }
 let lag=0,wsum=0;f.lag=NaN;f.reset=()=>{x=postureAnchor=faceAnchor=null;armAnchor.fill(null);f.lag=NaN}
 f.restore=(i,value,hold=false)=>{if(x){x[i]=value;dx[i]=0;if(!hold)target[i]=value}}
 return f
}
// Kayıp saatleri yalnız kamerada çalışır. Ham solve, fare ve bot işaretleri
// kare saatine ihtiyaç duymaz. Dönüş süresi kamera hızından bağımsızdır.
function tracker(smooth=filter()){
 const rest=neutral(),last=rest.slice(),at=new Float64Array(N).fill(-Infinity)
 const handSeen=[false,false],brows=[0,0],browAt=[-Infinity,-Infinity],resume=new Uint8Array(N)
 let previous=rest.slice(),lastFrame=-Infinity
 const weight=(time,stamp)=>{
  const k=clamp((time-stamp-150)/300,0,1)
  return k*k*(3-2*k)
 }
 const range=(a,n)=>Array.from({length:n},(_,i)=>a+i)
 // Ters yöne bakan iki vektörün doğrusal ortalaması sıfır olabilir.
 // Kol yönlerini yay boyunca, avucun iki eksenini tek dönüşle taşı.
 function relaxArm(out,o,t){
  if(!(t>0&&t<1))return
  const read=(v,i)=>norm(v.subarray(i,i+3))
  for(const i of [o,o+3]){
   const a=read(last,i),b=read(rest,i),angle=Math.acos(clamp(dot(a,b),-1,1))
   if(angle<.001)continue
   const tangent=angle>Math.PI-.001?orth(Math.abs(a[1])>.8?[1,0,0]:[0,-1,0],a):orth(b,a)
   out.set(sub(sc(a,Math.cos(angle*t)),sc(tangent,-Math.sin(angle*t))),i)
  }
  const palm=v=>{
   const y=read(v,o+6),x=orth(read(v,o+9),y)
   return quat(x,y,cross(x,y))
  }
  const a=palm(last),b=palm(rest)
  const q=mix(a,a.reduce((s,x,i)=>s+x*b[i],0)<0?b.map(x=>-x):b,t)
  const n=q.map(x=>x/(Math.hypot(...q)||1))
  out.set(rotate(n,axes[1]),o+6);out.set(rotate(n,axes[0]),o+9)
  for(let i=o;i<o+12;i++)smooth.restore(i,out[i])
 }
 function step(r,now,stalled=false){
  if(!stalled)lastFrame=now
  const empty=stalled||r.observed===false&&!r.faceSkipped
  const input=empty?{observed:false,hands:[]}:{...r,tracking:true,keep:[]}
  const raw=solve(input,previous),src=raw.source,I=src?.pose?.image
  const F=src?.face?.lm,live=new Uint8Array(N)
  const mark=(ok,...idx)=>{if(ok)for(const i of idx)live[i]=1}
  const face=F?.length>=468&&!r.faceSkipped,expression=face&&src.face.bs
  const head=face&&region(F,[10,152,234,454])
  const eyes=sides.map(j=>expression&&region(F,j?[33,133,159,145]:[263,362,386,374]))
  const brow=sides.map(j=>expression&&region(F,j?[70,105]:[300,334]))
  mark(head,0,1,2,3,SEEN+4)
  mark(eyes[0]&&eyes[1],LOOK,LOOK+1)
  mark(expression&&region(F,[13,14,61,291]),JAW,SMILE,SMILE+1,ROUND,STRETCH,SHIFT,PUFF)
  const shoulders=sides.map(j=>visible(I?.[11+j],.5))
  mark(shoulders.every(Boolean),TORSO,TORSO+1)
  mark(head&&shoulders.every(Boolean)&&visible(I?.[7])&&visible(I?.[8]),NECK)
  for(const j of sides){
   mark(eyes[j],BLINK+j)
   mark(shoulders[j],LIFT+j,DEPTH+j)
   const h=src?.hands[j],o=ARM[j]
   if(h)handSeen[j]=true
   // Poz tek başına ancak güvenilir bilek ve dirsekle yeterli. Bir kez
   // bulunan el kaybolduğunda pozun hayalî bileğine geçiş yapma.
   const poseOnly=!handSeen[j]&&shoulders[j]&&visible(I?.[13+j])&&visible(I?.[15+j])
   const arm=raw.fresh[j]&&(h&&(!I||shoulders[j])||poseOnly)
   mark(arm,...range(o,6),SEEN+j)
   mark(arm&&h,...range(o+6,6),SEEN+2+j)
   for(let k=0;k<5;k++){
    const ids=range(4*k+1,4)
    const L=h&&ids.slice(1).reduce((s,i)=>s+distance(h.world[i-1],h.world[i]),0)
    const expected=r.calibration?.fingers[j][k]
    mark(arm&&h&&region(h.image,ids)&&(!expected||L>expected*.45&&L<expected*1.8),...range(HAND[j]+12*k,12))
   }
  }
  raw.resume=resume
  const out=Float32Array.from(smooth(raw,now/1000,live))
  for(const j of sides)if(src?.temple?.[j]&&out[SEEN+j]&&!handSeen[j])mark(true,...range(ARM[j],12),SEEN+j)
  for(let i=0;i<N;i++){
   if(i===BROW||i===BROW_DIFF)continue
   if(live[i]&&Number.isFinite(out[i])){last[i]=out[i];at[i]=now;resume[i]=0;continue}
   const t=weight(now,at[i])
   if(t)resume[i]=1
   out[i]=i>=SEEN&&i<BASE?(t?0:last[i]):last[i]*(1-t)+rest[i]*t
   // Hareketin ortasında el bir kare kaybolursa dönüşte kalan yolu tamamla.
   const heldArm=!t&&i>=ARM[0]&&i<SEEN&&!live[ARM[armSide(i)]]
   smooth.restore(i,out[i],heldArm)
  }
  for(const o of ARM)if(!live[o])relaxArm(out,o,weight(now,at[o]))
  // Pakette iki kaş ortalama ve fark olarak tutulur.
  const values=sides.map(j=>{
   if(brow[j]){brows[j]=out[BROW]+(j?1:-1)*out[BROW_DIFF];browAt[j]=now}
   return brows[j]*(1-weight(now,browAt[j]))
  })
  out[BROW]=(values[0]+values[1])/2;out[BROW_DIFF]=(values[1]-values[0])/2
  if(!brow.every(Boolean)){smooth.restore(BROW,out[BROW]);smooth.restore(BROW_DIFF,out[BROW_DIFF])}
  const q=Math.hypot(...out.subarray(0,4))||1
  for(let i=0;i<4;i++)out[i]/=q
  previous=out
  return {raw,body:out}
 }
 return {step,idle:now=>now-lastFrame>150&&previous.some((x,i)=>x!==rest[i])?step({},now,true).body:null}
}
function pack(v){
 const size=v.subarray(BASE).some(x=>Math.abs(x)>.004)?N:BASE
 let s=''
 for(let i=0;i<size;i++)s+=String.fromCharCode(Math.round(clamp((v[i]-lo[i])/(hi[i]-lo[i]),0,1)*255))
 return typeof btoa!=='undefined'?btoa(s):Buffer.from(s,'latin1').toString('base64')
}
function unpack(b){
 try{const s=typeof atob!=='undefined'?atob(b):Buffer.from(b,'base64').toString('latin1');if(s.length!==BASE&&s.length!==N)return null
  const v=new Float32Array(N);for(let i=0;i<s.length;i++)v[i]=lo[i]+s.charCodeAt(i)/255*(hi[i]-lo[i]);return v}catch{return null}
}
// Kol kalkık mı? (bilek omuz-göğüs hizasının üstünde) Bot teknisyen bunu "anlatıyor" diye görür.
function busy(v){
 for(const side of [0,1]){if(!v[SEEN+side]&&!v[SEEN+2+side])continue;const o=ARM[side];if(v[o+1]*.28+v[o+4]*.27>-.22)return true}
 return false
}
return {scanner,scanSteps,validProfile,tracker,faceRef,fingers,wrist,shoulder,where,headAngles,AV,ARMK,armScale,reach,N,HEAD,BLINK,LOOK,JAW,BROW,TORSO,ARM,HAND,SEEN,BASE,SMILE,ROUND,STRETCH,SHIFT,PUFF,BROW_DIFF,LIFT,DEPTH,NECK,SIGNS,shape,neutral,sign,armPreset,solve,quat,filter,pack,unpack,busy,norm,cross,dot}
})()
if(typeof module!=='undefined')module.exports=Body

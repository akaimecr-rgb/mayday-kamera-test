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
function handTarget(dh,base,hand,ru,local,close=false){
 if(!hand)return base
 const w=hand.world[0],m=hand.world[9],p=local([w.x-m.x,w.y-m.y,m.z-w.z])
 if(len(p)<.025)return base
 const y=norm(p),q=sub(dh,sc(y,-clamp(len(p)/ru,.7,1.35)))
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
// Kamera sonucu → vektör. res: {pose:{world,image}, hands:[{world,image}], face:{lm,bs}, w, h}
// res.keep (isteğe bağlı): [sol kol, sağ kol, sol el, sağ el] kısa süre önce görüldüyse true; tek karelik kayıpta
// kol dinlenmeye düşüp titremesin diye önceki duruş korunur. Gerçekten görülenler v.fresh'te döner.
function solve(res,prev){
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
 const hands=(res.hands||[]).filter(h=>h.world?.length>=21&&h.image?.length>=21)
 if(prev&&(!P&&!hands.length&&!res.face||res.observed===false)){
  v.fresh=fresh;v.lost=true;return v
 }
 // Elleri kollara bağla: elin bilek görüntüsü hangi poz bileğine yakınsa (iki elde toplam uzaklık en az olan eşleşme).
 const owner=[null,null]
 if(P?.image?.length>=17){
  const d=(h,i)=>Math.hypot((P.image[i].x-h.image[0].x)*pw,(P.image[i].y-h.image[0].y)*ph)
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
  const W=P.world.map(a),vis=i=>(P.image?.[i]?.visibility??1)
  // El modelinin bileği poz modelininkinden isabetli: görüntüdeki yeri omuz ölçeğiyle poz uzayına taşınır.
  // Dirsek ya da bilek kadraj dışındayken (telefon yüze yakın) bile el görünüyorsa kol çözülür.
  if(P.image?.length>=17){
   const I=P.image,px=i=>[I[i].x*pw,I[i].y*ph],w11=P.world[11],w12=P.world[12]
   const dpx=Math.hypot(px(11)[0]-px(12)[0],px(11)[1]-px(12)[1]),dw=Math.hypot(w11.x-w12.x,w11.y-w12.y)
   if(dpx>8&&dw>.05){
    const k=dw/dpx,cx=(px(11)[0]+px(12)[0])/2,cy=(px(11)[1]+px(12)[1])/2,wx=(w11.x+w12.x)/2,wy=(w11.y+w12.y)/2
    for(const side of [0,1]){const h=owner[side];if(!h)continue
     const wi=15+side,z=P.world[wi].z
     W[wi]=a({x:wx+(h.image[0].x*pw-cx)*k,y:wy+(h.image[0].y*ph-cy)*k,z})}
   }
  }
  // Omuz çizgisindeki her eğim gövde dönüşü değildir. Kalça ortası ile
  // omuz ortası yana yatışı verir. Zıt derinlik hareketi dönüş, kalanı omuzdur.
  const sv=sub(W[12],W[11]),mid=mix(W[11],W[12],.5),ears=mix(W[7],W[8],.5)
  const hips=W[24]&&vis(23)>.45&&vis(24)>.45?mix(W[23],W[24],.5):null
  const spine=hips&&sub(mid,hips),trunk=spine&&spine[1]>.15
  if(vis(11)>.45&&vis(12)>.45&&len(sv)>.12){
   const lean=trunk?spine:sub(ears,mid)
   const dz=trunk?mid[2]-hips[2]:mid[2]-ears[2]
   const twist=Math.sign(sv[2])*Math.max(0,Math.abs(sv[2])-2*Math.abs(dz))
   v[TORSO]=clamp(Math.atan2(-twist,sv[0]),-.8,.8)
   v[TORSO+1]=clamp(Math.atan2(-lean[0],Math.max(.15,lean[1])),-.55,.55)
   const span=Math.max(.2,Math.hypot(sv[0],twist)),line=rotZ(rotY(sv,-v[TORSO]),-v[TORSO+1])
   const gap=rotZ(sub(ears,mid),-v[TORSO+1])[1]/span
  const rise=vis(7)>.45&&vis(8)>.45 ? .55-gap : 0
   const dead=x=>Math.sign(x)*clamp((Math.abs(x)-.012)*5,0,1)
   // Tek omuz öne geldiğinde kulakları geri çekme. Kalça varsa omuzların
   // gövdeden bağımsız hareketini referanstan çıkar.
   if(vis(7)>.45&&vis(8)>.45)v[NECK]=dead((ears[2]-(trunk?hips:mid)[2])/span+.047)
   for(const j of [0,1]){
    const side=(j-.5)/span
    v[LIFT+j]=dead(rise+side*line[1])
    v[DEPTH+j]=dead(dz/span+side*line[2])
   }
  }
  // Elin yeri kullanıcının başına ve omuzlarına göre ölçülür, karakterin başına ve omuzlarına taşınır.
  // Baş yakınındaki el başa göre (elini başına koyunca karakterin eli de başına gelir), uzaktaki el omuzlara göre.
  const yaw=v[TORSO],roll=v[TORSO+1],toBody=p=>rotZ(rotY(p,-yaw),-roll),toRoot=d=>rotY(rotZ(d,roll),yaw)
  const B=W.map(toBody),Su=sc([B[11][0]+B[12][0],B[11][1]+B[12][1],B[11][2]+B[12][2]],.5),wu=Math.max(.2,len(sub(B[12],B[11])))
  const Hu=[(B[7][0]+B[8][0])/2,(B[7][1]+B[8][1])/2,(B[7][2]+B[8][2])/2-.02],ru=Math.max(.05,len(sub(B[8],B[7]))/2)
  ;[[11,13,15],[12,14,16]].forEach(([s,e,w],side)=>{
   if(vis(w)<.45&&!owner[side])return
   const dh=sc(sub(B[w],Hu),1/ru),ds=sc(sub(B[w],Su),1/wu),near=clamp((2.6-len(dh))/1.2,0,1)
   const Th=outHead(dh),Ts=[AV.mid[0]+ds[0]*AV.w,AV.mid[1]+ds[1]*AV.w,AV.mid[2]+ds[2]*AV.w]
   // Omuz oranından bağımsız olarak düz bir insan kolu, karakterde de düz olsun.
   const delta=sub(B[w],B[s]),span=len(sub(B[e],B[s]))+len(sub(B[w],B[e]))
   const straight=vis(e)>=.5?clamp((len(delta)/(span||1)-.88)/.115,0,1):0
   const high=clamp((ds[1]-.6)*2,0,1)
   const extended=sub(AV.sh[side],sc(norm(delta),-(AV.a+AV.b)))
   const far=mix(Ts,extended,straight*clamp((len(delta)/wu-.85)*2,0,1))
   far[0]+=(side?1:-1)*high*.26
   far[1]+=high*.095
   const T=handTarget(dh,clearHead(mix(far,Th,near)),owner[side],ru,toBody)
   // Dirsek görünmüyorsa doğal yön: aşağı ve dışarı.
   const pole=vis(e)>=.5?norm(sub(B[e],B[s])):[side?.7:-.7,-.6,.25]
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
   const T=handTarget(dh,clearHead(mix(Ts,Th,near)),h,.08,p=>p,true)
   const [u,f]=reach(side,T,[side?.7:-.7,-.6,.25])
   v.set(u,ARM[side]);v.set(f,ARM[side]+3);seen[side]=fresh[side]=1
  }
 }
 for(const side of [0,1]){
  const h=owner[side];if(!h)continue
  const W=h.world.map(a),w0=W[0],ym=sub(W[9],w0),y=norm(ym),x=orth(sub(W[5],W[17]),y),z=cross(x,y),k=1/(len(ym)||1)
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
  const b=res.face.bs||{},g=k=>b[k]||0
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
 v.source={pose:P,hands:owner,face:res.face,w:pw,h:ph,ref}
 if(collapsed&&!hands.length)v.source.temple=[0,1].map(side=>{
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
function moved(a,b,head){
 if(!a||a.w!==b.w||a.h!==b.h||a.w<=1||a.h<=1)return true
 const far=(p,q,px=4.1)=>!p||!q||Math.abs(p.x-q.x)*b.w>px||Math.abs(p.y-q.y)*b.h>px
 if(head){
  if(!a.face||!b.face)return a.face!==b.face
  return [10,33,133,263,362].some(i=>far(a.face.lm[i],b.face.lm[i]))
 }
 // Pozun z tahmini sabit görüntüde bile bütün kol boyunca kayıyor.
 // Görüntüde ekleme göre pay bırak, derinliği komşu kemiğe göre ölç.
 if(!!a.pose!==!!b.pose||!!a.temple!==!!b.temple)return true
 if(b.pose){
  const p=a.pose.image,q=b.pose.image
  if(!p||!q||!q[12])return true
  const span=Math.hypot((q[11].x-q[12].x)*b.w,(q[11].y-q[12].y)*b.h)
  for(const [i,parent,tol,depthTol] of POSE_POINTS){
   if(!p[i]&&!q[i])continue
   if(far(p[i],q[i],Math.max(4.1,span*tol))||((p[i].visibility??1)>.45)!==((q[i].visibility??1)>.45))return true
   const depth=w=>w?.[i]?.z-w?.[parent]?.z
   if(Math.abs(depth(a.pose.world)-depth(b.pose.world))>depthTol)return true
  }
 }
 function changed(p,q){
  if(!p||!q)return p!==q
  if(!p.image||!q.image)return true
  for(let i=0;i<21;i++){
   if(far(p.image[i],q.image[i])||Math.abs(p.image[i].z-q.image[i].z)*b.w>4.1)return true
   const u=p.world?.[i],v=q.world?.[i]
   if(u&&v&&Math.max(Math.abs(u.x-v.x),Math.abs(u.y-v.y),Math.abs(u.z-v.z))>.018)return true
  }
  return false
 }
 for(let j=0;j<2;j++)if(changed(a.hands[j],b.hands[j]))return true
 // Yakın çekim kol çözümü yalnız yüz merkezini ve yarıçapı kullanır.
 return !b.pose&&b.hands.some(Boolean)&&(a.ref&&b.ref?
  far(a.ref,b.ref)||Math.abs(a.ref.ru-b.ref.ru)>4.1:!!a.ref!==!!b.ref)
}
// Nokta, derinlik referansı, omuz genişliğinin oranı, metre.
const POSE_POINTS=[[7,11,.08,.05],[8,12,.08,.05],[11,23,.035,.05],[12,24,.035,.05],
 [13,11,.12,.08],[14,12,.12,.08],[15,13,.12,.08],[16,14,.12,.08],[23,24,.08,.05],[24,23,.08,.05]]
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
// Titremeyi alır, hızlı harekette gecikme bırakmaz (One Euro süzgeci).
// f.lag: kol oynarken süzgecin gecikmesi (ms; hızla ağırlıklı), test sayfası gösterir. Hareket görülmeden NaN.
function filter(minCut=2.4,beta=3){
 let x=null,dx=null,t0=0,anchor,faceAnchor,target,lipAnchor
 const votes=[0,0],contact=[false,false],lids=[NaN,NaN]
 const alpha=(c,dt)=>1/(1+1/(2*Math.PI*c*dt))
 const f=(v,t)=>{
  if(v.lost){f.lag=NaN;return x||v}
  const src=v.source,lip=lips(src),start=!x||t-t0>.5
  let contactChanged=false
  for(let j=0;j<2;j++){
   if(start||!src?.temple){votes[j]=0;contact[j]=false}
   if(!src?.temple)continue
   if(src.temple[j]===contact[j])votes[j]=0
   else if(++votes[j]>=3){contact[j]=src.temple[j];votes[j]=0;contactChanged=true}
   if(contact[j])nearTemple(v,j)
  }
  if(start){
   x=Float32Array.from(v);target=x.slice();dx=new Float32Array(N);t0=t;f.lag=NaN
   for(let j=0;j<2;j++)lids[j]=lidGap(src,j)
   anchor=faceAnchor=src;lipAnchor=lip;return x
  }
  const dt=Math.max(.008,t-t0);t0=t
  // Dörtlünün işareti çevrilirse aynı dönüş: en kısa yoldan git.
  if(v[0]*x[0]+v[1]*x[1]+v[2]*x[2]+v[3]*x[3]<0)for(let i=0;i<4;i++)v[i]=-v[i]
  const bodyMove=!src||contactChanged||moved(anchor,src,false)||
   v.subarray(SEEN,SEEN+4).some((flag,j)=>flag!==x[SEEN+j])
  const turn=Math.hypot(v[0]-target[0],v[1]-target[1],v[2]-target[2],v[3]-target[3])
  const headMove=!src||(!src.face?bodyMove:turn>.032||
   (!src.face.m||turn>.012)&&moved(faceAnchor,src,true))
  if(bodyMove)anchor=src
  if(headMove)faceAnchor=src
  const ad=alpha(1,dt)
  for(let i=0;i<N;i++){
   if(i>=SEEN&&i<BASE){x[i]=v[i];continue}
   const expression=i>=BLINK&&i<TORSO||i>=SMILE&&i<LIFT
   if(!src||(i<4?headMove:expression?expressionMoved(i,v,target,lipAnchor,lip,lids):bodyMove)){
    target[i]=v[i]
    if(i===ROUND)lipAnchor=lip
    if(i===BLINK||i===BLINK+1)lids[i-BLINK]=lidGap(src,i-BLINK)
   }
   const delta=target[i]-x[i],d=delta/dt;dx[i]+=ad*(d-dx[i])
   // Gürültü tabanının üzerindeki sürekli hareketi ve hızlı göz kırpmayı izle.
   const speed=Math.abs(dx[i]),boost=clamp((speed-.35)*1.5,0,1)
   const c=minCut+beta*speed*(1+1.6*boost)+(i===BLINK||i===BLINK+1?9:0)
   x[i]+=Math.abs(delta)<.001?delta:alpha(c,dt)*delta
   if(i>=ARM[0]&&i<ARM[1]+6&&(i<ARM[0]+6||i>=ARM[1])){const m=Math.abs(dx[i])+.05;lag+=m*1000/(2*Math.PI*c);wsum+=m}
  }
  // Yalnız kol oynarken güncellenir; dururken süzgecin gecikmesi görünmez (titreme bastırılır).
  f.lag=wsum>2?lag/wsum:NaN;lag=wsum=0
  const q=Math.hypot(x[0],x[1],x[2],x[3])||1
  for(let i=0;i<4;i++)x[i]/=q
  return x
 }
 let lag=0,wsum=0;f.lag=NaN;f.reset=()=>{x=anchor=faceAnchor=null;f.lag=NaN}
 return f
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
return {faceRef,fingers,wrist,shoulder,where,headAngles,AV,ARMK,armScale,reach,N,HEAD,BLINK,LOOK,JAW,BROW,TORSO,ARM,HAND,SEEN,BASE,SMILE,ROUND,STRETCH,SHIFT,PUFF,BROW_DIFF,LIFT,DEPTH,NECK,SIGNS,shape,neutral,sign,armPreset,solve,quat,filter,pack,unpack,busy,norm,cross,dot}
})()
if(typeof module!=='undefined')module.exports=Body

// MAYDAY world.js: yalnız kamera testi için karakter ve takip parçaları
const fingerBar=new T.CylinderGeometry(1,1,1,7),fingerKnob=new T.SphereGeometry(1,9,7)
function makeHands(parent,skin){
 return [0,1].map(()=>{
  const g=group(parent),palm=new T.Mesh(fingerKnob,skin),bars=[],knobs=[]
  g.add(palm)
  for(let i=0;i<15;i++){const m=new T.Mesh(fingerBar,skin);g.add(m);bars.push(m)}
  for(let i=0;i<20;i++){const m=new T.Mesh(fingerKnob,skin);g.add(m);knobs.push(m)}
  g.visible=false
  return {g,palm,bars,knobs}
 })
}
function makeActor(parent,style){
 const rig={},materials={}
 for(let [id,par,xyz] of skeleton)rig[id]=group(par?rig[par]:parent,...xyz)
 const parts=Look.parts(style)
 for(let {slot,mat,bone,geo} of library){
  const material=materials[mat]??=makeMat(mat)
  const mesh=new T.Mesh(geo,material);rig[bone].add(mesh);mesh.visible=parts.has(slot)
 }
 for(let [f,c] of Object.entries(Look.colors(style)))materials[f]?.color.set(c)
 return {root:rig.root,rig,materials}
}
const CHAIN=[[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[9,10],[10,11],[11,12],[13,14],[14,15],[15,16],[17,18],[18,19],[19,20]]
const _bq=new T.Quaternion(),_bq2=new T.Quaternion(),_bv=new V(),_bw=new V(),_bm=new T.Matrix4(),_be=new T.Euler(),DOWN=new V(0,-1,0),UPY=new V(0,1,0)
const fingerPts=[...Array(21)].map(()=>new V())
function drive(a,hands,v,L=.139){
 const rig=a.rig,body=rig.body
 body.scale.setScalar(1);body.position.y=.61541
 rig.scarf.rotation.set(0,0,0);rig.pack.rotation.set(-.094,0,0)
 _be.set(0,v[Body.TORSO],v[Body.TORSO+1],'YXZ');body.quaternion.setFromEuler(_be)
 const qbi=body.quaternion.clone().invert()
 for(const side of [0,1]){
  const k=side?'R':'L',o=Body.ARM[side],sh=rig['shoulder.'+k],el=rig['elbow.'+k],paw=rig['paw.'+k]
  sh.position.fromArray(Body.shoulder(v,side))
  _bv.set(v[o],v[o+1],v[o+2]).normalize().applyQuaternion(qbi);sh.quaternion.setFromUnitVectors(DOWN,_bv)
  _bq.copy(body.quaternion).multiply(sh.quaternion).invert()
  _bv.set(v[o+3],v[o+4],v[o+5]).normalize().applyQuaternion(_bq);el.quaternion.setFromUnitVectors(DOWN,_bv)
  sh.scale.setScalar(Body.ARMK*Body.armScale(v,side));paw.quaternion.identity();paw.children.forEach(m=>{if(m.isMesh)m.visible=false})
 }
 _bq.set(v[0],v[1],v[2],v[3]).normalize();rig.head.quaternion.copy(qbi).multiply(_bq)
 rig.head.position.z=-.024+.115*(v[Body.NECK]||0)
 for(const j of [0,1]){
  const side=j?1:-1,gx=v[Body.LOOK],gy=v[Body.LOOK+1]
  const lid=rig['Lid.'+j]
  lid.scale.y=Math.max(.045,1-v[Body.BLINK+j]*1.12)
  lid.rotation.set(.18*gy,side*.15,0)
  // Göz akı ile üst kapağı ayrı döndür. Parıltı kapağın içinden çıkmasın.
  const up=Math.max(0,gy)
  for(const m of lid.children)if(m.isMesh&&m.material!==a.materials['Göz']){
   m.rotation.x=.36*up;m.position.z=-.008*up
  }
  const pupil=rig['Pupil.'+j]
  pupil.position.set(.038*gx,.018*gy-.006*up,-.002+.006*side*gx+.005*up)
  pupil.scale.y=1-.17*up
  const brow=rig[j?'Brow.R':'Brow.L'],value=v[Body.BROW]+side*(v[Body.BROW_DIFF]||0)
  brow.position.y=.109+value*.038;brow.rotation.z=side*(.05-.32*value)
 }
 // Aynı geometri diğer oyuncular ve menü ile ortak. Yalnız sürülen
 // karakterin ağız ve yanak yüzeylerini kopyala, her seferinde asıldan bük.
 const mouth=rig.Mouth,jaw=v[Body.JAW],round=v[Body.ROUND]||0,shift=v[Body.SHIFT]||0
 const left=v[Body.SMILE]||0,right=v[Body.SMILE+1]||0,smile=(left+right)*.5,puff=v[Body.PUFF]||0
 if(!a.faceParts){
  a.faceParts=[]
  for(const mesh of [...mouth.children,...rig.head.children]){
   if(!mesh.isMesh)continue
   const lip=mesh.parent===mouth
   if(!lip&&!['Ten • Kayısı','Allık','Çil'].some(k=>a.materials[k]===mesh.material))continue
   const original=mesh.geometry,copy=original.clone()
   original.computeBoundingBox()
   // Kabinde batchRigid sabit noktaları bir kez kopyalar. O katmandaki
   // parçayı sıfır ölçekle gizle ve aynı kemikte canlı yüzeyi çiz.
   let liveMesh=null
   if(mesh.layers.isEnabled(1)){
    liveMesh=new T.Mesh(copy,mesh.material);mesh.parent.add(liveMesh)
   }
   a.faceParts.push({mesh,liveMesh,original,copy,lip,oval:original.boundingBox.max.x<.05})
  }
 }
 const width=(1.28+.32*jaw+1.12*smile+.75*(v[Body.STRETCH]||0))*(1-.38*round)+.56*jaw*round
 const height=.20+1.72*jaw+.36*jaw*(1-jaw)+.35*smile+.51*round-.72*jaw*round
 mouth.scale.set(width,height,1)
 mouth.position.set(.052*shift,-.127-.026*jaw-.009*smile-.005*round,-.294-.019*round)
 for(const part of a.faceParts){
  const {mesh,liveMesh,original,copy,lip,oval}=part
  const active=mesh.visible&&(lip||puff>.01)
  if(liveMesh){
   mesh.scale.setScalar(active?0:1)
   liveMesh.visible=active
  }else mesh.geometry=active?copy:original
  if(!active)continue
  const key=lip?[width,height,left,right,shift].join():puff
  if(key===part.key)continue
  part.key=key
  const src=original.attributes.position,dst=copy.attributes.position
  for(let i=0;i<src.count;i++){
   const x=src.getX(i),y=src.getY(i),z=src.getZ(i)
   if(lip){
    const u=x/(oval?.042:.105),curve=(x<0?left:right)*u*u
    const dx=x*(oval?1:.52)
    dst.setXYZ(i,dx,y+(.040*curve-.009*smile)/height,z+1.15*((dx*width+.052*shift)**2-x*x))
   }else{
    const weight=puff*Math.exp(-(((Math.abs(x)-.20)/.098)**2+((y+.104)/.068)**2+((z+.204)/.14)**2))
    dst.setXYZ(i,x+.042*weight*Math.sign(x),y-.009*weight,z-.043*weight)
   }
  }
  dst.needsUpdate=true
 }
 a.root.updateMatrixWorld(true)
 for(const side of [0,1]){
  const h=hands[side],o=Body.ARM[side],H=Body.HAND[side]
  h.g.visible=true
  rig['paw.'+(side?'R':'L')].getWorldPosition(_bv);h.g.parent.worldToLocal(_bv);h.g.position.copy(_bv)
  const Y=new V(v[o+6],v[o+7],v[o+8]).normalize(),X=new V(v[o+9],v[o+10],v[o+11])
  if(Y.lengthSq()<.001)Y.set(0,1,0)
  X.addScaledVector(Y,-X.dot(Y))
  if(X.lengthSq()<.0001){X.set(Math.abs(Y.x)<.9?1:0,0,Math.abs(Y.x)<.9?0:1);X.addScaledVector(Y,-X.dot(Y))}
  X.normalize();const Z=new V().crossVectors(X,Y)
  _bm.makeBasis(X,Y,Z);h.g.quaternion.setFromRotationMatrix(_bm);h.g.scale.setScalar(L)
  fingerPts[0].set(0,0,0)
  for(let i=1;i<=20;i++)fingerPts[i].set(v[H+(i-1)*3],v[H+(i-1)*3+1],v[H+(i-1)*3+2])
  const p5=fingerPts[5],p17=fingerPts[17]
  h.palm.position.set((p5.x+p17.x)*.5*.9,(p5.y+p17.y)*.5*.55,(p5.z+p17.z)*.25)
  h.palm.scale.set(Math.max(.4,p5.distanceTo(p17)*.62),.58,.24)
  CHAIN.forEach(([i,j],n)=>{
   const m=h.bars[n],a2=fingerPts[i],b2=fingerPts[j],r=[.13,.11,.095][n%3]
   _bw.subVectors(b2,a2);const l=_bw.length()||.001
   m.position.addVectors(a2,b2).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UPY,_bw.divideScalar(l));m.scale.set(r,l,r)
  })
  h.knobs.forEach((m,n)=>{const r=[.13,.13,.115,.1][n%4];m.position.copy(fingerPts[n+1]);m.scale.setScalar(r)})
 }
}

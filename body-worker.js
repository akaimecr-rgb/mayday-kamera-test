// Klasik worker. MediaPipe'ın WASM yükleyicisi importScripts kullanır.
// Algılayıcı kurulumu, GPU/CPU yedeği ve kare seçimi oyunla ortaktır.
importScripts('body.js','bodycam.js')
let lastStatus=-Infinity
function status(){
 const {lib,step,notice,error,fellAll,gpuBroken}=cam,det={}
 for(const k in CAM_DET){
  // Model tamponunu ana iş parçacığına kopyalama.
  const {buf,...d}=cam.det[k]
  det[k]=d
 }
 lastStatus=performance.now()
 return {lib,step,notice,error,fellAll,gpuBroken,det}
}
cam.onStatus=()=>{if(performance.now()-lastStatus>80)postMessage({status:status()})}
cam.postResult=(res,now)=>{
 if(Object.values(cam.det).every(d=>d.state==='hata'))throw Error('Algılayıcılar çalışmadı')
 postMessage({res,now,t:cam.t,status:performance.now()-lastStatus>200?status():null})
}
self.onmessage=async({data:{init,bitmap,now}})=>{
 try{
  if(init){
   Object.assign(cam,init)
   cam.loading=true
   await camModels(cam.epoch)
   cam.loading=false
   postMessage({ready:true,status:status()})
  }else camProcess(bitmap,now,null)
 }catch(e){postMessage({fail:camErrText(e)})}
 finally{bitmap?.close()}
}

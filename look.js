// Karakter seçimi: her oyuncu kendi saçını, bıyığını, şapkasını, kıyafetini ve renklerini seçer.
// Seçim bu cihazda saklanır, ağda diğer koltuklara gider (server.cjs `look`).
// Slot adları rig.js parçalarıyla eşleşir (model/GOREV-1-KARAKTER.md).
const Look=(()=>{
 const OPTIONS=[
  ['Saç',['Kel','Kısa kıvırcık','Yana taralı','Dağınık','At kuyruğu','Afro']],
  ['Bıyık',['Yok','Pala bıyık','İnce kalem','Fırça','Sakal ve bıyık']],
  ['Şapka',['Yok','Pilot şapkası','Pilot şapkası ve gözlük','Telsiz kulaklığı','Deri uçuş başlığı','Yün bere']],
  ['Kıyafet',['Pilot ceketi','Teknisyen tulumu','Telsizci yeleği']],
  ['Gövde',['Tombul','Orta','Uzun ince']],
  ['İfade',['Şaşkın','Gülen','Uykulu']],
  ['Omuz',['Boş','Martı','Boyun yastığı']],
  ['Gözlük',['Yok','Yuvarlak gözlük']],
  ['Çanta',['Yok','Sırt çantası']]
 ]
 const COLORS=[
  ['Ten',['#ffd2b0','#f2b48c','#d9946a','#b06f47','#7f4a2c','#5a3320']],
  ['Saç rengi',['#2b1a12','#5a3420','#b5521e','#d9a441','#e9e2d0','#6b6b6b']],
  ['Kıyafet rengi',['#3d5a8a','#ffb110','#4262d4','#00a282','#c43c32','#3a3a44']],
  ['İkinci renk',['#f3c54b','#dd5224','#79d9fe','#98e166','#ffffff','#22262e']],
  ['Kravat / atkı',['#1f2d4f','#cd2822','#ee6a19','#a32846','#2e7d4f','#f3c54b']]
 ]
 const MAT={'Ten':'Ten • Kayısı','Saç rengi':'Saç','Kıyafet rengi':'Tulum','İkinci renk':'Şerit','Kravat / atkı':'Atkı'}
 // Bot ekip ve ilk açılış için hazır karakterler: pilot, telsizci, teknisyen.
 const CREW=[
  {Saç:1,Bıyık:1,Şapka:2,Kıyafet:0,Gövde:0,İfade:2,Omuz:1,Gözlük:0,Çanta:0,Ten:'#ffd2b0','Saç rengi':'#b5521e','Kıyafet rengi':'#3d5a8a','İkinci renk':'#f3c54b','Kravat / atkı':'#1f2d4f'},
  {Saç:2,Bıyık:0,Şapka:3,Kıyafet:2,Gövde:2,İfade:0,Omuz:0,Gözlük:1,Çanta:0,Ten:'#d9946a','Saç rengi':'#2b1a12','Kıyafet rengi':'#4262d4','İkinci renk':'#79d9fe','Kravat / atkı':'#ee6a19'},
  {Saç:3,Bıyık:4,Şapka:5,Kıyafet:1,Gövde:1,İfade:1,Omuz:2,Gözlük:0,Çanta:1,Ten:'#f2b48c','Saç rengi':'#5a3420','Kıyafet rengi':'#00a282','İkinci renk':'#98e166','Kravat / atkı':'#a32846'}
 ]
 function clean(o,fallback=CREW[0]){
  const out={}
  for(const [k,list] of OPTIONS){const v=o?.[k];out[k]=Number.isInteger(v)&&v>=0&&v<list.length?v:fallback[k]}
  for(const [k] of COLORS){const v=o?.[k];out[k]=typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v:fallback[k]}
  return out
 }
 // Görünür slotlar. Şapka varken saçın şapka altı sürümü (SaçŞ.N); kulaklık saçı ezmez.
 function parts(o){
  const hat=o.Şapka>0&&o.Şapka!==3
  return new Set(['Temel',(hat?'SaçŞ.':'Saç.')+o.Saç,'Bıyık.'+o.Bıyık,'Şapka.'+o.Şapka,'Kıyafet.'+o.Kıyafet,'Kıyafet.'+o.Kıyafet+'.'+o.Gövde,'Gövde.'+o.Gövde,'İfade.'+o.İfade,'Omuz.'+o.Omuz,...(o.Gözlük?['Gözlük']:[]),...(o.Çanta?['Çanta']:[])])
 }
 const colors=o=>Object.fromEntries(COLORS.map(([k])=>[MAT[k],o[k]]))
 let mine
 try{mine=clean(JSON.parse(localStorage.maydayLook||'null'),CREW[0])}catch{mine=clean(null)}
 const save=()=>{try{localStorage.maydayLook=JSON.stringify(mine)}catch{}}
 return {OPTIONS,COLORS,CREW,clean,parts,colors,get mine(){return mine},set mine(v){mine=clean(v);save()}}
})()
if(typeof module!=='undefined')module.exports=Look

// Menüdeki "Karakterim" ekranı. Sağdaki menü sahnesinde ortadaki karakter canlı değişir.
function lookScreen(){
 const o=Look.mine
 const row=([k,list])=>'<div class="lk-row"><span>'+k+'</span>'+btn('‹',"lookStep('"+k+"',-1)")+'<b>'+list[o[k]]+'</b>'+btn('›',"lookStep('"+k+"',1)")+'</div>'
 const sw=([k,list])=>'<div class="lk-row"><span>'+k+'</span><div class="lk-sw">'+list.map(c=>'<button style="background:'+c+'" class="'+(o[k]===c?'lit':'')+'" aria-label="'+k+' '+c+'" onclick="lookColor(\''+k+'\',\''+c+'\')"></button>').join('')+'<input type="color" value="'+o[k]+'" oninput="lookColor(\''+k+'\',this.value,1)"></div></div>'
 ui.innerHTML='<section class="panel lookpanel"><small>MUZ CUMHURİYETİ　/　KARAKTERİM</small><h2>Karakterini yap</h2>'+Look.OPTIONS.map(row).join('')+Look.COLORS.map(sw).join('')+'<div class="lk-end">'+btn('Rastgele','lookRandom()')+btn('Tamam','lookDone()','go')+'</div><p class="fine">Seçimin bu cihazda saklanır; arkadaşlarınla uçarken herkes seni böyle görür.</p></section>'
 window.muzWear?.(0,Look.mine)
}
function lookStep(k,d){const n=Look.OPTIONS.find(x=>x[0]===k)[1].length,o={...Look.mine};o[k]=(o[k]+d+n)%n;Look.mine=o;lookScreen()}
function lookColor(k,c,live){Look.mine={...Look.mine,[k]:c};if(live)window.muzWear?.(0,Look.mine);else lookScreen()}
function lookRandom(){const o={};for(const [k,l] of Look.OPTIONS)o[k]=Math.floor(Math.random()*l.length);for(const [k,l] of Look.COLORS)o[k]=l[Math.floor(Math.random()*l.length)];Look.mine=o;lookScreen()}
function lookDone(){Look.CREW.forEach((c,i)=>window.muzWear?.(i,c));home()}

// rig.js (MuzRig) çözücü: [iskelet, renkler, parçalar]; parça = [slot, malzeme, kemik, pos(Int16/14000), nrm(Int8/127), idx(Uint16)] base64.
Look.build=T=>{
 const [skeleton,shades,raw]=MuzRig
 const bytes=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}
 const library=raw.map(([slot,mat,bone,p,n,x])=>{
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(p)),v=>v/14000),3))
  geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(new Int8Array(bytes(n)),v=>v/127),3))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes(x)),1))
  geo.computeBoundingSphere()
  return {slot,mat,bone,geo}
 })
 const shine={Altın:[.75,.32],Pirinç:[.7,.36],Nikel:[.8,.28],Cam:[.1,.08],Parıltı:[0,.2],Göz:[0,.25],Mine:[.2,.3],Deri:[0,.55],Kauçuk:[0,.85]}
 const material=mat=>{const [m,r]=shine[mat]||[0,.72];return new T.MeshStandardMaterial({color:new T.Color(...shades[mat]),metalness:m,roughness:r})}
 return {skeleton,shades,library,material}
}

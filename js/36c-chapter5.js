/* BOIS.IO · 36c-chapter5.js — Capítulo V Remastered · El portal liminal y los Poolrooms
   Requiere: capítulo IV completado (ch4_complete) y cruzar el portal liminal en la orilla del lago.
   Flujo: portal en la orilla → laberinto prediseñado de Poolrooms con luces de checkpoint (vacía → piscina pequeña → cielo reflejado) → santuario con las 5 palabras → Katherin.
   Banderas guardadas: ch5_entered, ch5_empty, ch5_small, ch5_sky, ch5_photo, ch5_complete. */
try{(()=>{
 const _noFlags={},FL=()=>(typeof STORY!=='undefined'&&STORY&&STORY.flags)?STORY.flags:_noFlags,active=()=>!!FL().ch4_complete&&!FL().ch5_complete;
 const hs=(a,b)=>{const s=Math.sin(a*127.1+b*311.7+7.7)*43758.5453;return s-Math.floor(s)};
 const C5={pts:[],built:false,cbAdded:false,tx:0,tz:0,near:'',markers:[],rings:[],roomProps:[],buoy:null,skyDisc:null,tg:null,lampGlow:null,shaft:null,kat:null,enterTimer:0,portal:null,portalVeil:null,portalRing:null,portalBeam:null,portalPt:null,portalNear:false,portalCd:0};
 const cine=(lines,cb,opts)=>{const loc=cinBox.querySelector('.cin-location'),old=loc?loc.textContent:'';if(loc)loc.textContent='CAPÍTULO V · LABERINTO LIMINAL';
  playCinematic(lines,()=>{if(loc)loc.textContent=old||'PARQUE DE LOS CISNES';if(cb)cb()},opts||{})};
 const ROOMS=['ch5_empty','ch5_small','ch5_sky'],roomsN=()=>ROOMS.filter(f=>FL()[f]).length;
 const roomsDone=()=>roomsN()===3;
 const cpStage=()=>{const f=FL();return f.ch5_photo||f.ch5_complete?4:f.ch5_sky?3:f.ch5_small?2:f.ch5_empty?1:0};
 const syncCheckpoints=()=>{window.__boisPrSetCheckpoint?.(cpStage())};

 // ---------- v152 · sonido del capítulo (acentos MUY suaves; el ambiente de fondo vive en 18-poolrooms.js) ----------
 const SV=.03;
 const sting=(freqs,vol,dur,gap)=>{try{const C=AU.ctx;if(!C||!AU.on||!PR.on)return;const t0=C.currentTime;freqs.forEach((f,i)=>{const o=C.createOscillator(),g=C.createGain(),lp=C.createBiquadFilter(),t=t0+i*(gap||.2);
   o.type='sine';o.frequency.value=f;lp.type='lowpass';lp.frequency.value=1800;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
   o.connect(lp);lp.connect(g);g.connect(C.destination);o.onended=()=>{try{o.disconnect();lp.disconnect();g.disconnect()}catch(e){typeof __bw==='function'&&__bw('36c-chapter5#1',e)}};o.start(t);o.stop(t+dur+.1)})}catch(e){typeof __bw==='function'&&__bw('36c-chapter5#2',e)}};
 // señal de la luz activa más cercana: batido lento que crece al acercarte; se apaga sola al salir
 const BC={n:null,offTimer:0};
 function beaconSnd(d){const C=AU.ctx;if(!C)return;const want=AU.on&&PR.on&&S.on&&!CIN.on&&!window.__boisGuideOverlayOpen&&!window.__boisEmojiOpen&&!document.hidden&&isFinite(d)&&d<28?SV*.7*Math.pow(1-d/28,2):0;
  if(!BC.n){if(want<.0005)return;if(BC.offTimer){clearTimeout(BC.offTimer);BC.offTimer=0}const g=C.createGain(),lp=C.createBiquadFilter(),os=[392,394.2,588].map(f=>{const o=C.createOscillator();o.type='sine';o.frequency.value=f;o.connect(lp);o.start();return o});
   g.gain.value=0;lp.type='lowpass';lp.frequency.value=1100;lp.connect(g);g.connect(C.destination);BC.n={g,lp,os}}
  BC.n.g.gain.setTargetAtTime(want,C.currentTime,.35)}
 function beaconOff(){const n=BC.n,C=AU.ctx;if(!n||!C)return;BC.n=null;n.g.gain.setTargetAtTime(0,C.currentTime,.2);if(BC.offTimer)clearTimeout(BC.offTimer);BC.offTimer=setTimeout(()=>{BC.offTimer=0;try{n.os.forEach(o=>o.stop());n.g.disconnect();n.lp.disconnect()}catch(e){typeof __bw==='function'&&__bw('36c-chapter5#3',e)}},900)}

 // ---------- portal liminal en tierra firme (orilla del lago) ----------
 let lk=null;
 const lakePt=()=>{if(lk)return lk;let b=1e9,bx=0,bz=0;for(let x=-480;x<=480;x+=16)for(let z=-480;z<=480;z+=16){const h=hAt(x,z);if(h<b){b=h;bx=x;bz=z}}return lk={x:bx,z:bz}};
 function portalPt(){
  if(C5.portalPt)return C5.portalPt;
  const lp=lakePt(),wl=typeof WL==='number'?WL:1.4,nb=typeof nearB==='function'?nearB:()=>false;
  let best=null,bestScore=1e9;
  // Busca una orilla seca despejada mirando hacia el sur/parque (cerca del lago)
  for(let ang=0;ang<6.283;ang+=.16){
   for(let r=18;r<=160;r+=3){
    const x=lp.x+Math.cos(ang)*r,z=lp.z+Math.sin(ang)*r,h=hAt(x,z);
    if(h>=wl+.95&&h<=wl+3.4&&!nb(x,z)){
     const dx=x-lp.x,dz=z-lp.z,yaw=Math.atan2(dx,dz);
     const dirPref=Math.abs(Math.atan2(Math.sin(ang-1.15),Math.cos(ang-1.15)));
     const score=r*.25+dirPref*22;
     if(score<bestScore){bestScore=score;best={x,z,y:h,yaw,fx:Math.sin(yaw),fz:Math.cos(yaw)}}
     break;
    }
   }
  }
  return C5.portalPt=best||{x:lp.x+26,z:lp.z+26,y:Math.max(wl+1,hAt(lp.x+26,lp.z+26)),yaw:.78,fx:.7,fz:.7};
 }
 function ensurePortal(){
  if(C5.portal||typeof scene==='undefined'||!scene||typeof THREE==='undefined'||typeof THREE.BoxGeometry!=='function')return;
  try{
   const pt=portalPt(),grp=new THREE.Group();
   grp.position.set(pt.x,pt.y-.08,pt.z);grp.rotation.y=pt.yaw;
   const tileMat=new THREE.MeshStandardMaterial({color:0xebf4f5,roughness:.28,metalness:.08});
   const trimMat=new THREE.MeshStandardMaterial({color:0xb8dde2,roughness:.38,metalness:.18});
   const veilMat=new THREE.MeshBasicMaterial({color:0x7ee9f8,transparent:true,opacity:.48,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
   const coreVeilMat=new THREE.MeshBasicMaterial({color:0xd8fbff,transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
   const pad=new THREE.Mesh(new THREE.BoxGeometry(3.1,.18,1.5),trimMat);pad.position.set(0,.09,0);grp.add(pad);
   for(const sx of[-1.12,1.12]){
    const col=new THREE.Mesh(new THREE.BoxGeometry(.34,2.85,.42),tileMat);col.position.set(sx,1.45,0);col.castShadow=col.receiveShadow=true;grp.add(col);
    const base=new THREE.Mesh(new THREE.BoxGeometry(.44,.22,.52),trimMat);base.position.set(sx,.2,0);grp.add(base);
   }
   const lintel=new THREE.Mesh(new THREE.BoxGeometry(2.7,.36,.52),tileMat);lintel.position.set(0,2.95,0);lintel.castShadow=true;grp.add(lintel);
   const veil=new THREE.Mesh(new THREE.PlaneGeometry(1.9,2.62),veilMat);veil.position.set(0,1.46,0);grp.add(veil);
   const veil2=new THREE.Mesh(new THREE.PlaneGeometry(1.45,2.22),coreVeilMat);veil2.position.set(0,1.46,.02);grp.add(veil2);
   const beam=new THREE.Mesh(new THREE.CylinderGeometry(.62,.95,18,16,1,true),new THREE.MeshBasicMaterial({color:0x88ebff,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
   beam.position.set(0,9.5,0);grp.add(beam);
   const ring=new THREE.Mesh(new THREE.RingGeometry(1.25,1.46,32),new THREE.MeshBasicMaterial({color:0x9fefff,transparent:true,opacity:.44,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
   ring.rotation.x=-Math.PI/2;ring.position.set(0,.2,0);grp.add(ring);
   grp.visible=!!FL().ch4_complete&&!PR.on&&!(window.__boisCh6&&window.__boisCh6.on);
   scene.add(grp);
   C5.portal=grp;C5.portalVeil=veil;C5.portalRing=ring;C5.portalBeam=beam;
  }catch(e){typeof __bw==='function'&&__bw('36c-chapter5#portal',e)}
 }
 function enterPortal(){
  if(PR.on||CIN.on||performance.now()<C5.portalCd)return;
  const pt=portalPt();
  C5.portalCd=performance.now()+2600;C5.portalNear=false;
  const ret=[pt.x+pt.fx*3.0,pt.z+pt.fz*3.0];
  PR.enter(ret,pt.yaw);
 }
 window.__boisCh5EnterPortal=enterPortal;

 // ---------- elección de salas según la arquitectura del laberinto ----------
 function pickCells(){const g=PR.geo;
  if(g.rooms){return g.rooms}
  const L=[],sc=(g.N/2|0);
  for(let i=0;i<g.N;i++)for(let j=0;j<g.N;j++){if(i===sc&&j===sc)continue;L.push({i,j,k:g.ty(i,j),d:Math.max(Math.abs(i-sc),Math.abs(j-sc))*100+Math.hypot(i-sc,j-sc)})}
  L.sort((a,b)=>a.d-b.d);const used=new Set();
  const pick=(...ps)=>{for(const f of ps){const c=L.find(c=>!used.has(c)&&f(c));if(c){used.add(c);return c}}const c=L.find(c=>!used.has(c));used.add(c);return c};
  return{empty:pick(c=>c.k===0),small:pick(c=>c.k===1,c=>c.k===2),sky:pick(c=>c.k===3),table:pick(c=>c.k===0&&c.d>=200,c=>c.k===0),
   note_steven:pick(c=>c.k===0||c.k===1),note_sara:pick(c=>c.k===0||c.k===1),note_valeria:pick(c=>c.k===0||c.k===1),note_prof:pick(c=>c.k===0||c.k===1)}}
 window.__boisCh5Pts=C5.pts;
 const OFF=[[0,0],[2.2,0],[-2.2,0],[0,2.2],[0,-2.2],[3.2,3.2],[-3.2,3.2],[3.2,-3.2],[-3.2,-3.2],[5,0],[-5,0],[0,5],[0,-5]];
 function centre(c){const g=PR.geo,x=g.O+c.i*g.CW+g.CW/2,z=g.O+c.j*g.CW+g.CW/2;for(const o of OFF)if(!g.hit(x+o[0],z+o[1]))return{x:x+o[0],z:z+o[1]};return{x,z}}

 // ---------- fotografía: la hoja de las 5 palabras ----------
 const PHOTO_DATA=BOIS_CH5_PHOTO;
 let PHOTO_IMG=null,PHOTO_CANVAS=null,PHOTO_TEX=null;
 function photoCanvas(){
  if(PHOTO_CANVAS)return PHOTO_CANVAS;
  const w=480,h=360,c=document.createElement('canvas');c.width=w;c.height=h;PHOTO_CANVAS=c;
  const x=c.getContext('2d');x.fillStyle='#efe6d2';x.fillRect(0,0,w,h);
  x.fillStyle='#b8a58e';x.fillRect(18,18,w-36,h-36);
  PHOTO_IMG=new Image();
  PHOTO_IMG.onload=()=>{x.clearRect(0,0,w,h);x.drawImage(PHOTO_IMG,0,0,w,h);if(PHOTO_TEX)PHOTO_TEX.needsUpdate=true};
  PHOTO_IMG.src=PHOTO_DATA;
  return c;
 }
 function ensureKat(){
  if(C5.kat||!PR.scene||!window.__katherin)return;
  const k=window.__katherin.clone(true),rm=[];
  k.traverse(o=>{if(o!==k&&o.userData&&o.userData.isBenchBook)rm.push(o)});
  for(const o of rm)o.parent&&o.parent.remove(o);
  for(const ch of k.children)if(ch&&ch.isGroup&&!(ch.userData&&ch.userData.isBenchBook))ch.visible=true;
  const bm=new THREE.MeshStandardMaterial({color:0xf1f5f6,roughness:.38,metalness:.06}),lgm=new THREE.MeshStandardMaterial({color:0x4b585c,roughness:.5,metalness:.3});
  const bench=new THREE.Mesh(new THREE.BoxGeometry(1.16,.12,.48),bm);bench.position.set(0,.48,0);k.add(bench);
  const legGeo=new THREE.BoxGeometry(.08,.44,.42);
  for(const sx of[-.48,.48]){const l=new THREE.Mesh(legGeo,lgm);l.position.set(sx,.22,0);k.add(l)}
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.76,16),new THREE.MeshBasicMaterial({color:0x050b0d,transparent:true,opacity:.32,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.set(0,.012,.14);k.add(sh);
  k.visible=false;PR.scene.add(k);C5.kat=k;
 }

 // ---------- construcción de la escena (una sola vez, durante precarga) ----------
 function build(){if(C5.built||!PR.geo||!PR.scene)return;C5.built=true;
  const g=PR.geo,sc=PR.scene,cells=pickCells(),def=[['empty','ch5_empty','Sala vacía'],['small','ch5_small','Piscina diminuta'],['sky','ch5_sky','Cielo reflejado']];
  const ad={transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false};
  const mCoreGeo=new THREE.OctahedronGeometry(.32),mHaloGeo=new THREE.SphereGeometry(.86,14,10),mBeamGeo=new THREE.CylinderGeometry(.22,.22,g.WH,12,1,true),mRingGeo=new THREE.RingGeometry(.48,.66,24);
  const mCoreMat=new THREE.MeshBasicMaterial({color:0xe8fcff,fog:false}),mHaloMat=new THREE.MeshBasicMaterial(Object.assign({color:0x7fd8ff,opacity:.22},ad)),mBeamMat=new THREE.MeshBasicMaterial(Object.assign({color:0x7fd8ff,opacity:.2,side:THREE.DoubleSide},ad)),mRingMat=new THREE.MeshBasicMaterial(Object.assign({color:0xa8ebff,opacity:.38,side:THREE.DoubleSide},ad));
  for(const[k,flag,name]of def){
   const p=centre(cells[k]),fy=g.fyAt(p.x,p.z),gr=new THREE.Group();
   gr.add(new THREE.Mesh(mCoreGeo,mCoreMat),new THREE.Mesh(mHaloGeo,mHaloMat));
   const bm=new THREE.Mesh(mBeamGeo,mBeamMat);bm.position.y=-1.4+g.WH*.5;gr.add(bm);
   const rg=new THREE.Mesh(mRingGeo,mRingMat);rg.rotation.x=-Math.PI/2;rg.position.y=-1.34;gr.add(rg);C5.rings.push(rg);
   gr.position.set(p.x,fy+1.4,p.z);gr.userData={y0:fy+1.4,ph:Math.random()*6,flag};
   sc.add(gr);C5.markers.push(gr);C5.pts.push({id:k,flag,name,x:p.x,z:p.z,m:gr,run:()=>room(k)});
  }
  {const ep=centre(cells.empty),efy=g.fyAt(ep.x,ep.z),es=new THREE.Mesh(new THREE.CircleGeometry(2.1,24),new THREE.MeshBasicMaterial({color:0x9bdde8,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false}));
   es.rotation.x=-Math.PI/2;es.position.set(ep.x,efy+.012,ep.z);sc.add(es);C5.roomProps.push(es)}
  {const cx=g.O+cells.small.i*g.CW+g.CW*.5,cz=g.O+cells.small.j*g.CW+g.CW*.5,wy=g.PY-.43;
   const buoy=new THREE.Mesh(new THREE.TorusGeometry(.42,.11,10,22),new THREE.MeshStandardMaterial({color:0x96d2e4,roughness:.35,metalness:.05}));
   buoy.rotation.x=Math.PI/2;buoy.position.set(cx,wy,cz);buoy.userData.y0=wy;sc.add(buoy);C5.buoy=buoy;C5.roomProps.push(buoy)}
  {const sp=centre(cells.sky),cx=g.O+cells.sky.i*g.CW+g.CW*.5,cz=g.O+cells.sky.j*g.CW+g.CW*.5,wy=g.PY-.435;
   const sg=new THREE.Group(),d1=new THREE.Mesh(new THREE.CircleGeometry(2.6,24),new THREE.MeshBasicMaterial({color:0xffbe82,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false})),d2=new THREE.Mesh(new THREE.RingGeometry(1.4,2.8,24),new THREE.MeshBasicMaterial({color:0xff9666,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false}));
   d1.rotation.x=-Math.PI/2;d2.rotation.x=-Math.PI/2;d2.position.y=.005;sg.add(d1,d2);sg.position.set(cells.sky.k===3?cx:sp.x,wy,cells.sky.k===3?cz:sp.z);sc.add(sg);C5.skyDisc=sg;C5.roomProps.push(sg)}

  // mesa del santuario con la hoja de las 5 palabras, sillas, lámpara cálida y haz dorado
  const t=centre(cells.table),fy=g.fyAt(t.x,t.z),tg=new THREE.Group();tg.position.set(t.x,fy,t.z);C5.tx=t.x;C5.tz=t.z;C5.tg=tg;
  const wood=new THREE.MeshStandardMaterial({color:0x6b4a2f,roughness:.82}),cush=new THREE.MeshStandardMaterial({color:0x2b3c42,roughness:.9}),brass=new THREE.MeshStandardMaterial({color:0xc9a35b,roughness:.32,metalness:.75}),shadeMat=new THREE.MeshStandardMaterial({color:0xffe6b3,emissive:0xffc978,emissiveIntensity:.85,roughness:.4});
  const bx=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat||wood);m.position.set(x,y,z);tg.add(m);return m};
  bx(2.2,.08,1.1,0,.82,0);for(const sx of[-1,1])for(const sz of[-1,1])bx(.08,.8,.08,sx*1.02,.4,sz*.47);
  for(const cx of[-.55,.55]){bx(.5,.06,.5,cx,.46,1.15);bx(.44,.04,.44,cx,.50,1.15,cush);bx(.5,.5,.05,cx,.74,1.4);bx(.06,.44,.06,cx-.2,.22,1.3);bx(.06,.44,.06,cx+.2,.22,1.3)}
  const tsh=new THREE.Mesh(new THREE.CircleGeometry(1.55,20),new THREE.MeshBasicMaterial({color:0x050b0d,transparent:true,opacity:.28,depthWrite:false}));tsh.rotation.x=-Math.PI/2;tsh.position.set(0,.01,.28);tg.add(tsh);
  const lb=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.04,14),brass);lb.position.set(.74,.88,-.24);
  const ls=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.28,10),brass);ls.position.set(.74,1.02,-.24);
  const lsh=new THREE.Mesh(new THREE.CylinderGeometry(.1,.17,.16,14,1,true),shadeMat);lsh.position.set(.74,1.16,-.24);
  tg.add(lb,ls,lsh);
  const tex=new THREE.CanvasTexture(photoCanvas());tex.encoding=THREE.sRGBEncoding;PHOTO_TEX=tex;
  const frame=new THREE.Mesh(new THREE.BoxGeometry(.56,.014,.44),new THREE.MeshStandardMaterial({color:0xf0e7d6,roughness:.75}));frame.rotation.y=.18;frame.position.set(0,.864,.05);tg.add(frame);
  const ph=new THREE.Mesh(new THREE.PlaneGeometry(.49,.365),new THREE.MeshBasicMaterial({map:tex}));ph.rotation.set(-Math.PI/2,0,.18);ph.position.set(0,.873,.05);tg.add(ph);
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(1.45,1.15),new THREE.MeshBasicMaterial({color:0xffe3a8,transparent:true,opacity:.26,blending:THREE.AdditiveBlending,depthWrite:false}));gl.rotation.x=-Math.PI/2;gl.position.set(.12,.862,.02);tg.add(gl);C5.lampGlow=gl;
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,g.WH-.4,16,1,true),new THREE.MeshBasicMaterial({color:0xffd998,transparent:true,opacity:.11,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));sh.position.set(0,(g.WH-.4)/2,0);tg.add(sh);C5.shaft=sh;
  sc.add(tg);
  ensureKat();
  C5.pts.push({id:'table',flag:'ch5_complete',name:'Mesa de las cinco palabras',x:t.x,z:t.z,fy,run:()=>table(t,fy)});

  // 4 ecos opcionales en ramales laterales del laberinto
  const nCoreGeo=new THREE.OctahedronGeometry(.21),nRingGeo=new THREE.RingGeometry(.34,.46,20);
  const nCoreMat=new THREE.MeshBasicMaterial({color:0xf6e6c2,fog:false}),nRingMat=new THREE.MeshBasicMaterial(Object.assign({color:0xffd896,opacity:.32,side:THREE.DoubleSide},ad));
  const NOTE_DEFS=[
   {id:'note_steven',flag:'ch5_note_steven',name:'Eco · Steven',lines:[{layer:'hecho',stamp:'ECO EN EL LABERINTO · DÉCIMO',t:'Con Steven podías hablar horas enteras de gameplays, sin sentir que debías demostrar nada.'},{pause:2200}]},
   {id:'note_sara',flag:'ch5_note_sara',name:'Eco · Sara y Golondrinas',lines:[{layer:'hecho',stamp:'ECO EN EL LABERINTO · 29 / 10 / 2025',t:'Sara escribió «Ya puedes subir» a las 4:12. Afuera ya te estaban esperando para ensayar.'},{pause:2200}]},
   {id:'note_valeria',flag:'ch5_note_valeria',name:'Eco · Valeria',lines:[{layer:'hecho',stamp:'ECO EN EL LABERINTO · 01 / 11 / 2025',t:'Valeria confió en tu mezcla a las 10:41 y te abrió la puerta de su casa para el último ensayo.'},{pause:2200}]},
   {id:'note_prof',flag:'ch5_note_prof',name:'Eco · La profesora',lines:[{layer:'hecho',stamp:'ECO EN EL LABERINTO · EL PASILLO',t:'Antes de un examen difícil, una profesora se detuvo a ver si estabas bien sin que nadie se lo pidiera.'},{pause:2300}]}
  ];
  for(const nd of NOTE_DEFS){
   const cell=cells[nd.id];if(!cell)continue;
   const np=centre(cell),nfy=g.fyAt(np.x,np.z),ng=new THREE.Group();
   ng.add(new THREE.Mesh(nCoreGeo,nCoreMat));
   const nrg=new THREE.Mesh(nRingGeo,nRingMat);nrg.rotation.x=-Math.PI/2;nrg.position.y=-.92;ng.add(nrg);C5.rings.push(nrg);
   ng.position.set(np.x,nfy+1.05,np.z);ng.userData={y0:nfy+1.05,ph:Math.random()*6,flag:nd.flag};
   sc.add(ng);C5.markers.push(ng);
   C5.pts.push({id:nd.id,flag:nd.flag,name:nd.name,x:np.x,z:np.z,m:ng,opt:true,run:()=>{
    sting([330,440],SV*.85,2.2,.26);
    cine([{pause:500},...nd.lines],()=>{storyFlag(nd.flag,1);refresh(true);showMsg(nd.name+' · recuerdo guardado en silencio')},{lookAt:new THREE.Vector3(np.x,nfy+1.05,np.z)});
   }});
  }
  refresh();
 }
 window.__boisCh5Preload=()=>{try{build();refresh();return !!C5.built}catch(e){typeof __bw==='function'&&__bw('36c-chapter5#preload',e);return false}};

 function refresh(fade){
  const unlocked=!!FL().ch4_complete,open=roomsDone();
  syncCheckpoints();
  if(C5.tg)C5.tg.visible=unlocked;
  for(const o of C5.roomProps)if(o)o.visible=unlocked;
  if(unlocked&&!C5.cbAdded&&PR.geo){C5.cbAdded=true;PR.geo.CB.push([C5.tx-1.15,C5.tx+1.15,C5.tz-.6,C5.tz+.6])}
  for(const p of C5.pts)if(p.m){const done=!unlocked||!!FL()[p.flag];
   if(done&&fade&&p.m.visible&&!p.m.userData.fade)p.m.userData.fade=1;
   else if(!p.m.userData.fade){p.m.visible=!done;p.m.scale.setScalar(1)}}
  if(C5.shaft)C5.shaft.visible=unlocked&&open&&!FL().ch5_complete;
  if(C5.lampGlow)C5.lampGlow.visible=unlocked&&(open||!!FL().ch5_complete);
  if(C5.kat&&!unlocked)C5.kat.visible=false;
 }

 // ---------- escenas del laberinto ----------
 const TXT={
  empty:[{t:'Solo baldosas blancas bajo el fluorescente.'},{pause:1700},{who:'Tú',t:'A veces me quedaba tan callado para no incomodar… que desaparecía del cuarto.'},{pause:2300}],
  small:[{t:'Una piscina diminuta en medio de una sala demasiado ancha.'},{pause:1800},{who:'Tú',t:'Siempre pensé que valía solo si hacía algo perfecto.'},{pause:2300}],
  sky:[{t:'El agua refleja un cielo que no existe. Levantas la vista y solo hay baldosas.'},{pause:2100},{who:'Tú',t:'Confundía lo que imaginaba por dentro con lo que estaba pasando afuera.'},{pause:2400}]
 };
 function room(k){const p=C5.pts.find(p=>p.id===k);
  let look=new THREE.Vector3(p.x,PR.geo.fyAt(p.x,p.z)+1.5,p.z);
  let lines=TXT[k];
  if(k==='small'&&C5.buoy){look=new THREE.Vector3(C5.buoy.position.x,PR.geo.PY+0.15,C5.buoy.position.z)}
  else if(k==='sky'){
   const sp=C5.skyDisc?C5.skyDisc.position:p;
   look=new THREE.Vector3(sp.x,PR.geo.PY+0.2,sp.z);
   lines=TXT.sky.map(l=>Object.assign({},l));
   if(lines[2]){lines[2].lookAt=new THREE.Vector3(sp.x,PR.geo.PY+4.4,sp.z);lines[2].unclampedPitch=true}
  }
  cine(lines,()=>{storyFlag(p.flag,1);refresh(true);const n=roomsN();
   if(roomsDone()){sting([262,330,392,523],SV*1.1,3.2,.32);showMsg('Recuerdo 3/3 · se enciende el último checkpoint dorado: el santuario de la mesa')}
   else{sting([392,587],SV,2.2,.28);showMsg('Recuerdo '+n+'/3 · nuevas luces de checkpoint iluminan el siguiente tramo')}},{lookAt:look})}

 function table(t,fy){
  window.__boisPrSetCheckpoint?.(4);
  window.__boisRevealPhoto={img:PHOTO_DATA,title:'Cátedra de Paz · Las cinco palabras en el cuaderno',layers:{stamp:'29 / 10 / 2025 · 14:48 · Horas después del colegio (7 a. m. – 1 p. m.)',fact:'Frente a tus métricas frías, Katherin dejó cinco palabras: «muy inteligente, linda persona, reservado, amable y enfocado».',thought2025:'A las 14:48, ya en casa, releyendo esa hoja volviste a sentir el nudo de la mañana mientras fingías que nada te movía.',insight2026:'Alguien miró tu forma humana antes que tus notas. Tu valor estaba ahí incluso fuera de cualquier examen.'}};
  sting([261.63,329.63,392],SV,3.6,.35);
  cine([
   {pause:700},
   {stamp:'SANTUARIO FINAL · LAS CINCO PALABRAS',t:'Al final del laberinto, una única lámpara tibia ilumina una hoja de cuaderno abierta sobre la mesa.'},
   {pause:2000},
   {t:'29 de octubre de 2025. Tú habías anotado tu propio resumen en métricas rígidas: «bueno para las matemáticas, muy analítico, hiper-empático».'},
   {pause:2500},
   {t:'Pero en la página de al lado quedaron escritas cinco cosas que nadie te había calificado en un boletín:'},
   {pause:2000},
   {label:'PALABRA 1 / 5',t:'«Muy inteligente» — sin necesidad de demostrarle nada a nadie.',on:()=>sting([392],SV*.95,1.8,0)},
   {pause:1700},
   {label:'PALABRA 2 / 5',t:'«Linda persona» — por el cuidado genuino con el que tratabas a los demás.',on:()=>sting([440],SV*.95,1.8,0)},
   {pause:1700},
   {label:'PALABRA 3 / 5',t:'«Reservado» — no como un defecto que esconder, sino como tu calma serena.',on:()=>sting([493.88],SV*.95,1.8,0)},
   {pause:1700},
   {label:'PALABRA 4 / 5',t:'«Amable» — incluso en los días en que por dentro estabas agotado.',on:()=>sting([523.25],SV*.95,1.8,0)},
   {pause:1700},
   {label:'PALABRA 5 / 5',t:'«Enfocado» — capaz de cuidar cada detalle con paciencia y corazón.',on:()=>sting([587.33,659.25],SV*1.05,2.6,.18)},
   {pause:2000},
   {t:'«Lo mejor de ti es que eres muy inteligente, linda persona, reservado, amable y enfocado.»'},
   {pause:3400},
   {type:'layer',layer:'pensaste',t:'A las 14:53, con el colegio de la mañana (7 a. m. a 1 p. m.) ya terminado, volvías en el recuerdo a ese nudo en el pecho y al miedo de quedar expuesto.'},
   {pause:2600},
   {type:'layer',layer:'hoy',t:'No necesitabas resolver un problema ajeno para merecer ese lugar.'},
   {pause:2600}
  ],()=>{storyFlag('ch5_photo',1);katherin(t,fy)},{lookAt:new THREE.Vector3(t.x,fy+.94,t.z)})
 }

 function katherin(t,fy){
  ensureKat();
  let look=new THREE.Vector3(S.x,fy+1.4,S.z);
  if(C5.kat){const k=C5.kat;let kx=S.x+Math.sin(S.yaw)*3.2,kz=S.z+Math.cos(S.yaw)*3.2,found=false;
   for(const d of [3.2,2.6,3.8,2.1]){for(const da of [0,.6,-.6,1.2,-1.2]){const qx=S.x+Math.sin(S.yaw+da)*d,qz=S.z+Math.cos(S.yaw+da)*d;if(!PR.geo.hit(qx,qz)&&(Math.abs(qx-t.x)>1.5||Math.abs(qz-t.z)>1.0)&&PR.geo.fyAt(qx,qz)>=PR.geo.PY-.35){kx=qx;kz=qz;found=true;break}}if(found)break}
   k.position.set(kx,PR.geo.fyAt(kx,kz),kz);k.rotation.set(0,Math.atan2(S.x-kx,S.z-kz),0);k.visible=true;look=new THREE.Vector3(kx,k.position.y+1.35,kz)}
  sting([294],SV*.8,3,0);
  cine([{pause:700},{t:'Un paso suave suena detrás de ti sobre las baldosas limpias.'},{pause:1600},{who:'Katherin',t:'¿Te acuerdas de esa clase?'},{pause:1700},{t:'Te giras. No hay enigmas en su rostro; solo la calma tranquila de siempre.'},{pause:1600},{who:'Tú',t:'Por fuera me quedé quieto. Por dentro sentía que mi cuerpo no podía sostener lo que estaba sintiendo.'},{pause:2400},{t:'Katherin mira la hoja sobre la mesa.'},{pause:1500},{who:'Katherin',t:'Yo solo escribí lo que veía en ti ese día.'},{pause:2200},
   {type:'layer',layer:'hoy',t:'Tal vez nunca sepas todo lo que pasaba por su cabeza cuando escribió esas líneas.'},{pause:2400},{who:'Tú',t:'Pero sí sé cuánto significó para mí. Y eso ya es suficiente.'},{pause:2800}],
   ()=>{if(C5.kat)C5.kat.visible=false;storyFlag('ch5_complete',1);refresh(true);sting([196,294,392],SV,4,.45);showMsg('Capítulo V completado · Las cinco palabras · Retroceso para volver al portal')},{lookAt:look})}

 // ---------- interacción, pistas y portal exterior ----------
 const nearPt=()=>{let b=null,bd=3.2;for(const p of C5.pts){if(FL()[p.flag]||(p.id==='table'&&!roomsDone()))continue;const d=Math.hypot(S.x-p.x,S.z-p.z);if(d<bd){bd=d;b=p}}return b};
 const onCh5Keydown=e=>{
  if(e.code!=='KeyE'||e.repeat||!S.on||CIN.on||window.__boisGuideOverlayOpen||window.__boisEmojiOpen)return;
  if(!PR.on){
   if(FL().ch4_complete&&!(window.__boisCh6&&window.__boisCh6.on)&&!(typeof CAR!=='undefined'&&CAR.on)){
    const pt=portalPt();
    if(Math.hypot(S.x-pt.x,S.z-pt.z)<3.6){e.preventDefault();e.stopPropagation();enterPortal()}
   }
   return;
  }
  if(!active())return;
  const p=nearPt();if(p){e.preventDefault();e.stopPropagation();p.run()}
 };
 addEventListener('keydown',onCh5Keydown,true);

 let hintAt=0,hintAccum=0,bcAccum=0,ch5Time=0;
 const dirTxt=(dx,dz)=>{const sn=Math.sin(S.yaw),cs=Math.cos(S.yaw),a=Math.atan2(dx*cs-dz*sn,-dx*sn-dz*cs),A=Math.abs(a);return A<.785?'al frente':A>2.356?'detrás de ti':a>0?'a tu derecha':'a tu izquierda'};
 const nearestAct=()=>{let b=null,bd=1e9;for(const p of C5.pts){if(p.opt||FL()[p.flag]||(p.id==='table'&&!roomsDone()))continue;const d=Math.hypot(S.x-p.x,S.z-p.z);if(d<bd){bd=d;b=p}}return b};

 function overworldPortalTick(tt){
  if(typeof scene==='undefined'||!scene)return;
  const want=!!FL().ch4_complete&&!PR.on&&!(window.__boisCh6&&window.__boisCh6.on);
  if(want&&!C5.portal)ensurePortal();
  if(!C5.portal)return;
  C5.portal.visible=want;
  if(!want){C5.portalNear=false;return}
  if(C5.portalVeil)C5.portalVeil.material.opacity=.42+.14*Math.sin(tt*2.4);
  if(C5.portalRing){const s=1+.09*Math.sin(tt*2.1);C5.portalRing.scale.set(s,s,1)}
  if(C5.portalBeam)C5.portalBeam.material.opacity=.12+.05*Math.sin(tt*1.6);
  if(!S.on||CIN.on||(typeof CAR!=='undefined'&&CAR.on)||window.__boisGuideOverlayOpen)return;
  const pt=portalPt(),d=Math.hypot(S.x-pt.x,S.z-pt.z);
  if(d<1.32&&performance.now()>C5.portalCd){enterPortal();return}
  const near=d<3.6;
  if(near&&!C5.portalNear)showMsg('Portal liminal hacia los Poolrooms · E o cruza el umbral');
  C5.portalNear=near;
 }

 function ch5Tick(dt){
  if(!PR.on||!C5.built)return;
  ch5Time+=dt;
  for(let i=0;i<C5.markers.length;i++){const m=C5.markers[i];if(!m.visible)continue;m.rotation.y=ch5Time*1.2;m.position.y=m.userData.y0+Math.sin(ch5Time*1.6+m.userData.ph)*.12;
   const rg=C5.rings[i];if(rg){const p=1+.14*Math.sin(ch5Time*2.1+m.userData.ph);rg.scale.set(p,p,1)}
   if(m.userData.fade>0){m.userData.fade-=dt;const k=Math.max(0,m.userData.fade);m.scale.setScalar(.2+.8*k);if(k<=0){m.visible=false;m.userData.fade=0;m.scale.setScalar(1)}}}
  if(C5.shaft&&C5.shaft.visible)C5.shaft.material.opacity=.09+.03*Math.sin(ch5Time*1.1);
  if(C5.buoy&&C5.buoy.visible)C5.buoy.position.y=C5.buoy.userData.y0+Math.sin(ch5Time*1.4)*.025;
  if(C5.skyDisc&&C5.skyDisc.visible)C5.skyDisc.rotation.y=ch5Time*.08;
  bcAccum+=dt;if(bcAccum>=.15){bcAccum=0;const a=active()?nearestAct():null;beaconSnd(a?Math.hypot(a.x-S.x,a.z-S.z):Infinity)}
  hintAccum+=dt;if(hintAccum>=.25){hintAccum=0;
   if(!S.on||CIN.on||window.__boisGuideOverlayOpen||window.__boisEmojiOpen||!active())return;
   const p=nearPt();
   if(!p&&performance.now()>hintAt){hintAt=performance.now()+14000;const t=nearestAct();if(t)showMsg((t.id==='table'?'Santuario cálido de las 5 palabras':'Checkpoint luminoso ('+roomsN()+'/3)')+': '+Math.round(Math.hypot(t.x-S.x,t.z-S.z))+' m, '+dirTxt(t.x-S.x,t.z-S.z))}
   if(p&&C5.near!==p.id){C5.near=p.id;showMsg(p.id==='table'?'Mesa de las 5 palabras · E: acercarte':p.name+' · E: examinar')}else if(!p)C5.near=''}
 }

 const _step=typeof PR!=='undefined'&&PR?PR.step:null;
 if(typeof PR!=='undefined'&&PR){
  PR.step=function(dt){_step.apply(this,arguments);ch5Tick(dt)};
 }
 C5.portalIv=setInterval(()=>{if(!document.hidden&&!window.__boisBootFailed)overworldPortalTick(performance.now()*.001)},120);

 window.__boisCh5Exit=()=>{if(C5.enterTimer){clearTimeout(C5.enterTimer);C5.enterTimer=0}C5.near='';C5.portalCd=performance.now()+2600;if(C5.kat)C5.kat.visible=false;beaconOff()};

 // ---------- entrada a los Poolrooms ----------
 const _en=typeof PR!=='undefined'&&PR?PR.enter:null;
 if(_en)PR.enter=function(){const was=PR.on;_en.apply(this,arguments);if(was||!PR.on)return;
  try{hintAt=performance.now()+7000;C5.near='';build();ensureKat();refresh();
   if(C5.portal)C5.portal.visible=false;
   if(C5.enterTimer){clearTimeout(C5.enterTimer);C5.enterTimer=0}
   if(active()&&!FL().ch5_entered)C5.enterTimer=setTimeout(()=>{C5.enterTimer=0;if(!PR.on||!S.on||CIN.on||FL().ch5_entered)return;
    cine([{pause:600},{t:'Cruzas el umbral del portal y el aire cambia por completo: cloro, cerámica tibia y silencio.'},{pause:2000},{t:'Un laberinto de pasillos curvos, piscinas silenciosas y columnas que se pierden en la neblina turquesa.'},{pause:2500},
     {t:'No hay ventanas. No hay relojes. No hay animales.'},{pause:1800},{t:'Solo baldosas, agua quieta y las luces del techo encendiéndose como checkpoints frente a ti.'},{pause:2400},
     {who:'Tú',t:'Si sigo las luces… llegaré hasta lo que dejé guardado aquí.'},{pause:2400}],()=>{storyFlag('ch5_entered',1);showMsg('Capítulo V · Sigue las luces de checkpoint por el laberinto · E: examinar')},{lookAt:new THREE.Vector3(0,PR.geo.PY+1.85,-10)})},1200)}catch(e){console.warn('Capítulo V:',e)}};

 // ---------- misión y brújula ----------
 const oM=typeof bgMission==='function'?bgMission:()=>({title:'Explora la isla',clue:''});bgMission=function(){const f=FL();
  if(f.ch5_complete)return{title:'Capítulo V completado · Las cinco palabras',clue:PR.on?'Has recordado algo concreto. Sal del laberinto (Retroceso): las torres gemelas te esperan en el centro de la isla.':'Has recordado algo concreto. Las torres gemelas te esperan en el centro de la isla.'};
  if(f.ch4_complete)return{title:'Capítulo V · El portal liminal',clue:PR.on?(roomsDone()?'El santuario dorado se iluminó al final del laberinto. Busca la mesa de las cinco palabras.':'Atraviesa el laberinto siguiendo las luces de checkpoint ('+roomsN()+'/3).'):'Se abrió un portal liminal en la orilla del lago. Cruza su umbral.'};
  return oM()};
 const oT=typeof bgTarget==='function'?bgTarget:()=>null;bgTarget=function(){if(FL().ch4_complete&&!FL().ch5_complete){if(!PR.on){const p=portalPt();return{name:'Portal liminal · orilla del lago',x:p.x,z:p.z}}if(C5.built){const t=nearestAct();if(t)return{name:t.id==='table'?'Santuario · Las cinco palabras':t.name,x:t.x,z:t.z}}}return oT()};

 window.__boisCh5Dispose=function(){
  if(C5.portalIv&&typeof clearInterval==='function'){clearInterval(C5.portalIv);C5.portalIv=0}
  window.__boisCh5Exit();
  if(BC.offTimer&&typeof clearTimeout==='function'){clearTimeout(BC.offTimer);BC.offTimer=0}
  try{if(typeof removeEventListener==='function')removeEventListener('keydown',onCh5Keydown,true)}catch(_){}
  if(typeof PR!=='undefined'&&PR){
   if(_step&&PR.step!==_step)PR.step=_step;
   if(_en&&PR.enter!==_en)PR.enter=_en;
  }
  if(typeof bgMission==='function'&&bgMission!==oM)bgMission=oM;
  if(typeof bgTarget==='function'&&bgTarget!==oT)bgTarget=oT;
  const disposeObj=o=>{if(!o)return;o.parent&&o.parent.remove?.(o);o.traverse?.(c=>{c.geometry?.dispose?.();c.material?.dispose?.()})};
  disposeObj(C5.portal);C5.portal=null;C5.portalVeil=null;C5.portalRing=null;C5.portalBeam=null;
  disposeObj(C5.tg);C5.tg=null;disposeObj(C5.kat);C5.kat=null;
  for(const m of C5.markers)disposeObj(m);
  for(const o of C5.roomProps)disposeObj(o);
  C5.markers.length=0;C5.rings.length=0;C5.roomProps.length=0;C5.pts.length=0;C5.built=false;
 };
 if(typeof window!=='undefined'&&typeof window.__boisRegisterDisposable==='function')window.__boisRegisterDisposable(window.__boisCh5Dispose);

 // Atajos de prueba: solo con ?dev o bois_dev=1
 if(window.BOIS_DEV){
 window.__boisCh5Unlock=()=>{storyFlag('ch4_complete',1);ensurePortal();build();ensureKat();refresh();console.log('Capítulo IV marcado como completado: el portal liminal hacia los Poolrooms se abrió en la orilla del lago.')};
 window.__boisCh5Reset=()=>{if(typeof STORY!=='undefined'&&STORY&&STORY.flags)for(const k of['ch5_entered','ch5_empty','ch5_small','ch5_sky','ch5_photo','ch5_complete'])delete STORY.flags[k];saveStory();for(const m of C5.markers)m.userData.fade=0;if(C5.kat)C5.kat.visible=false;refresh();console.log('Capítulo V reiniciado.')};
 }
})()}catch(__ch5Err){console.error('Capítulo V no pudo inicializarse; se conserva el juego base:',__ch5Err)}

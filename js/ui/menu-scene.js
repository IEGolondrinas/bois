/* v193 · escena del menú: progreso dinámico sin spoilers en Historia, citas del diario,
   parallax suave y reanudación al volver desde pausa. */
(()=>{
 const CHAPTERS=[
  {
   num:1,roman:'I',
   title:'I. El regreso a la orilla',
   meta:'Capítulo I · La playa',
   teaser:'Despiertas en una playa familiar con una cámara dañada y una libreta casi en blanco. La historia comienza cuando das tus primeros pasos.',
   desc:'Despiertas en la orilla con tu cámara y una libreta escrita a mano. No vienes a resolver un misterio, sino a distinguir entre lo que pasó y lo que sentiste.'
  },
  {
   num:2,roman:'II',
   title:'II. Los recuerdos de la isla',
   meta:'Capítulo II · 6 fotografías',
   desc:'Recorres bosques, senderos y ruinas —a pie o en tu auto— siguiendo seis cápsulas de memoria entre el bus de las 6:30, las graderías de décimo y la música que guardaste.'
  },
  {
   num:3,roman:'III',
   title:'III. El Parque de los Cisnes',
   meta:'Capítulo III · Junto al lago',
   desc:'Encuentras tus gafas, archivas la presencia silenciosa de un cachorro y te sientas frente al lago junto a Katherin escuchando «El lago de los cisnes» sin adornos.'
  },
  {
   num:4,roman:'IV',
   title:'IV. El Colegio',
   meta:'Capítulo IV · 29 de octubre · 15:43–16:12',
   desc:'Vuelves al salón y revives la presión del 382, la pizarra de álgebra y la espera larga antes del ensayo: «Ya puedes subir».'
  },
  {
   num:5,roman:'V',
   title:'V. El portal liminal: los Poolrooms',
   meta:'Capítulo V · Cátedra de Paz',
   desc:'Cruzas el portal junto a la orilla hacia un laberinto silencioso de luces que se encienden a tu paso hasta revelar la hoja real de tu cuaderno y sus cinco palabras.'
  },
  {
   num:6,roman:'VI',
   title:'VI. Las torres gemelas',
   meta:'Capítulo VI · 1 de noviembre',
   desc:'Recorres lo que fuiste, el silencio de la habitación de Valeria, las dos ventanas opuestas y tus posibles futuros. No todo problema tiene una fórmula.'
  },
  {
   num:7,roman:'VII',
   title:'VII. La diferencia entre saber y creer',
   meta:'Capítulo VII · Presencia',
   desc:'De vuelta junto al lago, defiendes al chico de dieciséis años que estaba aprendiendo a vivir y te sientas simplemente a mirar sin buscar señales.'
  }
 ];

 function computeMenuMeta(flags){
  const f=(flags&&typeof flags==='object')?flags:{};
  const photoKeys=Object.keys(f).filter(k=>k.indexOf('photo_')===0&&k!=='photo_puppy'&&f[k]);
  const photos=Math.min(6,photoKeys.length);

  let maxUnlocked=1;
  if(f.ch1_vista||f.ch2_intro||photos>0)maxUnlocked=2;
  if(photos>=6||f.ch2_complete||f.ch3_arrived||f.glasses||f.metKatherin||f.photo_puppy||f.swanbox)maxUnlocked=3;
  if(f.ch4_entered||f.ch4_notebook||f.ch4_chalk||f.ch4_complete)maxUnlocked=4;
  if(f.ch5_entered||f.ch5_small||f.ch5_empty||f.ch5_sky||f.ch5_photo||f.ch5_complete)maxUnlocked=5;
  if(f.ch6_started||f.ch6_complete)maxUnlocked=6;
  if(f.ch7_started||f.ch7_complete||f.ch7_presencia)maxUnlocked=7;

  const started=!!(f.awake||f.gotCam||f.gotNb||maxUnlocked>1);
  const completed=!!(f.ch7_complete||f.ch7_presencia);

  let badge='';
  if(f.ch7_presencia)badge='Capítulo VII · Presencia junto al lago (completado)';
  else if(f.ch7_complete)badge='Capítulo VII completado · Epílogo disponible junto al lago';
  else if(f.ch6_complete)badge='Capítulo VII disponible · Lago de los Cisnes';
  else if(f.ch5_complete)badge='Capítulo VI · Las torres gemelas';
  else if(f.ch4_complete)badge='Capítulo V · El portal liminal en la orilla';
  else if(f.metKatherin)badge='Capítulo IV · El Colegio aguarda en el bosque';
  else if(photos>=6)badge='Capítulo III · 6/6 fotografías · Parque de los Cisnes';
  else if(photos>0)badge='Capítulo II · '+photos+'/6 fotografías recuperadas';
  else if(f.gotCam||f.gotNb||f.awake)badge='Capítulo I · En la playa';

  let motto='Algunos lugares… no se olvidan.';
  if(f.ch7_presencia||f.ch7_complete)motto='«No tenías que hacerlo perfectamente. Estabas aprendiendo a vivir.»';
  else if(f.ch6_complete)motto='«Solo seguir caminando con el chico que fui.»';
  else if(f.ch5_complete)motto='1 de noviembre · «Esta es una escena que debo archivar para siempre.»';
  else if(f.ch4_complete)motto='29 de octubre · «Lo mejor de ti es que eres muy inteligente…»';
  else if(f.metKatherin)motto='15:43 · Esperando el mensaje antes de subir al ensayo.';
  else if(photos>=6)motto='El lago guarda lo que ocurrió cuando dejaste de apresurarte.';
  else if(photos>0)motto='Cada fotografía devuelve el pulso de lo que viviste.';

  const chapters=CHAPTERS.map(c=>{
   if(c.num>maxUnlocked){
    return{
     num:c.num,
     unlocked:false,
     title:c.roman+'. Por recordar…',
     meta:'Capítulo pendiente',
     desc:'Avanza en la isla para desbloquear este capítulo sin adelantos.'
    };
   }
   const isOpeningIntro=c.num===1&&!started&&c.teaser;
   return{
    num:c.num,
    unlocked:true,
    title:c.title,
    meta:c.meta,
    desc:isOpeningIntro?c.teaser:c.desc
   };
  });

  return{badge,motto,maxUnlocked,started,completed,chapters};
 }

 window.__boisComputeMenuMeta=computeMenuMeta;

 function readCurrentFlags(){
  try{
   if(typeof STORY!=='undefined'&&STORY&&STORY.flags&&typeof STORY.flags==='object')return STORY.flags;
  }catch(e){}
  try{
   const raw=localStorage.getItem('bois_story')||localStorage.getItem('bois_story_bak');
   if(raw){
    const parsed=JSON.parse(raw);
    if(parsed&&typeof parsed==='object'&&parsed.flags&&typeof parsed.flags==='object')return parsed.flags;
   }
  }catch(e){}
  return{};
 }

 function syncMenuMeta(){
  const meta=computeMenuMeta(readCurrentFlags());
  const badge=document.getElementById('menuProgressBadge');
  if(badge){
   badge.textContent=meta.badge;
   badge.hidden=!meta.badge;
  }
  const mottoEl=document.getElementById('menuMotto');
  if(mottoEl)mottoEl.textContent=meta.motto;

  const list=document.getElementById('historyChapters');
  if(list){
   list.textContent='';
   for(const ch of meta.chapters){
    const row=document.createElement('div');
    row.className=ch.unlocked?'storyChapter':'storyChapter locked';
    const m=document.createElement('p');
    m.className='storyMeta';
    m.textContent=ch.meta;
    const b=document.createElement('b');
    b.textContent=ch.title;
    const p=document.createElement('p');
    p.textContent=ch.desc;
    row.appendChild(m);
    row.appendChild(b);
    row.appendChild(p);
    list.appendChild(row);
   }
  }
  const hMotto=document.getElementById('historyMotto');
  if(hMotto){
   hMotto.textContent=meta.completed
    ?'«No tenías que hacerlo perfectamente. Estabas aprendiendo a vivir.»'
    :'Avanza por la isla para ir revelando los capítulos restantes.';
  }
  const hFoot=document.getElementById('historyProgressFoot');
  if(hFoot){
   hFoot.textContent=meta.completed
    ?'Historia completa (7 de 7 capítulos y Epílogo de Presencia) desbloqueada.'
    :meta.maxUnlocked+' de 7 capítulos desbloqueados.';
  }
  return meta;
 }

 window.__boisSyncMenuMeta=syncMenuMeta;
 syncMenuMeta();

 const ov=document.getElementById('ov'),svg=document.getElementById('menuScene');
 if(!ov)return;

 // Atmósfera sutil al señalar botones del menú
 const hoverMap={go:'play',resetProgress:'new',menuHistory:'history'};
 for(const id of Object.keys(hoverMap)){
  const btn=document.getElementById(id);
  if(!btn)continue;
  btn.addEventListener('pointerenter',()=>{ov.dataset.hover=hoverMap[id]});
  btn.addEventListener('pointerleave',()=>{if(ov.dataset.hover===hoverMap[id])delete ov.dataset.hover});
  btn.addEventListener('focus',()=>{ov.dataset.hover=hoverMap[id]});
  btn.addEventListener('blur',()=>{if(ov.dataset.hover===hoverMap[id])delete ov.dataset.hover});
 }

 // Atajo Enter / Espacio desde el menú principal si ningún modal o botón secundario tiene el foco
 document.addEventListener('keydown',e=>{
  if(e.repeat||(e.code!=='Enter'&&e.code!=='Space'))return;
  if(ov.style.display==='none')return;
  const layer=document.getElementById('menuModalLayer');
  if(layer&&layer.classList.contains('open'))return;
  const go=document.getElementById('go');
  if(!go||go.disabled)return;
  const ae=document.activeElement;
  if(ae&&ae!==document.body&&ae!==go&&/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))return;
  e.preventDefault();
  go.click();
 });

 // Soporte ?autostart=1 para pruebas automatizadas
 if(typeof location!=='undefined'&&location.search&&location.search.indexOf('autostart=1')!==-1){
  const go=document.getElementById('go');
  const tryAuto=()=>{if(go&&!go.disabled&&ov.style.display!=='none')go.click()};
  if(go){
   tryAuto();
   if(typeof MutationObserver==='function'&&go.disabled){
    const obs=new MutationObserver(()=>{if(!go.disabled){obs.disconnect();tryAuto()}});
    obs.observe(go,{attributes:true,attributeFilter:['disabled']});
   }
  }
 }

 // Parallax suave hacia la escena 3D del lago (y respaldo SVG si existiera en tests)
 const reduceMotion=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
 const layers=svg&&!reduceMotion?[...svg.querySelectorAll('[data-depth]')].map(g=>({g,d:+g.getAttribute('data-depth')||0})):[];
 let tx=0,ty=0,cx=0,cy=0,raf=0;
 const visible=()=>ov.style.display!=='none'&&!document.hidden;
 const pushParallax=()=>{
  if(window.__boisMenuLake&&typeof window.__boisMenuLake.setParallax==='function'){
   window.__boisMenuLake.setParallax(reduceMotion?0:tx,reduceMotion?0:ty);
  }
 };
 const step=()=>{
  raf=0;
  if(!visible()||!layers.length)return;
  cx+=(tx-cx)*.08;cy+=(ty-cy)*.08;
  for(const l of layers)l.g.style.transform='translate('+(-cx*l.d).toFixed(2)+'px,'+(-cy*l.d*.5).toFixed(2)+'px)';
  if(Math.abs(tx-cx)>.002||Math.abs(ty-cy)>.002)raf=requestAnimationFrame(step);
 };
 const kick=()=>{
  pushParallax();
  if(!raf&&visible()&&layers.length)raf=requestAnimationFrame(step);
 };
 window.addEventListener('pointermove',e=>{
  if(!visible())return;
  tx=(e.clientX/innerWidth-.5)*2;ty=(e.clientY/innerHeight-.5)*2;kick();
 },{passive:true});
 window.addEventListener('deviceorientation',e=>{
  if(!visible()||e.gamma==null)return;
  tx=Math.max(-1,Math.min(1,e.gamma/30));ty=Math.max(-1,Math.min(1,(e.beta-45)/30));kick();
 },{passive:true});
 if(typeof MutationObserver==='function'){
  new MutationObserver(()=>{
   if(visible()){
    syncMenuMeta();
    window.__boisMenuLake?.enter?.();
    kick();
   }
  }).observe(ov,{attributes:true,attributeFilter:['style','class']});
 }
})();

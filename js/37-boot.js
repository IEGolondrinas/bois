/* BOIS.IO v187 · 37-boot.js — Filtro VHS (F6), pantalla de arranque y primer frame()
   (líneas 3739–3765 de BOIS_IO_v119_Optimizado.html) */
// v60: VHS activado por defecto; F6 permite alternarlo durante la partida.
window.BOIS_VHS_ON=true;
document.addEventListener('keydown',e=>{
 if(e.code==='F6'&&!e.repeat){e.preventDefault();window.BOIS_VHS_ON=!window.BOIS_VHS_ON;
  document.body.classList.toggle('vhs-active',!!(S.on&&window.BOIS_VHS_ON));__boisLastVhsState=!!(S.on&&window.BOIS_VHS_ON);
  if(typeof showMsg==='function')showMsg(window.BOIS_VHS_ON?'Filtro VHS activado · F6 para quitarlo':'Filtro VHS desactivado · F6 para activarlo');}
});
// El arranque solo se declara exitoso después de que el primer frame haya dibujado sin lanzar errores.
// Si falla, se detiene el RAF que frame() ya pudo haber programado y se muestra el panel de error.
if(window.__boisBootFailed){
 window.__boisStopFrameLoop=true;
}else{
 try{
  if((typeof S==='undefined'||!S.on)&&!(typeof CIN!=='undefined'&&CIN.on)&&(typeof PR==='undefined'||!PR.on)&&!(window.__boisCh6&&window.__boisCh6.on)){
   window.__boisMenuLake?.enter?.();
  }
  frame();
  if(!window.__boisBootFailed){
   window.__boisBootReady=true;
   const go=$('go');if(go){go.disabled=true;go.textContent='Preparando Poolrooms…'}
   (async()=>{
    try{
     if(typeof PR!=='undefined'&&PR&&PR.preload)await PR.preload({priority:true});
     window.__boisPoolPreloadReady=true;
    }catch(e){
     window.__boisPoolPreloadReady=true;window.__boisPoolPreloadError=String(e&&e.message||e);console.warn('Poolrooms preload:',e);
    }
    try{
     if(typeof R!=='undefined'&&R&&typeof cam!=='undefined'&&cam&&typeof BEACH!=='undefined'&&typeof hAt==='function'&&!window.__boisIsSoftwareGl){
      const sp=cam.position.clone(),sr={x:cam.rotation.x,y:cam.rotation.y,z:cam.rotation.z};
      const by=hAt(BEACH[0],BEACH[1])+3.2;
      cam.position.set(BEACH[0],by,BEACH[1]);cam.rotation.set(.15,.4,0,'YXZ');cam.updateMatrixWorld();
      if(typeof R.compile==='function')R.compile(scene,cam);
      if(typeof R.setRenderTarget==='function'&&typeof THREE!=='undefined'&&THREE.WebGLRenderTarget){
       const rt=new THREE.WebGLRenderTarget(16,16,{depthBuffer:true,stencilBuffer:false});
       const prev=R.getRenderTarget?R.getRenderTarget():null;
       R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(prev);rt.dispose();
      }
      cam.position.copy(sp);cam.rotation.set(sr.x,sr.y,sr.z);cam.updateMatrixWorld();
      idleRendered=false;
     }
    }catch(_w){}
    if(!window.__boisBootFailed){
     if(go){go.disabled=false;go.textContent=(()=>{try{return localStorage.getItem('bois_story')||localStorage.getItem('bois_pos')?'Continuar':'Comenzar'}catch(e){return'Comenzar'}})()}
     if($('ld'))$('ld').style.display='none';
    }
   })();
  }else window.__boisStopFrameLoop=true;
 }catch(e){
  window.__boisStopFrameLoop=true;
  reportBootFailure(e);
 }
}
(()=>{
 const screen=document.getElementById('bootScreen'),bar=document.getElementById('bootProgress'),
       pct=document.getElementById('bootPercent'),stage=document.getElementById('bootStage');
 if(!screen||!bar||!pct)return;
 if(window.__boisBootFailed)return;
 const stages=[['Preparando la isla',18],['Mirando el horizonte',38],['Despertando el bosque',58],['Afinando la atmósfera',74],['Preparando los Poolrooms',92],['Todo está listo',100]];
 let n=0;
 const step=()=>{
  if(window.__boisBootFailed)return;
  const [label,target]=stages[n++];
  if(stage)stage.textContent=label;
  bar.style.width=target+'%';pct.textContent=target+'%';
  if(n<stages.length-1){setTimeout(step,170);return}
  const wait=()=>{
   if(window.__boisBootFailed)return;
   if(!window.__boisPoolPreloadReady){setTimeout(wait,70);return}
   const final=stages[stages.length-1];if(stage)stage.textContent=final[0];bar.style.width=final[1]+'%';pct.textContent=final[1]+'%';
   setTimeout(()=>{if(window.__boisBootFailed)return;screen.classList.add('done');setTimeout(()=>screen.remove(),700)},380);
  };
  wait();
 };
 requestAnimationFrame(()=>requestAnimationFrame(step));
})();


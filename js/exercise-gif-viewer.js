(()=>{
 'use strict';
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const directGifUrl=value=>{
  const raw=String(value||'').trim();if(!raw)return '';
  try{
   const url=new URL(raw,location.href);
   const id=url.pathname.match(/\/file\/d\/([^/]+)/)?.[1]||url.pathname.match(/\/d\/([^/=]+)/)?.[1]||url.searchParams.get('id');
   if(id&&(/(^|\.)drive\.google\.com$|drive\.usercontent\.google\.com$/.test(url.hostname)||url.hostname==='lh3.googleusercontent.com'))return `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}`;
  }catch(_){}
  return raw;
 };
 const viewerBackdrop=()=>document.querySelector('#modal-root .exercise-gif-modal-backdrop');
 let returnFocus=null;
 const closeViewer=()=>{
  const backdrop=viewerBackdrop();
  if(backdrop)backdrop.remove();
  const target=returnFocus;returnFocus=null;
  if(target?.isConnected)requestAnimationFrame(()=>target.focus({preventScroll:true}));
 };
 // Run before the app's general modal handler so closing this top layer never clears the form beneath it.
 document.addEventListener('click',event=>{
  const closeButton=event.target.closest('[data-gif-viewer-close]');
  if(!closeButton)return;
  event.preventDefault();event.stopImmediatePropagation();closeViewer();
 },true);
 window.openExerciseGif=async function openExerciseGif(idOrItem){
  const root=document.querySelector('#modal-root');if(!root)return;
  const existing=viewerBackdrop();if(existing)existing.remove();
  returnFocus=document.activeElement;
  root.insertAdjacentHTML('beforeend',`<div class="modal-backdrop exercise-gif-modal-backdrop"><section class="modal modal-wide exercise-gif-modal" role="dialog" aria-modal="true" aria-labelledby="exercise-gif-title"><h2 id="exercise-gif-title">Demonstração do exercício</h2><div class="exercise-gif-viewer"><div class="exercise-gif-viewer-frame"><span class="exercise-gif-viewer-status" role="status">Carregando exercício…</span></div><div class="form-actions"><button type="button" class="btn secondary" data-gif-viewer-close>Fechar</button></div></div></section></div>`);
  const backdrop=viewerBackdrop(),frame=backdrop?.querySelector('.exercise-gif-viewer-frame'),status=frame?.querySelector('.exercise-gif-viewer-status'),title=backdrop?.querySelector('#exercise-gif-title');
  if(!backdrop||!frame)return;
  requestAnimationFrame(()=>backdrop.querySelector('[data-gif-viewer-close]')?.focus({preventScroll:true}));
  try{
   const supplied=typeof idOrItem==='object'&&idOrItem?idOrItem:null;
   const items=supplied?[supplied]:await window.NVDB.all('exercises');
   if(!backdrop.isConnected)return;
   const exercise=supplied||items.find(item=>String(item.id)===String(idOrItem));
   if(!exercise)throw Error('Não foi possível localizar este item.');
   const isCardio=exercise.mediaType==='cardio';
   title.textContent=exercise.name||`Demonstração de ${isCardio?'cardio':'exercício'}`;
   const url=directGifUrl(exercise.gifUrl||exercise.driveLink);
   if(!url)throw Error(`Este ${isCardio?'cardio':'exercício'} não possui GIF cadastrado.`);
   const image=document.createElement('img');image.alt=`GIF animado: ${exercise.name|| (isCardio?'cardio':'exercício')}`;image.loading='eager';image.decoding='async';image.referrerPolicy='no-referrer';
   image.onload=()=>{if(status.isConnected)status.remove()};
   image.onerror=()=>{if(status.isConnected){status.textContent='Não foi possível carregar este GIF. Verifique o compartilhamento do arquivo.';status.classList.add('error')}};
   frame.append(image);image.src=url;
  }catch(error){if(status?.isConnected){status.textContent=error?.message||'Não foi possível carregar a demonstração.';status.classList.add('error')}}
 };
})();

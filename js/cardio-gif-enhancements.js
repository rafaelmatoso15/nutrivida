(()=>{
 'use strict';
 const view=document.querySelector('#view'),modalRoot=document.querySelector('#modal-root');
 if(!view||!modalRoot)return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const normalizeUrl=value=>{
  const raw=String(value||'').trim();if(!raw)return '';
  try{const url=new URL(raw,location.href),id=url.pathname.match(/\/file\/d\/([^/]+)/)?.[1]||url.pathname.match(/\/d\/([^/=]+)/)?.[1]||url.searchParams.get('id');if(id&&(/(^|\.)drive\.google\.com$|drive\.usercontent\.google\.com$/.test(url.hostname)||url.hostname==='lh3.googleusercontent.com'))return `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}`}catch(_){}
  return raw;
 };
 const mediaById=new Map();let activityCache=null,syncTimer=0;
 const mediaButton=(activity,kind='cardio')=>`<button type="button" class="exercise-gif-trigger cardio-gif-trigger" data-cardio-gif-open="${esc(activity.id)}" aria-label="Abrir GIF animado de ${esc(activity.name||'cardio')}" title="Toque para ver o GIF animado"><span aria-hidden="true">▶</span></button>`;
 async function loadActivities(force=false){
  if(!force&&activityCache)return activityCache;
  if(!window.NVDB?.ready)return [];
  try{activityCache=await window.NVDB.all('activities');for(const item of activityCache){if(item?.id)mediaById.set(String(item.id),{...item,mediaType:'cardio',gifUrl:normalizeUrl(item.gifUrl||item.driveLink)})}return activityCache}catch(_){return []}
 }
 async function syncVisibleRows(){
  if(!window.NVDB?.ready)return;
  const records=await loadActivities(true);
  const names=new Map(records.map(item=>[String(item.name||'').toLocaleLowerCase('pt-BR'),item]));
  view.querySelectorAll('[data-edit="activities"],[data-edit="cardio"]').forEach(editButton=>{
   const row=editButton.closest('.row-card'),main=row?.querySelector('.row-main');if(!row||!main||main.querySelector('[data-cardio-gif-open]'))return;
   const activityId=editButton.dataset.id,activity=editButton.dataset.edit==='activities'?records.find(item=>String(item.id)===String(activityId)):names.get(String(main.querySelector('strong')?.textContent||'').trim().toLocaleLowerCase('pt-BR'));
   const url=normalizeUrl(activity?.gifUrl||activity?.driveLink);if(!activity||!url)return;
   addPlayButton(main,activity,url);
  });
  view.querySelectorAll('.training-cardio-entry [data-cardio-name]').forEach(main=>{
   if(main.querySelector('[data-cardio-gif-open]'))return;
   const activity=names.get(String(main.dataset.cardioName||'').trim().toLocaleLowerCase('pt-BR'));
   const url=normalizeUrl(activity?.gifUrl||activity?.driveLink);if(activity&&url)addPlayButton(main,activity,url);
  });
  const form=modalRoot.querySelector('#cardio-log-form');if(form)installLogPreview(form,records);
 }
 function addPlayButton(main,activity,url){
  const entry={...activity,mediaType:'cardio',gifUrl:url};mediaById.set(String(entry.id),entry);
  const button=document.createElement('button');button.type='button';button.className='exercise-gif-trigger cardio-gif-trigger';button.dataset.cardioGifOpen=String(entry.id);button.title='Toque para ver o GIF animado';button.setAttribute('aria-label',`Abrir GIF animado de ${entry.name||'cardio'}`);button.innerHTML='<span aria-hidden="true">▶</span>';
  const title=main.querySelector('strong');if(title)main.insertBefore(button,title);else main.prepend(button);
 }
 function queueSync(force=false){clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncVisibleRows(force),50)}
 function installActivityEditor(){
  const form=modalRoot.querySelector('#edit-form');if(!form||form.dataset.nvCardioGifReady)return;
  const light=form.querySelector('[name="light"]'),moderate=form.querySelector('[name="moderate"]'),intense=form.querySelector('[name="intense"]');
  if(!light||!moderate||!intense)return;
  const fieldGrid=form.querySelector('.field-grid');if(!fieldGrid)return;
  form.dataset.nvCardioGifReady='true';
  const nameField=form.querySelector('[name="name"]'),name=String(nameField?.value||'').trim(),id=form.querySelector('[data-edit="activities"]')?.dataset.id||'';
  const saved=(activityCache||[]).find(item=>String(item.name||'').toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR'));
  const field=document.createElement('div');field.className='field full nv-cardio-gif-field';field.innerHTML=`<label for="cardio-gif-url">Link do GIF</label><input id="cardio-gif-url" name="gifUrl" type="url" autocomplete="url" placeholder="https://drive.google.com/..." value="${esc(normalizeUrl(saved?.gifUrl||saved?.driveLink||''))}"><div class="cardio-gif-preview" id="cardio-gif-preview"><span class="source-note">Adicione um link de GIF para exibir a demonstração.</span></div>`;
  fieldGrid.append(field);
  const input=field.querySelector('#cardio-gif-url'),preview=field.querySelector('#cardio-gif-preview');
  const refresh=()=>{
   const gifUrl=normalizeUrl(input.value),label=String(nameField?.value||'Atividade de cardio').trim()||'Atividade de cardio',mediaId=String(saved?.id||id||`cardio-preview-${label}`);
   if(gifUrl){const item={...(saved||{}),id:mediaId,name:label,gifUrl,mediaType:'cardio'};mediaById.set(mediaId,item);preview.innerHTML=mediaButton(item)}
   else preview.innerHTML='<span class="source-note">Adicione um link de GIF para exibir a demonstração.</span>';
  };
  input.addEventListener('input',refresh);nameField?.addEventListener('input',refresh);refresh();
 }
 function installLogPreview(form,records){
  const select=form.querySelector('#cardio-log-name');if(!select)return;
  let button=form.querySelector('[data-cardio-log-gif]');
  if(!button){button=document.createElement('button');button.type='button';button.className='exercise-gif-trigger cardio-gif-trigger';button.dataset.cardioLogGif='';button.setAttribute('aria-label','Ver GIF da atividade selecionada');button.title='Ver GIF da atividade selecionada';button.innerHTML='<span aria-hidden="true">▶</span>';select.insertAdjacentElement('afterend',button)}
  const refresh=()=>{const key=String(select.value||'').trim().toLocaleLowerCase('pt-BR'),activity=records.find(item=>String(item.name||'').trim().toLocaleLowerCase('pt-BR')===key),url=normalizeUrl(activity?.gifUrl||activity?.driveLink);button.hidden=!url;if(!url){delete button.dataset.cardioGifOpen;return}const entry={...activity,mediaType:'cardio',gifUrl:url};mediaById.set(String(entry.id),entry);button.dataset.cardioGifOpen=String(entry.id)};
  if(!select.dataset.nvCardioGifBound){select.dataset.nvCardioGifBound='true';select.addEventListener('change',refresh)}
  refresh();
 }
 async function handleGif(event){
  const cardioButton=event.target.closest('[data-cardio-gif-open]');
  if(cardioButton){event.preventDefault();event.stopImmediatePropagation();const id=String(cardioButton.dataset.cardioGifOpen),item=mediaById.get(id);if(item)window.NVExerciseMedia?.open?.(item);else{const records=await loadActivities(true),found=records.find(entry=>String(entry.id)===id);if(found&&normalizeUrl(found.gifUrl||found.driveLink))window.NVExerciseMedia?.open?.({...found,mediaType:'cardio'})}return}
  const exerciseButton=event.target.closest('#exercise-gif-preview [data-exercise-gif-open]');
  if(exerciseButton){event.preventDefault();event.stopImmediatePropagation();const form=modalRoot.querySelector('#exercise-form'),id=exerciseButton.dataset.exerciseGifOpen,name=form?.querySelector('#exercise-name')?.value||'Exercício',gifUrl=normalizeUrl(form?.querySelector('#exercise-gif-url')?.value);if(gifUrl)window.NVExerciseMedia?.open?.({id,name,gifUrl,mediaType:'exercise'});return}
 }
 document.addEventListener('click',handleGif,true);
 const viewObserver=new MutationObserver(()=>queueSync());viewObserver.observe(view,{childList:true,subtree:true});
 const modalObserver=new MutationObserver(()=>{loadActivities().then(()=>{installActivityEditor();queueSync()})});modalObserver.observe(modalRoot,{childList:true,subtree:true});
 window.addEventListener('nv-data-changed',event=>{if(event.detail?.store==='activities'){activityCache=null;queueSync(true)}});
 window.addEventListener('nv-data-changed',event=>{if(event.detail?.store==='cardio')queueSync()});
 loadActivities().then(()=>{installActivityEditor();queueSync()});
})();

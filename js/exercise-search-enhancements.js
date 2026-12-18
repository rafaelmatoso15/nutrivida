(()=>{
 'use strict';
 const view=document.querySelector('#view'),modalRoot=document.querySelector('#modal-root');
 if(!view||!modalRoot)return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const normalize=value=>String(value??'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 let exerciseQuery='',cardioQuery='',picker=null;
 const makeSearch=(id,placeholder)=>{const label=document.createElement('label');label.className='nv-library-search-field';label.setAttribute('for',id);label.textContent='Pesquisar';const input=document.createElement('input');input.id=id;input.type='search';input.className='search';input.autocomplete='off';input.placeholder=placeholder;label.append(input);return {label,input}};
 function filterRows(root,selector,query,getText){if(!root)return;const q=normalize(query);root.querySelectorAll(selector).forEach(row=>{row.style.display=q&&!normalize(getText(row)).includes(q)?'none':''})}
 function filterExerciseLibrary(){filterRows(view.querySelector('#exercise-library-list'),'.training-swipe-card',exerciseQuery,row=>row.querySelector('.exercise-library-name strong')?.textContent||'')}
 function filterCardioLibrary(){filterRows(view.querySelector('#cardio-library-list'),'.row-card',cardioQuery,row=>row.querySelector('.row-main strong')?.textContent||'')}
 function setupLibrarySearch(){
  const exerciseTools=view.querySelector('#exercise-library .exercise-library-tools');
  if(exerciseTools&&!exerciseTools.querySelector('#nv-exercise-library-search')){
   const {label,input}=makeSearch('nv-exercise-library-search','Pesquisar exercício');input.value=exerciseQuery;input.addEventListener('input',()=>{exerciseQuery=input.value;filterExerciseLibrary()});exerciseTools.insertBefore(label,exerciseTools.firstChild);
  }
  const cardioTools=view.querySelector('#cardio-library .cardio-library-tools');
  if(cardioTools&&!cardioTools.querySelector('#nv-cardio-library-search')){
   const {label,input}=makeSearch('nv-cardio-library-search','Pesquisar atividade de cardio');input.value=cardioQuery;input.addEventListener('input',()=>{cardioQuery=input.value;filterCardioLibrary()});
   const addButton=cardioTools.querySelector('[data-action="add-activity"]');cardioTools.insertBefore(label,addButton||cardioTools.firstChild);
   const note=cardioTools.querySelector('.source-note');if(note)cardioTools.append(note);
  }
  filterExerciseLibrary();filterCardioLibrary();
 }
 const pickerMarkup=mode=>`<div class="modal-backdrop nv-plan-picker-backdrop nv-active-picker-backdrop"><section class="modal nv-plan-picker-modal nv-active-picker-modal" role="dialog" aria-modal="true" aria-labelledby="nv-active-picker-title"><div class="nv-picker-heading"><h2 id="nv-active-picker-title">${mode==='replace'?'Substituir exercício':'Adicionar exercícios ao treino iniciado'}</h2><a class="nv-picker-help" href="https://www.gifdotreino.com/" target="_blank" rel="noopener noreferrer" aria-label="Ajuda: abrir GIFs do treino" title="Ajuda — GIFs do treino">?</a></div><div class="nv-plan-picker-tools"><label for="nv-active-picker-search">Pesquisar exercício<input id="nv-active-picker-search" class="search" type="search" autocomplete="off" placeholder="Digite o nome do exercício"></label><label for="nv-active-picker-group">Filtrar por grupo muscular<select id="nv-active-picker-group" class="search"><option value="__favorites__">Favoritos</option><option value="">Todos os grupos</option></select></label></div><p class="nv-plan-picker-count" aria-live="polite">${mode==='replace'?'Selecione um exercício.':'Selecione um ou mais exercícios.'}</p><div class="nv-plan-picker-list" role="group" aria-label="Exercícios disponíveis"><div class="empty">Carregando exercícios…</div></div><div class="form-actions nv-plan-picker-actions"><button type="button" class="btn secondary" data-active-picker-cancel>Cancelar</button><button type="button" class="btn" data-active-picker-save hidden>Salvar</button></div></section></div>`;
 function updateActivePicker(){
  if(!picker)return;
  const group=picker.backdrop.querySelector('#nv-active-picker-group').value,q=normalize(picker.backdrop.querySelector('#nv-active-picker-search').value),list=picker.backdrop.querySelector('.nv-plan-picker-list');
  let filtered=group==='__favorites__'?picker.exercises.filter(ex=>!!ex.favorite):picker.exercises.filter(ex=>!group||String(ex.group||'')===group);
  if(picker.excludeExerciseId)filtered=filtered.filter(ex=>String(ex.id)!==String(picker.excludeExerciseId));
  if(q)filtered=filtered.filter(ex=>normalize(ex.name).includes(q));
  filtered=[...filtered].sort((a,b)=>(Number(!!b.favorite)-Number(!!a.favorite))||String(a.name||'').localeCompare(String(b.name||''),'pt-BR'));
  if(!filtered.length){list.innerHTML=`<div class="empty">${q?'Nenhum exercício corresponde à pesquisa e ao grupo selecionado.':group==='__favorites__'?'Você ainda não tem exercícios favoritos. Marque uma estrela ou escolha um grupo.':'Nenhum exercício neste grupo.'}</div>`;updateActivePickerCount();return}
  list.innerHTML=filtered.map(ex=>{const id=String(ex.id),checked=picker.selected.has(id),thumb=window.NVExerciseMedia?.thumbMarkup?.(ex,40)||'',favorite=!!ex.favorite;return `<div class="nv-plan-picker-item${checked?' selected':''}" role="${picker.mode==='replace'?'radio':'checkbox'}" aria-checked="${checked}" tabindex="0" data-active-exercise-id="${esc(id)}"><span class="nv-plan-picker-check" aria-hidden="true">${checked?'✓':''}</span>${thumb}<span class="nv-plan-picker-name"><strong>${esc(ex.name||'Exercício')}</strong><small>${esc(ex.group||'Sem grupo')}${ex.equipment?' · '+esc(ex.equipment):''}</small></span><button type="button" class="nv-exercise-favorite" data-exercise-favorite="${esc(id)}" aria-label="${favorite?'Remover dos':'Adicionar aos'} favoritos" aria-pressed="${favorite}" title="${favorite?'Remover dos':'Adicionar aos'} favoritos">${favorite?'★':'☆'}</button></div>`}).join('');
  updateActivePickerCount();
 }
 function updateActivePickerCount(){if(!picker)return;const count=picker.selected.size,save=picker.backdrop.querySelector('[data-active-picker-save]');picker.backdrop.querySelector('.nv-plan-picker-count').textContent=picker.mode==='replace'?(count?'1 exercício selecionado.':'Selecione um exercício.'):(count?`${count} ${count===1?'exercício selecionado':'exercícios selecionados'}. Toque para marcar ou desmarcar.`:'Selecione um ou mais exercícios.');save.hidden=count===0}
 function closeActivePicker(){if(!picker)return;const {backdrop,focus}=picker;backdrop.remove();picker=null;if(focus?.isConnected)focus.focus({preventScroll:true})}
 function toggleActiveExercise(item){if(!picker)return;const id=String(item.dataset.activeExerciseId);if(picker.selected.has(id))picker.selected.delete(id);else{if(picker.mode==='replace')picker.selected.clear();picker.selected.add(id)}updateActivePicker()}
 async function openActivePicker(mode,focus,sessionId=''){
  if(picker)return;
  const wrap=document.createElement('div');wrap.innerHTML=pickerMarkup(mode);const layer=wrap.firstElementChild;modalRoot.append(layer);picker={mode,sessionId,backdrop:layer,focus,exercises:[],selected:new Set()};
  layer.querySelector('[data-active-picker-cancel]').addEventListener('click',closeActivePicker);
  layer.querySelector('#nv-active-picker-group').addEventListener('change',updateActivePicker);
  layer.querySelector('#nv-active-picker-search').addEventListener('input',event=>{const group=layer.querySelector('#nv-active-picker-group');if(group.value==='__favorites__'&&event.currentTarget.value.trim())group.value='';updateActivePicker()});
  const list=layer.querySelector('.nv-plan-picker-list');
  list.addEventListener('click',event=>{if(event.target.closest('[data-exercise-favorite]'))return;const gif=event.target.closest('[data-exercise-gif-open]');if(gif){event.preventDefault();event.stopPropagation();window.NVExerciseMedia?.open?.(gif.dataset.exerciseGifOpen);return}const item=event.target.closest('[data-active-exercise-id]');if(item)toggleActiveExercise(item)});
  list.addEventListener('keydown',event=>{if(!['Enter',' '].includes(event.key)||event.target.closest('[data-exercise-gif-open]')||event.target.closest('[data-exercise-favorite]'))return;const item=event.target.closest('[data-active-exercise-id]');if(item){event.preventDefault();toggleActiveExercise(item)}});
  layer.querySelector('[data-active-picker-save]').addEventListener('click',saveActivePicker);
  requestAnimationFrame(()=>layer.querySelector('#nv-active-picker-search')?.focus({preventScroll:true}));
  try{picker.exercises=await window.NVDB.all('exercises');if(!layer.isConnected)return;if(mode==='replace'){const settings=await window.NVDB.all('settings'),session=settings.find(item=>item.id==='active-workout'&&item.session)?.session,target=session?.exercises?.find(item=>String(item.sessionId)===String(sessionId));picker.excludeExerciseId=target?.exerciseId||''}const groups=[...new Set(picker.exercises.map(ex=>String(ex.group||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));const select=layer.querySelector('#nv-active-picker-group');groups.forEach(group=>{const option=document.createElement('option');option.value=group;option.textContent=group;select.append(option)});select.value='__favorites__';updateActivePicker()}catch(_){if(layer.isConnected)list.innerHTML='<div class="empty">Não foi possível carregar os exercícios. Feche e tente novamente.</div>'}
 }
 async function saveActivePicker(){
  if(!picker?.selected.size)return;
  const current=picker,chosen=current.exercises.filter(ex=>current.selected.has(String(ex.id)));
  try{
   const settings=await window.NVDB.all('settings'),saved=settings.find(item=>item.id==='active-workout'&&item.session);
   if(!saved)throw new Error('O treino iniciado não está mais disponível.');
   const session=JSON.parse(JSON.stringify(saved.session));
   if(current.mode==='add'){
    for(const exercise of chosen){const count=3;session.exercises=session.exercises||[];session.exercises.push({sessionId:window.NV.id(),exerciseId:exercise.id,name:exercise.name||'Exercício',plannedSets:count,plannedReps:'',targetLoadKg:'',sets:Array.from({length:count},()=>({kg:'',reps:'',completed:false}))})}
   }else{
    const selected=chosen[0],target=session.exercises?.find(item=>String(item.sessionId)===String(current.sessionId));if(!target||!selected)throw new Error('Não foi possível localizar o exercício deste treino.');const count=Math.max(1,Math.floor(Number(target.plannedSets)||target.sets?.length||3));target.exerciseId=selected.id;target.name=selected.name||'Exercício';target.targetLoadKg='';target.sets=Array.from({length:count},()=>({kg:'',reps:'',completed:false}));
   }
   await window.NVDB.put('settings',{...saved,session});closeActivePicker();window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'settings'}}));window.NV?.toast?.(current.mode==='add'?'Exercícios adicionados ao treino iniciado.':'Exercício substituído e treino sincronizado.');
  }catch(error){window.NV?.toast?.(error?.message||'Não foi possível atualizar o treino iniciado.')}
 }
 document.addEventListener('click',event=>{
  const add=event.target.closest('[data-active-add-exercise]');
  if(add){event.preventDefault();event.stopImmediatePropagation();openActivePicker('add',add);return}
  const replace=event.target.closest('[data-active-exercise-replace]');
  if(replace){event.preventDefault();event.stopImmediatePropagation();openActivePicker('replace',replace,replace.dataset.activeExerciseReplace)}
 },true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&picker){event.preventDefault();event.stopImmediatePropagation();closeActivePicker()}},true);
 window.addEventListener('nv-exercise-favorites-updated',async()=>{if(!picker)return;try{picker.exercises=await window.NVDB.all('exercises');updateActivePicker()}catch(_){}});
 const observer=new MutationObserver(setupLibrarySearch);observer.observe(view,{childList:true,subtree:true});setupLibrarySearch();
})();

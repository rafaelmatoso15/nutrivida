(()=>{
 'use strict';
 const modalRoot=document.querySelector('#modal-root');
 if(!modalRoot)return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const normalize=value=>String(value??'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 let currentForm=null,activePicker=null;
 const pickerMarkup=()=>`<div class="modal-backdrop nv-plan-picker-backdrop"><section class="modal nv-plan-picker-modal" role="dialog" aria-modal="true" aria-labelledby="nv-plan-picker-title"><div class="nv-picker-heading"><h2 id="nv-plan-picker-title">Adicionar exercícios à ficha</h2><a class="nv-picker-help" href="https://www.gifdotreino.com/" target="_blank" rel="noopener noreferrer" aria-label="Ajuda: abrir GIFs do treino" title="Ajuda — GIFs do treino">?</a></div><div class="nv-plan-picker-tools"><label for="nv-plan-picker-search">Pesquisar exercício<input id="nv-plan-picker-search" class="search" type="search" autocomplete="off" placeholder="Digite o nome do exercício"></label><label for="nv-plan-picker-group">Filtrar por grupo muscular<select id="nv-plan-picker-group" class="search"><option value="__favorites__">Favoritos</option><option value="">Todos os grupos</option></select></label></div><p class="nv-plan-picker-count" aria-live="polite">Selecione um ou mais exercícios.</p><div class="nv-plan-picker-list" role="group" aria-label="Exercícios disponíveis"><div class="empty">Carregando exercícios…</div></div><div class="form-actions nv-plan-picker-actions"><button type="button" class="btn secondary" data-plan-picker-cancel>Cancelar</button><button type="button" class="btn" data-plan-picker-add hidden>Salvar</button></div></section></div>`;
 function updatePicker(){
  if(!activePicker)return;
  const {backdrop,exercises,selected}=activePicker,group=backdrop.querySelector('#nv-plan-picker-group').value,query=normalize(backdrop.querySelector('#nv-plan-picker-search').value),list=backdrop.querySelector('.nv-plan-picker-list');
  let filtered=group==='__favorites__'?exercises.filter(ex=>!!ex.favorite):exercises.filter(ex=>!group||String(ex.group||'')===group);
  if(query)filtered=filtered.filter(ex=>normalize(ex.name).includes(query));
  filtered=[...filtered].sort((a,b)=>(Number(!!b.favorite)-Number(!!a.favorite))||String(a.name||'').localeCompare(String(b.name||''),'pt-BR'));
  if(!filtered.length){list.innerHTML=query?'<div class="empty">Nenhum exercício corresponde à pesquisa e ao grupo selecionado.</div>':group==='__favorites__'?'<div class="empty">Você ainda não tem exercícios favoritos. Marque uma estrela ou escolha um grupo.</div>':'<div class="empty">Nenhum exercício neste grupo.</div>';return}
  list.innerHTML=filtered.map(ex=>{const id=String(ex.id),checked=selected.has(id),thumb=window.NVExerciseMedia?.thumbMarkup?.(ex,40)||'',favorite=!!ex.favorite;return `<div class="nv-plan-picker-item${checked?' selected':''}" role="checkbox" aria-checked="${checked}" tabindex="0" data-plan-exercise-id="${esc(id)}"><span class="nv-plan-picker-check" aria-hidden="true">${checked?'✓':''}</span>${thumb}<span class="nv-plan-picker-name"><strong>${esc(ex.name||'Exercício')}</strong><small>${esc(ex.group||'Sem grupo')}${ex.equipment?' · '+esc(ex.equipment):''}</small></span><button type="button" class="nv-exercise-favorite" data-exercise-favorite="${esc(id)}" aria-label="${favorite?'Remover dos':'Adicionar aos'} favoritos" aria-pressed="${favorite}" title="${favorite?'Remover dos':'Adicionar aos'} favoritos">${favorite?'★':'☆'}</button></div>`}).join('');
 }
 function updateCount(){if(!activePicker)return;const count=activePicker.selected.size;activePicker.backdrop.querySelector('.nv-plan-picker-count').textContent=count?`${count} ${count===1?'exercício selecionado':'exercícios selecionados'}. Toque para marcar ou desmarcar.`:'Selecione um ou mais exercícios.';activePicker.backdrop.querySelector('[data-plan-picker-add]').hidden=count===0}
 function closePicker(){if(!activePicker)return;const backdrop=activePicker.backdrop,focus=activePicker.focus;backdrop.remove();activePicker=null;if(focus?.isConnected)focus.focus({preventScroll:true})}
 function makePlanRow(exercise){
  const row=document.createElement('div');row.className='plan-exercise-row nv-picker-exercise-row';row.dataset.nvPickerRow='true';
  const thumb=window.NVExerciseMedia?.thumbMarkup?.(exercise,44)||'';
  row.innerHTML=`<input class="plan-exercise" type="hidden" value="${esc(exercise.id)}"><input class="plan-sets" type="hidden" value="3"><input class="plan-reps" type="hidden" value="8–12"><div class="nv-plan-picker-exercise-info">${thumb}<span><strong>${esc(exercise.name||'Exercício')}</strong><small>${esc(exercise.group||'Sem grupo')}${exercise.equipment?' · '+esc(exercise.equipment):''}</small></span></div><label class="plan-load-field">Carga (kg)<input class="plan-load" type="number" min="0" step="any" inputmode="decimal" value=""></label><div class="plan-row-actions"><button type="button" class="btn secondary small move-up" aria-label="Mover exercício para cima">↑</button><button type="button" class="btn secondary small move-down" aria-label="Mover exercício para baixo">↓</button><button type="button" class="btn danger small remove-plan-exercise">Remover</button></div>`;
  row.querySelector('.remove-plan-exercise').addEventListener('click',()=>row.remove());
  row.querySelector('.move-up').addEventListener('click',()=>{const previous=row.previousElementSibling;if(previous)row.parentNode.insertBefore(row,previous)});
  row.querySelector('.move-down').addEventListener('click',()=>{const next=row.nextElementSibling;if(next)row.parentNode.insertBefore(next,row)});
  return row;
 }
 async function openPicker(form,button){
  if(activePicker)return;
  currentForm=form;
  const backdrop=document.createElement('div');backdrop.innerHTML=pickerMarkup();const layer=backdrop.firstElementChild;modalRoot.append(layer);
  activePicker={backdrop:layer,exercises:[],selected:new Set(),focus:button};
  layer.querySelector('[data-plan-picker-cancel]').addEventListener('click',closePicker);
  layer.querySelector('#nv-plan-picker-group').addEventListener('change',updatePicker);
  layer.querySelector('#nv-plan-picker-search').addEventListener('input',event=>{const group=layer.querySelector('#nv-plan-picker-group');if(group.value==='__favorites__'&&event.currentTarget.value.trim())group.value='';updatePicker()});
  const list=layer.querySelector('.nv-plan-picker-list');
  list.addEventListener('click',event=>{
   if(event.target.closest('[data-exercise-favorite]'))return;
   const gif=event.target.closest('[data-exercise-gif-open]');
   if(gif){event.preventDefault();event.stopPropagation();window.NVExerciseMedia?.open?.(gif.dataset.exerciseGifOpen);return}
   const item=event.target.closest('[data-plan-exercise-id]');if(item)toggleExercise(item)
  });
  list.addEventListener('keydown',event=>{if(!['Enter',' '].includes(event.key)||event.target.closest('[data-exercise-gif-open]')||event.target.closest('[data-exercise-favorite]'))return;const item=event.target.closest('[data-plan-exercise-id]');if(item){event.preventDefault();toggleExercise(item)}});
  layer.querySelector('[data-plan-picker-add]').addEventListener('click',()=>{
   if(!activePicker?.selected.size||!currentForm?.isConnected)return;
   const list=currentForm.querySelector('#plan-exercises');if(!list)return;
   const chosen=activePicker.exercises.filter(ex=>activePicker.selected.has(String(ex.id)));
   chosen.forEach(ex=>list.append(makePlanRow(ex)));
   closePicker();
  });
  requestAnimationFrame(()=>layer.querySelector('#nv-plan-picker-search')?.focus({preventScroll:true}));
  try{
   const exercises=await window.NVDB.all('exercises');if(!layer.isConnected)return;
   activePicker.exercises=exercises;
   const groups=[...new Set(exercises.map(ex=>String(ex.group||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
   const select=layer.querySelector('#nv-plan-picker-group');groups.forEach(group=>{const option=document.createElement('option');option.value=group;option.textContent=group;select.append(option)});
   select.value='__favorites__';updatePicker();updateCount();
  }catch(error){if(layer.isConnected)list.innerHTML='<div class="empty">Não foi possível carregar os exercícios. Feche e tente novamente.</div>'}
 }
 function toggleExercise(item){if(!activePicker)return;const id=String(item.dataset.planExerciseId);if(activePicker.selected.has(id))activePicker.selected.delete(id);else activePicker.selected.add(id);updatePicker();updateCount()}
 async function reloadPickerExercises(){if(!activePicker)return;try{activePicker.exercises=await window.NVDB.all('exercises');updatePicker()}catch(_){}}
 window.addEventListener('nv-exercise-favorites-updated',reloadPickerExercises);
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-exercise-favorite]');if(!button)return;
  event.preventDefault();event.stopImmediatePropagation();
  try{const id=String(button.dataset.exerciseFavorite),item=(await window.NVDB.all('exercises')).find(ex=>String(ex.id)===id);if(!item)return;await window.NVDB.put('exercises',{...item,favorite:!item.favorite});window.dispatchEvent(new CustomEvent('nv-exercise-favorites-updated',{detail:{id,favorite:!item.favorite}}));window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'exercises'}}))}
  catch(error){window.NV?.toast?.(error?.message||'Não foi possível atualizar o favorito.')}
 },true);
 document.addEventListener('click',event=>{
  const add=event.target.closest('#plan-add-exercise');
  if(add){const form=add.closest('#plan-form');if(form){event.preventDefault();event.stopImmediatePropagation();openPicker(form,add)}return}
  const remove=event.target.closest('#plan-exercises .remove-plan-exercise');
  if(remove){const row=remove.closest('.plan-exercise-row');if(row?.dataset.nvPickerRow==='true')return;event.preventDefault();event.stopImmediatePropagation();row?.remove()}
 },true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activePicker){event.preventDefault();event.stopImmediatePropagation();closePicker()}},true);
 function repairPlanForm(){
  const form=modalRoot.querySelector('#plan-form');if(!form||form.dataset.nvPickerPrepared)return;
  form.dataset.nvPickerPrepared='true';
  const note=[...form.querySelectorAll('.source-note')].find(item=>item.textContent.trim().startsWith('Cada exercício tem suas próprias séries, repetições e carga inicial.'));
  note?.remove();
  const list=form.querySelector('#plan-exercises');
  [...(list?.querySelectorAll('.plan-exercise-row')||[])].forEach(row=>{
   const sets=row.querySelector('.plan-sets'),reps=row.querySelector('.plan-reps');
   sets?.removeAttribute('required');reps?.removeAttribute('required');
   if(sets&&!sets.value)sets.value='3';if(reps&&!reps.value)reps.value='8–12';
   const selected=row.querySelector('.plan-exercise')?.value,typed=row.querySelector('.plan-exercise-search')?.value;
   if(!selected&&!typed)row.remove();
  });
 }
 new MutationObserver(repairPlanForm).observe(modalRoot,{childList:true,subtree:true});
 repairPlanForm();
})();

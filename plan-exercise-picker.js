/* Seleção múltipla de exercícios na criação e edição de fichas. */
(()=>{
 'use strict';
 const root=document.querySelector('#modal-root');
 if(!root)return;
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 let pendingPlanId='';
 const exerciseById=id=>(window.NVDB?.cache?.exercises||[]).find(item=>String(item.id)===String(id));
 const getExercises=()=>window.NVDB?.cache?.exercises||[];
 const makeExerciseRow=({id,name,loadKg=''})=>{
  const row=document.createElement('div');row.className='plan-exercise-row plan-exercise-row-compact';row.dataset.exerciseName=name||'';
  const exercise=exerciseById(id),media=exercise&&window.NVExerciseMedia?.thumbMarkup(exercise,28)||'';
  row.innerHTML=`<input class="plan-exercise" type="hidden" value="${escapeHtml(id)}"><div class="plan-exercise-summary">${media}<div><strong>${escapeHtml(name||exercise?.name||'Exercício')}</strong><small>${escapeHtml(exercise?.group||'')}</small></div></div><label class="plan-load-field">Carga (kg)<input class="plan-load" type="number" min="0" step="any" inputmode="decimal" value="${escapeHtml(loadKg)}"></label><div class="plan-row-actions"><button type="button" class="btn secondary small move-up" aria-label="Mover exercício para cima">↑</button><button type="button" class="btn secondary small move-down" aria-label="Mover exercício para baixo">↓</button><button type="button" class="btn danger small remove-plan-exercise">Remover</button></div>`;
  row.querySelector('.remove-plan-exercise').onclick=()=>row.remove();
  row.querySelector('.move-up').onclick=()=>{const previous=row.previousElementSibling;if(previous)row.parentNode.insertBefore(row,previous)};
  row.querySelector('.move-down').onclick=()=>{const next=row.nextElementSibling;if(next)row.parentNode.insertBefore(next,row)};
  return row;
 };
 const existingRows=list=>[...list.querySelectorAll('.plan-exercise-row')].map(row=>{
  const id=row.querySelector('.plan-exercise')?.value||'',exercise=exerciseById(id);
  const name=exercise?.name||row.querySelector('.plan-exercise-search')?.value||row.dataset.exerciseName||'';
  return id?{id,name,loadKg:row.querySelector('.plan-load')?.value??''}:null;
 }).filter(Boolean);
 const mountPicker=(form,list)=>{
  const currentIds=new Set([...list.querySelectorAll('.plan-exercise')].map(input=>String(input.value)).filter(Boolean));
  let chosen=new Set();
  const groups=[...new Set([...(window.NVTraining?.groups||[]),...getExercises().map(ex=>String(ex.group||'').trim()).filter(Boolean)])].filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const overlay=document.createElement('section');overlay.className='training-exercise-picker-screen';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','training-picker-title');
  overlay.innerHTML=`<header class="training-exercise-picker-header"><div><h2 id="training-picker-title">Adicionar exercícios</h2><p>Toque nos exercícios para selecionar vários.</p></div></header><div class="training-exercise-picker-filters"><label for="training-picker-group">Filtrar por grupo muscular</label><select id="training-picker-group" class="search"><option value="">Todos os grupos</option>${groups.map(group=>`<option value="${escapeHtml(group)}">${escapeHtml(group)}</option>`).join('')}</select></div><div class="training-exercise-picker-list" id="training-picker-list" role="list"></div><footer class="training-exercise-picker-footer"><button type="button" class="btn secondary" data-picker-cancel>Cancelar</button><button type="button" class="btn" data-picker-add disabled>Adicionar</button></footer>`;
  root.append(overlay);
  const listBox=overlay.querySelector('#training-picker-list'),filter=overlay.querySelector('#training-picker-group'),add=overlay.querySelector('[data-picker-add]');
  const update=()=>{
   const group=filter.value,items=getExercises().filter(ex=>!group||String(ex.group||'')===group);
   listBox.innerHTML=items.length?items.map(ex=>{
    const id=String(ex.id),inPlan=currentIds.has(id),selected=chosen.has(id),media=window.NVExerciseMedia?.thumbMarkup(ex,28)||'';
    return `<div class="training-exercise-picker-item ${selected?'is-selected':''} ${inPlan?'is-in-plan':''}" role="listitem">${media}<button type="button" class="training-exercise-picker-choice" data-picker-exercise="${escapeHtml(id)}" aria-pressed="${selected}" ${inPlan?'disabled':''}><span><strong>${escapeHtml(ex.name||'Exercício')}</strong><small>${escapeHtml(ex.group||'Sem grupo')}${inPlan?' · Já está na ficha':''}</small></span><span class="training-exercise-picker-check" aria-hidden="true">${inPlan?'✓':selected?'✓':'＋'}</span></button></div>`;
   }).join(''):'<div class="empty">Nenhum exercício neste grupo.</div>';
   add.disabled=chosen.size===0;add.textContent=chosen.size?`Adicionar (${chosen.size})`:'Adicionar';
  };
  filter.onchange=update;
  overlay.addEventListener('click',event=>{
   const cancel=event.target.closest('[data-picker-cancel]');
   if(cancel){event.preventDefault();event.stopPropagation();overlay.remove();return}
   const addButton=event.target.closest('[data-picker-add]');
   if(addButton){event.preventDefault();event.stopPropagation();if(!chosen.size)return;const existing=new Set([...list.querySelectorAll('.plan-exercise')].map(input=>String(input.value)));for(const ex of getExercises()){const id=String(ex.id);if(chosen.has(id)&&!existing.has(id)){list.append(makeExerciseRow({id,name:ex.name||'Exercício'}));existing.add(id)}}overlay.remove();return}
   const choice=event.target.closest('[data-picker-exercise]');
   if(choice&&!choice.disabled){event.preventDefault();event.stopPropagation();const id=String(choice.dataset.pickerExercise);chosen.has(id)?chosen.delete(id):chosen.add(id);update()}
  });
  overlay.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();overlay.remove()}});
  update();filter.value='';
  requestAnimationFrame(()=>filter.focus({preventScroll:true}));
 };
 const enhance=form=>{
  if(form.dataset.exercisePickerEnhanced==='true')return;
  const list=form.querySelector('#plan-exercises'),addButton=form.querySelector('#plan-add-exercise');
  if(!list||!addButton)return;
  form.dataset.exercisePickerEnhanced='true';
  if(pendingPlanId)form.dataset.planId=pendingPlanId;
  pendingPlanId='';
  form.querySelector('.source-note')?.remove();
  form.querySelector('h3')&&(form.querySelector('h3').textContent='Exercícios da ficha');
  const saved=existingRows(list);list.replaceChildren();saved.forEach(item=>list.append(makeExerciseRow(item)));
  addButton.onclick=null;
 };
 const observer=new MutationObserver(()=>{const form=root.querySelector('#plan-form');if(form)enhance(form)});
 observer.observe(root,{childList:true,subtree:true});
 const initialForm=root.querySelector('#plan-form');if(initialForm)enhance(initialForm);
 document.addEventListener('click',event=>{
  const target=event.target.closest('[data-action="add-plan"], [data-edit="plans"]');
  if(target)pendingPlanId=target.matches('[data-edit="plans"]')?String(target.dataset.id||''):'';
 },true);
 document.addEventListener('click',event=>{
  const button=event.target.closest('#plan-add-exercise');
  if(!button)return;
  const form=button.closest('#plan-form');if(!form?.dataset.exercisePickerEnhanced)return;
  event.preventDefault();event.stopImmediatePropagation();
  const list=form.querySelector('#plan-exercises');mountPicker(form,list);
 },true);
 document.addEventListener('submit',async event=>{
  const form=event.target.closest('#plan-form');if(!form?.dataset.exercisePickerEnhanced)return;
  event.preventDefault();event.stopImmediatePropagation();
  const name=String(new FormData(form).get('name')||'').trim(),notes=String(new FormData(form).get('notes')||'').trim(),rows=[...form.querySelectorAll('#plan-exercises .plan-exercise-row')];
  if(!name){form.querySelector('[name="name"]')?.focus();return}
  if(!rows.length){window.NV.toast('Adicione pelo menos um exercício à ficha.');return}
  const exercises=rows.map(row=>{const id=String(row.querySelector('.plan-exercise')?.value||''),exercise=exerciseById(id),exerciseName=exercise?.name||row.dataset.exerciseName||row.querySelector('.plan-exercise-summary strong')?.textContent||'';return id&&exerciseName?{exerciseId:id,name:exerciseName,loadKg:String(row.querySelector('.plan-load')?.value||'').trim()?window.NV.num(row.querySelector('.plan-load').value):''}:null}).filter(Boolean);
  if(!exercises.length){window.NV.toast('Selecione pelo menos um exercício da biblioteca.');return}
  try{
   const id=form.dataset.planId||window.NV.id(),oldRecord=(window.NVDB?.cache?.plans||[]).find(item=>String(item.id)===String(id))||{};
   const record={...oldRecord,id,name,notes,exercises};
   await window.NVDB.put('plans',record);
   root.replaceChildren();
   window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'plans'}}));
   window.NV.toast('Ficha salva com sucesso.');
  }catch(error){window.NV.toast(error?.message||'Não foi possível salvar a ficha.')}
 },true);
})();

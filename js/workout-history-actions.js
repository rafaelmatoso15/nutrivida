/* Reordenação do treino em andamento e criação/cópia de fichas a partir do histórico. */
(()=>{
 'use strict';
 const view=document.querySelector('#view'),modalRoot=document.querySelector('#modal-root');
 if(!view||!modalRoot)return;
 const esc=value=>window.NV?.escape?window.NV.escape(value):String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const notify=message=>window.NV?.toast?.(message);
 const isMobile=()=>window.matchMedia?.('(max-width: 680px)')?.matches===true;
 const readWorkouts=()=>window.NVDB?.cache?.workouts||[];
 const readExercises=()=>window.NVDB?.cache?.exercises||[];
 const findWorkout=id=>readWorkouts().find(item=>String(item.id)===String(id));
 let openReorderSessionId='';

 function closeOtherCards(card,selector,className){
  view.querySelectorAll(selector).forEach(other=>{if(other!==card)other.classList.remove(className)});
 }
 function setOpenReorder(sessionId){
  openReorderSessionId=String(sessionId||'');
  view.querySelectorAll('.active-exercise-swipe.active-reorder-open').forEach(card=>{
   const current=card.querySelector('[data-active-exercise]')?.dataset.activeExercise;
   if(String(current)!==openReorderSessionId)card.classList.remove('active-reorder-open');
  });
  if(openReorderSessionId)cardForSession(openReorderSessionId)?.classList.add('active-reorder-open');
 }
 function closeOpenReorder(){openReorderSessionId='';view.querySelectorAll('.active-exercise-swipe.active-reorder-open').forEach(card=>card.classList.remove('active-reorder-open'))}
 function addActiveMoveButtons(card){
  if(card.querySelector('.active-reorder-actions'))return;
  const actions=document.createElement('div');actions.className='active-reorder-actions';
  actions.innerHTML='<button type="button" data-active-exercise-move="-1" aria-label="Mover exercício para cima" title="Mover para cima">↑</button><button type="button" data-active-exercise-move="1" aria-label="Mover exercício para baixo" title="Mover para baixo">↓</button>';
  card.append(actions);
 }
 function bindActiveReorderGesture(card){
  if(card.dataset.nvReorderGestureReady==='true')return;
  card.dataset.nvReorderGestureReady='true';let start=null;
  card.addEventListener('pointerdown',event=>{
   if(!isMobile()||event.pointerType==='mouse'||event.target.closest('.swipe-actions,.active-reorder-actions')){start=null;return}
   start={x:event.clientX,y:event.clientY};
  },true);
  card.addEventListener('pointerup',event=>{
   if(!start)return;
   const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;
   if(Math.abs(dx)<42||Math.abs(dx)<=Math.abs(dy))return;
   event.preventDefault();event.stopImmediatePropagation();card.dataset.suppressClickUntil=String(Date.now()+700);
   const sessionId=card.querySelector('[data-active-exercise]')?.dataset.activeExercise||'';
   if(dx<0){
    // Se os controles do lado direito estiverem abertos, este gesto apenas
    // recolhe-os; um novo gesto para a esquerda abre as ações desse lado.
    if(card.classList.contains('active-reorder-open')){closeOpenReorder();return}
    closeOpenReorder();
    closeOtherCards(card,'.active-exercise-swipe.swipe-open','swipe-open');
    card.classList.add('swipe-open');
    return;
   }
   // O primeiro gesto para a direita após abrir as ações da esquerda só
   // retorna o cartão ao estado neutro.
   if(card.classList.contains('swipe-open')){card.classList.remove('swipe-open');return}
   closeOtherCards(card,'.active-exercise-swipe.swipe-open','swipe-open');
   if(String(openReorderSessionId)===String(sessionId)&&card.classList.contains('active-reorder-open')){closeOpenReorder();return}
   setOpenReorder(sessionId);
  },true);
  card.addEventListener('pointercancel',()=>{start=null},true);
 }
 function setupActiveReorder(){
  const session=window.NVDB?.cache?.settings?.find(item=>item.id==='active-workout')?.session,items=session?.exercises||[];
  if(openReorderSessionId&&!items.some(item=>String(item.sessionId)===String(openReorderSessionId)))openReorderSessionId='';
  view.querySelectorAll('.active-exercise-swipe').forEach(card=>{
   addActiveMoveButtons(card);bindActiveReorderGesture(card);
   const id=card.querySelector('[data-active-exercise]')?.dataset.activeExercise;
   card.classList.toggle('active-reorder-open',!!openReorderSessionId&&String(id)===String(openReorderSessionId));
   const index=items.findIndex(item=>String(item.sessionId)===String(id)),buttons=card.querySelectorAll('[data-active-exercise-move]');
   if(buttons[0])buttons[0].disabled=index<=0;
   if(buttons[1])buttons[1].disabled=index<0||index>=items.length-1;
  });
 }
 async function moveActiveExercise(sessionId,direction){
  if(!window.NVDB?.ready)return;
  try{
   const settings=(await window.NVDB.all('settings')).find(item=>item.id==='active-workout');
   if(!settings?.session){notify('Não há treino iniciado para atualizar.');return}
   const session=JSON.parse(JSON.stringify(settings.session)),items=Array.isArray(session.exercises)?session.exercises:[],index=items.findIndex(item=>String(item.sessionId)===String(sessionId));
   if(index<0)return;
   const next=index+direction;
   if(next<0||next>=items.length){notify(direction<0?'O exercício já está no início da lista.':'O exercício já está no fim da lista.');return}
   [items[index],items[next]]=[items[next],items[index]];
   await window.NVDB.put('settings',{...settings,session});
   openReorderSessionId=String(sessionId);
   window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'settings'}}));
   requestAnimationFrame(setupActiveReorder);
   notify('Ordem dos exercícios atualizada.');
  }catch(error){notify(error?.message||'Não foi possível alterar a ordem dos exercícios.')}
 }
 function cardForSession(sessionId){return [...view.querySelectorAll('.active-exercise-swipe')].find(card=>String(card.querySelector('[data-active-exercise]')?.dataset.activeExercise)===String(sessionId))}

 function setupHistoryActions(){
  view.querySelectorAll('[data-workout-date]').forEach(card=>{
   card.classList.add('history-workout-card');
   const main=card.querySelector(':scope > .row-main');if(main)main.classList.add('history-workout-main');
   const rowActions=card.querySelector(':scope > .row-actions');if(rowActions)rowActions.classList.add('history-workout-actions');
   const edit=card.querySelector('[data-edit="workouts"][data-id]');if(!edit)return;
   if(!card.querySelector('.history-copy-actions')){
    const actions=document.createElement('div');actions.className='history-copy-actions';
    actions.innerHTML=`<button type="button" data-history-copy-plan="${esc(edit.dataset.id)}">Copiar para Ficha</button><button type="button" data-history-new-plan="${esc(edit.dataset.id)}">Nova Ficha</button>`;
    card.append(actions);
   }
   if(card.dataset.nvHistoryCopyGestureReady==='true')return;
   card.dataset.nvHistoryCopyGestureReady='true';let start=null;
   card.addEventListener('pointerdown',event=>{
    if(!isMobile()||event.pointerType==='mouse'||event.target.closest('.row-actions,.history-copy-actions')){start=null;return}
    start={x:event.clientX,y:event.clientY};
   },true);
   card.addEventListener('pointerup',event=>{
    if(!start)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;
    if(Math.abs(dx)<42||Math.abs(dx)<=Math.abs(dy))return;
    event.preventDefault();event.stopImmediatePropagation();card.dataset.suppressClickUntil=String(Date.now()+700);
    if(dx<0){
     // Do painel de copiar/criar, o gesto para a esquerda apenas fecha o painel.
     if(card.classList.contains('history-copy-open')){card.classList.remove('history-copy-open');return}
     closeOtherCards(card,'.history-workout-card.history-swipe-open','history-swipe-open');
     closeOtherCards(card,'.history-workout-card.history-copy-open','history-copy-open');
     card.classList.add('history-swipe-open');return
    }
    // Das ações Ver/Editar e Excluir, o gesto para a direita apenas fecha-as.
    if(card.classList.contains('history-swipe-open')){card.classList.remove('history-swipe-open');return}
    closeOtherCards(card,'.history-workout-card.history-copy-open','history-copy-open');card.classList.add('history-copy-open');
   },true);
   card.addEventListener('pointercancel',()=>{start=null},true);
  });
 }

 function planExerciseFromWorkout(item,catalog){
  const exercise=catalog.find(candidate=>String(candidate.id)===String(item.exerciseId))||catalog.find(candidate=>String(candidate.name||'').trim().toLocaleLowerCase('pt-BR')===String(item.name||'').trim().toLocaleLowerCase('pt-BR'));
  if(!exercise)return null;
  const sets=Array.isArray(item.sets)?item.sets:[],repValues=sets.map(set=>Math.max(0,Math.floor(Number(set.reps)||0))).filter(Boolean);
  const distinct=[...new Set(repValues)];
  const reps=distinct.length===1?String(distinct[0]):distinct.length>1?`${Math.min(...distinct)}–${Math.max(...distinct)}`:String(item.plannedReps||'8–12');
  return {exerciseId:exercise.id,name:exercise.name,sets:Math.max(1,Math.floor(Number(item.plannedSets)||sets.length||3)),reps,loadKg:'',catalog:exercise};
 }
 function workoutPlanExercises(workout,catalog){
  const source=Array.isArray(workout?.exercises)?workout.exercises:[];
  if(!source.length)return {items:[],error:'Este treino não tem exercícios para copiar.'};
  const items=source.map(item=>planExerciseFromWorkout(item,catalog));
  if(items.some(item=>!item))return {items:[],error:'Não foi possível localizar todos os exercícios deste treino na biblioteca. Nenhuma ficha foi alterada.'};
  return {items};
 }
 function showCopyPlanDialog(workout){
  if(!window.NVDB?.ready){notify('Entre na sua conta para copiar os exercícios.');return}
  const plans=window.NVDB.cache?.plans||[],catalog=readExercises(),mapped=workoutPlanExercises(workout,catalog);
  if(mapped.error){notify(mapped.error);return}
  if(!plans.length){notify('Cadastre uma ficha antes de usar “Copiar para Ficha”.');return}
  modalRoot.innerHTML=`<div class="modal-backdrop nv-workout-copy-backdrop"><section class="modal modal-wide nv-workout-copy-modal" role="dialog" aria-modal="true" aria-labelledby="nv-workout-copy-title"><h2 id="nv-workout-copy-title">Copiar treino para ficha</h2><p class="source-note">Selecione uma ficha. Os exercícios atuais dela serão substituídos pelos exercícios deste treino; o nome e as observações da ficha serão mantidos.</p><form id="nv-workout-copy-form"><div class="field"><label for="nv-workout-copy-select">Ficha existente *</label><select class="search" id="nv-workout-copy-select" name="planId" required><option value="">Selecione uma ficha</option>${plans.map(plan=>`<option value="${esc(plan.id)}">${esc(plan.name||'Ficha')} · ${(plan.exercises||[]).length} exercícios</option>`).join('')}</select></div><div class="form-actions"><button type="button" class="btn secondary" data-workout-copy-cancel>Cancelar</button><button type="submit" class="btn">Substituir exercícios</button></div></form></section></div>`;
  const backdrop=modalRoot.querySelector('.nv-workout-copy-backdrop');
  backdrop.onclick=event=>{if(event.target===backdrop)modalRoot.innerHTML=''};
  backdrop.querySelector('[data-workout-copy-cancel]').onclick=()=>{modalRoot.innerHTML=''};
  backdrop.querySelector('form').onsubmit=async event=>{
   event.preventDefault();const submit=event.currentTarget.querySelector('[type="submit"]');submit.disabled=true;
   try{
    const id=new FormData(event.currentTarget).get('planId'),latest=(await window.NVDB.all('plans')).find(plan=>String(plan.id)===String(id));
    if(!latest)throw new Error('A ficha selecionada não está mais disponível.');
    await window.NVDB.put('plans',{...latest,exercises:mapped.items.map(({catalog,...exercise})=>exercise)});
    modalRoot.innerHTML='';window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'plans'}}));notify('Os exercícios do treino foram copiados para a ficha selecionada.');
   }catch(error){submit.disabled=false;notify(error?.message||'Não foi possível atualizar a ficha.')}
  };
 }
 function openNewPlanFromWorkout(workout){
  const mapped=workoutPlanExercises(workout,readExercises());
  if(mapped.error){notify(mapped.error);return}
  const openPlan=window.NVPlanForm||window.planForm;
  if(typeof openPlan!=='function'){notify('Não foi possível abrir o formulário padrão de nova ficha.');return}
  openPlan({name:String(workout.name||'').slice(0,120),notes:String(workout.notes||''),exercises:mapped.items});
 }

 view.addEventListener('click',event=>{
  const move=event.target.closest('[data-active-exercise-move]');
  if(move){event.preventDefault();event.stopImmediatePropagation();const card=move.closest('.active-exercise-swipe'),sessionId=card?.querySelector('[data-active-exercise]')?.dataset.activeExercise;if(sessionId)void moveActiveExercise(sessionId,Number(move.dataset.activeExerciseMove));return}
  const copy=event.target.closest('[data-history-copy-plan]');
  if(copy){event.preventDefault();event.stopImmediatePropagation();const workout=findWorkout(copy.dataset.historyCopyPlan);if(workout){copy.closest('.history-workout-card')?.classList.remove('history-copy-open','history-swipe-open');showCopyPlanDialog(workout)}return}
  const create=event.target.closest('[data-history-new-plan]');
  if(create){event.preventDefault();event.stopImmediatePropagation();const workout=findWorkout(create.dataset.historyNewPlan);if(workout){create.closest('.history-workout-card')?.classList.remove('history-copy-open','history-swipe-open');openNewPlanFromWorkout(workout)}return}
  const historyCard=event.target.closest('.history-workout-card');
  if(historyCard&&Number(historyCard.dataset.suppressClickUntil||0)>Date.now()){event.preventDefault();event.stopImmediatePropagation();historyCard.dataset.suppressClickUntil='0';return}
  const activeCard=event.target.closest('.active-exercise-swipe');
  if(activeCard&&Number(activeCard.dataset.suppressClickUntil||0)>Date.now()){event.preventDefault();event.stopImmediatePropagation();activeCard.dataset.suppressClickUntil='0';return}
  if(historyCard?.classList.contains('history-copy-open')&&!event.target.closest('.history-copy-actions')){event.preventDefault();event.stopImmediatePropagation();historyCard.classList.remove('history-copy-open');return}
  if(activeCard?.classList.contains('active-reorder-open')&&!event.target.closest('.active-reorder-actions')){event.preventDefault();event.stopImmediatePropagation();closeOpenReorder()}
 },true);

 const observer=new MutationObserver(()=>{setupActiveReorder();setupHistoryActions()});
 observer.observe(view,{childList:true,subtree:true});
 setupActiveReorder();setupHistoryActions();
})();

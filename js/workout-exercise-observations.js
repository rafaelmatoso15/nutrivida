(()=>{
 'use strict';
 const modalRoot=document.querySelector('#modal-root');
 const view=document.querySelector('#view');
 const escapeHtml=value=>window.NV?.escape?window.NV.escape(value):String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const activeSession=()=>window.NVDB?.cache?.settings?.find(item=>item.id==='active-workout')?.session||null;
 const workoutById=id=>(window.NVDB?.cache?.workouts||[]).find(item=>String(item.id)===String(id));
 let editingWorkoutId='';

 function openObservation(sessionId){
  const session=activeSession(),exercise=session?.exercises?.find(item=>String(item.sessionId)===String(sessionId));
  if(!exercise){window.NV?.toast?.('Não foi possível localizar o exercício no treino iniciado.');return}
  modalRoot.innerHTML=`<div class="modal-backdrop"><section class="modal modal-wide nv-exercise-observation-modal" role="dialog" aria-modal="true" aria-labelledby="nv-exercise-observation-title"><h2 id="nv-exercise-observation-title">Observação — ${escapeHtml(exercise.name||'Exercício')}</h2><form><div class="field full"><label for="nv-exercise-observation-input">Observação do exercício</label><textarea id="nv-exercise-observation-input" rows="4" maxlength="1000" placeholder="Anotação geral deste exercício (opcional)"></textarea></div><div class="form-actions"><button type="button" class="btn secondary" data-nv-observation-cancel>Cancelar</button><button type="submit" class="btn">Salvar</button></div></form></section></div>`;
  const form=modalRoot.querySelector('form'),input=form.querySelector('textarea');input.value=String(exercise.observation||'');
  modalRoot.querySelector('[data-nv-observation-cancel]').onclick=()=>{modalRoot.innerHTML=''};
  form.onsubmit=async event=>{
   event.preventDefault();const latest=activeSession(),target=latest?.exercises?.find(item=>String(item.sessionId)===String(sessionId));
   if(!target){window.NV?.toast?.('O treino iniciado não está mais disponível.');return}
   const before=target.observation||'';target.observation=input.value.trim();
   const save=form.querySelector('[type="submit"]');save.disabled=true;
   try{
    await window.NVDB.put('settings',{id:'active-workout',session:latest});modalRoot.innerHTML='';
    window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'settings'}}));
    window.NV?.toast?.(target.observation?'Observação do exercício salva.':'Observação do exercício removida.');
   }catch(error){target.observation=before;save.disabled=false;window.NV?.toast?.(error?.message||'Não foi possível salvar a observação.')}
  };
  input.focus();
 }

 function addActiveObservationButtons(){
  view.querySelectorAll('.active-exercise-swipe').forEach(card=>{
   const actions=card.querySelector(':scope > .swipe-actions');if(!actions||actions.querySelector('[data-active-exercise-observation]'))return;
   card.dataset.swipeCount='4';
   const button=document.createElement('button');button.type='button';button.className='btn secondary small';button.dataset.activeExerciseObservation=card.querySelector('[data-active-exercise]')?.dataset.activeExercise||'';button.textContent='Obs';button.setAttribute('aria-label','Adicionar ou editar observação do exercício');
   actions.prepend(button);
  });
 }

 function attachHistoryExerciseNotes(){
  view.querySelectorAll('[data-edit="workouts"][data-id]').forEach(button=>{
   const workout=workoutById(button.dataset.id);if(!workout)return;
   const card=button.closest('.row-card');const rows=card?.querySelectorAll('.training-card-exercise');if(!rows?.length)return;
   [...rows].forEach((row,index)=>{
    const exercise=workout.exercises?.[index];let note=row.querySelector('.nv-exercise-observation-note');
    if(!exercise?.observation){note?.remove();return}
    const span=row.querySelector(':scope > span');if(!span)return;
    if(!note){note=document.createElement('small');note.className='nv-exercise-observation-note';note.textContent=`Observação: ${exercise.observation}`;span.append(note)}else if(note.textContent!==`Observação: ${exercise.observation}`)note.textContent=`Observação: ${exercise.observation}`;
   });
  });
 }

 function attachSetObservationNotes(){
  const form=modalRoot.querySelector('#workout-session-form'),list=form?.querySelector('#workout-exercises');
  if(!form||!list)return;
  const workout=editingWorkoutId?workoutById(editingWorkoutId):null;
  if(!workout)return;
  const exerciseRows=[...list.querySelectorAll('.workout-exercise-card')];
  exerciseRows.forEach((exerciseRow,exerciseIndex)=>{
   const historyExercise=workout.exercises?.[exerciseIndex];if(!historyExercise)return;
   [...exerciseRow.querySelectorAll('.workout-set-row')].forEach((setRow,setIndex)=>{
    let note=setRow.querySelector('.nv-history-set-observation');const observation=historyExercise.sets?.[setIndex]?.observation;
    if(!observation){note?.remove();return}
    if(!note){note=document.createElement('small');note.className='nv-history-set-observation';setRow.append(note)}
    const label=`Observação: ${observation}`;
    if(note.textContent!==label)note.textContent=label;
   });
  });
 }

 const originalPut=window.NVDB?.put;
 if(originalPut)window.NVDB.put=async function(store,record){
  if(store==='workouts'&&record){
   const workout=JSON.parse(JSON.stringify(record));
   const old=workoutById(workout.id),session=activeSession();
   for(const exercise of workout.exercises||[]){
    const previous=old?.exercises?.find(item=>String(item.exerciseId)===String(exercise.exerciseId)&&String(item.name)===String(exercise.name))||old?.exercises?.find(item=>String(item.exerciseId)===String(exercise.exerciseId));
    const active=session?.exercises?.find(item=>String(item.exerciseId)===String(exercise.exerciseId)&&String(item.name)===String(exercise.name))||session?.exercises?.find(item=>String(item.exerciseId)===String(exercise.exerciseId));
    const source=previous||active;
    if(source?.observation&&!exercise.observation)exercise.observation=source.observation;
    if(source?.sets)for(const [index,set] of (exercise.sets||[]).entries())if(source.sets[index]?.observation&&!set.observation)set.observation=source.sets[index].observation;
   }
   record=workout;
  }
  return originalPut.call(this,store,record);
 };

 if(modalRoot){
  modalRoot.addEventListener('click',event=>{
   const button=event.target.closest('[data-active-exercise-observation]');if(!button)return;
   event.preventDefault();event.stopImmediatePropagation();openObservation(button.dataset.activeExerciseObservation);
  },true);
  const modalObserver=new MutationObserver(()=>attachSetObservationNotes());modalObserver.observe(modalRoot,{childList:true,subtree:true});
 }
 if(view){
  view.addEventListener('click',event=>{
   const editButton=event.target.closest('[data-edit="workouts"][data-id]');if(editButton)editingWorkoutId=editButton.dataset.id;
  },true);
  view.addEventListener('click',event=>{
   const button=event.target.closest('[data-active-exercise-observation]');if(!button)return;
   event.preventDefault();event.stopImmediatePropagation();openObservation(button.dataset.activeExerciseObservation);
  },true);
  const viewObserver=new MutationObserver(()=>{addActiveObservationButtons();attachHistoryExerciseNotes()});viewObserver.observe(view,{childList:true,subtree:true});
  addActiveObservationButtons();attachHistoryExerciseNotes();
 }
})();

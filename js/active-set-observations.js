(()=>{
 'use strict';
 const root=document.querySelector('#modal-root');
 if(!root||!window.NVDB)return;
 let activeSessionId='',pendingSave=null;
 const observations=new Map();
 const key=(sessionId,index)=>`${sessionId}:${index}`;
 const readSession=()=>{
  const saved=(window.NVDB.cache?.settings||[]).find(item=>item.id==='active-workout');
  return saved?.session||null;
 };
 const rememberSession=session=>{
  for(const exercise of session?.exercises||[]){
   for(const [index,set] of (exercise.sets||[]).entries()){
    if(set.observation)observations.set(key(exercise.sessionId,index),String(set.observation));
   }
  }
 };
 const applyNotes=session=>{
  if(!session)return;
  for(const exercise of session.exercises||[]){
   for(const [index,set] of (exercise.sets||[]).entries()){
    const note=observations.get(key(exercise.sessionId,index));
    if(note!==undefined)set.observation=note;
   }
  }
 };
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-active-exercise]');
  if(button)activeSessionId=button.dataset.activeExercise||'';
 },true);
 const originalPut=window.NVDB.put;
 window.NVDB.put=async function(store,record){
  if(store==='settings'&&record?.id==='active-workout'&&record.session){
   const session=JSON.parse(JSON.stringify(record.session));
   rememberSession(session);
   if(pendingSave&&pendingSave.sessionId===activeSessionId){
    const exercise=session.exercises.find(item=>String(item.sessionId)===String(pendingSave.sessionId));
    if(exercise){
     exercise.sets=exercise.sets||[];
     while(exercise.sets.length<=pendingSave.index)exercise.sets.push({kg:'',reps:'',completed:false});
     exercise.sets[pendingSave.index]={...exercise.sets[pendingSave.index],observation:pendingSave.value};
     observations.set(key(pendingSave.sessionId,pendingSave.index),pendingSave.value);
    }
    pendingSave=null;
   }
   applyNotes(session);
   record={...record,session};
  }else if(store==='workouts'&&record){
   const session=readSession();
   if(session){
    rememberSession(session);
    const workout=JSON.parse(JSON.stringify(record));
    for(const exercise of workout.exercises||[]){
     const active=session.exercises.find(item=>String(item.exerciseId)===String(exercise.exerciseId)&&String(item.name)===String(exercise.name))||session.exercises.find(item=>String(item.exerciseId)===String(exercise.exerciseId));
     if(!active)continue;
     const completed=(active.sets||[]).map((set,index)=>({set,index})).filter(item=>Number(item.set.reps)>0);
     for(const [index,set] of (exercise.sets||[]).entries()){
      const activeSet=completed[index];
      if(!activeSet)continue;
      const note=observations.get(key(active.sessionId,activeSet.index))??activeSet.set.observation;
      if(note)set.observation=note;
     }
    }
    record=workout;
   }
  }
  return originalPut.call(this,store,record);
 };
 const attach=form=>{
  if(form.dataset.nvObservationField)return;
  const fields=form.querySelector('.active-set-fields'),series=form.querySelector('#active-set-index');
  if(!fields||!series)return;
  const field=document.createElement('div');
  field.className='field full active-set-observation';
  field.innerHTML='<label for="active-set-observation">Observação</label><textarea id="active-set-observation" rows="3" maxlength="1000" placeholder="Anotação desta série (opcional)"></textarea>';
  fields.append(field);
  form.dataset.nvObservationField='true';
  const input=field.querySelector('textarea');
  const loadSaved=async()=>{
   const index=Number(series.value)||0;
   if(!activeSessionId)return;
   try{
    const session=readSession();
    rememberSession(session);
    const exercise=session?.exercises?.find(item=>String(item.sessionId)===String(activeSessionId));
    const value=observations.get(key(activeSessionId,index))??exercise?.sets?.[index]?.observation??'';
    if(document.activeElement!==input)input.value=String(value||'');
   }catch(_){input.value=observations.get(key(activeSessionId,index))||''}
  };
  input.addEventListener('input',()=>{
   if(activeSessionId)observations.set(key(activeSessionId,Number(series.value)||0),input.value);
  });
  series.addEventListener('change',()=>{loadSaved()});
  form.addEventListener('submit',()=>{
   if(!activeSessionId)return;
   const index=Number(series.value)||0,value=input.value.trim();
   observations.set(key(activeSessionId,index),value);
   pendingSave={sessionId:activeSessionId,index,value};
  },true);
  loadSaved();
 };
 const observer=new MutationObserver(()=>{
  const form=root.querySelector('#active-set-form');
  if(form)attach(form);
 });
 observer.observe(root,{childList:true,subtree:true});
})();

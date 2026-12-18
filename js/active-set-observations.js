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
  const seriesField=series.closest('.field');
  seriesField.classList.add('active-set-series-field');
  series.classList.add('active-set-series-native');
  const navigation=document.createElement('div');
  navigation.className='active-set-series-control';
  navigation.setAttribute('role','group');
  navigation.setAttribute('aria-label','Navegar entre séries');
  navigation.innerHTML='<span class="active-set-series-current"></span><div class="active-set-series-buttons"><button type="button" class="active-set-series-prev" aria-label="Série anterior">‹</button><button type="button" class="active-set-series-next" aria-label="Próxima série">›</button></div>';
  series.insertAdjacentElement('afterend',navigation);
  const currentSeriesLabel=navigation.querySelector('.active-set-series-current');
  const addButton=form.querySelector('#active-set-add');
  const deleteButton=document.createElement('button');
  deleteButton.type='button';deleteButton.id='active-set-delete';deleteButton.className='btn danger small';deleteButton.textContent='×';deleteButton.setAttribute('aria-label','Excluir série selecionada');
  if(addButton){const header=addButton.parentElement,actions=document.createElement('div');actions.className='active-set-top-actions';header.insertBefore(actions,addButton);actions.append(addButton,deleteButton)}
  const syncSeriesNavigation=()=>{
   const index=series.selectedIndex,option=series.options[index];
   currentSeriesLabel.textContent=option?option.textContent.replace(/\s*·\s*registrada$/,''):`Série ${index+1}`;
   navigation.querySelector('.active-set-series-prev').disabled=index<=0;
   navigation.querySelector('.active-set-series-next').disabled=index>=series.options.length-1;
   deleteButton.disabled=series.options.length<=1;
  };
  const moveSeries=direction=>{
   const next=Math.max(0,Math.min(series.options.length-1,series.selectedIndex+direction));
   if(next===series.selectedIndex)return;
   series.value=series.options[next].value;
   series.dispatchEvent(new Event('change',{bubbles:true}));
  };
  navigation.querySelector('.active-set-series-prev').addEventListener('click',()=>moveSeries(-1));
  navigation.querySelector('.active-set-series-next').addEventListener('click',()=>moveSeries(1));
  let addSeriesBaseline=null;
  const observeAddedSeries=new MutationObserver(()=>{
   if(addSeriesBaseline===null||series.options.length<=addSeriesBaseline)return;
   addSeriesBaseline=null;
   series.value=String(series.options.length-1);
   series.dispatchEvent(new Event('change',{bubbles:true}));
  });
  observeAddedSeries.observe(series,{childList:true});
  form.addEventListener('click',event=>{
   if(event.target.closest('#active-set-add')){
    addSeriesBaseline=series.options.length;
    syncSeriesNavigation();
   }
  });
  deleteButton.addEventListener('click',async()=>{
   const index=Number(series.value)||0,session=readSession();
   const exercise=session?.exercises?.find(item=>String(item.sessionId)===String(activeSessionId));
   if(!exercise)return;
   const currentSets=Array.isArray(exercise.sets)?exercise.sets:[];
   const planned=Math.max(1,Math.floor(Number(exercise.plannedSets)||currentSets.length||1));
   if(planned<=1){window.NV?.toast?.('O exercício precisa manter pelo menos uma série.');return}
   if(index<0||index>=planned)return;
   const noteInput=form.querySelector('#active-set-observation');
   if(noteInput&&currentSets[index])currentSets[index].observation=noteInput.value;
   const prefix=`${activeSessionId}:`;
   const remembered=[...observations.entries()].filter(([entryKey])=>entryKey.startsWith(prefix));
   const observationsBefore=new Map(remembered);
   for(const [entryKey] of remembered)observations.delete(entryKey);
   for(const [entryKey,value] of remembered){
    const oldIndex=Number(entryKey.slice(prefix.length));
    if(oldIndex<index)observations.set(key(activeSessionId,oldIndex),value);
    else if(oldIndex>index)observations.set(key(activeSessionId,oldIndex-1),value);
   }
   currentSets.splice(index,1);
   exercise.plannedSets=Math.max(1,planned-1);
   try{
    deleteButton.disabled=true;
    await window.NVDB.put('settings',{id:'active-workout',session});
    const updatedExercise=session.exercises.find(item=>String(item.sessionId)===String(activeSessionId));
    const updatedPlanned=Math.max(1,Math.floor(Number(updatedExercise?.plannedSets)||updatedExercise?.sets?.length||1));
    series.replaceChildren(...Array.from({length:updatedPlanned},(_,seriesIndex)=>{
     const set=updatedExercise?.sets?.[seriesIndex]||{},option=document.createElement('option');
     option.value=String(seriesIndex);
     option.textContent=`Série ${seriesIndex+1}${Number(set.reps)>0?' · registrada':''}`;
     return option;
    }));
    series.value=String(Math.min(index,updatedPlanned-1));
    series.dispatchEvent(new Event('change',{bubbles:true}));
    syncSeriesNavigation();
    window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'settings'}}));
    window.NV.toast?.('Série excluída.');
   }catch(error){
    for(const [entryKey] of [...observations.entries()].filter(([entryKey])=>entryKey.startsWith(prefix)))observations.delete(entryKey);
    for(const entry of observationsBefore)observations.set(...entry);
    window.NV.toast?.(error.message||'Não foi possível excluir a série.');
    syncSeriesNavigation();
   }finally{
    deleteButton.disabled=series.options.length<=1;
   }
  });
  const addStepper=(input,step,min,suffix)=>{
   const field=input.closest('.field'),control=document.createElement('div');
   field.classList.add('active-set-stepper-field');
   control.className='active-set-stepper-control';
   input.replaceWith(control);
   control.append(input);
   const buttons=document.createElement('div');
   buttons.className='active-set-stepper-buttons';
   buttons.innerHTML=`<button type="button" aria-label="Diminuir ${suffix}" data-step="-1">−</button><button type="button" aria-label="Aumentar ${suffix}" data-step="1">＋</button>`;
   control.append(buttons);
   buttons.addEventListener('click',event=>{
    const button=event.target.closest('[data-step]');
    if(!button)return;
    const change=Number(button.dataset.step),value=Number(input.value)||0,next=Math.max(min,value+change*step);
    input.value=step===0.5?String(Number(next.toFixed(1))):String(Math.round(next));
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
   });
  };
  const load=form.querySelector('#active-set-load'),reps=form.querySelector('#active-set-reps');
  if(load&&!load.closest('.active-set-stepper-control'))addStepper(load,0.5,0,'a carga em meio quilo');
  if(reps&&!reps.closest('.active-set-stepper-control'))addStepper(reps,1,1,'uma repetição');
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
  series.addEventListener('change',()=>{syncSeriesNavigation();loadSaved()});
  syncSeriesNavigation();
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

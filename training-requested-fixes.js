(()=>{
 'use strict';
 const modalRoot=document.querySelector('#modal-root');
 const view=document.querySelector('#view');
 if(modalRoot){
  const repairWorkoutStart=async()=>{
   const form=modalRoot.querySelector('#choose-workout-form');
   if(!form||form.dataset.nvWorkoutStartRepaired)return;
   form.dataset.nvWorkoutStartRepaired='pending';
   try{
    const select=document.createElement('select');
    select.id='choose-workout-plan';select.className='search';select.setAttribute('aria-label','Ficha de treino');
    const solo=document.createElement('option');solo.value='';solo.textContent='Treino Avulso';select.append(solo);
    const plans=await window.NVDB.all('plans');
    for(const plan of plans){const option=document.createElement('option');option.value=String(plan.id);option.textContent=`${plan.name||'Ficha'} · ${(plan.exercises||[]).length} exercícios`;select.append(option)}
    if(!form.isConnected)return;
    const field=document.createElement('div');field.className='field';
    const label=document.createElement('label');label.textContent='Escolha uma ficha ou inicie um treino avulso';label.append(select);field.append(label);
    const actions=document.createElement('div');actions.className='form-actions';
    const cancel=document.createElement('button');cancel.type='button';cancel.className='btn secondary';cancel.textContent='Fechar';
    cancel.addEventListener('click',()=>form.closest('.modal-backdrop')?.remove());
    const submit=document.createElement('button');submit.type='submit';submit.className='btn';submit.textContent='Iniciar treino';
    actions.append(cancel,submit);form.replaceChildren(field,actions);form.dataset.nvWorkoutStartRepaired='true';
   }catch(error){form.dataset.nvWorkoutStartRepaired='';console.warn('Não foi possível preparar a seleção de treino.',error)}
  };
  new MutationObserver(repairWorkoutStart).observe(modalRoot,{childList:true,subtree:true});
 }
 const setupPlanDropdowns=()=>{
  if(!view)return;
  view.querySelectorAll('.training-plan-card-content .row-main').forEach(main=>{
   if(main.querySelector('.training-plan-exercise-dropdown'))return;
   const exerciseList=main.querySelector(':scope > .training-card-exercises');
   if(!exerciseList)return;
   const name=main.querySelector(':scope > strong'),meta=main.querySelector(':scope > small');
   const details=document.createElement('details');details.className='training-plan-exercise-dropdown';
   const summary=document.createElement('summary');
   const label=document.createElement('span');label.className='training-plan-dropdown-label';
   if(name)label.append(name);
   if(meta)label.append(meta);
   const arrow=document.createElement('span');arrow.className='training-plan-dropdown-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='⌄';
   summary.append(label,arrow);details.append(summary,exerciseList);main.replaceChildren(details);
  });
 };
 const setupTrainingLayout=()=>{
  if(!view)return;
  const mobileProgress=view.querySelector('.training-progress-mobile');
  const cardioHeading=[...view.querySelectorAll('.section-head h2')].find(node=>node.textContent.trim()==='Cardio');
  const cardioSection=cardioHeading?.closest('.section-head');
  if(mobileProgress&&cardioSection&&(mobileProgress.parentElement!==cardioSection.parentElement||mobileProgress.nextElementSibling!==cardioSection))cardioSection.parentElement.insertBefore(mobileProgress,cardioSection);

  const panel=view.querySelector('.active-workout-panel');
  const workoutCard=panel?.querySelector('.active-workout-card');
  if(!panel||!workoutCard)return;
  let dropdown=workoutCard.closest('.active-workout-dropdown');
  if(!dropdown){
   dropdown=document.createElement('div');dropdown.className='active-workout-dropdown';
   panel.insertBefore(dropdown,workoutCard);dropdown.append(workoutCard);
  }
  const details=panel.querySelector(':scope > .active-workout-details');
  if(details&&details.parentElement!==dropdown)dropdown.append(details);
 };
 const setupTrainingControls=()=>{
  if(!view)return;
  const heading=[...view.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Musculação');
  const startButton=view.querySelector('[data-action="start-workout"]');
  if(!heading||!startButton)return;
  let row=view.querySelector('.training-start-row');
  if(!row){row=document.createElement('div');row.className='training-start-row';heading.before(row)}
  if(startButton.parentElement!==row)row.append(startButton);
  startButton.classList.add('training-start-button');
  row.hidden=!!view.querySelector('.active-workout-panel');
 };
 const setupRegisteredSeriesLabels=()=>{
  if(!view)return;
  view.querySelectorAll('.active-exercise-item .row-main small').forEach(node=>{
   const match=node.textContent.match(/^(\d+)\s+de\s+\d+\s+Séries(.*)$/);
   if(!match)return;
   const count=Number(match[1]);
   const label=`${count} ${count===1?'Série registrada':'Séries registradas'}`;
   node.textContent=`${label}${match[2]}`;
  });
 };
 const setup=()=>{setupPlanDropdowns();setupTrainingLayout();setupTrainingControls();setupRegisteredSeriesLabels()};
 if(view){new MutationObserver(setup).observe(view,{childList:true,subtree:true});setup()}
})();

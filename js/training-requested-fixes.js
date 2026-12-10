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
 if(view){new MutationObserver(setupPlanDropdowns).observe(view,{childList:true,subtree:true});setupPlanDropdowns()}
})();

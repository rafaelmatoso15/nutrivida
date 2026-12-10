(()=>{
 'use strict';
 const root=document.querySelector('#modal-root');
 if(!root)return;
 const safeText=value=>String(value??'');
 function enhanceStartWorkout(){
  const form=root.querySelector('#choose-workout-form');
  if(!form)return;
  const select=form.querySelector('#choose-workout-plan');
  const submit=form.querySelector('button[type="submit"]');
  if(select&&select.options.length<=1&&submit){
   const field=select.closest('.field');
   if(field)field.hidden=true;
   submit.textContent='Treino Avulso';
   submit.setAttribute('aria-label','Iniciar treino avulso');
  }
 }
 function enhancePlanForm(){
  const form=root.querySelector('#plan-form');
  if(!form)return;
  const modal=form.closest('.modal'),backdrop=form.closest('.modal-backdrop');
  modal?.classList.add('plan-form-fullscreen');
  backdrop?.classList.add('plan-form-fullscreen-backdrop');
 }
 function enhancePlanCards(){
  const card=[...document.querySelectorAll('#view .card')].find(item=>item.querySelector(':scope > h2')?.textContent.trim()==='Fichas de treino');
  if(!card)return;
  card.querySelectorAll('.training-swipe-card').forEach(row=>{
   const start=row.querySelector('[data-start-plan]');
   const id=start?.dataset.startPlan;
   const main=row.querySelector('.row-main');
   const heading=main?.querySelector('strong');
   if(!id||!main||!heading)return;
   let toggle=heading.querySelector('.plan-exercise-toggle');
   if(!toggle){
    const name=heading.textContent.trim();
    toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='plan-exercise-toggle';
    toggle.textContent=name;
    toggle.setAttribute('aria-expanded','false');
    heading.replaceChildren(toggle);
   }
   let panel=main.querySelector('.plan-exercise-dropdown');
   if(!panel){
    panel=document.createElement('div');
    panel.className='plan-exercise-dropdown';
    panel.hidden=true;
    panel.setAttribute('aria-live','polite');
    main.append(panel);
   }
   if(toggle.dataset.dropdownBound)return;
   toggle.dataset.dropdownBound='true';
   toggle.addEventListener('click',async event=>{
    event.preventDefault();event.stopPropagation();
    const opening=panel.hidden;
    if(!opening){panel.hidden=true;toggle.setAttribute('aria-expanded','false');return}
    panel.replaceChildren();
    const loading=document.createElement('span');
    loading.className='plan-exercise-dropdown-note';
    loading.textContent='';
    panel.append(loading);
    panel.hidden=false;toggle.setAttribute('aria-expanded','true');
    try{
     const plans=await window.NVDB.all('plans');
     const plan=plans.find(item=>String(item.id)===String(id));
     if(!plan)throw new Error('');
     const exercises=Array.isArray(plan.exercises)?plan.exercises:[];
     panel.replaceChildren();
     if(!exercises.length){
      const empty=document.createElement('span');empty.className='plan-exercise-dropdown-note';empty.textContent='Esta ficha ainda não tem exercícios.';panel.append(empty);return;
     }
     exercises.forEach((exercise,index)=>{
      const item=document.createElement('div');item.className='plan-exercise-dropdown-item';
      const label=document.createElement('span');label.textContent=`${index+1}. ${safeText(exercise.name||'Exercício')}`;
      const details=document.createElement('small');
      const parts=[];
      if(exercise.sets)parts.push(`${exercise.sets} séries`);
      if(exercise.reps)parts.push(`${exercise.reps} repetições`);
      details.textContent=parts.join(' · ');
      item.append(label);if(parts.length)item.append(details);panel.append(item);
     });
    }catch(_){
     panel.replaceChildren();
     const note=document.createElement('span');note.className='plan-exercise-dropdown-note';note.textContent='Não foi possível carregar os exercícios desta ficha.';panel.append(note);
    }
   });
  });
 }
 function apply(){enhanceStartWorkout();enhancePlanForm();enhancePlanCards()}
 const observer=new MutationObserver(apply);
 observer.observe(document.body,{childList:true,subtree:true});
 apply();
})();

/* Ajustes visuais compactos do Diário e da janela de treino. */
(()=>{
const normalizeWorkoutForm=()=>{
 const modal=document.querySelector('#modal-root .modal');
 const form=document.querySelector('#workout-session-form');
 if(!modal||!form)return;
 modal.classList.add('workout-session-modal');
 const nameCard=form.querySelector('.workout-session-name');
 if(nameCard){
  const name=nameCard.querySelector('strong')?.textContent?.trim();
  const title=modal.querySelector('h2');
  if(title&&name)title.textContent=`Iniciar o Treino ${name}`;
  nameCard.remove();
 }
 form.querySelector('[name="notes"]')?.closest('.field')?.classList.add('full');
 form.querySelectorAll('.workout-set-row').forEach(row=>{
  if(row.dataset.compactDisclosure==='true')return;
  row.dataset.compactDisclosure='true';
  const setNumber=row.querySelector('.set-number');
  const inputs=[...row.querySelectorAll('.session-set-load,.session-set-reps')];
  const controls=[...row.children].filter(child=>child!==setNumber);
  const details=document.createElement('details');
  details.className='workout-set-disclosure';
  const summary=document.createElement('summary');
  summary.className='session-set-summary';
  const values=document.createElement('span');
  values.className='session-set-values';
  const chevron=document.createElement('span');
  chevron.className='session-set-chevron';
  chevron.setAttribute('aria-hidden','true');
  chevron.textContent='⌄';
  if(setNumber)summary.append(setNumber);
  summary.append(values,chevron);
  const content=document.createElement('div');
  content.className='session-set-details';
  controls.forEach(child=>content.append(child));
  details.append(summary,content);
  row.replaceChildren(details);
  const update=()=>{
   const load=row.querySelector('.session-set-load')?.value;
   const reps=row.querySelector('.session-set-reps')?.value;
   values.textContent=[load?`${load} kg`:'Carga não informada',reps?`${reps} rep.`:'sem repetições'].join(' · ');
  };
  inputs.forEach(input=>input.addEventListener('input',update));
  update();
 });
};
const observer=new MutationObserver(normalizeWorkoutForm);
observer.observe(document.querySelector('#modal-root')||document.body,{childList:true,subtree:true});
normalizeWorkoutForm();
document.addEventListener('click',event=>{
 const button=event.target.closest('.remove-session-exercise');
 if(!button)return;
 if(!window.confirm('Deseja remover este exercício do treino?')){
  event.preventDefault();
  event.stopImmediatePropagation();
  event.stopPropagation();
 }
},true);
})();

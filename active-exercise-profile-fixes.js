/* Busca digitável nas ações do treino iniciado e salvamento resiliente do perfil. */
(()=>{
 const $=selector=>document.querySelector(selector);
 const esc=NV.escape;
 const normalize=value=>String(value??'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const modalRoot=$('#modal-root');

 function showModal(title,body,className=''){
  modalRoot.innerHTML=`<div class="modal-backdrop"><section class="modal modal-wide ${className}" role="dialog" aria-modal="true" aria-labelledby="active-fix-title"><h2 id="active-fix-title">${esc(title)}</h2>${body}</section></div>`;
  const backdrop=modalRoot.querySelector('.modal-backdrop');
  backdrop.onclick=event=>{if(event.target===backdrop)closeModal()};
 }
 function closeModal(){modalRoot.innerHTML=''}
 function pickerMarkup(prefix,label){
  return `<div class="field full"><label for="${prefix}-search">${esc(label)} *</label><div class="session-exercise-picker"><input id="${prefix}-search" class="session-exercise-search search" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="${prefix}-results" aria-expanded="false" placeholder="Digite para buscar pelo nome" required><button type="button" class="session-exercise-toggle" aria-label="Mostrar exercícios" tabindex="-1">⌄</button><input id="${prefix}-value" name="exerciseId" type="hidden" required><div id="${prefix}-results" class="session-exercise-results" role="listbox" hidden></div></div></div>`;
 }
 function bindPicker(prefix,items){
  const search=$(`#${prefix}-search`),hidden=$(`#${prefix}-value`),results=$(`#${prefix}-results`),toggle=search.parentElement.querySelector('.session-exercise-toggle');
  let active=-1;
  function hide(){results.hidden=true;search.setAttribute('aria-expanded','false');search.removeAttribute('aria-activedescendant');active=-1}
  function show(){
   const query=normalize(search.value),matches=items.filter(item=>!query||normalize(item.name).includes(query)).slice(0,50);
   results.innerHTML=matches.map((item,index)=>`<div class="exercise-picker-result">${window.NVExerciseMedia?.thumbMarkup(item,42)||''}<button type="button" class="session-exercise-option" role="option" data-exercise-id="${esc(item.id)}" id="${prefix}-option-${index}"><span>${esc(item.name)}</span><small>${esc(item.group||'')}</small></button></div>`).join('');
   results.hidden=!matches.length;search.setAttribute('aria-expanded',String(matches.length>0));active=-1;
  }
  function choose(option){
   const item=items.find(candidate=>String(candidate.id)===String(option?.dataset.exerciseId));
   if(!item)return;
   hidden.value=item.id;search.value=item.name;hide();
  }
  search.oninput=()=>{hidden.value='';show()};
  search.onfocus=show;
  toggle.onclick=()=>results.hidden?show():hide();
  search.onkeydown=event=>{
   if(event.key==='Escape'){hide();return}
   if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();if(results.hidden)show();const options=[...results.querySelectorAll('.session-exercise-option')];if(!options.length)return;
    active=(active+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;
    options.forEach((option,index)=>option.classList.toggle('active',index===active));
    search.setAttribute('aria-activedescendant',options[active].id);options[active].scrollIntoView({block:'nearest'});return;
   }
   if(event.key==='Enter'&&!results.hidden){const options=[...results.querySelectorAll('.session-exercise-option')];if(active>=0||options.length===1){event.preventDefault();choose(options[active>=0?active:0])}}
  };
  search.onblur=()=>setTimeout(hide,150);
  results.onpointerdown=event=>event.preventDefault();
  results.onclick=event=>{const option=event.target.closest('[data-exercise-id]');if(option)choose(option)};
  return {search,hidden};
 }
 async function activeSession(){
  const settings=await NVDB.all('settings');
  return settings.find(item=>item.id==='active-workout')?.session||null;
 }
 async function persistSession(session){
  await NVDB.put('settings',{id:'active-workout',session});
  window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'settings'}}));
 }
 function errorMessage(error){return window.NVCloud?.errorMessage?.(error)||error?.message||'Não foi possível salvar.'}

 async function addExercise(){
  try{
   const [session,exercises]=await Promise.all([activeSession(),NVDB.all('exercises')]);
   if(!session)return;
   if(!exercises.length){NV.toast('Cadastre exercícios na biblioteca antes de adicioná-los ao treino avulso.');return}
   showModal('Adicionar exercício ao treino avulso',`<form id="active-fix-add-form"><div class="field-grid">${pickerMarkup('active-fix-add-exercise','Exercício')}<div class="field"><label for="active-fix-add-sets">Séries planejadas</label><input id="active-fix-add-sets" name="sets" type="number" min="1" step="1" inputmode="numeric" value="3" required></div></div><div class="form-actions"><button type="button" class="btn secondary" data-fix-close>Cancelar</button><button type="submit" class="btn">Adicionar</button></div></form>`);
   bindPicker('active-fix-add-exercise',exercises);
   modalRoot.querySelector('[data-fix-close]').onclick=closeModal;
   $('#active-fix-add-form').onsubmit=async event=>{
    event.preventDefault();const form=event.currentTarget,values=new FormData(form),exercise=exercises.find(item=>String(item.id)===String(values.get('exerciseId'))),count=Math.floor(Number(values.get('sets')));
    if(!exercise){NV.toast('Digite e selecione um exercício da lista.');return}
    if(!Number.isFinite(count)||count<1){NV.toast('Informe ao menos uma série planejada.');return}
    const current=await activeSession();if(!current){NV.toast('Não há treino iniciado para atualizar.');return}
    current.exercises=Array.isArray(current.exercises)?current.exercises:[];
    current.exercises.push({sessionId:NV.id(),exerciseId:exercise.id,name:exercise.name,plannedSets:count,plannedReps:'',targetLoadKg:'',sets:Array.from({length:count},()=>({kg:'',reps:'',completed:false}))});
    try{await persistSession(current);closeModal();NV.toast('Exercício adicionado ao treino avulso.')}catch(error){NV.toast(errorMessage(error))}
   };
  }catch(error){NV.toast(errorMessage(error))}
 }
 async function replaceExercise(sessionId){
  try{
   const [session,exercises]=await Promise.all([activeSession(),NVDB.all('exercises')]);
   const current=session?.exercises?.find(item=>item.sessionId===sessionId);if(!current)return;
   const choices=exercises.filter(item=>String(item.id)!==String(current.exerciseId));
   if(!choices.length){NV.toast('Cadastre outro exercício na biblioteca para poder substituir este.');return}
   showModal('Substituir exercício',`<form id="active-fix-replace-form"><p class="source-note">Ao substituir, as séries registradas neste exercício serão apagadas para evitar associar os dados ao exercício errado.</p><div class="field-grid">${pickerMarkup('active-fix-replace-exercise','Novo exercício')}</div><div class="form-actions"><button type="button" class="btn secondary" data-fix-close>Cancelar</button><button type="submit" class="btn">Substituir exercício</button></div></form>`);
   bindPicker('active-fix-replace-exercise',choices);
   modalRoot.querySelector('[data-fix-close]').onclick=closeModal;
   $('#active-fix-replace-form').onsubmit=async event=>{
    event.preventDefault();const chosen=choices.find(item=>String(item.id)===String(new FormData(event.currentTarget).get('exerciseId')));
    if(!chosen){NV.toast('Digite e selecione um exercício da lista.');return}
    const latest=await activeSession(),target=latest?.exercises?.find(item=>item.sessionId===sessionId);if(!target){NV.toast('O exercício não está mais neste treino.');return}
    const count=Math.max(1,Math.floor(Number(target.plannedSets)||target.sets?.length||3));
    target.exerciseId=chosen.id;target.name=chosen.name;target.targetLoadKg='';target.sets=Array.from({length:count},()=>({kg:'',reps:'',completed:false}));
    try{await persistSession(latest);closeModal();NV.toast('Exercício substituído e treino sincronizado.')}catch(error){NV.toast(errorMessage(error))}
   };
  }catch(error){NV.toast(errorMessage(error))}
 }
 function profileDate(value){
  if(!value)return '';
  const raw=String(value);if(/^\d{4}-\d{2}-\d{2}$/.test(raw))return raw;
  const date=new Date(value);return Number.isNaN(+date)?'':`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
 }
 async function editProfile(){
  try{
   const profiles=await NVDB.all('profile'),p=profiles.find(item=>item.id==='profile')||{id:'profile',sex:'masculino',birth:'',height:170,weight:70,bodyFat:null,trainingMinutes:0,activity:'sedentário',goal:'manter'};
   const fields=[{key:'sex',label:'Sexo',type:'select',options:['masculino','feminino'].map(value=>({value,label:value})),required:true},{key:'birth',label:'Data de nascimento',type:'date',required:true},{key:'height',label:'Altura (cm)',type:'number',min:1,step:'any',required:true},{key:'weight',label:'Peso atual (kg)',type:'number',min:1,step:'any',required:true},{key:'bodyFat',label:'Percentual de gordura corporal (%) — opcional',type:'number',min:0,max:100,step:'any'},{key:'activity',label:'Nível de atividade',type:'select',options:Object.keys(NV.activity).map(value=>({value,label:value})),required:true},{key:'goal',label:'Objetivo',type:'select',options:['perder','manter','ganhar'].map(value=>({value,label:value})),required:true},{key:'trainingMinutes',label:'Minutos de treino por dia',type:'number',min:0,step:1}];
   const initial={...p,birth:profileDate(p.birth)};
   showModal('Editar Perfil',`<form id="active-fix-profile-form"><div class="field-grid">${NV.form(fields,initial)}</div><div class="form-actions"><button type="button" class="btn secondary" data-fix-close>Cancelar</button><button class="btn" type="submit">Salvar perfil</button></div></form>`);
   modalRoot.querySelector('[data-fix-close]').onclick=closeModal;
   $('#active-fix-profile-form').onsubmit=async event=>{
    event.preventDefault();const form=event.currentTarget,values=Object.fromEntries(new FormData(form)),birthDate=new Date(`${values.birth}T12:00:00`),today=new Date(`${NV.today()}T12:00:00`);
    const height=Number(values.height),weight=Number(values.weight),bodyFat=values.bodyFat===''?null:Number(values.bodyFat),trainingMinutes=values.trainingMinutes===''?0:Number(values.trainingMinutes);
    if(!values.birth||Number.isNaN(+birthDate)||birthDate>=today){NV.toast('Informe uma data de nascimento válida no passado.');return}
    if(!Number.isFinite(height)||height<=0||!Number.isFinite(weight)||weight<=0){NV.toast('Informe altura e peso válidos, maiores que zero.');return}
    if(bodyFat!==null&&(!Number.isFinite(bodyFat)||bodyFat<0||bodyFat>100)){NV.toast('Informe um percentual de gordura entre 0 e 100, ou deixe o campo vazio.');return}
    if(!Number.isFinite(trainingMinutes)||trainingMinutes<0){NV.toast('Os minutos de treino devem ser iguais ou maiores que zero.');return}
    const updated={...p,sex:values.sex,birth:values.birth,height,weight,bodyFat,activity:values.activity,goal:values.goal,trainingMinutes,id:'profile'};
    // O salvamento do perfil não depende de ser possível calcular metas automáticas.
    try{updated.targets=NVProfile.calculateTargets(updated).targets}catch(_){/* Mantém as metas existentes sem bloquear o perfil. */}
    const submit=form.querySelector('[type="submit"]');submit.disabled=true;
    try{
     await NVDB.put('profile',updated);closeModal();window.dispatchEvent(new CustomEvent('nv-data-changed',{detail:{store:'profile'}}));NV.toast('Perfil salvo com sucesso.');
    }catch(error){submit.disabled=false;NV.toast(errorMessage(error))}
   };
  }catch(error){NV.toast(errorMessage(error))}
 }
 document.addEventListener('click',event=>{
  const add=event.target.closest('[data-active-add-exercise]');
  const replace=event.target.closest('[data-active-exercise-replace]');
  const profile=event.target.closest('[data-action="edit-profile"]');
  if(!add&&!replace&&!profile)return;
  event.preventDefault();event.stopImmediatePropagation();
  if(add)void addExercise();else if(replace)void replaceExercise(replace.dataset.activeExerciseReplace);else void editProfile();
 },true);
})();

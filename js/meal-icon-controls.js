/* Escolha persistente dos ícones das refeições, compartilhada entre Diário e Início. */
(()=>{
  const view=document.querySelector('#view'),modalRoot=document.querySelector('#modal-root');
  if(!view||!modalRoot)return;
  const choices=[
    {id:'standard',label:'Padrão',file:'padrao.jpg'},
    {id:'cafe',label:'Café',file:'cafe.jpg'},
    {id:'almoco',label:'Almoço',file:'almoco.jpg'},
    {id:'lanche',label:'Lanche',file:'lanche.jpg'},
    {id:'jantar',label:'Jantar',file:'jantar.jpg'}
  ];
  const normalize=value=>String(value||'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const settings=()=>window.NVDB?.cache?.settings||[];
  const iconSettings=()=>settings().find(item=>item.id==='meal-icons')||{id:'meal-icons',icons:{}};
  const mealRecords=()=>settings().find(item=>item.id==='meal-settings')?.meals||[];
  const knownIcon=name=>{const n=normalize(name);if(['cafe da manha','almoco','lanche da tarde','janta','jantar'].includes(n))return null;return 'standard'};
  const idForName=name=>mealRecords().find(item=>normalize(item.name)===normalize(name))?.id||'';
  const choiceFor=(id,name)=>{
    const chosen=iconSettings().icons?.[String(id||'')];
    if(choices.some(item=>item.id===chosen))return chosen;
    return knownIcon(name);
  };
  const sourceFor=id=>`./icons/meals/${choices.find(item=>item.id===id)?.file||'padrao.jpg'}`;
  function applyIcons(){
    const map=iconSettings().icons||{};
    view.querySelectorAll('.diary-meal-card').forEach(card=>{
      const trigger=card.querySelector('[data-diary-meal-summary]'),id=trigger?.dataset.diaryMealSummary||'',name=trigger?.textContent.trim()||'';
      const icon=card.querySelector('.diary-meal-icon'),choice=choiceFor(id,name);
      if(!icon)return;
      if(!choice){if(icon.dataset.customMealIcon){icon.innerHTML=icon.dataset.originalMealIcon||'';delete icon.dataset.customMealIcon}return}
      const src=sourceFor(choice);
      if(icon.dataset.mealIconChoice===choice&&icon.querySelector('img')?.getAttribute('src')===src)return;
      if(!icon.dataset.originalMealIcon)icon.dataset.originalMealIcon=icon.innerHTML;
      icon.dataset.customMealIcon='1';icon.dataset.mealIconChoice=choice;
      icon.innerHTML=`<img src="${src}" alt="">`;
    });
    view.querySelectorAll('.home-meal-card').forEach(card=>{
      const name=card.querySelector('.home-meal-copy strong')?.textContent.trim()||'',id=idForName(name),icon=card.querySelector('.home-meal-icon'),choice=choiceFor(id,name);
      if(!icon)return;
      if(!choice){if(icon.dataset.customMealIcon){icon.innerHTML=icon.dataset.originalMealIcon||'';delete icon.dataset.customMealIcon}return}
      const src=sourceFor(choice);
      if(icon.dataset.mealIconChoice===choice&&icon.querySelector('img')?.getAttribute('src')===src)return;
      if(!icon.dataset.originalMealIcon)icon.dataset.originalMealIcon=icon.innerHTML;
      icon.dataset.customMealIcon='1';icon.dataset.mealIconChoice=choice;
      icon.innerHTML=`<img src="${src}" alt="">`;
    });
    view.querySelectorAll('.diary-meal-actions-menu').forEach(menu=>{
      if(menu.querySelector('[data-meal-icon]'))return;
      const mealId=menu.querySelector('[data-plate-action="add"]')?.dataset.meal;
      if(!mealId)return;
      const button=document.createElement('button');button.type='button';button.dataset.mealIcon=mealId;button.textContent='Ícone';
      menu.append(button);
    });
  }
  function closePicker(){modalRoot.innerHTML=''}
  function openPicker(mealId){
    const meal=mealRecords().find(item=>String(item.id)===String(mealId));
    const name=meal?.name||[...view.querySelectorAll('[data-diary-meal-summary]')].find(node=>String(node.dataset.diaryMealSummary)===String(mealId))?.textContent.trim()||'Refeição';
    const selected=iconSettings().icons?.[String(mealId)]||'';
    modalRoot.innerHTML=`<div class="modal-backdrop meal-icon-backdrop"><section class="modal meal-icon-picker" role="dialog" aria-modal="true" aria-labelledby="meal-icon-title"><h2 id="meal-icon-title">Ícone da refeição</h2><p>Escolha o desenho para <strong>${escapeHtml(name)}</strong>.</p><div class="meal-icon-choice-grid">${choices.map(item=>`<button type="button" class="meal-icon-choice ${selected===item.id?'is-selected':''}" data-meal-icon-choice="${item.id}" aria-pressed="${selected===item.id}"><img src="./icons/meals/${item.file}" alt=""><span>${item.label}</span></button>`).join('')}</div><div class="form-actions"><button type="button" class="btn secondary" data-meal-icon-cancel>Cancelar</button></div></section></div>`;
    modalRoot.querySelector('[data-meal-icon-cancel]')?.addEventListener('click',closePicker);
    modalRoot.querySelectorAll('[data-meal-icon-choice]').forEach(button=>button.addEventListener('click',async()=>{
      const id=button.dataset.mealIconChoice;
      const current=iconSettings(),icons={...(current.icons||{}),[String(mealId)]:id};
      button.disabled=true;
      try{
        await window.NVDB.put('settings',{...current,id:'meal-icons',icons});
        closePicker();applyIcons();window.NV.toast?.(`Ícone atualizado para ${name}.`);
      }catch(error){button.disabled=false;window.NV.toast?.(error?.message||'Não foi possível salvar o ícone.')}
    }));
  }
  const db=window.NVDB;
  if(db&&typeof db.put==='function'&&!db.__mealIconDefaultsWrapped){
    const save=db.put.bind(db);
    db.put=async(store,item)=>{
      if(store!=='settings'||item?.id!=='meal-settings'||!Array.isArray(item.meals))return save(store,item);
      const previous=mealRecords(),knownIds=new Set([...previous.map(meal=>String(meal.id)), 'meal-1','meal-2','meal-3','meal-4']);
      const added=item.meals.filter(meal=>meal?.id&&!knownIds.has(String(meal.id))).map(meal=>String(meal.id));
      const result=await save(store,item);
      if(added.length){
        const current=iconSettings(),icons={...(current.icons||{})};
        added.forEach(id=>{if(!choices.some(option=>option.id===icons[id]))icons[id]='standard'});
        try{await save('settings',{...current,id:'meal-icons',icons})}catch(error){console.warn('Não foi possível salvar os ícones padrão das novas refeições.',error)}
        requestAnimationFrame(applyIcons);
      }
      return result;
    };
    db.__mealIconDefaultsWrapped=true;
  }
  document.addEventListener('click',event=>{
    const iconButton=event.target.closest('[data-meal-icon]');
    if(iconButton){event.preventDefault();event.stopPropagation();const menu=iconButton.closest('.diary-meal-actions-menu');if(menu)menu.hidden=true;openPicker(iconButton.dataset.mealIcon);return}
    const goal=event.target.closest('.home-goal-control');
    if(goal&&document.body.classList.contains('home-concept-active')){
      event.preventDefault();const wrap=goal.querySelector('.info-wrap'),button=goal.querySelector('.info-button');if(wrap){const open=wrap.classList.toggle('open');button?.setAttribute('aria-expanded',String(open))}return;
    }
    if(!event.target.closest('.home-goal-control'))document.querySelector('#goal-info-wrap')?.classList.remove('open');
  });
  const observer=new MutationObserver(()=>requestAnimationFrame(applyIcons));
  observer.observe(view,{childList:true,subtree:true});
  window.addEventListener('nv-data-changed',applyIcons);
  applyIcons();
})();

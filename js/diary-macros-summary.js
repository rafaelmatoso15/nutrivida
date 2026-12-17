/* Resumo de calorias e macros do Diário, preservando os dados e as rotinas existentes. */
(()=>{
  const plate=window.NVPlate;
  if(!plate||typeof plate.render!=='function')return;
  const originalRender=plate.render.bind(plate);
  const fmt=(value,digits=0)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:digits,minimumFractionDigits:0}).format(Number.isFinite(Number(value))?Number(value):0);
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const prettyDate=value=>{
    const parsed=new Date(`${value||''}T12:00:00`);
    if(Number.isNaN(parsed.getTime()))return '';
    const parts=new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(parsed);
    return parts.replace(/-feira/,'').replace(/^\p{L}/u,char=>char.toLocaleUpperCase('pt-BR'));
  };
  const macrosMarkup=(logs,calories)=>{
    const totals={carbs:0,fat:0,protein:0};
    for(const entry of logs||[]){
      totals.carbs+=Number(entry.carbs)||0;
      totals.fat+=Number(entry.fat)||0;
      totals.protein+=Number(entry.protein)||0;
    }
    const items=[
      {key:'carbs',label:'Carboidrato',grams:totals.carbs,kcalPerGram:4,color:'#bc70e8'},
      {key:'fat',label:'Gordura',grams:totals.fat,kcalPerGram:9,color:'#ee6f80'},
      {key:'protein',label:'Proteína',grams:totals.protein,kcalPerGram:4,color:'#f3d34c'}
    ].map(item=>({...item,percent:calories>0?Math.max(0,item.grams*item.kcalPerGram/calories*100):0}));
    const labels=items.map(item=>`<div class="diary-macro-label ${item.key}"><span aria-hidden="true"></span><strong>${item.label}</strong></div>`).join('');
    const segments=items.map(item=>`<span class="diary-macro-segment ${item.key}" style="width:${100/items.length}%;background:${item.color}" aria-hidden="true"></span>`).join('');
    const percentLabels=items.map((item,index)=>{const center=(index+.5)*100/items.length;return `<span class="diary-macro-percent ${item.key}" style="left:${center}%">${fmt(item.percent)}%</span>`}).join('');
    const grams=items.map(item=>`<div class="diary-macro-grams ${item.key}">${fmt(item.grams,1)}g</div>`).join('');
    return `<button type="button" class="diary-macros-card" data-nutrition-complete aria-label="Macros do dia. Abrir Info. Nutricional Completa"><span class="diary-macros-title">Macros</span><span class="diary-macro-labels">${labels}</span><span class="diary-macro-track" aria-hidden="true"><span class="diary-macro-segments">${segments}</span>${percentLabels}</span><span class="diary-macro-grams-row">${grams}</span></button>`;
  };
  const mealIcon=name=>{const value=String(name||'').toLocaleLowerCase('pt-BR');const svg=body=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;if(value.includes('café')||value.includes('manhã'))return svg('<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.1M12 19.4v2.1M2.5 12h2.1M19.4 12h2.1M5.28 5.28l1.49 1.49m10.46 10.46 1.49 1.49m0-13.44-1.49 1.49M6.77 17.23l-1.49 1.49"/>');if(value.includes('almoço'))return svg('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="5.4"/><path d="M3 4v6m-1.5-6v3m3-3v3M3 10v10m17-16v16m0-16c-2 2-2 5 0 6"/>');if(value.includes('lanche'))return svg('<path d="M5 9h12l-1 11H6L5 9Z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16M7 5h8M9 3h4"/>');if(value.includes('janta')||value.includes('jantar'))return svg('<path d="M19.5 15.3A8.4 8.4 0 0 1 8.7 4.5 8.5 8.5 0 1 0 19.5 15.3Z"/><path d="m17.5 4 .4 1.1L19 5.5l-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4.4-1.1Z"/>');return svg('<circle cx="12" cy="12" r="8.2"/>')};
  const parsePt=value=>{const cleaned=String(value||'').replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(?:\D|$))/g,'').replace(',','.');const number=Number(cleaned);return Number.isFinite(number)?number:0};
  const normalizeMeal=value=>String(value||'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu,'');
  const nutritionFields=[['calories','Calorias','kcal'],['carbs','Carboidrato','g'],['protein','Proteína','g'],['fat','Gordura','g'],['fiber','Fibra','g'],['sugar','Açúcar','g']];
  const openMealNutrition=(name,mealId,logs=[])=>{
    const byId=(logs||[]).filter(item=>String(item.mealId||'')===String(mealId||''));
    const items=byId.length?byId:(logs||[]).filter(item=>normalizeMeal(item.mealName||item.meal)===normalizeMeal(name));
    const totals=Object.fromEntries(nutritionFields.map(([key])=>[key,0]));
    items.forEach(item=>nutritionFields.forEach(([key])=>totals[key]+=Number(item[key])||0));
    const values=item=>nutritionFields.map(([key,label,unit])=>`<div><span>${label}</span><strong>${fmt(item[key],key==='calories'?0:1)} <small>${unit}</small></strong></div>`).join('');
    const foodRows=items.length?items.map(item=>`<article class="diary-nutrition-food"><strong class="diary-nutrition-food-name">${escapeHtml(item.name||item.description||'Alimento')}</strong><div class="diary-nutrition-values">${values(item)}</div></article>`).join(''):'<p class="diary-nutrition-empty">Nenhum alimento registrado nesta refeição.</p>';
    const modalRoot=document.querySelector('#modal-root');if(!modalRoot)return;
    modalRoot.innerHTML=`<div class="modal-backdrop diary-nutrition-backdrop"><section class="modal diary-nutrition-modal" role="dialog" aria-modal="true" aria-labelledby="diary-nutrition-title"><h2 id="diary-nutrition-title">${escapeHtml(name)} — resumo nutricional</h2><div class="diary-nutrition-total"><strong>Total da refeição</strong><div class="diary-nutrition-values">${values(totals)}</div></div><div class="diary-nutrition-foods">${foodRows}</div><div class="form-actions"><button type="button" class="btn secondary" data-meal-summary-close>Fechar</button></div></section></div>`;
    modalRoot.querySelector('[data-meal-summary-close]')?.addEventListener('click',()=>{modalRoot.innerHTML=''});
  };
  const modernizeMeals=(markup,options={})=>{
    if(typeof DOMParser==='undefined')return markup;
    const doc=new DOMParser().parseFromString(markup,'text/html');
    const heading=[...doc.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Suas refeições');
    if(heading){heading.classList.add('diary-meals-heading');heading.querySelector('h2').textContent='Refeições';const organize=heading.querySelector('[data-plate-action="manage-meals"]');if(organize){organize.textContent='Organizar refeições';organize.className='btn secondary small diary-organize-meals'}}
    const list=doc.querySelector('.plate-meals');
    if(!list)return markup;
    [...list.querySelectorAll(':scope > .plate-meal')].forEach(oldCard=>{
      const name=oldCard.querySelector('.plate-meal-head h3')?.textContent.trim()||'Refeição';
      const addButton=oldCard.querySelector('[data-plate-action="add"]');
      if(!addButton)return;
      const mealId=addButton.dataset.meal||'';
      const foodList=oldCard.querySelector('.plate-food-list');
      if(foodList){
        foodList.classList.add('diary-meal-food-list');
        foodList.querySelectorAll('.plate-food').forEach(row=>{
          const detail=row.querySelector('.plate-food-content small, .plate-food small');
          const calories=parsePt(detail?.textContent.match(/[\d.,]+\s*kcal/i)?.[0]||'');
          const portion=(detail?.textContent.split('·')[0]||'').trim().replace(/^([\d.,]+)\s+(g|ml)$/i,'$1$2');
          const content=row.querySelector('.plate-food-content')||row;
          if(portion){const amount=doc.createElement('span');amount.className='diary-meal-food-amount';amount.textContent=portion;content.prepend(amount)}
          const kcal=doc.createElement('b');kcal.className='diary-meal-food-kcal';kcal.textContent=`${fmt(calories)} kcal`;content.append(kcal);
          detail?.remove();
          row.classList.add('diary-meal-food-row');
        });
      }
      const card=doc.createElement('section');card.className='diary-meal-card';
      const header=doc.createElement('div');header.className='diary-meal-head';
      const main=doc.createElement('div');main.className='diary-meal-main';main.innerHTML=`<span class="diary-meal-icon" aria-hidden="true">${mealIcon(name)}</span><button type="button" class="diary-meal-name diary-meal-summary-trigger" data-diary-meal-summary="${escapeHtml(mealId)}" aria-label="Ver calorias e macros de ${escapeHtml(name)}">${escapeHtml(name)}</button>`;
      const actions=doc.createElement('div');actions.className='diary-meal-actions';
      const toggle=doc.createElement('button');toggle.type='button';toggle.className='diary-meal-menu-toggle';toggle.dataset.diaryMealMenuToggle='';toggle.setAttribute('aria-label',`Adicionar ou copiar para ${name}`);toggle.setAttribute('aria-expanded','false');toggle.textContent='+';
      const menu=doc.createElement('div');menu.className='diary-meal-actions-menu';menu.hidden=true;
      menu.innerHTML=`<button type="button" data-plate-action="add" data-meal="${escapeHtml(mealId)}">Adicionar</button><button type="button" data-plate-action="copy-meal" data-meal="${escapeHtml(mealId)}">Copiar</button>`;
      actions.append(toggle,menu);header.append(main,actions);
      if(foodList){foodList.classList.add('diary-meal-food-list');card.append(header,foodList)}else{const empty=doc.createElement('div');empty.className='diary-meal-empty';empty.textContent='Nenhum alimento registrado';card.append(header,empty)}
      oldCard.replaceWith(card);
    });
    return doc.body.innerHTML;
  };
  const boundRoots=new WeakSet();
  if(typeof plate.bind==='function'){
    const originalBind=plate.bind.bind(plate);
    plate.bind=(...args)=>{
      const result=originalBind(...args),root=args[0];
      if(root)root.__diaryNutritionLogs=args[1]?.logs||[];
      if(root&&!boundRoots.has(root)){
        boundRoots.add(root);
        root.addEventListener('click',event=>{
          const summary=event.target.closest('[data-diary-meal-summary]');
          if(summary){event.preventDefault();openMealNutrition(summary.textContent.trim(),summary.dataset.diaryMealSummary,root.__diaryNutritionLogs||[]);return}
          const toggle=event.target.closest('[data-diary-meal-menu-toggle]');
          if(toggle){event.preventDefault();const menu=toggle.parentElement.querySelector('.diary-meal-actions-menu'),open=menu?.hidden;root.querySelectorAll('.diary-meal-actions-menu').forEach(item=>item.hidden=true);root.querySelectorAll('[data-diary-meal-menu-toggle]').forEach(item=>item.setAttribute('aria-expanded','false'));if(menu){menu.hidden=!open;toggle.setAttribute('aria-expanded',String(!open))}return}
          if(event.target.closest('[data-plate-action]')){root.querySelectorAll('.diary-meal-actions-menu').forEach(item=>item.hidden=true);root.querySelectorAll('[data-diary-meal-menu-toggle]').forEach(item=>item.setAttribute('aria-expanded','false'));return}
          if(!event.target.closest('.diary-meal-actions')){root.querySelectorAll('.diary-meal-actions-menu').forEach(item=>item.hidden=true);root.querySelectorAll('[data-diary-meal-menu-toggle]').forEach(item=>item.setAttribute('aria-expanded','false'))}
        });
      }
      return result;
    };
  }
  plate.render=options=>{
    const html=originalRender(options);
    const start=html.indexOf('<div class="plate-intro">');
    const end=html.indexOf('<div class="section-head"><h2>Suas refeições</h2>',start);
    if(start<0||end<0)return html;
    const selectedDate=options?.date||'';
    const date=escapeHtml(selectedDate);
    const dayLogs=(options?.logs||[]).filter(entry=>entry.date===selectedDate);
    const consumed=dayLogs.reduce((sum,entry)=>sum+(Number(entry.calories)||0),0);
    const goal=Number(options?.targets?.calories)||0;
    const summary=`<section class="diary-daily-summary" aria-label="Resumo do dia">
      <div class="diary-date-bar"><button type="button" class="diary-date-arrow" data-plate-shift="-1" aria-label="Dia anterior">‹</button><label class="diary-date-center"><span>${prettyDate(options?.date)}</span><input type="date" class="diary-date-picker" id="plate-date" value="${date}" aria-label="Escolher data"></label><button type="button" class="diary-date-arrow" data-plate-shift="1" aria-label="Próximo dia">›</button></div>
      <div class="diary-calorie-cards"><div class="diary-calorie-card"><small>Calorias consumidas</small><strong>${fmt(consumed)} <span>kcal</span></strong></div><div class="diary-calorie-card"><small>Meta do dia</small><strong>${fmt(goal)} <span>kcal</span></strong></div></div>
      ${macrosMarkup(dayLogs,consumed)}
    </section>`;
    return modernizeMeals(html.slice(0,start)+summary+html.slice(end),options);
  };
})();

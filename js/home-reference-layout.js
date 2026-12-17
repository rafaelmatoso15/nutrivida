/* Reorganiza somente a apresentação móvel da tela Início e reutiliza as ações existentes. */
(()=>{
  const view=document.querySelector('#view');
  if(!view)return;
  const mobile=()=>window.matchMedia('(max-width: 680px)').matches;
  const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const parsePt=value=>{const cleaned=String(value||'').replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(?:\D|$))/g,'').replace(',','.');const number=Number(cleaned);return Number.isFinite(number)?number:0};
  const formatNumber=value=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0}).format(Number.isFinite(Number(value))?Number(value):0);
  const userName=()=>{const p=window.NVDB?.cache?.profile?.[0]||{};const value=p.name||p.fullName||p.displayName||p.firstName||'Rafael';return String(value).trim().split(/\s+/)[0]||'Rafael'};
  const initials=()=>{const name=userName();const parts=name.trim().split(/\s+/);return (parts.length>1?parts[0][0]+parts.at(-1)[0]:name.slice(0,2)).toLocaleUpperCase('pt-BR')};
  const dayLabel=()=>document.querySelector('#today-label')?.textContent.trim()||new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  function setBrand(){
    const topbar=document.querySelector('.topbar'),settings=document.querySelector('#open-settings');
    if(!topbar||!settings)return;
    if(!topbar.querySelector('.home-brand')){const brand=document.createElement('div');brand.className='home-brand';brand.innerHTML='<span class="home-brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.5 14.7 9.3 21.5 12l-6.8 2.7-2.7 6.8-2.7-6.8L2.5 12l6.8-2.7L12 2.5Z" fill="currentColor"/><path d="M18.5 2.5v4M16.5 4.5h4" stroke="currentColor" stroke-width="1.4"/></svg></span><strong>NutriVida</strong>';topbar.insertBefore(brand,topbar.querySelector('.settings-menu-wrap'))}
    if(!settings.dataset.homeOriginalLabel)settings.dataset.homeOriginalLabel=settings.textContent.trim()||'⚙';
    const screenTitle=topbar.querySelector('#page-title')?.textContent.trim();
    const brandTitle=screenTitle&&screenTitle!=='Início'?screenTitle:'NutriVida';
    const brandText=topbar.querySelector('.home-brand strong');
    if(brandText&&brandText.textContent!==brandTitle)brandText.textContent=brandTitle;
    settings.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.28 7.28 0 0 0-1.63-.94l-.36-2.54A.49.49 0 0 0 13.88 2h-3.76a.49.49 0 0 0-.49.42L9.27 4.96a7.28 7.28 0 0 0-1.63.94l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.48a.5.5 0 0 0 .12.64l2.03 1.58a7.49 7.49 0 0 0-.07.94c0 .32.02.63.07.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.31.61.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.04.24.24.42.49.42h3.76c.25 0 .45-.18.49-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96c.22.09.48 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.02-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/></svg>';
    settings.setAttribute('aria-label','Abrir menu da conta');settings.setAttribute('title','Menu da conta');
  }
  function resetBrand(){const topbar=document.querySelector('.topbar'),settings=document.querySelector('#open-settings');topbar?.querySelector('.home-brand')?.remove();if(settings?.dataset.homeOriginalLabel)settings.textContent=settings.dataset.homeOriginalLabel}
  function svgIcon(kind){const icons={home:'<svg viewBox="0 0 24 24"><path d="m3.5 10 8.5-7 8.5 7v10a1 1 0 0 1-1 1h-5.5v-6h-4v6H4.5a1 1 0 0 1-1-1V10Z"/></svg>',diary:'<svg viewBox="0 0 24 24"><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',training:'<svg viewBox="0 0 24 24"><path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/></svg>',more:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'};return icons[kind]||icons.more}
  function setupBottomNav(){
    const nav=document.querySelector('#bottom-nav');if(!nav||!mobile())return;
    const links=[...nav.querySelectorAll('.nav-link[data-page]')];
    links.forEach(link=>{const page=link.dataset.page;link.classList.remove('home-more-hidden');if(['home','diary','training'].includes(page)){const icon=link.querySelector('.nav-icon');if(icon){icon.innerHTML=svgIcon(page);icon.dataset.homeIcon='1'}}});
    nav.querySelector('.home-more-toggle')?.remove();nav.querySelector('.home-more-menu')?.remove();
  }
  function mealIcon(name){const value=String(name||'').toLocaleLowerCase('pt-BR');const svg=body=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;if(value.includes('café')||value.includes('manhã'))return svg('<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M12 2.5v2.1M12 19.4v2.1M2.5 12h2.1M19.4 12h2.1M5.28 5.28l1.49 1.49m10.46 10.46 1.49 1.49m0-13.44-1.49 1.49M6.77 17.23l-1.49 1.49"/>');if(value.includes('almoço'))return svg('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="5.4"/><path d="M3 4v6m-1.5-6v3m3-3v3M3 10v10m17-16v16m0-16c-2 2-2 5 0 6"/>');if(value.includes('lanche'))return svg('<path d="M5 9h12l-1 11H6L5 9Z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16M7 5h8M9 3h4"/>');if(value.includes('janta')||value.includes('jantar'))return svg('<path d="M19.5 15.3A8.4 8.4 0 0 1 8.7 4.5 8.5 8.5 0 1 0 19.5 15.3Z"/><path d="m17.5 4 .4 1.1L19 5.5l-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4.4-1.1Z"/>');return svg('<circle cx="12" cy="12" r="8.2"/>')}
  function mealTime(name){
    const match=dayLabel().match(/,?\s*(\d{1,2})\s+de\s+([\p{L}]+)/iu);
    const months=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
    const month=months.indexOf(String(match?.[2]||'').toLocaleLowerCase('pt-BR'));
    let date=window.NV?.today?.()||'';
    if(match&&month>=0){const now=new Date(),year=now.getFullYear();let chosen=new Date(year,month,Number(match[1]),12);if(chosen-now>180*86400000)chosen=new Date(year-1,month,Number(match[1]),12);else if(now-chosen>180*86400000)chosen=new Date(year+1,month,Number(match[1]),12);date=`${chosen.getFullYear()}-${String(chosen.getMonth()+1).padStart(2,'0')}-${String(chosen.getDate()).padStart(2,'0')}`}
    const normalize=value=>String(value||'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const times=(window.NVDB?.cache?.mealLogs||[]).filter(log=>log.date===date&&normalize(log.mealName||log.meal)===normalize(name)).map(log=>Date.parse(log.createdAt||'')).filter(Number.isFinite).sort((a,b)=>a-b);
    return times.length?new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit'}).format(new Date(times[0])):'';
  }
  function makeMealCards(rows){
    const groups=new Map();
    rows.forEach(row=>{const meal=row.querySelector('.pill')?.textContent.trim()||'Refeição';if(!groups.has(meal))groups.set(meal,[]);groups.get(meal).push(row)});
    if(!groups.size)return '<div class="home-empty-meals">Ainda não há lançamentos para este dia.</div>';
    const normalize=value=>String(value||'').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const cache=window.NVDB?.cache||{};
    const mealSettings=(cache.settings||[]).find(item=>item.id==='meal-settings')?.meals||[];
    const mealName=entry=>entry.mealName||entry.meal||mealSettings.find(item=>String(item.id)===String(entry.mealId))?.name||'Diário';
    const today=window.NV?.today?.()||(()=>{const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`})();
    const portions=new Map();
    [...(cache.mealLogs||[]),...(cache.entries||[])].filter(entry=>entry.date===today).forEach(entry=>{
      const key=`${normalize(mealName(entry))}\u001f${normalize(entry.name||entry.description)}`;
      if(!portions.has(key))portions.set(key,[]);
      portions.get(key).push(entry);
    });
    const portionText=entry=>{
      if(entry?.quantity===undefined||entry?.quantity===null||entry.quantity==='')return '';
      const quantity=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(parsePt(entry.quantity));
      const unit=String(entry.unit||'g').trim();
      return /^(g|ml)$/i.test(unit)?`${quantity}${unit}`:`${quantity} ${unit}`;
    };
    return [...groups.entries()].map(([name,items])=>{
      const total=items.reduce((sum,row)=>sum+parsePt(row.querySelector('.row-main small')?.textContent.match(/[\d.,]+\s*kcal/i)?.[0]),0);
      const time=mealTime(name),summary=`${items.length} ${items.length===1?'alimento':'alimentos'}${time?` · ${time}`:''}`;
      const foodRows=items.map(row=>{const title=row.querySelector('.row-main strong')?.cloneNode(true);title?.querySelector('.pill')?.remove();const foodName=title?.textContent.trim()||'Alimento';const kcalText=row.querySelector('.row-main small')?.textContent.match(/[\d.,]+\s*kcal/i)?.[0]||'0 kcal';const key=`${normalize(name)}\u001f${normalize(foodName)}`,record=portions.get(key)?.shift(),amount=portionText(record);return `<div class="diary-meal-food-row plate-food-swipe"><div class="plate-food-content">${amount?`<span class="diary-meal-food-amount">${escapeHtml(amount)}</span>`:''}<div><strong>${escapeHtml(foodName)}</strong></div><b class="diary-meal-food-kcal">${formatNumber(parsePt(kcalText))} kcal</b></div></div>`}).join('');
      return `<details class="home-meal-card"><summary><span class="home-meal-icon" aria-hidden="true">${mealIcon(name)}</span><span class="home-meal-copy"><strong>${escapeHtml(name)}</strong><small>${summary}</small></span><b class="home-meal-kcal">${formatNumber(total)} kcal</b><span class="home-meal-chevron" aria-hidden="true">⌄</span></summary><div class="home-meal-items">${foodRows}</div></details>`;
    }).join('');
  }
  function decorateAction(button,icon,title,subtitle,className){
    if(!button)return;
    button.classList.add('home-shortcut-action',className);
    button.setAttribute('aria-label',`${title}. ${subtitle}`);
    button.innerHTML=`<span class="home-shortcut-icon" aria-hidden="true">${icon}</span><span class="home-shortcut-copy"><strong>${title}</strong><small>${subtitle}</small></span><span class="home-shortcut-arrow" aria-hidden="true">›</span>`;
  }
  function applyHome(){
    const hero=view.querySelector(':scope > .grid.two > .hero');
    const isHome=mobile()&&!!hero&&document.querySelector('#page-title')?.textContent.trim()==='Início';
    document.body.classList.toggle('home-concept-active',isHome);
    if(mobile()){setBrand();setupBottomNav()}else resetBrand();
    if(!isHome){const restoreDesktop=!!view.querySelector('.home-concept-layout')&&!mobile();view.dataset.homeConceptApplied='';if(restoreDesktop)document.querySelector('#bottom-nav [data-page="home"]')?.click();return}
    if(view.dataset.homeConceptApplied==='1'&&view.querySelector('.home-concept-layout'))return;
    const firstGrid=hero.closest('.grid.two'),heroText=hero.querySelector('p')?.textContent||'',consumedMatch=heroText.match(/[\d.,]+/),goalMatch=heroText.match(/Meta\s+([\d.,]+)/i),consumed=parsePt(consumedMatch?.[0]),goal=parsePt(goalMatch?.[1]),remaining=parsePt(hero.querySelector('.big')?.textContent),ratio=goal>0?Math.min(100,Math.max(0,consumed/goal*100)):0;
    const info=hero.querySelector('.info-wrap'),macros=hero.querySelector('.home-macros-mobile'),oldNutritionButton=hero.querySelector('[data-nutrition-complete]');
    const entryRows=[...view.querySelectorAll('.home-entry-card')],meals=makeMealCards(entryRows);
    const actions=[...view.querySelectorAll('.home-quick-actions [data-action]')];
    const waterCard=firstGrid?.querySelector(':scope > .card');
    const profileName=userName(),greeting='Bom dia';
    const layout=document.createElement('div');layout.className='home-concept-layout';
    layout.innerHTML=`<section class="home-greeting"><h2>${greeting}, ${escapeHtml(profileName)}</h2><p>${escapeHtml(dayLabel())}</p></section><section class="home-summary-card" aria-label="Resumo de hoje"><div class="home-summary-heading"><h3>Resumo de hoje</h3><span class="home-goal-control">Meta diária</span></div><div class="home-summary-main"><button type="button" class="home-calorie-ring" data-nutrition-complete aria-label="Abrir informação nutricional completa; ${formatNumber(consumed)} quilocalorias consumidas" style="--home-progress:${ratio}%"><span class="home-calorie-ring-inner"><strong>${formatNumber(consumed)}</strong><small>kcal consumidas</small></span></button><div class="home-calorie-details"><div class="home-calories-left">${formatNumber(remaining)} kcal restantes</div><div class="home-calories-sub">de uma meta de ${formatNumber(goal)} kcal</div><div class="home-calories-bar" aria-hidden="true"><i style="width:${ratio}%"></i></div></div></div></section><section class="home-concept-section"><div class="home-concept-section-head"><h3>Refeições</h3><button type="button" class="home-diary-link">Ver diário →</button></div><div class="home-meals">${meals}</div></section><section class="home-concept-section home-shortcut-section"><div class="home-concept-section-head"><h3>Atalhos</h3></div><div class="home-shortcuts"></div><div class="home-water-slot"></div></section>`;
    const macrosCard=layout.querySelector('.home-summary-card');
    if(macros){macros.classList.add('home-concept-macros');macrosCard.append(macros)}
    if(info){info.classList.add('home-goal-info');layout.querySelector('.home-goal-control').append(info)}
    const shortcutList=layout.querySelector('.home-shortcuts');
    decorateAction(actions.find(button=>button.dataset.action==='add-entry'),'＋','Registrar alimento','Busque ou adicione um item','home-food-shortcut');
    decorateAction(actions.find(button=>button.dataset.action==='add-cardio'),'◴','Registrar cardio','Adicione uma atividade','home-cardio-shortcut');
    decorateAction(actions.find(button=>button.dataset.action==='add-weight'),'⚖','Registrar peso','Acompanhe seu progresso','home-weight-shortcut');
    actions.forEach(button=>shortcutList.append(button));
    if(waterCard){waterCard.classList.add('home-water-card');layout.querySelector('.home-water-slot').append(waterCard)}
    const oldChildren=[...view.children];view.prepend(layout);oldChildren.forEach(child=>{if(child!==layout)child.hidden=true});
    layout.querySelector('.home-diary-link').onclick=()=>document.querySelector('#bottom-nav [data-page="diary"]')?.click();
    if(oldNutritionButton)oldNutritionButton.remove();
    view.dataset.homeConceptApplied='1';
  }
  const observer=new MutationObserver(()=>requestAnimationFrame(applyHome));
  observer.observe(view,{childList:true,subtree:true,attributes:false});
  const nav=document.querySelector('#bottom-nav');if(nav)new MutationObserver(()=>requestAnimationFrame(applyHome)).observe(nav,{childList:true,subtree:true});
  window.addEventListener('resize',()=>requestAnimationFrame(applyHome));
  document.addEventListener('click',event=>{const nav=document.querySelector('#bottom-nav'),menu=nav?.querySelector('.home-more-menu'),toggle=nav?.querySelector('.home-more-toggle');if(menu&&!menu.hidden&&!event.target.closest('.home-more-menu')&&event.target!==toggle){menu.hidden=true;toggle?.setAttribute('aria-expanded','false')}});
  applyHome();
})();

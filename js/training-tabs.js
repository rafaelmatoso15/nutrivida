(()=>{
 'use strict';
 const view=document.querySelector('#view');
 if(!view)return;
 const labels=[['plans','Minhas fichas'],['progress','Prog. de Carga'],['cardio','Meus cardios']];
 const valid=new Set(labels.map(([id])=>id));
 const storageKey='nutrivida-training-tab';
 const localISO=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
 const todayISO=()=>localISO(new Date());
 const shiftDate=(value,amount)=>{const date=new Date(`${value}T12:00:00`);date.setDate(date.getDate()+amount);return localISO(date)};
 const dateLabel=value=>{const date=new Date(`${value}T12:00:00`),weekday=new Intl.DateTimeFormat('pt-BR',{weekday:'long'}).format(date).replace(/-feira$/,''),month=new Intl.DateTimeFormat('pt-BR',{month:'long'}).format(date),text=`${weekday}, ${date.getDate()} de ${month}`;return text.charAt(0).toLocaleUpperCase('pt-BR')+text.slice(1)};
 let workoutDate=todayISO(),cardioDate=todayISO();
 let active=valid.has(localStorage.getItem(storageKey))?localStorage.getItem(storageKey):'plans';
 let setupQueued=false;
 let cardioRenderVersion=0;
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const fmt=value=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(Number(value)||0);
 const dateBR=value=>{if(!value)return '';const d=new Date(`${value}T12:00:00`);return Number.isNaN(d.getTime())?value:d.toLocaleDateString('pt-BR')};
 const selectTab=id=>{if(!valid.has(id))return;active=id;localStorage.setItem(storageKey,id);const root=view.querySelector('.nv-training-tabs-layout');if(!root)return;root.querySelectorAll('[data-training-tab]').forEach(button=>{const selected=button.dataset.trainingTab===id;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1});root.querySelectorAll('[data-training-panel]').forEach(panel=>{panel.hidden=panel.dataset.trainingPanel!==id})};
 const makeDateFilter=(kind,getDate,setDate,onChange)=>{
  const bar=document.createElement('div');bar.className='training-date-filter';bar.dataset.trainingDateFilter=kind;
  const previous=document.createElement('button');previous.type='button';previous.className='training-date-step';previous.setAttribute('aria-label','Dia anterior');previous.textContent='‹';
  const dateControl=document.createElement('label');dateControl.className='training-date-control';
  const label=document.createElement('span');label.className='training-date-label';label.setAttribute('aria-live','polite');
  const picker=document.createElement('input');picker.type='date';picker.className='training-date-picker';picker.setAttribute('aria-label','Escolher data');
  const next=document.createElement('button');next.type='button';next.className='training-date-step';next.setAttribute('aria-label','Dia seguinte');next.textContent='›';
  const update=()=>{const value=getDate();label.textContent=dateLabel(value);picker.value=value};
  const choose=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return;setDate(value);update();onChange()};
  previous.onclick=()=>{choose(shiftDate(getDate(),-1))};
  next.onclick=()=>{choose(shiftDate(getDate(),1))};
  picker.onchange=()=>choose(picker.value);
  dateControl.append(label,picker);bar.append(previous,dateControl,next);update();return bar;
 };
 const attachDateFilter=(heading,kind,getDate,setDate,onChange)=>{
  if(!heading)return;const existing=heading.nextElementSibling;
  if(existing?.dataset.trainingDateFilter===kind){const label=existing.querySelector('.training-date-label'),text=dateLabel(getDate());if(label&&label.textContent!==text)label.textContent=text;return}
  heading.after(makeDateFilter(kind,getDate,setDate,onChange));
 };
 const filterWorkoutRecords=()=>{
  const panel=view.querySelector('[data-training-panel="plans"]');if(!panel)return;
  const rows=[...panel.querySelectorAll('[data-workout-date]')];rows.forEach(row=>{row.style.display=row.dataset.workoutDate===workoutDate?'':'none'});
  const list=rows[0]?.closest('.list');if(!list)return;
  let empty=list.querySelector(':scope > [data-training-date-empty]');
  if(!empty){empty=document.createElement('div');empty.className='empty';empty.dataset.trainingDateEmpty='';empty.textContent='Nenhum treino registrado nesta data.';list.append(empty)}
  empty.style.display=rows.some(row=>row.dataset.workoutDate===workoutDate)?'none':'';
 };
 const openEditor=record=>{
  const root=document.querySelector('#modal-root');if(!root)return;
  root.querySelector('.training-cardio-editor-backdrop')?.remove();
  const backdrop=document.createElement('div');backdrop.className='modal-backdrop training-cardio-editor-backdrop';
  backdrop.innerHTML=`<section class="modal training-cardio-editor" role="dialog" aria-modal="true" aria-labelledby="training-cardio-title"><h2 id="training-cardio-title">Editar registro de cardio</h2><form class="training-cardio-edit-form"><div class="field-grid"><div class="field full"><label>Atividade<input name="name" required value="${escapeHtml(record.name||'')}"></label></div><div class="field"><label>Data<input name="date" type="date" required value="${escapeHtml(record.date||'')}"></label></div><div class="field"><label>Duração (min)<input name="minutes" type="number" min="1" step="1" required value="${escapeHtml(record.minutes??'')}"></label></div><div class="field"><label>Distância (km)<input name="distance" type="number" min="0" step="any" value="${escapeHtml(record.distance??'')}"></label></div><div class="field"><label>Intensidade<select name="intensity"><option value="leve" ${record.intensity==='leve'?'selected':''}>Leve</option><option value="moderada" ${!record.intensity||record.intensity==='moderada'?'selected':''}>Moderada</option><option value="intensa" ${record.intensity==='intensa'?'selected':''}>Intensa</option></select></label></div><div class="field full"><label>Calorias<input name="kcal" type="number" min="0" step="any" value="${escapeHtml(record.kcal??'')}"></label></div></div><div class="form-actions"><button type="button" class="btn secondary" data-cardio-cancel>Cancelar</button><button type="submit" class="btn">Salvar</button></div></form></section>`;
  root.append(backdrop);
  backdrop.querySelector('[data-cardio-cancel]').onclick=()=>backdrop.remove();
  backdrop.querySelector('form').onsubmit=async event=>{event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget));try{await window.NVDB.put('cardio',{...record,name:values.name.trim(),date:values.date,minutes:Number(values.minutes)||0,distance:Number(values.distance)||0,intensity:values.intensity||'moderada',kcal:Number(values.kcal)||0});backdrop.remove();await renderCardios();window.dispatchEvent(new CustomEvent('nv-training-cardio-updated'))}catch(error){window.alert(error?.message||'Não foi possível salvar o registro de cardio.')}};
 };
 const renderCardios=async()=>{
  const renderVersion=++cardioRenderVersion;
  const target=view.querySelector('[data-cardio-records]');if(!target)return;
  if(!window.NVDB?.ready){if(target.innerHTML)target.innerHTML='';return}
  try{
   const records=await window.NVDB.all('cardio');
   if(renderVersion!==cardioRenderVersion||!target.isConnected||target!==view.querySelector('[data-cardio-records]'))return;
   records.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
   const dailyRecords=records.filter(record=>String(record.date||'')===cardioDate);
   if(!dailyRecords.length){const empty='<div class="empty">Nenhum cardio registrado nesta data.</div>';if(target.innerHTML!==empty)target.innerHTML=empty;return}
   const markup=`<div class="list">${dailyRecords.map(record=>`<div class="row-card training-cardio-entry" data-cardio-date="${escapeHtml(record.date||'')}" data-cardio-swipe><div class="training-cardio-content"><div class="row-main" data-cardio-name="${escapeHtml(record.name||'Cardio')}"><strong>${escapeHtml(record.name||'Cardio')}</strong><small>${dateBR(record.date)} · ${fmt(record.minutes)} min${Number(record.distance)>0?` · ${fmt(record.distance)} km`:''} · ${fmt(record.kcal)} kcal${record.intensity?` · ${escapeHtml(record.intensity)}`:''}</small></div></div><div class="row-actions training-cardio-actions"><button type="button" class="btn secondary small" data-cardio-edit="${escapeHtml(record.id)}">Editar</button><button type="button" class="btn danger small" data-cardio-delete="${escapeHtml(record.id)}">Excluir</button></div></div>`).join('')}</div>`;
   if(target.innerHTML!==markup)target.innerHTML=markup;
   target.querySelectorAll('[data-cardio-edit]').forEach(button=>button.onclick=()=>{const record=records.find(item=>String(item.id)===button.dataset.cardioEdit);if(record)openEditor(record)});
   target.querySelectorAll('[data-cardio-delete]').forEach(button=>button.onclick=async()=>{const record=records.find(item=>String(item.id)===button.dataset.cardioDelete);if(!record||!window.confirm(`Excluir o registro de ${record.name||'cardio'}?`))return;try{await window.NVDB.remove('cardio',record.id);await renderCardios();window.dispatchEvent(new CustomEvent('nv-training-cardio-updated'))}catch(error){window.alert(error?.message||'Não foi possível excluir o registro de cardio.')}});
   target.querySelectorAll('[data-cardio-swipe]').forEach(card=>{
    let start=null;
    card.onpointerdown=event=>{if(event.pointerType==='mouse')return;start={x:event.clientX,y:event.clientY}};
    card.onpointerup=event=>{if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;if(Math.abs(dx)<40||Math.abs(dx)<=Math.abs(dy))return;target.querySelectorAll('[data-cardio-swipe].swipe-open').forEach(other=>{if(other!==card)other.classList.remove('swipe-open')});card.classList.toggle('swipe-open',dx<0)};
    card.onpointercancel=()=>{start=null};
    card.onclick=event=>{if(card.classList.contains('swipe-open')&&!event.target.closest('.training-cardio-actions'))card.classList.remove('swipe-open')};
   });
  }catch(error){const message='<div class="empty">Não foi possível carregar os cardios registrados.</div>';if(target.innerHTML!==message)target.innerHTML=message}
 };
 const setup=()=>{
  if(!view.querySelector('.training-progress-inline'))return;
  const muscleHead=[...view.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Musculação');
  const progress=view.querySelector('.training-progress-inline');
  const cardioActions=view.querySelector('.training-cardio-actions');
  const activeWorkout=view.querySelector('.active-workout-panel');
  const historyHead=[...view.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Histórico de treinos');
  const historyList=historyHead?.nextElementSibling?.dataset.trainingDateFilter==='workouts'?historyHead.nextElementSibling.nextElementSibling:historyHead?.nextElementSibling;
  const startRow=view.querySelector('.training-start-row');
  const oldProgressButton=view.querySelector('.training-progress-mobile');
  oldProgressButton?.remove();
  let layout=view.querySelector(':scope > .nv-training-tabs-layout');
  if(!layout){
   const nav=document.createElement('div');nav.className='nv-training-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Seções de Treinos');
   labels.forEach(([id,label])=>{const button=document.createElement('button');button.type='button';button.className='nv-training-tab';button.dataset.trainingTab=id;button.id=`nv-training-tab-${id}`;button.setAttribute('role','tab');button.setAttribute('aria-controls',`nv-training-panel-${id}`);button.textContent=label;button.onclick=()=>selectTab(id);button.onkeydown=event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const index=labels.findIndex(item=>item[0]===id);const next=event.key==='Home'?0:event.key==='End'?labels.length-1:(index+(event.key==='ArrowRight'?1:-1)+labels.length)%labels.length;const target=nav.querySelector(`[data-training-tab="${labels[next][0]}"]`);target?.focus();selectTab(labels[next][0])};nav.append(button)});
   layout=document.createElement('div');layout.className='nv-training-tabs-layout';
   const panelWrap=document.createElement('div');panelWrap.className='nv-training-panels';
   labels.forEach(([id])=>{const panel=document.createElement('section');panel.className='nv-training-panel';panel.dataset.trainingPanel=id;panel.id=`nv-training-panel-${id}`;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',`nv-training-tab-${id}`);panelWrap.append(panel)});
   layout.append(nav,panelWrap);view.prepend(layout);
  }
  const panels=Object.fromEntries([...layout.querySelectorAll('[data-training-panel]')].map(panel=>[panel.dataset.trainingPanel,panel]));
  const planCard=muscleHead?.nextElementSibling;
  if(activeWorkout&&panels.plans&&activeWorkout.parentElement!==panels.plans)panels.plans.append(activeWorkout);
  if(startRow&&panels.plans&&startRow.parentElement!==panels.plans)panels.plans.append(startRow);
  if(muscleHead&&panels.plans&&muscleHead.parentElement!==panels.plans)panels.plans.append(muscleHead);
  if(planCard&&planCard!==progress&&panels.plans&&planCard.parentElement!==panels.plans)panels.plans.append(planCard);
  if(historyHead&&panels.plans&&historyHead.parentElement!==panels.plans){panels.plans.append(historyHead);if(historyList)panels.plans.append(historyList)}
  if(progress&&panels.progress&&progress.parentElement!==panels.progress)panels.progress.append(progress);
  if(cardioActions&&panels.cardio&&cardioActions.parentElement!==panels.cardio)panels.cardio.append(cardioActions);
  let recordsBox=panels.cardio?.querySelector('[data-cardio-records]');
  if(!recordsBox&&panels.cardio){recordsBox=document.createElement('div');recordsBox.className='training-cardio-records';recordsBox.dataset.cardioRecords='';const heading=document.createElement('div');heading.className='section-head training-cardio-records-heading';heading.innerHTML='<h2>Histórico de cardios</h2>';panels.cardio.append(heading,recordsBox)}
  attachDateFilter(historyHead,'workouts',()=>workoutDate,value=>{workoutDate=value},filterWorkoutRecords);
  const cardioRecordsHead=panels.cardio?.querySelector('.training-cardio-records-heading');
  attachDateFilter(cardioRecordsHead,'cardios',()=>cardioDate,value=>{cardioDate=value},()=>void renderCardios());
  filterWorkoutRecords();
  selectTab(active);
  if(!targetIsCurrent())queueSetup();
  void renderCardios();
 };
 const targetIsCurrent=()=>!!view.querySelector(':scope > .nv-training-tabs-layout .nv-training-panel[data-training-panel="plans"] .section-head h2');
 const queueSetup=()=>{if(setupQueued)return;setupQueued=true;requestAnimationFrame(()=>{setupQueued=false;const layout=view.querySelector('.nv-training-tabs-layout');if(!layout)return;const plansPanel=layout.querySelector('[data-training-panel="plans"]'),muscleHead=[...view.querySelectorAll('.section-head h2')].find(node=>node.textContent.trim()==='Musculação')?.closest('.section-head'),row=view.querySelector('.training-start-row');if(row&&muscleHead&&row.parentElement!==plansPanel)plansPanel?.insertBefore(row,muscleHead);if(muscleHead&&muscleHead.parentElement!==plansPanel)plansPanel?.append(muscleHead);const planCard=muscleHead?.nextElementSibling;if(planCard&&planCard.parentElement!==plansPanel)plansPanel?.append(planCard);const historyHead=[...view.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Histórico de treinos'),historyList=historyHead?.nextElementSibling?.dataset.trainingDateFilter==='workouts'?historyHead.nextElementSibling.nextElementSibling:historyHead?.nextElementSibling;if(historyHead&&historyHead.parentElement!==plansPanel){plansPanel?.append(historyHead);if(historyList)plansPanel?.append(historyList)}selectTab(active)})};
 new MutationObserver(()=>{if(view.querySelector('.training-progress-inline'))setup()}).observe(view,{childList:true,subtree:false});
 window.addEventListener('nv-data-changed',event=>{if(event.detail?.store==='cardio')void renderCardios()});
 window.addEventListener('nv-training-cardio-updated',()=>void renderCardios());
 setup();
})();
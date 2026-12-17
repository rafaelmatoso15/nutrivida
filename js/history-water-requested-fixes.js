/* Ajustes solicitados para água no Diário e histórico de treinos. */
(()=>{
 'use strict';
 const view=document.querySelector('#view'),modalRoot=document.querySelector('#modal-root');
 if(!view||!modalRoot)return;
 let waterStorage=null,waterCard=null,activeWaterRows=[];
 let waterTarget=0,targetLoading=false;
 const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const setText=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value};
 const waterRows=()=>waterStorage?[...waterStorage.querySelectorAll(':scope > .row-card')]:[];
 const readWaterTarget=async()=>{
  if(waterTarget||targetLoading||!window.NVDB?.ready)return;
  targetLoading=true;
  try{
   const profiles=await window.NVDB.all('profile'),profile=profiles?.[0]||{};
   waterTarget=Number(profile.targets?.water)||Number(window.NVProfile?.water(profile))||2500;
   if(waterCard?.isConnected)updateWaterCard();
  }catch(_){waterTarget=2500}
  finally{targetLoading=false}
 };
 const amountOf=row=>{
  const text=row.querySelector('.row-main small')?.textContent||'';
  const match=text.match(/([\d.,]+)\s*ml/i);if(!match)return 0;
  const value=match[1].replace(/\./g,'').replace(',','.');return Number(value)||0;
 };
 const totalWater=()=>waterRows().reduce((sum,row)=>sum+amountOf(row),0);
 const updateWaterCard=()=>{
  if(!waterCard?.isConnected)return;
  const total=totalWater(),target=waterTarget||2500,pct=Math.min(100,Math.max(0,target?total/target*100:0));
  const current=waterCard.querySelector('[data-water-current]'),goal=waterCard.querySelector('[data-water-goal]'),bar=waterCard.querySelector('[data-water-progress]');
  setText(current,`${new Intl.NumberFormat('pt-BR').format(total)} ml`);
  setText(goal,`Meta ${new Intl.NumberFormat('pt-BR').format(target)} ml`);
  if(bar)bar.style.width=`${pct}%`;
 };
 const waterRowId=row=>row.querySelector('[data-delete="water"],[data-edit="water"]')?.dataset.id||'';
 const makeWaterLogCopy=row=>{
  const copy=row.cloneNode(true),id=waterRowId(row),main=copy.querySelector('.row-main');
  copy.dataset.waterLogId=id;
  if(main){const amount=document.createElement('strong');amount.className='diary-water-log-amount';amount.textContent=`${new Intl.NumberFormat('pt-BR').format(amountOf(row))} ml`;main.replaceChildren(amount)}
  copy.querySelectorAll('[data-edit],[data-delete]').forEach(button=>button.addEventListener('click',event=>{
   event.preventDefault();event.stopPropagation();
   const attribute=button.hasAttribute('data-edit')?'data-edit':'data-delete',store=button.getAttribute(attribute),recordId=button.dataset.id;
   const original=waterStorage?.querySelector(`[${attribute}="${CSS.escape(store)}"][data-id="${CSS.escape(recordId)}"]`);
   original?.click();
  }));
  return copy;
 };
 const syncWaterLogDialog=()=>{
  const dialog=modalRoot.querySelector('.diary-water-logs-modal');if(!dialog)return;
  const list=dialog.querySelector('.diary-water-records'),sources=waterRows(),wanted=new Set(sources.map(waterRowId).filter(Boolean));
  list.querySelectorAll(':scope > .row-card[data-water-log-id]').forEach(copy=>{if(!wanted.has(copy.dataset.waterLogId))copy.remove()});
  sources.forEach(row=>{
   const id=waterRowId(row);if(!id)return;
   let copy=[...list.querySelectorAll(':scope > .row-card[data-water-log-id]')].find(item=>item.dataset.waterLogId===id);
   if(!copy){copy=makeWaterLogCopy(row);list.append(copy);return}
   const amount=copy.querySelector('.diary-water-log-amount'),next=`${new Intl.NumberFormat('pt-BR').format(amountOf(row))} ml`;
   if(amount&&amount.textContent!==next)amount.textContent=next;
  });
  const empty=list.querySelector(':scope > .empty');
  if(!wanted.size&&!empty)list.innerHTML='<div class="empty">Nenhum lançamento de água neste dia.</div>';
  else if(wanted.size&&empty)empty.remove();
  const total=dialog.querySelector('.diary-water-modal-total strong');setText(total,`${new Intl.NumberFormat('pt-BR').format(totalWater())} ml`);
  updateWaterCard();
 };
 const closeWaterLogs=()=>{
  const dialog=modalRoot.querySelector('.diary-water-logs-modal');
  if(dialog)dialog.closest('.modal-backdrop')?.remove();
 };
 const openWaterLogs=()=>{
  if(modalRoot.querySelector('.modal-backdrop'))return;
  activeWaterRows=[];
  const backdrop=document.createElement('div');backdrop.className='modal-backdrop diary-water-backdrop';
  const modal=document.createElement('section');modal.className='modal diary-water-logs-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','diary-water-logs-title');
  const dateInput=view.querySelector('#diary-date, #plate-date'),dateValue=dateInput?.value||'';
  const displayDate=dateValue?new Date(dateValue+'T12:00:00').toLocaleDateString('pt-BR'):view.querySelector('.diary-date-center span')?.textContent||'';
  modal.innerHTML=`<div class="diary-water-modal-heading"><div><h2 id="diary-water-logs-title">Lançamentos de água</h2><small>${escapeHtml(displayDate)}</small></div></div><div class="diary-water-records"></div><div class="diary-water-modal-total"><span>Total do dia</span><strong>${new Intl.NumberFormat('pt-BR').format(totalWater())} ml</strong></div><div class="form-actions"><button type="button" class="btn secondary" data-water-logs-close>Fechar</button></div>`;
  backdrop.append(modal);modalRoot.append(backdrop);
  modal.querySelector('[data-water-logs-close]').onclick=closeWaterLogs;
  syncWaterLogDialog();
 };
 const setupWaterCard=()=>{
  const heading=[...view.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Água');
  if(!heading)return;
  if(heading.dataset.diaryWaterReady==='true'){waterCard=heading;return}
  const source=heading.nextElementSibling;
  if(!source)return;
  const actions=heading.querySelector('.actions');
  const card=document.createElement('section');card.className='card diary-water-card';card.tabIndex=0;card.setAttribute('aria-label','Água do dia. Toque para ver e editar os lançamentos.');
  card.innerHTML='<div class="diary-water-card-heading"><h2>Água</h2><span class="diary-water-open-hint">Toque para ver lançamentos ›</span></div><div class="diary-water-status"><div><span>Hidratação</span><strong data-water-current>0 ml</strong></div><small data-water-goal>Meta 2.500 ml</small></div><div class="diary-water-progress"><i data-water-progress></i></div><div class="actions diary-water-actions"></div>';
  const actionBox=card.querySelector('.diary-water-actions');
  if(actions)[...actions.children].forEach(button=>actionBox.append(button));
  const storage=document.createElement('div');storage.hidden=true;storage.className='diary-water-storage';
  if(source.classList.contains('list'))[...source.children].forEach(row=>storage.append(row));
  heading.replaceWith(card);source.replaceWith(storage);card.dataset.diaryWaterReady='true';waterCard=card;waterStorage=storage;
  const openFromCard=event=>{if(event.target.closest('button'))return;openWaterLogs()};
  card.addEventListener('click',openFromCard);
  card.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.target.closest('button')){event.preventDefault();openWaterLogs()}});
  actionBox.querySelectorAll('button').forEach(button=>button.addEventListener('click',event=>event.stopPropagation()));
  updateWaterCard();readWaterTarget();
 };
 const setupHistoryWorkouts=()=>{
  const heading=[...view.querySelectorAll('.section-head')].find(node=>node.querySelector('h2')?.textContent.trim()==='Histórico de treinos');
  const list=heading?.nextElementSibling;if(!list)return;
  list.querySelectorAll(':scope > .row-card').forEach(card=>{
   if(card.dataset.historyWorkoutReady==='true')return;
   const main=card.querySelector(':scope > .row-main'),actions=card.querySelector(':scope > .row-actions');
   if(!main||!actions)return;
   const title=main.querySelector(':scope > strong'),meta=main.querySelector(':scope > small'),exerciseList=main.querySelector(':scope > .training-card-exercises');
   if(!title||!meta)return;
   const details=document.createElement('details');details.className='history-workout-dropdown';
   const summary=document.createElement('summary');summary.className='history-workout-summary';
   const copy=document.createElement('span');copy.className='history-workout-summary-copy';copy.append(title,meta);
   const arrow=document.createElement('span');arrow.className='history-workout-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='⌄';
   summary.append(copy,arrow);details.append(summary);
   if(exerciseList)details.append(exerciseList);
   main.replaceChildren(details);main.classList.add('history-workout-main');
   card.classList.add('history-workout-card');card.dataset.swipeCard='';card.dataset.swipeCount='2';card.dataset.historyWorkoutReady='true';
   actions.classList.add('history-workout-actions');
   actions.querySelectorAll('button').forEach(button=>{if(button.matches('[data-edit="workouts"]'))button.textContent='Ver/Editar'});
   let start=null;
   card.addEventListener('pointerdown',event=>{
    if(!window.matchMedia('(max-width: 680px)').matches||event.target.closest('.row-actions'))return;
    if(event.pointerType==='mouse'&&event.button!==0)return;
    start={x:event.clientX,y:event.clientY};
   },{passive:true});
   card.addEventListener('pointerup',event=>{
    if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;
    if(dx < -40&&Math.abs(dx)>Math.abs(dy)){event.preventDefault();card.classList.add('history-swipe-open');card.dataset.suppressClickUntil=String(Date.now()+650)}
    else if(dx > 40&&Math.abs(dx)>Math.abs(dy))card.classList.remove('history-swipe-open');
   },{passive:false});
   card.addEventListener('pointercancel',()=>{start=null},{passive:true});
   card.addEventListener('click',event=>{
    if(Number(card.dataset.suppressClickUntil||0)>Date.now()&&!event.target.closest('.row-actions')){event.preventDefault();event.stopPropagation();card.dataset.suppressClickUntil='0';return}
    if(card.classList.contains('history-swipe-open')&&!event.target.closest('.row-actions')){card.classList.remove('history-swipe-open');event.preventDefault();event.stopPropagation()}
   },true);
  });
 };
 const observer=new MutationObserver(()=>{
  if(activeWaterRows.length&&!modalRoot.querySelector('.diary-water-logs-modal')){
   activeWaterRows.forEach(row=>{if(waterStorage?.isConnected&&row.isConnected)waterStorage.append(row)});
   activeWaterRows=[];
  }
  setupWaterCard();setupHistoryWorkouts();syncWaterLogDialog();
 });
 // Observa apenas o conteúdo do Diário: observar também o modal fazia com que
 // as cópias e totais inseridos por syncWaterLogDialog reativassem a própria rotina.
 observer.observe(view,{childList:true,subtree:true});
 setupWaterCard();setupHistoryWorkouts();
})();

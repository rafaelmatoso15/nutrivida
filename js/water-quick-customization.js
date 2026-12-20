(()=>{
 'use strict';
 const view=document.querySelector('#view'),modalRoot=document.querySelector('#modal-root');
 if(!view||!modalRoot)return;
 const defaults={200:200,400:400};
 let values={...defaults},loadedUid='',loadPromise=null,loadingUid='',loadGeneration=0;
 const format=value=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0}).format(value);
 function updateLabels(){
  view.querySelectorAll('[data-quick-water]').forEach(button=>{
   if(!button.dataset.waterQuickSlot){const base=Number(button.getAttribute('data-quick-water'));if(base===200||base===400)button.dataset.waterQuickSlot=String(base)}
   const slot=Number(button.dataset.waterQuickSlot);if(!defaults[slot])return;
   const amount=Number(values[slot])||defaults[slot];
   button.dataset.quickWater=String(amount);button.dataset.waterQuickSlot=String(slot);
   const label=`+ ${format(amount)} ml`;if(button.textContent!==label)button.textContent=label;
   if(slot===200&&button.closest('.grid.two')?.querySelector('.hero'))button.classList.add('secondary');
   button.setAttribute('aria-label',`Adicionar ${format(amount)} ml de água. Mantenha pressionado por 2 segundos para alterar essa quantidade.`);
   button.title='Mantenha pressionado por 2 segundos para personalizar';
   bindLongPress(button,slot);
  });
 }
 async function loadValues(){
  const uid=window.NVDB?.uid;
  if(!window.NVDB?.ready||!uid){values={...defaults};loadedUid='';return}
  if(loadedUid===uid){updateLabels();return}
  if(loadPromise&&loadingUid===uid)return loadPromise;
  const generation=++loadGeneration;loadingUid=uid;
  loadPromise=(async()=>{
   try{
    const record=(window.NVDB.cache?.settings||[]).find(item=>item.id==='water-quick-values')||
      (await window.NVDB.all('settings')).find(item=>item.id==='water-quick-values');
    if(generation!==loadGeneration||window.NVDB.uid!==uid)return;
    values={...defaults,...(record?.values||{})};
    for(const key of Object.keys(defaults)){const value=Number(values[key]);values[key]=Number.isFinite(value)&&value>0?Math.min(10000,Math.round(value)):defaults[key]}
    loadedUid=uid;
   }catch(_){if(generation===loadGeneration){values={...defaults};loadedUid=''}}
   finally{if(generation===loadGeneration){loadPromise=null;loadingUid='';updateLabels()}}
  })();
  return loadPromise;
 }
 function openEditor(slot){
  const amount=Number(values[slot])||defaults[slot];
  modalRoot.innerHTML=`<div class="modal-backdrop water-quick-edit-backdrop"><section class="modal water-quick-edit-modal" role="dialog" aria-modal="true" aria-labelledby="water-quick-edit-title"><h2 id="water-quick-edit-title">Personalizar atalho de água</h2><p>Defina quantos mililitros este botão adicionará. A alteração fica salva na sua conta.</p><form id="water-quick-edit-form"><div class="field"><label for="water-quick-edit-amount">Quantidade (ml)</label><input id="water-quick-edit-amount" name="amount" type="number" min="1" max="10000" step="1" inputmode="numeric" required value="${amount}"></div><div class="form-actions"><button type="button" class="btn secondary" data-water-quick-cancel>Cancelar</button><button type="submit" class="btn">Salvar</button></div></form></section></div>`;
  const backdrop=modalRoot.querySelector('.water-quick-edit-backdrop'),form=backdrop.querySelector('form'),input=form.querySelector('input');
  backdrop.querySelector('[data-water-quick-cancel]').onclick=()=>{modalRoot.innerHTML=''};
  form.onsubmit=async event=>{
   event.preventDefault();input.setCustomValidity('');const next=Math.round(Number(input.value));
   if(!Number.isFinite(next)||next<1||next>10000){input.setCustomValidity('Informe um valor entre 1 e 10.000 ml.');input.reportValidity();return}
   if(!window.NVDB?.ready){window.NV?.toast?.('Entre na sua conta para salvar essa quantidade.');return}
   const save=form.querySelector('[type="submit"]');save.disabled=true;
   try{
    const saveUid=window.NVDB.uid,record=(await window.NVDB.all('settings')).find(item=>item.id==='water-quick-values');
    const nextValues={...defaults,...(record?.values||{}),[slot]:next};
    await window.NVDB.put('settings',{...(record||{}),id:'water-quick-values',values:nextValues,updatedAt:new Date().toISOString()});
    if(window.NVDB.uid!==saveUid)throw new Error('A conta mudou durante o salvamento. Entre novamente e repita a alteração.');
    const saved=(await window.NVDB.all('settings')).find(item=>item.id==='water-quick-values');
    if(Number(saved?.values?.[slot])!==next)throw new Error('Não foi possível confirmar o salvamento dessa quantidade.');
    values={...defaults,...saved.values};loadedUid=saveUid;updateLabels();modalRoot.innerHTML='';
    window.NV?.toast?.(`Atalho atualizado para ${format(next)} ml.`);
   }catch(error){save.disabled=false;window.NV?.toast?.(error?.message||'Não foi possível salvar a quantidade.')}
  };
  input.focus();input.select();
 }
 function bindLongPress(button,slot){
  if(button.dataset.waterLongPressReady==='true')return;
  button.dataset.waterLongPressReady='true';let timer=0,triggered=false;
  const clear=()=>{if(timer)window.clearTimeout(timer);timer=0};
  button.addEventListener('pointerdown',event=>{
   if(event.pointerType==='mouse')return;
   clear();triggered=false;
   timer=window.setTimeout(()=>{timer=0;triggered=true;button.dataset.skipQuickWaterClick='true';openEditor(slot)},2000);
  },{passive:true});
  ['pointerup','pointercancel','pointerleave'].forEach(type=>button.addEventListener(type,clear,{passive:true}));
  button.addEventListener('contextmenu',event=>{if(triggered){event.preventDefault();event.stopPropagation()}},{capture:true});
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-quick-water]');
  if(!button||button.dataset.skipQuickWaterClick!=='true')return;
  delete button.dataset.skipQuickWaterClick;event.preventDefault();event.stopImmediatePropagation();
 },true);
 const observer=new MutationObserver(()=>{if(window.NVDB?.ready&&loadedUid!==window.NVDB.uid)void loadValues();else updateLabels()});
 observer.observe(view,{childList:true,subtree:true});
 window.addEventListener('nv-auth-changed',event=>{loadGeneration++;loadPromise=null;loadingUid='';loadedUid='';values={...defaults};if(event.detail?.user)void loadValues();else updateLabels()});
 window.addEventListener('nv-data-changed',event=>{if(event.detail?.store==='settings'){loadedUid='';void loadValues()}});
 window.addEventListener('focus',()=>{if(window.NVDB?.ready)void loadValues()});
 updateLabels();
})();

(()=>{
  const root=document.querySelector('#modal-root');
  if(!root)return;
  const TESSERACT_URL='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const fields=[
    ['addedSugar',['acucares adicionados','acucar adicionado']],
    ['saturated',['gorduras saturadas','gordura saturada','gord saturadas']],
    ['calories',['valor energetico','valor energetica','energia']],
    ['protein',['proteinas','proteina']],
    ['carbs',['carboidratos','carboidrato']],
    ['trans',['gorduras trans','gordura trans','gord trans']],
    ['mono',['gorduras monoinsaturadas','gordura monoinsaturada','monoinsaturadas']],
    ['poly',['gorduras poli-insaturadas','gorduras poliinsaturadas','poli-insaturadas','poliinsaturadas']],
    ['cholesterol',['colesterol']],
    ['fiber',['fibra alimentar','fibras','fibra']],
    ['sugar',['acucares totais','acucares','acucar']],
    ['sodium',['sodio']],
    ['potassium',['potassio']],
    ['calcium',['calcio']],
    ['iron',['ferro']],
    ['magnesium',['magnesio']],
    ['zinc',['zinco']],
    ['fat',['gorduras totais','gordura total','lipideos totais','lipideos','gorduras totais']]
  ];
  const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
  const parseNumber=value=>{
    let s=String(value||'').replace(/\s/g,'');
    if(s.includes(',')&&s.includes('.'))s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
    else if(s.includes(','))s=s.replace(',','.');
    else if(/\.\d{3}$/.test(s))s=s.replace('.','');
    const n=Number(s);return Number.isFinite(n)?n:null;
  };
  function parseText(text){
    const lines=String(text||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),normalized=lines.map(normalize);
    let serving=null,unit='g';
    for(const line of normalized){
      const match=line.match(/porcao(?:\s+(?:de|individual))?\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(g|ml)\b/);
      if(match){serving=parseNumber(match[1]);unit=match[2];break}
    }
    let portionColumn=null,fallbackColumn=null;
    if(serving!==null){
      for(const line of normalized){
        const matches=[...line.matchAll(/(\d+(?:[.,]\d+)?)\s*(g|ml)\b/g)];
        const idx=matches.findIndex(m=>Math.abs((parseNumber(m[1])||0)-serving)<0.01&&m[2]===unit);
        if(idx>=0){if(matches.length>1){portionColumn=idx;break}if(fallbackColumn===null)fallbackColumn=idx}
      }
      if(portionColumn===null)portionColumn=fallbackColumn;
    }
    const result={values:{},serving,unit};
    for(let i=0;i<lines.length;i++){
      const line=lines[i],norm=normalized[i];
      let key=null,matched='';
      for(const [field,aliases] of fields){
        const alias=aliases.find(a=>norm.includes(a));
        if(alias){key=field;matched=alias;break}
      }
      if(!key)continue;
      let candidates=[];
      if(key==='calories'){
        const kcal=[...line.matchAll(/([0-9]+(?:[.,][0-9]+)?)\s*kcal\b/gi)];
        if(kcal.length){const v=parseNumber(kcal[kcal.length-1][1]);if(v!==null)candidates=[v]}
      }
      if(!candidates.length){
        const clean=line.replace(/\d+(?:[.,]\d+)?\s*%\s*(?:vd|valor diario)?/gi,' ');
        const labelMatch=clean.toLowerCase().indexOf(matched);
        const remainder=labelMatch>=0?clean.slice(labelMatch+matched.length):clean;
        candidates=(remainder.match(/\d+(?:[.,]\d+)?/g)||[]).map(parseNumber).filter(v=>v!==null);
      }
      if(!candidates.length)continue;
      const index=portionColumn!==null&&portionColumn<candidates.length?portionColumn:0;
      result.values[key]=candidates[index];
    }
    return result;
  }
  window.NVFoodLabelReader={parseText};
  let tesseractPromise;
  function loadTesseract(){
    if(window.Tesseract)return Promise.resolve(window.Tesseract);
    if(tesseractPromise)return tesseractPromise;
    tesseractPromise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=TESSERACT_URL;script.async=true;
      script.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('O leitor de texto não carregou.'));
      script.onerror=()=>reject(Error('Não foi possível carregar o leitor de texto. Verifique a conexão e tente novamente.'));
      document.head.appendChild(script);
    });
    return tesseractPromise;
  }
  function addCameraButton(){
    const modal=root.querySelector('.modal-backdrop .modal');
    const title=modal?.querySelector(':scope > h2');
    const form=modal?.querySelector('#edit-form');
    if(!modal||!title||title.textContent.trim()!=='Novo alimento'||!form||modal.querySelector('.nv-food-camera-button'))return;
    const button=document.createElement('button');button.type='button';button.className='nv-food-camera-button';button.setAttribute('aria-label','Fotografar tabela nutricional');button.title='Ler tabela nutricional pela câmera';button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 5.5 9.5 3.8h5l1.3 1.7H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2h3.2ZM12 8a4.7 4.7 0 1 0 0 9.4A4.7 4.7 0 0 0 12 8Zm0 2a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4Z"/></svg>';
    title.insertAdjacentElement('afterend',button);
  }
  function captureMarkup(){return `<div class="modal-backdrop nv-food-camera-backdrop"><section class="modal nv-food-camera-modal" role="dialog" aria-modal="true" aria-labelledby="nv-food-camera-title"><h2 id="nv-food-camera-title">Fotografar tabela nutricional</h2><p class="source-note">Enquadre a tabela com boa iluminação e deixe os valores legíveis. A foto é processada neste aparelho.</p><input class="nv-food-camera-input" type="file" accept="image/*" capture="environment" aria-label="Tirar ou escolher uma foto da tabela nutricional"><div class="nv-food-photo-preview" hidden></div><p class="nv-food-camera-status" aria-live="polite">Ao continuar, a câmera será aberta no celular.</p><div class="form-actions"><button type="button" class="btn secondary" data-food-camera-cancel>Cancelar</button><button type="button" class="btn" data-food-camera-ok disabled>OK</button></div></section></div>`}
  function openCamera(){
    if(root.querySelector('.nv-food-camera-backdrop'))return;
    root.insertAdjacentHTML('beforeend',captureMarkup());
    const overlay=root.querySelector('.nv-food-camera-backdrop'),input=overlay.querySelector('.nv-food-camera-input'),preview=overlay.querySelector('.nv-food-photo-preview'),status=overlay.querySelector('.nv-food-camera-status'),ok=overlay.querySelector('[data-food-camera-ok]');
    let imageFile=null,previewUrl='';
    const close=()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);overlay.remove()};
    overlay.querySelector('[data-food-camera-cancel]').addEventListener('click',close);
    input.addEventListener('change',()=>{
      imageFile=input.files?.[0]||null;if(!imageFile)return;
      if(!imageFile.type.startsWith('image/')){status.textContent='Selecione uma imagem para continuar.';imageFile=null;ok.disabled=true;return}
      if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(imageFile);
      preview.innerHTML=`<img alt="Prévia da tabela nutricional fotografada" src="${previewUrl}">`;preview.hidden=false;
      status.textContent='Confira a foto e toque em OK para reconhecer os nutrientes.';ok.disabled=false;
    });
    ok.addEventListener('click',async()=>{
      if(!imageFile)return;
      ok.disabled=true;input.disabled=true;status.textContent='Preparando o leitor de texto…';
      let worker;
      try{
        const Tesseract=await loadTesseract();
        worker=await Tesseract.createWorker('por',1,{logger:message=>{if(message.status==='recognizing text')status.textContent=`Lendo a tabela nutricional… ${Math.round((message.progress||0)*100)}%`}});
        const result=await worker.recognize(imageFile),parsed=parseText(result.data?.text||''),form=root.querySelector('#edit-form');
        if(!form)throw Error('O formulário de alimento não está mais aberto.');
        const entries=Object.entries(parsed.values);
        if(!entries.length)throw Error('Não encontrei valores nutricionais legíveis. Tente outra foto, mais próxima e sem reflexo.');
        for(const [key,value] of entries){const control=form.elements.namedItem(key);if(control){control.value=String(value);control.dispatchEvent(new Event('input',{bubbles:true}));control.dispatchEvent(new Event('change',{bubbles:true}))}}
        if(parsed.serving){const serving=form.elements.namedItem('serving');if(serving)serving.value=String(parsed.serving)}
        if(parsed.unit){const unitControl=form.elements.namedItem('unit');if(unitControl)unitControl.value=parsed.unit}
        close();window.NV?.toast?.(`${entries.length} valores reconhecidos. Confira e corrija se necessário antes de salvar.`);
      }catch(error){status.textContent=error.message||'Não foi possível ler a tabela. Tente novamente com uma foto mais nítida.';ok.disabled=false;input.disabled=false}
      finally{try{await worker?.terminate()}catch(_){}}
    });
    input.click();
  }
  document.addEventListener('click',event=>{const button=event.target.closest('.nv-food-camera-button');if(button){event.preventDefault();event.stopPropagation();openCamera()}});
  new MutationObserver(addCameraButton).observe(root,{childList:true,subtree:true});
  addCameraButton();
})();

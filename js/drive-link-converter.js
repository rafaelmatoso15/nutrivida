(()=>{
  const root=document.querySelector('#modal-root');
  if(!root)return;

  const selectors=['label[for="exercise-gif-url"]','label[for="cardio-gif-url"]'];
  const installButton=()=>{
    selectors.forEach(selector=>{
      const label=root.querySelector(selector);
      if(!label||label.parentElement.querySelector(`[data-nv-drive-convert="${label.htmlFor}"]`))return;
      const button=document.createElement('button');
      button.type='button';
      button.className='nv-drive-convert-button';
      button.dataset.nvDriveConvert=label.htmlFor;
      button.textContent='Converter Link';
      label.after(button);
    });
  };

  const observer=new MutationObserver(installButton);
  observer.observe(root,{childList:true,subtree:true});
  installButton();

  const closeDialog=dialog=>dialog?.remove();
  const extractId=value=>{
    try{
      const url=new URL(value.trim());
      const accepted=['drive.google.com','drive.usercontent.google.com','lh3.googleusercontent.com'];
      if(!accepted.includes(url.hostname))return '';
      const fromPath=url.pathname.match(/\/(?:file\/)?d\/([A-Za-z0-9_-]+)/)?.[1];
      const fromQuery=['open','uc','download'].some(part=>url.pathname.includes(part))?url.searchParams.get('id'):'';
      const id=fromPath||fromQuery||'';
      return /^[A-Za-z0-9_-]{5,}$/.test(id)?id:'';
    }catch(_){return ''}
  };

  const openDialog=fieldId=>{
    const parent=root.querySelector('.modal-backdrop .modal');
    if(!parent)return;
    root.querySelector('.nv-drive-convert-overlay')?.remove();
    const overlay=document.createElement('div');
    overlay.className='nv-drive-convert-overlay';
    overlay.innerHTML='<section class="nv-drive-convert-dialog" role="dialog" aria-modal="true" aria-labelledby="nv-drive-convert-title"><h3 id="nv-drive-convert-title">Converter link do Google Drive</h3><label for="nv-drive-convert-input">Link compartilhável do Google Drive</label><input id="nv-drive-convert-input" type="url" inputmode="url" autocomplete="url" placeholder="https://drive.google.com/file/d/.../view"><p class="nv-drive-convert-error" role="alert" hidden></p><div class="nv-drive-convert-actions"><button type="button" class="btn secondary" data-nv-drive-cancel>Cancelar</button><button type="button" class="btn" data-nv-drive-ok>OK</button></div></section>';
    parent.append(overlay);
    const input=overlay.querySelector('#nv-drive-convert-input');
    const error=overlay.querySelector('.nv-drive-convert-error');
    requestAnimationFrame(()=>input.focus({preventScroll:true}));
    overlay.querySelector('[data-nv-drive-cancel]').addEventListener('click',()=>closeDialog(overlay));
    overlay.querySelector('[data-nv-drive-ok]').addEventListener('click',()=>{
      const id=extractId(input.value);
      if(!id){error.textContent='Informe um link válido de um arquivo do Google Drive.';error.hidden=false;input.focus();return}
      const field=document.getElementById(fieldId);
      if(!field){closeDialog(overlay);return}
      field.value=`https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}`;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      closeDialog(overlay);
      field.focus({preventScroll:true});
    });
    input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();overlay.querySelector('[data-nv-drive-ok]').click()}});
  };

  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-nv-drive-convert]');
    if(button)openDialog(button.dataset.nvDriveConvert);
  });
})();

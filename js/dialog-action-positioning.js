(()=>{
  const root=document.querySelector('#modal-root');
  if(!root)return;
  let observed=null;
  const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>schedule()):null;
  let scheduled=false;
  function update(){
    scheduled=false;
    const modals=root.querySelectorAll('.modal-backdrop .modal');
    const modal=modals[modals.length-1]||null;
    if(observed&&observed!==modal)resizeObserver?.unobserve(observed);
    observed=modal;
    if(!modal){return}
    resizeObserver?.observe(modal);
    const hasActions=!!modal.querySelector('.form-actions');
    const compact=hasActions&&modal.getBoundingClientRect().height<window.innerHeight*.82;
    modal.classList.toggle('nv-modal-compact-actions',compact);
  }
  function schedule(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(update);
  }
  new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
  window.addEventListener('resize',schedule,{passive:true});
  schedule();
})();

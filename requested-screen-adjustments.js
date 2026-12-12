(()=>{
  const view=document.querySelector('#view');
  const modalRoot=document.querySelector('#modal-root');
  if(!view||!modalRoot)return;

  const fullscreenTitles=new Set(['editar perfil','editar metas','novo alimento','editar alimento','nova receita','editar receita']);
  function adjustDialogs(){
    const dialogs=modalRoot.querySelectorAll('.modal-backdrop .modal');
    const modal=dialogs[dialogs.length-1];
    if(!modal)return;
    const title=(modal.querySelector('h2')?.textContent||'').trim().toLocaleLowerCase('pt-BR');
    const isFullscreen=fullscreenTitles.has(title)||!!modal.querySelector('#active-fix-profile-form,#targets-form,#recipe-form');
    modal.classList.toggle('nv-modal-fullscreen',isFullscreen);
  }

  function decorateFoodAndRecipeCards(){
    view.querySelectorAll('.row-card').forEach(card=>{
      const info=card.querySelector('[data-nutrition-store="foods"],[data-nutrition-store="recipes"]');
      const favorite=card.querySelector('[data-favorite-store="foods"],[data-favorite-store="recipes"]');
      if(!info||!favorite)return;
      card.classList.add('nv-food-recipe-card','training-swipe-card','swipeable-food-recipe');
      card.dataset.swipeCount='2';
      let main=card.querySelector(':scope > .training-swipe-content');
      if(!main){
        const directRow=card.querySelector(':scope > .row-main');
        if(directRow){
          main=document.createElement('div');
          card.insertBefore(main,directRow);
          main.append(directRow);
        }else{
          main=[...card.children].find(child=>child!==card.querySelector(':scope > .row-actions')&&child.contains(card.querySelector('.row-main')));
        }
        if(!main)return;
        main.classList.add('training-swipe-content');
      }
      const actions=card.querySelector(':scope > .row-actions');
      if(actions)actions.classList.add('swipe-actions');
      const name=info.querySelector('strong');
      if(name){const cleaned=name.textContent.replace(/\s*★\s*$/,'');if(name.textContent!==cleaned)name.textContent=cleaned;}
      let star=card.querySelector(':scope > .nv-food-favorite-star');
      if(!star){
        star=document.createElement('button');
        star.type='button';
        star.className='nv-food-favorite-star';
        star.dataset.foodFavoriteToggle='';
        card.append(star);
      }
      const isFavorite=(favorite.textContent||'').includes('★');
      const starContent=isFavorite?'★':'☆';
      if(star.textContent!==starContent)star.textContent=starContent;
      star.classList.toggle('is-favorite',isFavorite);
      star.setAttribute('aria-label',isFavorite?'Remover dos favoritos':'Adicionar aos favoritos');
      star.setAttribute('aria-pressed',String(isFavorite));
      star.setAttribute('title',isFavorite?'Remover dos favoritos':'Adicionar aos favoritos');
    });
  }

  let swipeStart=null;
  let recentSwipe=null;
  document.addEventListener('pointerdown',event=>{
    const card=event.target.closest('.nv-food-recipe-card');
    if(!card||event.target.closest('.swipe-actions,[data-food-favorite-toggle]')){swipeStart=null;return}
    if(event.pointerType==='mouse'&&event.button!==0){swipeStart=null;return}
    recentSwipe=null;
    swipeStart={card,x:event.clientX,y:event.clientY};
  },{capture:true,passive:true});

  document.addEventListener('pointerup',event=>{
    if(!swipeStart)return;
    const {card,x,y}=swipeStart;swipeStart=null;
    const dx=event.clientX-x,dy=event.clientY-y;
    if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.2)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    view.querySelectorAll('.nv-food-recipe-card.swipe-open').forEach(other=>{if(other!==card)other.classList.remove('swipe-open')});
    card.classList.toggle('swipe-open',dx<0);
    recentSwipe={card,until:Date.now()+700};
  },{capture:true,passive:false});
  document.addEventListener('pointercancel',()=>{swipeStart=null},{capture:true,passive:true});

  document.addEventListener('click',event=>{
    const star=event.target.closest('[data-food-favorite-toggle]');
    if(star){
      event.preventDefault();event.stopImmediatePropagation();
      const hiddenFavorite=star.closest('.nv-food-recipe-card')?.querySelector('[data-favorite-store]');
      hiddenFavorite?.click();
      return;
    }
    if(recentSwipe&&Date.now()<recentSwipe.until&&event.target.closest('.nv-food-recipe-card')===recentSwipe.card){
      event.preventDefault();event.stopImmediatePropagation();recentSwipe=null;return;
    }
    const card=event.target.closest('.nv-food-recipe-card');
    if(card?.classList.contains('swipe-open')&&!event.target.closest('.swipe-actions')){
      event.preventDefault();event.stopImmediatePropagation();card.classList.remove('swipe-open');
    }
  },true);

  const refresh=()=>{adjustDialogs();decorateFoodAndRecipeCards()};
  new MutationObserver(refresh).observe(view,{childList:true,subtree:true});
  new MutationObserver(refresh).observe(modalRoot,{childList:true,subtree:true});
  refresh();
})();

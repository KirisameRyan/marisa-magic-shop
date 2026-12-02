const STREET_SAVE_KEY='street_survival_run_v1';

function readStreetSave(){
  try{
    const save=JSON.parse(localStorage.getItem(STREET_SAVE_KEY));
    const run=save?.run;
    if(save?.version!==1 || !run?.alive || !Object.hasOwn(CITY,run.area) ||
       !Number.isInteger(run.day) || !run.story || !Array.isArray(run.story.queue) ||
       !run.story.queue.every(id=>Object.hasOwn(STREET_STORY,id)) ||
       !Array.isArray(run.items) || !Array.isArray(run.clothes)) return null;
    return save;
  }catch{return null;}
}

function saveStreetRun(){
  if(!S?.alive) return;
  try{
    const history=Array.from(streetHistory.children).filter(entry=>entry.matches('article')).slice(-100).map(entry=>({
      category:entry.dataset.eventCategory,
      meta:entry.querySelector('.feed-meta')?.textContent,
      title:entry.querySelector('.event-title')?.textContent,
      copy:entry.querySelector('.feed-message, .event-copy')?.innerText,
      decision:entry.querySelector('.feed-decision')?.textContent
    }));
    const run={...S,items:S.items.map(item=>item.id)};
    localStorage.setItem(STREET_SAVE_KEY,JSON.stringify({version:1,run,history}));
    $('street-continue').hidden=false;
  }catch{
    // Storage can be unavailable in private mode or when the quota is full.
  }
}

function clearStreetSave(){
  try{localStorage.removeItem(STREET_SAVE_KEY);}catch{}
  $('street-continue').hidden=true;
}

function continueStreetRun(){
  const save=readStreetSave();
  if(!save){$('street-continue').hidden=true;return;}
  const items=new Map([
    ...SHOP,...Object.values(EVENT_FOOD),STREET_APPLE,STREET_BOTTLE,WORKWEAR,
    ...STREET_BOOKS,SORTED_PARTS,...Object.values(STREET_STOCK)
  ].map(item=>[item.id,item]));
  for(const def of districtClothingVariants()){
    if(save.run.clothes.some(item=>item.id===def.id)) CLOTHING[def.id]=def;
  }
  S={...save.run,items:save.run.items.map(id=>items.get(id)).filter(Boolean),
    clothes:save.run.clothes.filter(item=>Object.hasOwn(CLOTHING,item.id))};
  activeStreetEvent=null;
  $('intro-overlay').classList.add('hidden');
  $('game-container').classList.remove('hidden');
  resetStreetFeed(PROLOGUE);
  for(const saved of Array.isArray(save.history)?save.history.slice(-100):[]){
    const entry=document.createElement('article');
    entry.className='feed-entry';
    if(['h','c','z','x','t','w'].includes(saved.category)) entry.dataset.eventCategory=saved.category;
    for(const [tag,className,content] of [
      ['div','feed-meta',saved.meta],['h2','event-title',saved.title],
      ['div','feed-message saved-street-copy',saved.copy],['p','feed-decision',saved.decision]
    ]){
      if(!content) continue;
      const node=document.createElement(tag);
      node.className=className;
      node.textContent=content;
      entry.append(node);
    }
    streetHistory.append(entry);
  }
  resumeCity();
}

$('street-continue').hidden=!readStreetSave();

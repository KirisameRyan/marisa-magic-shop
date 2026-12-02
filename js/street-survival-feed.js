const streetFeed = document.getElementById('street-feed');
const streetHistory = document.getElementById('street-history');
const streetFeedback = document.getElementById('feedback-overlay');
const streetTools = document.getElementById('street-tools');
const streetLatest = document.getElementById('feed-latest');
let selectedStreetOption = '';
let finishStreetReveal = function() {};

function streetLineMarkup(lines, newSection = false) {
  return lines.map(function(line, index){
    return (newSection && index === 0 ? '<p class="prologue-section-start">' : '<p>')+line+'</p>';
  }).join('');
}

function streetSentenceMarkup(text) {
  const lines = text.replace(/([。！？!?]+[”’"」』）)]*)[ \t]*/gu, '$1\n')
    .split(/\r?\n/u).map(function(line){return line.trim()}).filter(Boolean);
  return streetLineMarkup(lines.map(esc));
}

function revealStreetLines(copy, controls, interval = 260) {
  finishStreetReveal();
  const lines = Array.from(copy.children);
  if (!lines.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  controls.hidden = true;
  lines.forEach(function(line, index) {
    line.style.animationDelay = (index * interval)+'ms';
    line.classList.add('street-line-in');
  });

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'btn-game btn-ghost street-reveal-skip';
  skip.textContent = '立即显示';
  controls.before(skip);
  const timer = setTimeout(finish, (lines.length - 1) * interval + 250);
  function finish() {
    clearTimeout(timer);
    const moveFocus = document.activeElement === skip;
    lines.forEach(function(line) {
      line.classList.remove('street-line-in');
      line.style.removeProperty('animation-delay');
    });
    controls.hidden = false;
    skip.remove();
    finishStreetReveal = function() {};
    if (moveFocus) (controls.matches('button') ? controls : controls.querySelector('button'))?.focus({preventScroll:true});
  }
  finishStreetReveal = finish;
  skip.addEventListener('click', finish);
}

function revealStreetChoice() {
  const message = document.getElementById('fb-message');
  revealStreetLines(message.querySelector('.street-lines'), message.querySelector('.feed-choices'));
}

function streetText(value) {
  return value
    .replace(/🍞(?=\s+[+-]?\d)/gu, '饥饿')
    .replace(/❤️(?=\s+[+-]?\d)/gu, '生命')
    .replace(/[💵💰](?=\s+[+-]?\d)/gu, '现金')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .trimStart();
}

function cleanStreetLabels(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (/\p{Extended_Pictographic}/u.test(node.data)) node.data = streetText(node.data);
  }
}

function streetTime() {
  return '第 '+S.day+' 天 · '+cityAreaName();
}

function currentStreetEntry() {
  return streetFeedback.classList.contains('hidden')
    ? document.getElementById('event-area')
    : streetFeedback;
}

function streetEntryTop() {
  const entry = currentStreetEntry();
  const offset = entry.getBoundingClientRect().top - streetFeed.getBoundingClientRect().top + streetFeed.scrollTop - 12;
  return Math.min(offset, streetFeed.scrollHeight - streetFeed.clientHeight);
}

function updateStreetLatest() {
  streetLatest.classList.toggle('hidden', streetFeed.scrollTop >= streetEntryTop() - 24);
}

function scrollStreetFeed() {
  streetFeed.scrollTop = streetEntryTop();
  updateStreetLatest();
}

streetFeed.addEventListener('scroll', updateStreetLatest, {passive:true});
streetFeedback.addEventListener('click', function(event) {
  const choice = event.target.closest('#fb-message .feed-choices button');
  if (choice && choice.dataset.exploreChoice!=='finish') selectedStreetOption = streetText(choice.textContent).trim();
}, true);

function archiveStreetEvent(decision) {
  finishStreetReveal();
  const entry = document.getElementById('event-card').cloneNode(true);
  entry.removeAttribute('id');
  entry.className = 'feed-entry';
  const status = document.createElement('p');
  status.className = 'feed-decision';
  status.textContent = decision;
  entry.append(status);
  streetHistory.append(entry);
}

function archiveStreetFeedback() {
  if (streetFeedback.classList.contains('hidden')) return;
  const entry = document.createElement('article');
  entry.className = 'feed-entry';
  if(streetFeedback.dataset.eventCategory) entry.dataset.eventCategory=streetFeedback.dataset.eventCategory;
  const content = ['fb-meta','fb-title','fb-message'].map(function(id) {
    const item = document.getElementById(id).cloneNode(true);
    item.removeAttribute('id');
    item.removeAttribute('style');
    item.querySelectorAll('.feed-choices, button').forEach(function(control){control.remove()});
    item.querySelectorAll('[id]').forEach(function(node){node.removeAttribute('id')});
    item.querySelectorAll('[aria-live]').forEach(function(node){node.removeAttribute('aria-live')});
    return item;
  });
  entry.append(...content);
  cleanStreetLabels(entry);
  if (selectedStreetOption) {
    const decision = document.createElement('p');
    decision.className = 'feed-decision';
    decision.textContent = '选择：'+selectedStreetOption;
    entry.append(decision);
  }
  streetHistory.append(entry);
}

function openStreetFeedback(kind) {
  finishStreetReveal();
  archiveStreetFeedback();
  delete streetFeedback.dataset.eventCategory;
  selectedStreetOption = '';
  document.querySelector('#feedback-overlay .lb-area')?.remove();
  document.getElementById('fb-meta').textContent = streetTime()+' · '+kind;
  streetFeedback.classList.remove('hidden');
  streetTools.inert = true;
  hud();
  requestAnimationFrame(function() {
    if (streetFeedback.classList.contains('hidden')) return;
    cleanStreetLabels(streetFeedback);
    scrollStreetFeed();
  });
}

function closeStreetFeedback() {
  finishStreetReveal();
  archiveStreetFeedback();
  streetFeedback.classList.add('hidden');
  streetTools.inert = false;
  requestAnimationFrame(scrollStreetFeed);
}

function resetStreetFeed(prologue) {
  finishStreetReveal();
  streetFeedback.classList.add('hidden');
  streetTools.inert = false;
  selectedStreetOption = '';
  const opening = document.createElement('details');
  opening.className = 'feed-entry feed-prologue';
  opening.innerHTML = '<summary>序章 · 还剩五十块</summary>'+prologue.map(function(section){
    return '<div class="prologue-section">'+streetLineMarkup(section)+'</div>';
  }).join('');
  streetHistory.replaceChildren(opening);
}

let streetInventorySnapshot=null;

function showStreetInventoryChanges(){
  const counts=new Map();
  function count(id,name){
    counts.set(id,{name,quantity:(counts.get(id)?.quantity || 0)+1});
  }
  for(const item of S.items) count(item.id,item.t);
  for(const {id} of S.clothes) count(id,CLOTHING[id].name);
  for(const id of S.passiveItems){
    const item=SHOP.find(product=>product.id===id);
    if(item) count(id,item.t);
  }

  const previous=streetInventorySnapshot;
  streetInventorySnapshot={run:S,money:S.money,counts};
  const rack=$('street-gain-loss');
  if(previous?.run!==S){
    rack.replaceChildren();
    return;
  }

  const changes=[];
  const cash=roundStreetMoney(S.money-previous.money);
  if(cash) changes.push([cash,'¥'+Math.abs(cash)]);
  for(const id of new Set([...previous.counts.keys(),...counts.keys()])){
    const before=previous.counts.get(id);
    const after=counts.get(id);
    const quantity=(after?.quantity || 0)-(before?.quantity || 0);
    if(quantity) changes.push([quantity,Math.abs(quantity)+' × '+(after || before).name]);
  }
  if(!changes.length) return;

  const batch=document.createElement('div');
  batch.className='street-change-batch';
  for(const [value,label] of changes){
    const line=document.createElement('span');
    line.className=value>0?'street-change-gain':'street-change-loss';
    line.textContent=(value>0?'+':'−')+label;
    batch.append(line);
  }
  if(rack.childElementCount>=3) rack.firstElementChild.remove();
  rack.append(batch);
  setTimeout(()=>batch.remove(),2400);
}

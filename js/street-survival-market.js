const ITEMS_MAX = 10;
const STACK_MAX = 5;
const marketCategories = {
  food: ['吃喝', {baozi:'bread-slice', noodle:'bowl-food', hotdog:'hotdog', water:'bottle-water', coffee:'mug-hot'}],
  health: ['医疗', {bandage:'bandage', gauze:'notes-medical', medkit:'briefcase-medical', drug:'syringe', bed:'bed-pulse', powder:'dumbbell'}],
  living: ['生活', {warmer:'fire-flame-simple', raincoat:'umbrella', hotel:'hotel', blanket:'bed', bag:'bag-shopping', trailPack:'bag-shopping', suit:'user-tie', jacket:'shirt', utilityGloves:'mitten', bike:'bicycle'}],
  goods: ['杂货', {card:'sim-card', stick:'shield-halved', flashlight:'lightbulb'}],
  local: ['地区货物', {}],
  resale: ['出售', {}],
  upgrades: ['升级', {}]
};
const itemIllustrations = Object.assign(
  {bread:'bread-slice', strips:'pepper-hot', knuckle:'drumstick-bite', workwear:'vest',
    apple:'apple-whole', bottle:'bottle-water', flashlight:'lightbulb', trailPack:'bag-shopping'},
  ...Object.values(marketCategories).map(function(category){return category[1]})
);
let marketCategory = 'food';
let marketSelection = null;
let marketQuantity = 1;
let gearReturnFocus = null;

function itemIcon(id) {
  return '<i class="fa-solid fa-'+(itemIllustrations[id] || 'box')+'" aria-hidden="true"></i>';
}

function bagStacks() {
  const stacks = [];
  const lastStack = new Map();
  S.items.forEach(function(item,index) {
    let stack = lastStack.get(item.id);
    if (!stack || stack.quantity === STACK_MAX) {
      stack = {item, index, quantity:0};
      stacks.push(stack);
      lastStack.set(item.id,stack);
    }
    stack.quantity++;
  });
  return stacks;
}

function bagSlotLimit(){
  const top=equippedStreetClothing('top');
  const backpack=ownedStreetGear('backpack');
  return ITEMS_MAX+(backpack==='trailPack'?2:0)+(backpack?streetGearLevel(backpack):0)+
    (top?.durability>0?(CLOTHING[top.id].bagBonus || 0):0)-(S.streetParcel?2:0);
}

function ownedStreetGear(kind){
  if(kind==='backpack') return S.passiveItems.find(id=>id==='trailPack' || id==='bag');
  if(kind==='gloves') return S.clothes.find(item=>CLOTHING[item.id].slot==='hands')?.id;
  return S.items.find(item=>item.id==='flashlight')?.id;
}

function bagCapacity(id) {
  const stacks = bagStacks();
  const partial = stacks.find(function(stack){return stack.item.id === id && stack.quantity < STACK_MAX});
  const freeInStack = partial ? STACK_MAX-partial.quantity : 0;
  return {occupied:stacks.length, freeInStack, available:Math.max(0,bagSlotLimit()-stacks.length)*STACK_MAX+freeInStack};
}

function bagSpaceFor(id) {
  return bagCapacity(id).available;
}

function marketOffer(item) {
  const price = citySupplyPrice(item.escalate ? powderPrice() : item.c);
  const permanent = item.passive !== undefined || item.outfit;
  const unique = permanent || item.id==='flashlight';
  const space = permanent || item.escalate ? 1 : bagSpaceFor(item.id);
  const owned = item.id==='trailPack' || item.id==='bag' ? ownedStreetGear('backpack') :
    item.id==='utilityGloves' ? ownedStreetGear('gloves') :
    item.id==='flashlight' ? ownedStreetGear('flashlight') :
    item.outfit ? S.clothes.some(clothing=>clothing.id===item.id) : permanent && S.passiveItems.includes(item.id);
  const maximum = owned ? 0 : Math.min(Math.floor(S.money/price),unique?Math.min(1,space):space);
  return {price, maximum, owned, space, permanent, stacks:!unique && !item.escalate};
}

function openGear(id) {
  const panel = $(id);
  if (document.activeElement.closest('#game-container')) gearReturnFocus = document.activeElement;
  panel.classList.remove('hidden');
  panel.querySelector('.gear-close').focus();
}

function closeGear(id) {
  $(id).classList.add('hidden');
  gearReturnFocus?.focus({preventScroll:true});
}

document.addEventListener('keydown',function(event) {
  const panel = document.querySelector('.modal-overlay:not(.hidden) > .gear-dialog');
  if (!panel) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeGear(panel.parentElement.id);
  } else if (event.key === 'Tab') {
    const controls = Array.from(panel.querySelectorAll('button:not(:disabled)')).filter(function(control){return control.getClientRects().length});
    const first = controls[0], last = controls.at(-1);
    if ((!event.shiftKey && document.activeElement === last) || (event.shiftKey && document.activeElement === first)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
});

function openMarket(category=marketCategory) {
  marketCategory=category;
  marketSelection = null;
  marketQuantity = 1;
  showMarketReceipt('');
  renderMarket();
  openGear('shop-overlay');
}

function closeMarket(){closeGear('shop-overlay')}

function marketResaleOffers(){
  const offers=new Map();
  for(const item of S.items){
    const existing=offers.get(item.id);
    if(existing) existing.maximum++;
    else offers.set(item.id,{id:item.id,t:item.t,kind:'bag',stacks:true,maximum:1,price:item.resale ?? Math.max(1,Math.floor((item.c || 4)/2))});
  }
  for(const outfit of S.clothes){
    const def=CLOTHING[outfit.id];
    const shopPrice=SHOP.find(item=>item.id===outfit.id)?.c || 10;
    const maximum=streetClothingMax(outfit.id);
    const price=def.resale ?? Math.max(1,Math.floor(shopPrice*.5*outfit.durability/maximum));
    const equipped=S.equipment[def.slot]===outfit.id;
    offers.set(outfit.id,{id:outfit.id,t:def.name,icon:def.icon,kind:'gear',maximum:1,price,equipped,
      note:'耐久 '+outfit.durability+'/'+maximum+(equipped?' · 穿戴中':' · 衣柜')});
  }
  for(const id of S.passiveItems){
    const item=SHOP.find(product=>product.id===id);
    offers.set(id,{id,t:item.t,kind:'passive',maximum:1,price:item.resale ?? Math.max(1,Math.floor(item.c/2)),note:'出售后失去加成'});
  }
  return offers;
}

function marketUpgradeOffers(){
  const offers=new Map();
  for(const [kind,note,base] of [
    ['backpack','容量 +1 格',10],['flashlight','暗处搜寻多得 1 元，照路饥饿消耗 −1（最低 1）',8],['gloves','手套耐久上限 +3，恢复 3 点耐久',8]
  ]){
    const id=ownedStreetGear(kind);
    if(!id) continue;
    const level=streetGearLevel(id);
    const price=base*(level+1);
    offers.set(id,{id,kind,level,note,price,maximum:S.money>=price?1:0,t:CLOTHING[id]?.name || SHOP.find(item=>item.id===id).t});
  }
  return offers;
}

function renderMarket(purchasedId) {
  $('shop-money').textContent = '¥'+S.money;
  $('market-space').textContent = '背包 '+bagStacks().length+'/'+bagSlotLimit()+' 格'+(S.area==='center'?' · 市中心价':'');
  $('market-tabs').innerHTML = Object.entries(marketCategories).map(function([id, category]){
    return '<button type="button" data-category="'+id+'" aria-pressed="'+(id===marketCategory)+'">'+category[0]+'</button>';
  }).join('');
  const catalog = $('shop-grid');
  if (marketCategory === 'local') {
    catalog.innerHTML = cityTradeMarkup();
  } else if (marketCategory === 'upgrades') {
    catalog.innerHTML=Array.from(marketUpgradeOffers().values(),item=>
      '<button type="button" data-item="'+item.id+'" aria-pressed="false" class="market-product">'+
      '<span class="market-icon">'+(item.kind==='gloves'?itemIcon('utilityGloves'):itemIcon(item.id))+'</span>'+
      '<span class="market-product-copy"><strong>'+esc(item.t)+' · Lv. '+item.level+'</strong><small>'+item.note+'</small></span>'+
      '<b class="market-price">¥'+item.price+'</b></button>').join('') || '<p class="gear-help">获得背包、手电筒或手套后，可以来这里升级。</p>';
  } else if (marketCategory === 'resale') {
    catalog.innerHTML=Array.from(marketResaleOffers().values(),item=>
      '<button type="button" data-item="'+item.id+'" aria-pressed="false" class="market-product">'+
      '<span class="market-icon">'+(item.icon?'<i class="fa-solid fa-'+item.icon+'" aria-hidden="true"></i>':itemIcon(item.id))+'</span>'+
      '<span class="market-product-copy"><strong>'+esc(item.t)+'</strong><small>'+(item.note || '持有 '+item.maximum+' 件')+'</small></span>'+
      '<b class="market-price">¥'+item.price+'</b></button>').join('') || '<p class="gear-help">目前没有可出售的物品。</p>';
  } else {
    const category = marketCategories[marketCategory][1];
    catalog.innerHTML = SHOP.filter(function(item){return Object.hasOwn(category,item.id)}).map(function(item){
      const offer = marketOffer(item);
      const note = offer.owned ? '已拥有' : offer.space <= 0 ? '背包已满' : offer.maximum === 0 ? '现金不足' :
        item.escalate ? '买后立即提升上限' : item.outfit ? '放入衣柜' : offer.permanent ? '购买后生效' : '放入背包';
      const classes = item.id===purchasedId ? ' market-purchased' : '';
      return '<button type="button" data-item="'+item.id+'" aria-pressed="'+(item===marketSelection)+'" class="market-product'+classes+'">'+
        '<span class="market-icon">'+itemIcon(item.id)+'</span><span class="market-product-copy"><strong>'+esc(item.t)+'</strong>'+
        '<span>'+esc(streetText(item.desc).replace(/\(立即\)/g,''))+'</span><small>'+note+'</small></span><b class="market-price">¥'+offer.price+'</b></button>';
    }).join('');
  }
  renderMarketCheckout();
}

function renderMarketCheckout() {
  const item = marketSelection;
  $('market-checkout').hidden = !item;
  $('market-prompt').hidden = !!item || marketCategory==='local';
  if (!item) return;
  const selling=marketCategory==='resale';
  const upgrading=marketCategory==='upgrades';
  const offer=selling?marketResaleOffers().get(item.id):upgrading?marketUpgradeOffers().get(item.id):marketOffer(item);
  if(!offer) return;
  marketQuantity = Math.min(marketQuantity,Math.max(1,offer.maximum));
  const quantity = offer.maximum ? marketQuantity : 0;
  const total = roundStreetMoney(offer.price*quantity);
  const stepper = $('market-quantity');
  stepper.hidden = !offer.stacks;
  $('market-count').textContent = quantity;
  stepper.querySelector('[data-quantity="-1"]').disabled = quantity<=1;
  stepper.querySelector('[data-quantity="1"]').disabled = quantity>=offer.maximum;
  stepper.querySelector('[data-quantity="max"]').disabled = quantity>=offer.maximum;
  $('market-selected').textContent = item.t;
  $('market-buy').disabled = quantity===0;
  $('market-buy').textContent = quantity ? (selling?'出售':upgrading?'升级':'购买')+(offer.stacks ? ' ×'+quantity : '')+' · ¥'+total : '无法交易';
  if(upgrading){
    $('market-summary').textContent=quantity?'升至 Lv. '+(offer.level+1)+' · '+offer.note:'现金不足。';
    return;
  }
  if(selling){
    $('market-summary').textContent='卖后现金 ¥'+roundStreetMoney(S.money+total)+(offer.equipped?' · 这件装备将卸下':'')+
      (offer.equipped && ['top','legs'].includes(CLOTHING[item.id].slot)?' · 可穿基础打底继续探索':'');
    return;
  }
  const capacity = bagCapacity(item.id);
  const extra = Math.ceil(Math.max(0,quantity-capacity.freeInStack)/STACK_MAX);
  $('market-summary').textContent = !quantity ?
    (offer.owned?'已经拥有这件道具。': offer.space<=0?'背包没有可用空间。':'现金不足。') :
    '买后剩 ¥'+roundStreetMoney(S.money-total)+(offer.permanent || item.escalate?' · 不占背包格':' · 背包 '+(capacity.occupied+extra)+'/'+bagSlotLimit()+' 格');
}

function showMarketReceipt(message,cost) {
  $('market-receipt').textContent = message;
  const charge = $('market-charge');
  charge.replaceChildren();
  if (cost) {
    const amount = document.createElement('span');
    amount.textContent = '−¥'+cost;
    charge.append(amount);
  }
}

function buyMarketSelection() {
  const item = marketSelection;
  if (!item) return;
  const offer = marketOffer(item);
  const quantity = marketQuantity;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > offer.maximum) return;
  const total = offer.price*quantity;
  S.money = roundStreetMoney(S.money-total);
  let receipt = item.t+' ×'+quantity+' 已入包';
  if (item.escalate) {
    S.maxHPBuys++;
    addMaxHP(10);
    receipt = '蛋白粉已使用 · 生命上限 +10';
  } else if (item.outfit) {
    addStreetClothing(item.id);
    receipt = item.t+'已放入衣柜';
  } else if (item.passive !== undefined) {
    S.passiveItems.push(item.id);
    receipt = item.t+'已生效';
  } else {
    for (let i=0;i<quantity;i++) S.items.push(item);
  }
  marketSelection = null;
  marketQuantity = 1;
  hud();
  renderMarket(item.id);
  showMarketReceipt(receipt+' · 已付 ¥'+total,total);
  $('shop-grid').querySelector('[data-item="'+item.id+'"]')?.focus({preventScroll:true});
}

function sellMarketSelection(){
  const offer=marketResaleOffers().get(marketSelection?.id);
  const quantity=marketQuantity;
  if(!offer || !Number.isInteger(quantity) || quantity<1 || quantity>offer.maximum) return;
  if(offer.kind==='bag'){
    let remaining=quantity;
    S.items=S.items.filter(item=>{
      if(item.id!==offer.id || !remaining) return true;
      remaining--;
      return false;
    });
  }else if(offer.kind==='gear'){
    const slot=CLOTHING[offer.id].slot;
    if(S.equipment[slot]===offer.id) delete S.equipment[slot];
    S.clothes=S.clothes.filter(item=>item.id!==offer.id);
  }else{
    S.passiveItems=S.passiveItems.filter(id=>id!==offer.id);
  }
  const total=roundStreetMoney(offer.price*quantity);
  delete S.gearUpgrades[offer.id];
  gainMoney(total);
  marketSelection=null;
  marketQuantity=1;
  hud();
  renderMarket();
  showMarketReceipt('已出售 '+offer.t+' ×'+quantity+' · 收入 ¥'+total);
  ($('shop-grid').querySelector('[data-item="'+offer.id+'"]') || $('market-tabs').querySelector('[data-category="resale"]'))?.focus();
}

function upgradeMarketSelection(){
  const offer=marketUpgradeOffers().get(marketSelection?.id);
  if(!offer?.maximum) return;
  S.money=roundStreetMoney(S.money-offer.price);
  S.gearUpgrades[offer.id]=offer.level+1;
  if(offer.kind==='gloves') S.clothes.find(item=>item.id===offer.id).durability+=3;
  marketSelection=null;
  hud();
  renderMarket();
  showMarketReceipt(offer.t+'升至 Lv. '+(offer.level+1)+' · '+offer.note,offer.price);
  $('shop-grid').querySelector('[data-item="'+offer.id+'"]')?.focus();
}

$('market-tabs').addEventListener('click',function(event){
  const button = event.target.closest('[data-category]');
  if (!button) return;
  marketCategory = button.dataset.category;
  marketSelection = null;
  marketQuantity = 1;
  showMarketReceipt('');
  renderMarket();
  $('market-catalog').scrollTop = 0;
  $('market-tabs').querySelector('[aria-pressed="true"]').focus();
});

$('shop-grid').addEventListener('click',function(event){
  const button = event.target.closest('[data-item]');
  if (!button) return;
  const id=button.dataset.item;
  marketSelection=marketCategory==='resale'?marketResaleOffers().get(id):
    marketCategory==='upgrades'?marketUpgradeOffers().get(id):SHOP.find(item=>item.id===id);
  marketQuantity = 1;
  $('shop-grid').querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  showMarketReceipt('');
  renderMarketCheckout();
});

$('market-quantity').addEventListener('click',function(event){
  const button = event.target.closest('[data-quantity]');
  if (!button || !marketSelection || marketCategory==='upgrades') return;
  const offer=marketCategory==='resale'?marketResaleOffers().get(marketSelection.id):marketOffer(marketSelection);
  marketQuantity = button.dataset.quantity==='max' ? offer.maximum :
    marketQuantity+Number(button.dataset.quantity);
  renderMarketCheckout();
});
$('market-buy').addEventListener('click',function(){
  if(marketCategory==='resale') sellMarketSelection();
  else if(marketCategory==='upgrades') upgradeMarketSelection();
  else buyMarketSelection();
});

function openInventory() {
  const stacks = bagStacks();
  const limit=bagSlotLimit();
  $('bagCount').textContent = stacks.length+'/'+limit+' 格';
  let grid = '';
  for (let i=0;i<Math.max(limit,stacks.length);i++) {
    const stack = stacks[i];
    if (!stack) {
      grid += '<div class="inventory-slot inventory-empty" aria-label="空格"></div>';
      continue;
    }
    const name = esc(stack.item.t);
    if(!stack.item.use){
      grid += '<div class="inventory-slot">'+itemIcon(stack.item.id)+'<span>'+name+'</span><b>×'+stack.quantity+'</b></div>';
      continue;
    }
    const maxed=stack.item.canUse && !stack.item.canUse(S);
    grid += '<button type="button" class="inventory-slot" onclick="useItem('+stack.index+')" '+(maxed?'disabled title="效果已达上限" ':'')+'aria-label="使用 '+name+'，剩余 '+stack.quantity+' 件">'+
      itemIcon(stack.item.id)+'<span>'+name+'</span><b>×'+stack.quantity+'</b></button>';
  }
  $('inv-list').innerHTML = '<div class="inventory-grid">'+grid+'</div><p class="gear-help">同种道具每格最多 '+STACK_MAX+' 件。点一下使用一件。</p>';
  if(S.streetParcel) $('inv-list').insertAdjacentHTML('beforeend','<p class="gear-help">代为保管的行李占用 2 格 · 第 '+S.streetParcel.dueDay+' 天起可在探索中赴约。</p>');
  if(stacks.length>limit) $('inv-list').insertAdjacentHTML('beforeend','<p class="gear-help">背包已超出容量。腾出格子或恢复容量后可放入新的一叠道具。</p>');
  openGear('inv-overlay');
}

function closeInv(){closeGear('inv-overlay')}

function openProfile() {
  const level=survivalLevel();
  const progress=level===10?3:S.survivalXp%3;
  const status='<section class="profile-status" aria-label="当前状态">'+
    '<dl><div><dt>流浪等级</dt><dd>Lv. '+level+'</dd></div>'+
    '<div><dt>生命值</dt><dd>'+S.hp+'/'+S.hpMax+'</dd></div>'+
    '<div><dt>剩余行动点</dt><dd>'+S.ap+'/'+streetActionLimit()+'</dd></div></dl>'+
    '<progress value="'+progress+'" max="3" aria-label="流浪等级升级进度"></progress><p>'+
    (level===10?'已满级':'再完成 '+(3-progress)+' 次探索升级')+'</p></section>';
  const slots=EQUIPMENT_SLOTS.map(function([slot,label,icon]){
    const item=equippedStreetClothing(slot);
    const def=item && CLOTHING[item.id];
    return '<li class="profile-slot'+(item?'':' profile-slot-empty')+(item?.durability===0?' profile-slot-worn':'')+'">'+
      '<span class="profile-slot-label">'+label+'</span><i class="fa-solid fa-'+(def?.icon || icon)+'" aria-hidden="true"></i>'+
      (item?'<strong title="'+def.note+'">'+def.name+'</strong><span class="profile-durability">耐久 '+item.durability+'/'+streetClothingMax(item.id)+'</span>'+
        '<progress value="'+item.durability+'" max="'+streetClothingMax(item.id)+'" aria-label="'+def.name+'耐久"></progress>'
        :'<span class="profile-durability">'+(slot==='top'||slot==='legs'?'基础打底':'未装备')+'</span>')+'</li>';
  }).join('');
  const alternatives=S.clothes.filter(item=>S.equipment[CLOTHING[item.id].slot]!==item.id).map(function(item){
    const def=CLOTHING[item.id];
    return '<li><button type="button" class="btn-outline profile-equip" onclick="equipStreetClothing(\''+item.id+'\')">'+
      '<span>换上 '+def.name+'</span><small>耐久 '+item.durability+'/'+streetClothingMax(item.id)+'</small></button></li>';
  }).join('');
  const passive = S.passiveItems.map(function(id){
    const item = SHOP.find(function(product){return product.id===id});
    const name = item?.t;
    return name ? '<li>'+itemIcon(id)+' '+esc(name)+'</li>' : '';
  }).join('');
  const active = [S.selfDefenseReady && '防身棍待机',S.coffeeBuff && '咖啡加持'].filter(Boolean);
  if(S.cold) active.push('感冒 · 每日行动点上限 −1');
  if(S.dysentery) active.push('痢疾 · 每次进食少恢复 1 点饱食度');
  if(S.infection) active.push('伤口感染 · 每天早上生命 −5');
  if(hasWornStreetEquipment()) active.push('装备破损 · 幸运 −5');
  const top=equippedStreetClothing('top');
  if(top?.id==='volunteer' && top.durability>0){
    active.push('Z 类遭遇判定 · 幸运 +10');
  }
  const currentStats={intelligence:streetIntelligence(),physique:streetAttribute('physique'),dexterity:streetAttribute('dexterity'),luck:streetLuck()};
  const metrics='<dl class="profile-metrics">'+STREET_ATTRIBUTES.map(([id,label,icon])=>
    '<div><dt><i class="fa-solid fa-'+icon+'" aria-hidden="true"></i> '+label+'</dt><dd>'+currentStats[id]+'</dd></div>').join('')+'</dl>';
  $('profile-list').innerHTML='<div class="profile-layout"><section aria-labelledby="equipment-heading">'+
    '<h3 id="equipment-heading">装备</h3><ul class="profile-slots">'+slots+'</ul>'+
    (S.clothes.length?'<button type="button" class="btn-game btn-ghost profile-resale" onclick="closeProfile();openMarket(\'resale\')">去市场出售装备</button>':'')+
    (alternatives?'<h4 class="profile-subheading">可更换装备</h4><ul class="profile-alternatives">'+alternatives+'</ul>':'')+
    '</section><div class="profile-overview"><section aria-labelledby="attributes-heading"><h3 id="attributes-heading">核心属性</h3>'+
    metrics+'</section>'+status+'<section class="profile-effects" aria-labelledby="effects-heading"><h3 id="effects-heading">状态效果</h3>'+
    '<div class="profile-talent">'+streetTalentMarkup(S.talent)+'</div>'+
    (active.length?'<ul class="profile-passives">'+active.map(effect=>'<li>'+effect+'</li>').join('')+'</ul>':'<p>当前无状态效果</p>')+
    (passive?'<h4 class="profile-subheading">永久道具</h4><ul class="profile-passives">'+passive+'</ul>':'')+
    '</section></div></div>';
  openGear('profile-overlay');
}

function equipStreetClothing(id){
  if(!S.clothes.some(item=>item.id===id)) return;
  S.equipment[CLOTHING[id].slot]=id;
  openProfile();
  $('equipment-heading').setAttribute('tabindex','-1');
  $('equipment-heading').focus();
}

function closeProfile(){closeGear('profile-overlay')}

const STARTING_ATTRIBUTE = 0;
const FREE_ATTRIBUTE_POINTS = 20;
const STREET_ATTRIBUTES = [
  ['intelligence','智力','brain'], ['physique','体魄','dumbbell'],
  ['dexterity','灵巧','hand'], ['luck','幸运','clover']
];

const STREET_TALENTS = [
  {rank:'N', chance:60, pool:[
    {name:'命好', description:'幸运 +2', stats:{luck:2}},
    {name:'强壮', description:'体魄 +2', stats:{physique:2}},
    {name:'灵活', description:'灵巧 +2', stats:{dexterity:2}},
    {name:'聪明', description:'智力 +2', stats:{intelligence:2}},
    {name:'一件大衣', description:'开局穿上大衣。大衣耐久大于 0 时，背包上限 +2 格。', gear:['coat']},
    {name:'枕头', description:'每日行动点上限 +1。', extraActions:1}
  ]},
  {rank:'R', chance:27, pool:[
    {name:'傻大个', description:'体魄 +8，灵巧 −2，智力 −2。', stats:{physique:8,dexterity:-2,intelligence:-2}},
    {name:'书呆子', description:'智力 +8，体魄 −2，灵巧 −2。', stats:{intelligence:8,physique:-2,dexterity:-2}},
    {name:'瘦猴子', description:'灵巧 +8，体魄 −2，智力 −2。', stats:{dexterity:8,physique:-2,intelligence:-2}},
    {name:'工装套装', description:'开局换上工装上衣、长裤和鞋，每件耐久上限 20。', gear:['starterWorkTop','starterWorkPants','starterWorkShoes']}
  ]},
  {rank:'SR', chance:10, pool:[
    {name:'传家玉佩', description:'开局佩戴传家玉佩。玉佩耐久大于 0 时，幸运 +5。', gear:['heirloomJade']},
    {name:'夜班老手', description:'每日行动点上限 +2。', extraActions:2},
    {name:'好底子', description:'体魄 +4，生命上限 +25。', stats:{physique:4}, extraHealth:25},
    {name:'熟门熟路', description:'开局流浪等级 1，智力 +2。', stats:{intelligence:2}, startingXp:3}
  ]},
  {rank:'SSR', chance:3, pool:[
    {name:'百折不挠', description:'生命上限 +35，每日行动点上限 +2。', extraHealth:35, extraActions:2},
    {name:'厂里的多面手', description:'智力、体魄、灵巧各 +5，开局流浪等级 1。', stats:{intelligence:5,physique:5,dexterity:5}, startingXp:3},
    {name:'逢凶化吉', description:'幸运 +8，开局佩戴传家玉佩。玉佩耐久大于 0 时，幸运额外 +5。', stats:{luck:8}, gear:['heirloomJade']}
  ]}
];

let streetSetup = null;

function drawStreetTalent(){
  let roll=Math.random()*100;
  for(const group of STREET_TALENTS){
    if(roll<group.chance){
      return {rank:group.rank,...group.pool[Math.floor(Math.random()*group.pool.length)]};
    }
    roll-=group.chance;
  }
}

function startingStreetStats(build){
  return Object.fromEntries(STREET_ATTRIBUTES.map(([id])=>{
    const bonus=build.talent.stats?.[id] || 0;
    return [id,STARTING_ATTRIBUTE+build.points[id]+bonus];
  }));
}

function openStreetSetup(restart=false){
  if(!restart && readStreetSave() && !window.confirm('开始新一局会覆盖当前存档。要继续吗？')) return;
  streetSetup={
    points:Object.fromEntries(STREET_ATTRIBUTES.map(([id])=>[id,0])),
    remaining:FREE_ATTRIBUTE_POINTS,
    talent:null,
    restart
  };
  $('intro-overlay').classList.add('hidden');
  if(restart){
    closeStreetFeedback();
    $('game-container').classList.add('hidden');
  }
  $('street-build-attributes').innerHTML=STREET_ATTRIBUTES.map(([id,label,icon])=>
    '<div class="build-attribute" data-attribute="'+id+'"><h4><i class="fa-solid fa-'+icon+'" aria-hidden="true"></i> '+label+'</h4>'+
    '<div class="build-stepper"><button type="button" class="btn-outline" data-step="-1" aria-label="减少'+label+'">−</button>'+
    '<output aria-label="'+label+'"></output><button type="button" class="btn-outline" data-step="1" aria-label="增加'+label+'">+</button></div>'+
    '<small></small></div>').join('');
  $('street-talent-pool').open=false;
  renderStreetSetup();
  $('street-build-overlay').classList.remove('hidden');
  $('street-build-title').focus();
}

function renderStreetSetup(){
  const {points,remaining,talent}=streetSetup;
  $('street-build-points').textContent=remaining+' / '+FREE_ATTRIBUTE_POINTS;
  for(const row of $('street-build-attributes').children){
    const id=row.dataset.attribute;
    const bonus=talent?.stats?.[id] || 0;
    row.querySelector('output').textContent=STARTING_ATTRIBUTE+points[id]+bonus;
    row.querySelector('small').textContent='已加 '+points[id]+(bonus?' · 天赋 '+(bonus>0?'+':'')+bonus:'');
    row.querySelector('[data-step="-1"]').disabled=points[id]===0;
    row.querySelector('[data-step="1"]').disabled=remaining===0;
  }
  $('street-talent-draw').disabled=!!talent;
  $('street-talent-draw').textContent=talent?'已抽取':'抽取天赋';
  $('street-build-confirm').disabled=remaining!==0 || !talent;
}

$('street-talent-pool-list').innerHTML=STREET_TALENTS.map(({rank,chance,pool})=>
  '<section><h4>'+rank+' · '+chance+'%</h4><ul>'+pool.map(({name,description})=>
    '<li><strong>'+name+'</strong><span>'+description+'</span></li>').join('')+'</ul></section>').join('');

$('street-build-attributes').addEventListener('click',function(event){
  const button=event.target.closest('[data-step]');
  if(!streetSetup || !button || button.disabled) return;
  const id=button.closest('[data-attribute]').dataset.attribute;
  const step=Number(button.dataset.step);
  streetSetup.points[id]+=step;
  streetSetup.remaining-=step;
  renderStreetSetup();
});

$('street-talent-draw').addEventListener('click',function(){
  if(!streetSetup || streetSetup.talent) return;
  const talent=streetSetup.talent=drawStreetTalent();
  $('street-talent-result').innerHTML=streetTalentMarkup(talent);
  renderStreetSetup();
  $('street-talent-result').focus();
});

function streetTalentMarkup(talent){
  return '<span class="talent-rank" data-rank="'+talent.rank+'">'+talent.rank+'</span> <strong>'+talent.name+'</strong><p>'+talent.description+'</p>';
}

$('street-build-confirm').addEventListener('click',function(){
  if(!streetSetup?.talent || streetSetup.remaining!==0) return;
  const build=streetSetup;
  streetSetup=null;
  $('street-build-overlay').classList.add('hidden');
  $('street-talent-result').textContent='每局可抽取一次。';
  if(build.restart) startGame(build);
  else startPrologue(build);
});

const STREET_JOBS={
  suburb:{id:'WD101',area:'suburb',name:'货站卸货',ap:2,hunger:8,pay:18,requirements:{physique:10},
    text:'货车刚倒进郊区货站。司机站在车尾，看见你经过，问能不能帮忙卸一批货。'},
  factory:{id:'WD201',area:'factory',name:'分拣电子零件',ap:2,hunger:5,pay:24,requirements:{dexterity:14,intelligence:12},glovesHiring:10,
    text:'旧厂区的仓门敞着，桌上堆满了没分拣的电子零件。\n你认得盘子里的东西。以前上班时，你每天都要经手好几箱。'},
  fringe:{id:'WD301',area:'fringe',name:'早餐摊顶班',ap:2,hunger:-5,pay:15,requirements:{dexterity:12},
    text:'早餐摊前排着队，老板一手还在揭蒸笼。\n“能帮我顶一会儿吗？工钱十五，忙完留你吃顿饭。”'},
  park:{id:'WD401',area:'park',name:'帮园丁清理花圃',ap:2,hunger:5,pay:22,requirements:{physique:12,dexterity:14},thornBonus:6,
    text:'园丁把扫出来的枯枝堆在花圃边，手边还剩一片没清理。\n他问你愿不愿意帮忙。靠里有一排带刺的灌木，戴手套才好下手。'},
  center:{id:'WD501',area:'center',name:'商场闭店理货',ap:3,hunger:8,pay:42,requirements:{intelligence:18,dexterity:18},
    text:'商场后门贴着一张临时用工单。经理正在对货架编号，想找个人帮他清点货物、补齐缺货的位置。'}
};

const STREET_STORY_JOBS=[
  {id:'WC102',area:'fringe',name:'工地搬砖',ap:2,hunger:8,pay:24},
  {id:'WC201',area:'factory',name:'设备清点',ap:2,hunger:4,pay:25}
];

function streetJobHiringChance(job){
  const completed=S.jobs[job.id]?.completed || 0;
  const aptitude=Object.entries(job.requirements).reduce((score,[id,target])=>{
    const value=id==='intelligence'?streetIntelligence():streetAttribute(id);
    return score*Math.max(0,Math.min(1.25,value/target));
  },1);
  const experience=Math.min(1.25,(completed+2)/3);
  const luck=Math.max(0.75,Math.min(1.4,1+(streetLuck()-10)*0.025));
  const gloves=equippedStreetClothing('hands');
  return Math.round(Math.max(5,Math.min(95,aptitude*experience*luck*85+(gloves?.durability>0?(job.glovesHiring || 0):0))));
}

function streetJobReason(job,regular){
  if(S.area!==job.area) return '需要前往'+CITY[job.area].name;
  if(regular && S.jobs[job.id]?.lastWorked===S.day) return '今天已完成一班';
  if(S.ap<job.ap) return '需要 '+job.ap+' 行动点';
  return '';
}

function streetJobPay(job,extra=0){
  return roundStreetMoney((job.pay+extra)*(S.coffeeBuff?1.5:1));
}

function streetJobTerms(job,extra=0){
  const hunger=job.hunger<0 && S.dysentery?job.hunger+1:job.hunger;
  return '赚 ¥'+streetJobPay(job,extra)+' · 行动点 −'+job.ap+' · 饥饿 '+(hunger<0?'−':'+')+Math.abs(hunger);
}

function streetJobEvent(job,regular=false){
  return {
    id:job.id,name:job.name,decline:regular?'今天先不上工':'不接这份活',
    text:regular?'你按约定回来上工。':job.text,
    choices(state){
      const chance=regular?100:streetJobHiringChance(job);
      const reason=streetJobReason(job,regular);
      const gloves=equippedStreetClothing('hands');
      const makeChoice=(label,extra,blocked)=>({
        label:label+' · '+streetJobTerms(job,extra)+(regular?'':' · '+chance+'% 录用'),
        reason:reason || blocked,
        run(){
          if(state.done || streetJobReason(job,regular) || blocked) return;
          state.done=true;
          if(!regular && Math.random()*100>=chance){
            eventOutcome('对方看了看，说今天想找个更熟练的人。这趟没接到活。');
            return;
          }
          completeStreetJob(job,extra,gloves);
        }
      });
      const choices=[makeChoice(regular?'开始上工':'试工',0,'')];
      if(job.thornBonus) choices.push(makeChoice('连带刺灌木一起清',job.thornBonus,gloves?.durability>0?'':'需要穿戴完好的手套'));
      return choices;
    }
  };
}

function completeStreetJob(job,extra,gloves){
  const record=S.jobs[job.id] ||= {completed:0,regular:false};
  const pay=streetJobPay(job,extra);
  const terms=streetJobTerms(job,extra);
  S.ap-=job.ap;
  if(job.hunger<0) streetEat(-job.hunger);
  else streetAdjust(job.hunger);
  gainMoney(pay);
  if(extra) gloves.durability--;
  const coffee=S.coffeeBuff?'，已计入咖啡加成':'';
  S.coffeeBuff=0;
  record.completed++;
  record.lastWorked=S.day;
  eventOutcome('这班做完了。'+terms+(extra?' · 手套耐久 −1':'')+coffee+'。');
  if(record.regular || record.completed<3) return;
  const chance=Math.min(100,60+(record.completed-3)*20);
  if(chance===100 || Math.random()*100<chance){
    record.regular=true;
    eventOutcome('“下回想接活，直接来找我。”这份工作已加入下方「生计」，明天起可以再来上工。');
  }else{
    eventOutcome('这份活已完成 '+record.completed+' 次，下次做完时收到长期邀约的概率为 '+Math.min(100,chance+20)+'%。');
  }
}

function openStreetJobs(){
  if(!S.alive || !streetFeedback.classList.contains('hidden')) return;
  const unlocked=[...Object.values(STREET_JOBS),...STREET_STORY_JOBS].filter(job=>S.jobs[job.id]?.regular);
  if(!unlocked.length) return;
  $('street-jobs-list').innerHTML=unlocked.map(job=>{
    const reason=streetJobReason(job,true);
    return '<section class="street-job-card"><h3>'+job.name+'</h3><p>'+CITY[job.area].name+' · '+streetJobTerms(job)+'</p>'+
      '<button type="button" class="btn-game btn-ghost" data-regular-job="'+job.id+'" '+(reason?'disabled':'')+'>'+ (reason || '前往上工')+'</button></section>';
  }).join('');
  openGear('street-jobs-overlay');
}

$('street-jobs-list').addEventListener('click',function(event){
  const button=event.target.closest('[data-regular-job]');
  if(!button || button.disabled || !S.alive || !streetFeedback.classList.contains('hidden')) return;
  const job=[...Object.values(STREET_JOBS),...STREET_STORY_JOBS].find(item=>item.id===button.dataset.regularJob);
  if(!job || !S.jobs[job.id]?.regular || streetJobReason(job,true)) return;
  closeGear('street-jobs-overlay');
  startStreetEvent(streetJobEvent(job,true),false);
});

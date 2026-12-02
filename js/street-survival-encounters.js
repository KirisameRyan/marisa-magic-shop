const STREET_MEDICINES=new Set(['bandage','gauze','medkit','drug','bed']);

function streetConditionRisk(chance){return Math.max(0,chance-(S.conditionProtection||0))}

function streetConditionTriggers(chance){
  const risk=streetConditionRisk(chance);
  return risk>=100 || (risk>0 && Math.random()*100<risk);
}

function treatStreetDysentery(itemId){
  if(!S.dysentery || !STREET_MEDICINES.has(itemId)) return '';
  const chance=districtChance(45,streetAttribute('physique')*2+streetLuck()*2);
  if(Math.random()*100>=chance) return '用过药，肚子还是不舒服。';
  S.dysentery=false;
  return '痢疾已好转，进食恢复正常。';
}

function streetInfectionCareChance(){
  return districtChance(55,(streetAttribute('physique')-10)*3+(streetLuck()-10)*2);
}

function treatStreetInfection(itemId){
  if(!S.infection || !STREET_MEDICINES.has(itemId)) return '';
  if(Math.random()*100<streetInfectionCareChance()){
    S.infection=null;
    return '伤口好转，感染已解除。';
  }
  return '药品已经用掉，伤口仍有感染。';
}

function treatStreetCold(itemId){
  if(!S.cold || !STREET_MEDICINES.has(itemId)) return '';
  const chance=districtChance(45,streetAttribute('physique')*2+streetLuck()*2);
  if(Math.random()*100>=chance) return '药品已经用掉，感冒仍未好转。';
  S.cold=false;
  return '感冒已好转，行动点上限恢复。';
}

function advanceStreetInfection(){
  if(!S.infection) return '';
  streetAdjust(0,-5);
  if(++S.infection.mornings<3) return '早上醒来，伤口发疼。伤口感染使生命 −5。';
  S.infection=null;
  return '感染已持续三天，你被送到医院处理伤口。生命 −5，感染已解除。';
}

function streetEncounterDamage(base){
  const accessory=equippedStreetClothing('accessory');
  const chance=accessory?.durability>0?CLOTHING[accessory.id].damageGuard:0;
  if(chance && Math.random()*100<chance) return 0;
  streetAdjust(0,-base);
  return base;
}

function streetConflictDamage(base){
  const damage=base-(S.selfDefenseReady?6:0);
  S.selfDefenseReady=false;
  return streetEncounterDamage(damage);
}

function streetWoundOutcome(text,damage){
  if(!damage) return '你避开了伤害。';
  if(!S.infection && streetConditionTriggers(100)){
    S.infection={mornings:0};
    return text+'生命 −'+damage+'，伤口感染。';
  }
  return text+'生命 −'+damage+'。';
}

const STREET_ENCOUNTERS=[
  {id:'Z04',name:'街头纠纷',text:'两伙醉汉在街头扭打。\n你想绕开，有人却一把把你拉了进去。',
    choices(state){
      const luck=streetLuck('Z')-10;
      const physique=streetAttribute('physique')-10;
      const dexterity=streetAttribute('dexterity')-10;
      const fight=districtChance(35,physique*3+dexterity*2+luck*2);
      const escape=districtChance(60,dexterity*3+luck*2);
      function failed(){
        const damage=streetConflictDamage(20);
        eventOutcome(streetWoundOutcome('你受了伤。',damage));
      }
      return [
        {label:'揍！ · '+fight+'% 成功',run(){
          state.done=true;
          if(Math.random()*100>=fight){failed();return;}
          const damage=streetConflictDamage(10);
          gainMoney(20);
          eventOutcome('人群散开后，你捡到一张 20 元纸钞。生命 −'+damage+'。');
        }},
        {label:'走为上策 · '+escape+'% 成功',run(){
          state.done=true;
          if(Math.random()*100>=escape){failed();return;}
          streetAdjust(10);
          eventOutcome('你跑出去两条街才停下，肚子又空了。饥饿 +10。');
        }}
      ];
    }},
  {id:'Z05',name:'走了冤枉路',text:'前面的路临时围了起来。\n你沿着围挡走了一圈，又转回原处。旁边有条昏暗的通道，口子里似乎贴着指示牌。',
    choices(state){
      const chance=districtChance(55,(streetIntelligence()-10)*3);
      const choices=[
        {label:'看看路牌，试着找近路 · '+chance+'% 成功',run(){
          state.done=true;
          if(Math.random()*100<chance){
            streetAdjust(3);eventOutcome('你看出哪条路能绕过围挡。饥饿 +3。');
          }else if(S.ap>0){
            S.ap--;eventOutcome('你又走进了一条死路。额外消耗 1 行动点。');
          }else{
            streetAdjust(8);eventOutcome('你又走进了一条死路，拖着脚折返回来。饥饿 +8。');
          }
        }},
        {label:'沿原路折返 · 饥饿 +6',run(){
          state.done=true;streetAdjust(6);eventOutcome('你沿原路走回大街。饥饿 +6。');
        }}
      ];
      if(ownedStreetGear('flashlight')){
        const hunger=Math.max(1,3-streetGearLevel('flashlight'));
        choices.unshift({label:'用手电筒照路 · 饥饿 +'+hunger,run(){
          state.done=true;streetAdjust(hunger);
          eventOutcome('你照清了指示牌，从通道抄了近路。饥饿 +'+hunger+'。');
        }});
      }
      return choices;
    }}
];

function loseEncounterMoney(amount){
  const loss=Math.min(S.money,roundStreetMoney(amount));
  S.money=roundStreetMoney(S.money-loss);
  return loss?'现金 −'+loss+' 元。':'你身上已经没有现金。';
}

const DISTRICT_ENCOUNTERS={
  dog:{id:'ZD101',name:'偶遇大狼狗',text:'一只大狼狗突然从路边窜出来。\n它冲着你叫，紧追不放。',
    settle(){
      const chance=districtChance(55,(streetAttribute('dexterity')-10)*3+(streetLuck('Z')-10)*2);
      if(Math.random()*100<chance) return '你甩开了它，身上没伤着。';
      return streetWoundOutcome('大狼狗伤到了你。',streetEncounterDamage(10));
    }},
  robber:{id:'ZD102',name:'半路遇到劫匪',text:'走到僻静处，一个陌生人堵住了你的去路，开口要 20 元。',
    choices(state){
      const chance=Math.min(20,districtChance(5,streetIntelligence()-10+streetAttribute('dexterity')-10+streetLuck('Z')-10));
      function handOver(){
        state.done=true;
        eventOutcome('对方拿了钱就走了。'+loseEncounterMoney(20));
      }
      return [
        {label:'交钱 · 最多 20 元',run:handOver},
        {label:'尝试逃跑 · '+chance+'% 成功',run(){
          if(Math.random()*100>=chance){handOver();return;}
          state.done=true;
          eventOutcome('你甩开了对方，保住了现金。');
        }}
      ];
    }},
  pickpocket:{id:'ZD201',name:'扒手',text:'人群挤过来时，一个扒手盯上了你随身带的东西。',
    settle(){
      const chance=districtChance(55,(streetIntelligence()-10)*3+(streetLuck('Z')-10)*2);
      if(Math.random()*100<chance){
        gainMoney(5);
        return '你察觉有人伸手，扭头跟他扭打起来。对方挣脱跑掉，落下一张 5 元纸钞。';
      }
      return '等你伸手摸口袋时，那个人已经混进人群。'+loseEncounterMoney(5);
    }},
  streetSolicitation:{id:'ZD202',name:'站街女',text:'有个女人在路边向你搭话，说要带你去个地方。\n你留意到，巷口还有人在等着。',
    settle(){
      const chance=districtChance(50,(streetIntelligence()-10)*3+(streetLuck('Z')-10)*2);
      if(Math.random()*100<chance) return '你察觉不对，走开了。';
      const damage=streetEncounterDamage(10);
      return '你被人堵在里面。'+(damage?'生命 −'+damage+'。':'你避开了伤害。')+loseEncounterMoney(50);
    }},
  gang:{id:'ZD301',name:'帮派小混混',text:'一伙小混混把你围住，要你把身上的钱全交出来。',
    choices(state){
      const dexterity=streetAttribute('dexterity')-10;
      const luck=streetLuck('Z')-10;
      const fight=districtChance(30,(streetAttribute('physique')-10)*3+dexterity*2+luck*2);
      const escape=districtChance(40,(streetIntelligence()-10)*2+dexterity*3+luck*2);
      function failed(){
        eventOutcome('你没能脱身，被抢走身上一半的现金。'+loseEncounterMoney(S.money/2));
      }
      return [
        {label:'打 · '+fight+'% 成功',run(){
          state.done=true;
          if(Math.random()*100>=fight){failed();return;}
          gainMoney(20);
          eventOutcome('那伙人散开，你捡到他们掉下的 20 元。');
        }},
        {label:'跑 · '+escape+'% 成功',run(){
          state.done=true;
          if(Math.random()*100>=escape){failed();return;}
          streetAdjust(10);
          eventOutcome('你一口气跑到大路上，甩开了他们。饥饿 +10。');
        }}
      ];
    }}
};

const DISTRICT_Z_EVENTS={
  suburb:[DISTRICT_ENCOUNTERS.dog,DISTRICT_ENCOUNTERS.robber],
  fringe:[DISTRICT_ENCOUNTERS.dog,DISTRICT_ENCOUNTERS.pickpocket,DISTRICT_ENCOUNTERS.streetSolicitation,DISTRICT_ENCOUNTERS.gang],
  factory:[DISTRICT_ENCOUNTERS.streetSolicitation,DISTRICT_ENCOUNTERS.gang],
  center:[DISTRICT_ENCOUNTERS.gang]
};

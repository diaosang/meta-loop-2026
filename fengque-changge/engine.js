'use strict';
class LiangGame {
 constructor(state){this.s=state||this.create();if(state&&state.mapVersion!==2){for(const r of state.regions){r.x+=15;r.y+=11;}this.setupForeignCities();}for(const story of this.s.stories)if(story.def==='grain'&&story.title==='一船粮，两本账'||story.def==='twins'&&story.title==='同枝不同命')story.title=STORY_DEFS.find(d=>d.id===story.def).title;
  if(this.s.flags.examRecruited===undefined)this.s.flags.examRecruited=!!(this.s.exam?.chosen.length||this.s.people.some(p=>p.office==='新科进士')||this.s.logs.some(l=>/^录取.+为新科进士/.test(l.text)));
  if(this.s.selection){this.s.selection.rejected=this.s.selection.rejected||[];this.s.selection.maxChoices=Number.isInteger(this.s.selection.maxChoices)?this.s.selection.maxChoices:Math.max(0,this.capacity()-(this.s.people||[]).filter(p=>p.consort&&!p.dead).length);}
  this.s.invasions=this.s.invasions||[];
  this.s.flags.foreignLinks=this.s.flags.foreignLinks||{};
  this.s.flags.eventThreads=this.s.flags.eventThreads||[];
  for(const c of this.s.countries){c.chronicle=c.chronicle||[];c.treasury=c.treasury??1600;c.stock=c.stock??2200;}
  // 旧存档里曾把家中长辈写成“柳氏”一类的称呼；迁移时补上名字，人物列表始终显示具体姓名。
  const given={顾:'云岚',崔:'明珠',柳:'清和',宋:'静姝',沈:'清妍',姜:'含章',叶:'静仪',许:'明珠',裴:'清妍',陆:'明珠'};
  for(const p of this.s.people){if(typeof p.name!=='string')continue;const m=p.name.match(/^([顾崔柳宋沈姜叶许裴陆])氏(?:老夫人)?$/);if(m)p.name=m[1]+(given[m[1]]||'清和');}
 }
 rand(){let x=this.s.seed|0;x^=x<<13;x^=x>>>17;x^=x<<5;this.s.seed=x>>>0;return this.s.seed/4294967296;}
 int(a,b){return a+Math.floor(this.rand()*(b-a+1));}
 pick(a){return a[Math.floor(this.rand()*a.length)];}
 npc(id){return this.s.people.find(p=>p.id===id);}
 region(id){return this.s.regions.find(r=>r.id===id);}
 alive(){return this.s.people.filter(p=>!p.dead&&p.id!==this.s.player.id);}
 adults(){return this.alive().filter(p=>p.age>=18);}
 date(){return `昭宁${Math.floor(this.s.turn/12)+1}年 · ${this.s.turn%12+1}月`;}
 log(text,type='world',who=null){this.s.logs.unshift({id:++this.s.uid,turn:this.s.turn,date:this.date(),type,text,who});this.s.logs=this.s.logs.slice(0,250);}
 create(){
  this.s={version:1,seed:(Date.now()^0x71fab37)>>>0,uid:100,turn:0,phase:'court',courtAP:5,privateAP:6,money:1680,grain:3600,wood:240,iron:90,horses:40,stability:38,tax:12,soldiers:2400,training:32,weapons:1300,morale:43,intel:32,people:[],clans:JSON.parse(JSON.stringify(CLAN_SEEDS)),offices:{},regions:[],countries:[],stories:[],pending:[],resolved:[],logs:[],cases:[],builds:[],treasures:[{id:1,name:'旧藏松烟墨',hobby:'笔墨',value:65},{id:2,name:'一卷失传琴谱',hobby:'琴艺',value:90}],children:[],pregnancy:null,player:{id:'empress',name:'昭宁',age:19,literature:25,military:18,art:22},flags:{tutorialDone:false},appointments:[],exam:null,selection:null,war:null,history:[],relations:{},trained:false,built:false,acted:{},lost:false};
  for(const c of this.s.clans){c.power={姜:76,叶:72,许:36,沈:62,裴:44,陆:57}[c.id];c.attitude={姜:40,叶:38,许:68,沈:42,裴:55,陆:43}[c.id];}
  this.s.people=JSON.parse(JSON.stringify(CORE_PEOPLE)).map(p=>({...p,love:0,wealth:500,health:100,recent:[{turn:0,text:p.recent}],location:p.consort?'坤宁宫':'京城',parents:p.parents||[],secrets:[],aliveSince:0}));
  this.s.people.push({id:'empress',name:'昭宁',age:19,clan:'皇室',office:'女帝',love:0,friend:0,loyalty:100,parents:['late-emperor','late-mother'],recent:[],color:'#ae8c4a',health:100});
  this.s.people.push({id:'late-emperor',name:'先帝',age:58,dead:true,clan:'皇室',office:'先帝',parents:[],recent:[],spouse:'late-mother'}, {id:'late-mother',name:'先妃',age:27,dead:true,clan:'皇室',office:'先妃',parents:[],recent:[],spouse:'late-emperor'});
  this.s.people.push({id:'ye-wife',name:'姜蘅',age:36,clan:'姜',office:'叶氏夫人',personality:'精明强势',hobby:'商道',friend:0,love:0,loyalty:42,admin:92,literature:75,military:30,art:73,wealth:1800,health:100,spouse:'ye',parents:['姜-grand','姜-grandmother'],recent:[{turn:0,text:'重新划分了家中商铺的管事职责。'}],color:'#817b61',bio:'叶承筠之妻。账目与人事都握在手中，家中大事很少有绕过她办成的。两个儿子的婚事，她同样早有打算。'});
  this.s.people.push({id:'ye-sister',name:'叶令仪',age:10,clan:'叶',office:'叶家幼女',parents:['ye','ye-wife'],friend:0,love:0,loyalty:50,health:100,personality:'伶俐好奇',hobby:'花草',admin:10,literature:15,military:5,art:20,recent:[{turn:0,text:'把给两位兄长的家书装反了信封。'}],color:'#b8998e',bio:'叶家幼女，尚在家塾读书，最爱追着两位兄长问宫里有没有真的金鱼。'});
  for(const c of this.s.clans){
   const gp={id:c.id+'-grand',name:{姜:'姜慎行',叶:'叶崇礼',许:'许阁老',沈:'沈秉川',裴:'裴端',陆:'陆震北'}[c.id],age:69,clan:c.id,office:'族中长辈',dead:['许','陆','裴'].includes(c.id),parents:[],spouse:c.id+'-grandmother',friend:0,love:0,loyalty:50,personality:'老成持重',hobby:'经史',admin:80,literature:78,military:65,art:50,health:72,wealth:900,recent:[],color:c.color,bio:c.history[0]};
   const gm={...gp,id:c.id+'-grandmother',name:(c.id==='姜'?'姜':c.id==='叶'?'叶':c.id==='许'?'许':c.id==='沈'?'沈':c.id==='裴'?'裴':'陆')+this.pick(['含章','静仪','明珠','清妍']),age:66,spouse:gp.id,office:'族中长辈',dead:c.id==='许',parents:[]};
   this.s.people.push(gp,gm);
   const father={...gp,id:c.id+'-father',name:c.id+this.pick(['承礼','望舒','怀序','绍庭','文谦']),age:47,dead:c.id==='许',spouse:c.id+'-mother',parents:[gp.id,gm.id],office:'族中管事',recent:[]};
   const mother={...gm,id:c.id+'-mother',name:this.pick(['顾','崔','柳','宋'])+this.pick(['云岚','明珠','静姝','清和']),age:45,dead:false,clan:c.id,spouse:father.id,parents:[],office:'家中长辈',recent:[]};
   this.s.people.push(father,mother);
   const anchor=this.s.people.find(p=>p.clan===c.id&&p.id!=='ye-wife');
   if(anchor){anchor.parents=c.id==='姜'?[gp.id,gm.id]:[father.id,mother.id];if(c.id==='叶')anchor.parents=[gp.id,gm.id];}
   for(let i=0;i<2;i++){let p=this.generateNPC(c.id);p.age=Math.min(p.age,mother.age-18);p.parents=[father.id,mother.id];p.office=i?'地方士人':'候补官员';this.s.people.push(p);}
  }
  // 每朝至少有一百名可见、可交往的活人；他们各自有住处、家族和近况。
  while(this.s.people.filter(p=>!p.dead&&p.id!=='empress').length<100){
   const clan=this.pick(this.s.clans).id,p=this.generateNPC(clan);p.office=this.pick(['候补官员','地方士人','商户','军中候补','族学先生','闲居']);p.location=this.pick(['京城','江陵','河中','青州','南陵']);p.recent=[{turn:0,text:this.pick(['替家里跑了一趟账','在驿站等一封迟到的信','把旧衣送去补缀','和同窗约好下月再见'])}];this.s.people.push(p);
  }
  // Keep the imperial tutor widowed without inventing an additional living spouse.
  const jiang=this.npc('jiang');jiang.spouse='jiang-spouse';
  this.s.people.push({id:'jiang-spouse',name:'沈清妍',age:29,clan:'沈',office:'太傅亡妻',dead:true,parents:['沈-grand','沈-grandmother'],spouse:'jiang',recent:[]});
  this.s.offices={'首辅':'xu','太傅':'jiang','吏部尚书':'姜-father','户部尚书':'ye','礼部尚书':'裴-father','兵部尚书':'lu','刑部尚书':'许-mother','工部尚书':'shen','左都御史':'pei','东厂提督':'xie','西厂掌印':'xie','锦衣卫指挥使':'xie'};
  const coords=[[20,15,'京畿','帝都',1],[19,15,'河中','粮仓',0],[21,15,'青州','商埠',0],[20,14,'陇西','矿藏',0],[20,16,'南陵','牧野',0]];
  coords.forEach(([x,y,name,tag,capital],i)=>{this.s.regions.push({id:'r'+i,x,y,name,tag,capital:!!capital,owner:'liang',population:capital?62000:this.int(24000,38000),loyalty:this.int(35,58),prosperity:this.int(25,46),garrison:capital?800:400,governor:['xu','姜-father','shen','pei','lu'][i],buildings:{farm:tag==='矿藏'?0:1,market:[0,2].includes(i)?1:0,mine:tag==='矿藏'?1:0,pasture:tag==='牧野'?1:0,homes:capital?2:1,palace:0}});});
  this.s.countries=[{id:'yan',name:'北燕',x:5,y:-1,color:'#8795a0',relation:0,prosperity:62,power:76,trade:false,war:false,desc:'擅骑战，边境牧场广阔。',resource:'horses'},{id:'shu',name:'西蜀',x:0,y:4,color:'#9f967e',relation:0,prosperity:65,power:54,trade:false,war:false,desc:'山路险要，盛产木材。',resource:'wood'},{id:'yue',name:'南越',x:5,y:10,color:'#8a9b7d',relation:0,prosperity:72,power:47,trade:false,war:false,desc:'稻熟两季，商船穿行。',resource:'grain'},{id:'dong',name:'东琉',x:11,y:4,color:'#7b9b9e',relation:0,prosperity:81,power:59,trade:false,war:false,desc:'海上诸港，铁器交易兴盛。',resource:'iron'},{id:'xi',name:'朔漠',x:0,y:-1,color:'#aaa08b',relation:0,prosperity:38,power:67,trade:false,war:false,desc:'部落逐水草而居，马市兴旺。',resource:'horses'}];
  this.setupForeignCities();
  for(const p of this.s.people){for(const parent of p.parents||[])this.changeBond(p.id,parent,25,0,'亲属');if(p.spouse&&this.npc(p.spouse))this.changeBond(p.id,p.spouse,12,0,'夫妻');}
  for(const [a,b,d,label]of [['xu','jiang',28,'同议新政'],['jiang','ye',18,'拥立旧盟'],['xu','ye',-14,'政见不合'],['pei','xie',-30,'互相提防'],['lu','shen',-18,'军需旧争'],['shen','ye-zhen',24,'商路旧交'],['ye-jin','ye-zhen',26,'双生兄弟'],['ye-wife','ye-jin',-8,'母子有隙'],['ye-wife','ye-zhen',16,'母子'],['xu','pei',22,'清议同道'],['xie','ye-jin',14,'猫与琴的交情']])this.changeBond(a,b,d,0,label);
  this.startStory('grain');this.startStory('twins');this.startStory('cat');
  this.newCase('京仓粮银去向','ye-zhen',0);this.examOffer();this.selectionOffer();this.incidentOffer();
  this.log('先帝留下的不是盛世，是三个月没发的军饷、漏雨的宫殿，还有一群等你先开口的人。','system');
  this.log('许知衡把第一本折子推到案前：“陛下，钱不够。我们先决定，哪一笔不能省。”','court','xu');
  this.log('叶锦已按叶家安排入主坤宁宫。两座偏殿尚空，掖庭最多容纳十五人。','world','ye-jin');
  return this.s;
 }
 setupForeignCities(){
  for(const co of this.s.countries){const d=FOREIGN_REALMS[co.id];if(!d)continue;co.x=d.x+(d.cols-1)/2;co.y=d.y-1;co.initialCities=d.count;
   for(let i=0;i<d.count;i++){const id='foreign-'+co.id+'-'+i;if(this.region(id))continue;const x=d.x+i%d.cols,y=d.y+Math.floor(i/d.cols);if(this.s.regions.some(r=>r.x===x&&r.y===y))continue;
    this.s.regions.push({id,x,y,name:i===0?d.capital:d.names[i-1],tag:i===0?'王都':co.id==='xi'?'牧城':co.id==='dong'?'海港':i%5===0?'关隘':'城池',capital:false,royal:i===0,owner:co.id,population:18000+(i*1379%25000),loyalty:55+(i*7%30),prosperity:35+(i*11%45),garrison:i===0?1800:350+(i*83%650),governor:null,buildings:{farm:co.id==='xi'?1:2,market:i%3===0?2:1,mine:i%4===0?1:0,pasture:co.id==='xi'||co.id==='yan'?2:0,homes:2,palace:0}});
   }
  }
  this.s.mapVersion=2;
 }
 generateNPC(clan){
  clan=clan||this.pick(this.s.clans).id;
  const names=['清晏','砚秋','承璧','疏桐','闻笙','如晦','照尘','望津','观澜','问舟','言蹊','令琛','见山','鸣珂','时雨','砚生','长缨','知遥'];
  let name=clan+this.pick(names);if(this.s.people.some(p=>p.name===name))name+=this.pick(['之','卿','玉']);
  const age=this.int(18,32),parentPool=this.s.people.filter(p=>p.clan===clan&&p.age>=age+18&&p.spouse&&this.npc(p.spouse)?.age>=age+18&&!this.npc(p.spouse)?.parents?.includes(p.id));
  const parent=parentPool.length?this.pick(parentPool):null,parents=parent?[parent.id,...(this.npc(parent.spouse)?[parent.spouse]:[])]:[];
  const family=this.s.clans.find(c=>c.id===clan),upbringing=this.pick(['幼时家境拮据，靠替书铺抄书补贴束脩','少年随长辈跑过商路，见过不少账房之外的人情','曾在地方书院读书，与同窗至今仍有书信往来','小时寄住外家，成年后才回到族中','在族学里并不出挑，后来靠一件实务赢得举荐']);
  return {id:'n'+(++this.s.uid),name,clan,age,office:'待选人才',personality:this.pick(['温和细腻','骄矜自尊','明朗直率','沉稳果决','精明务实','清正倔强']),hobby:this.pick(['笔墨','经史','骑射','琴艺','商道','弈棋','花草']),friend:0,love:0,loyalty:this.int(36,72),admin:this.int(35,85),literature:this.int(35,90),military:this.int(25,85),art:this.int(35,90),wealth:this.int(100,600),health:100,parents,color:family?.color||'#7b8577',recent:[],location:this.pick(['京城','江陵','河中','青州']),bio:`出身${family?.name||clan+'氏'}${parent?'，为'+parent.name+'一支后辈':'旁支'}。${upbringing}。${family?'家族素来重视'+family.interest+'，这层来历也影响着其在朝中的处境。':'凭自己的本事谋得今日的机会。'}`,secrets:[]};
 }
 bond(a,b){return this.s.relations[[a,b].sort().join('|')]||{friend:0,love:0,label:'相识'};}
 related(a,b){const ancestors=id=>{const set=new Set(),walk=(who,depth)=>{if(depth>4)return;for(const parent of this.npc(who)?.parents||[])if(!set.has(parent)){set.add(parent);walk(parent,depth+1);}};walk(id,0);return set;};const aa=ancestors(a),bb=ancestors(b);return aa.has(b)||bb.has(a)||[...aa].some(x=>bb.has(x));}
 changeBond(a,b,d,love=0,label){let k=[a,b].sort().join('|'),v=this.bond(a,b);this.s.relations[k]={friend:this.clamp(v.friend+d,-100,100),love:this.clamp(v.love+love,0,100),label:label||v.label};}
 record(p,text){if(!p)return;p.recent=[{turn:this.s.turn,text},...(p.recent||[])].slice(0,8);}
 clamp(n,a=0,b=100){return Math.min(b,Math.max(a,n));}
 changeNPC(p,field,delta){if(p){p[field]=this.clamp((p[field]||0)+delta,field==='friend'?-100:0,100);return `${p.name}${{friend:'好感',love:'爱情',loyalty:'忠诚'}[field]||field} ${delta>=0?'+':''}${delta}`;}return '';}
 spend(cost,phase='court',points=1){
  if(this.s.lost)return {ok:false,message:'本局结束，请读档或重开。'};
  if(this.s.phase!==phase)return {ok:false,message:phase==='court'?'请上朝后处理。':'请下朝后处理。'};
  const ap=phase==='court'?'courtAP':'privateAP';
  if(this.s[ap]<points)return {ok:false,message:phase==='court'?'上朝行动用完，请下朝。':'下朝行动用完，请就寝。'};
  for(const [k,v] of Object.entries(cost)){if(this.s[k]<v)return {ok:false,message:`${{money:'国库',grain:'粮食',wood:'木材',iron:'铁矿',horses:'战马'}[k]||k}不足，尚需 ${Math.ceil(v-this.s[k])}。`};}
  for(const [k,v] of Object.entries(cost))this.s[k]-=v;this.s[ap]-=points;return {ok:true};
 }
 finish(message,type='action',who=null){this.log(message,type,who);return {ok:true,message};}
 applyEffects(e,story){
  const effects=[];const actor=this.npc(story?.actors?.[e.actor||0]);
  const labels={money:'国库',grain:'粮食',wood:'木材',iron:'铁矿',horses:'战马',stability:'稳定',literature:'文',military:'武',art:'艺',intel:'情报能力',morale:'士气'};
  for(const [k,v] of Object.entries(e)){
   if(['actor','clan','clanDelta','bond'].includes(k))continue;
   if(['friend','loyalty','love'].includes(k)){effects.push(this.changeNPC(actor,k,v));continue;}
   if(k==='evidence'){let c=this.s.cases.find(c=>!c.closed);if(c){c.evidence=this.clamp(c.evidence+v,0,3);effects.push(`${c.title}证据 +${v}`);}continue;}
   if(['literature','military','art'].includes(k)){this.s.player[k]+=v;effects.push(`${labels[k]} +${v}`);continue;}
   if(k in this.s&&typeof this.s[k]==='number'){this.s[k]=Math.max(0,this.s[k]+v);if(['stability','intel','morale'].includes(k))this.s[k]=this.clamp(this.s[k]);effects.push(`${labels[k]||k} ${v>=0?'+':''}${v}`);}
  }
  if(e.clanDelta){const c=this.s.clans.find(c=>c.id===(e.clan||actor?.clan));if(c){c.attitude=this.clamp(c.attitude+e.clanDelta);effects.push(`${c.id}氏支持 ${e.clanDelta>=0?'+':''}${e.clanDelta}`);}}
  if(e.bond&&story?.actors?.length>1){this.changeBond(story.actors[0],story.actors[1],e.bond);effects.push(`${this.npc(story.actors[0])?.name}与${this.npc(story.actors[1])?.name}交情 ${e.bond>0?'+':''}${e.bond}`);}
  return effects.filter(Boolean).join('；');
 }
 startStory(defId){
  const def=STORY_DEFS.find(d=>d.id===defId);if(!def)return;
  let actors=def.actors||[];
  if(!actors.length){let pool=this.adults().filter(p=>p.id!=='jiang'&&p.id!=='xie');
   if(['marriage','oldlove'].includes(def.id))pool=pool.filter(p=>!p.consort&&(!p.spouse||this.npc(p.spouse)?.dead));
   let pairs=[];for(const a of pool)for(const b of pool)if(a.id!==b.id&&(['marriage','oldlove'].includes(def.id)?!this.related(a.id,b.id):def.id==='inheritance'?(a.parents?.length&&b.parents?.some(id=>a.parents.includes(id))):true))pairs.push([a.id,b.id]);
   if(!pairs.length)return;actors=this.pick(pairs);
  }
  const story={id:'s'+(++this.s.uid),def:def.id,title:def.title,type:def.type,actors:[...actors],stage:0,due:this.s.turn,status:'active',history:[],stance:this.int(0,1)};
  if(def.id==='diplomatic'){story.country=this.pick(this.s.countries.filter(c=>!c.war))?.id;}
  this.s.stories.push(story);return story;
 }
 storyLength(story){return (story.stages||STORY_DEFS.find(d=>d.id===story.def)?.stages||[]).length;}
 storyText(story){const row=(story.stages||STORY_DEFS.find(d=>d.id===story.def)?.stages||[])[story.stage];if(!row)return null;return row.map((v,i)=>i<3&&typeof v==='string'?v.replaceAll('{A}',this.npc(story.actors[0])?.name||'故人').replaceAll('{B}',this.npc(story.actors[1])?.name||'旧识'):v);}
 readyStories(type){return this.s.stories.filter(s=>s.status==='active'&&s.due<=this.s.turn&&(!type||(type==='策'?['国政','朝局'].includes(s.type):!['国政','朝局'].includes(s.type)))).sort((a,b)=>Number(['paycrisis','paymutiny'].includes(b.def))-Number(['paycrisis','paymutiny'].includes(a.def)));}
 readyIncidents(){return this.s.pending.filter(i=>i&&i.kind==='incident'&&!i.resolved).sort((a,b)=>a.created-b.created);}
 cityDevelopment(r){return Math.round(this.clamp(r.prosperity*.45+r.loyalty*.2+Object.values(r.buildings).reduce((a,b)=>a+b,0)*2.5+Math.min(15,r.garrison/40)));}
 weightedPick(items,weight){if(!items.length)return null;let draw=this.rand()*items.reduce((sum,x)=>sum+weight(x),0);for(const x of items){draw-=weight(x);if(draw<0)return x;}return items[items.length-1];}
 incidentOffer(options={}){
  if(!options.def&&this.s.pending.some(i=>i.kind==='incident'&&i.created===this.s.turn&&!i.followup))return null;
  const regions=this.s.regions.filter(r=>r.owner==='liang'),region=this.region(options.region)||this.weightedPick(regions,r=>1+(100-this.cityDevelopment(r))/15),countries=this.s.countries.filter(c=>!c.war),country=this.s.countries.find(c=>c.id===options.country)||(countries.length?this.pick(countries):null);
  const active=new Set(this.readyIncidents().map(i=>i.def)),recent=new Set(this.s.pending.filter(i=>i.kind==='incident'&&i.created>this.s.turn-6).map(i=>i.def));
  const available=COURT_INCIDENT_DEFS.filter(d=>!d.followupOnly&&!active.has(d.id));let pool=available.filter(d=>!recent.has(d.id));if(!pool.length)pool=available;
  if(!options.def&&region){const danger=this.rand()<.15+(100-this.cityDevelopment(region))*.0065;const preferred=pool.filter(d=>!!d.hazard===danger);if(preferred.length)pool=preferred;}
  const def=options.def?COURT_INCIDENT_DEFS.find(d=>d.id===options.def):this.pick(pool);if(!def)return null;
  const officials=this.adults().filter(p=>p.office&&p.office!=='候补官员'&&!p.consort),official=officials.length?this.pick(officials):this.npc('xu');
  const event={id:'i'+(++this.s.uid),kind:'incident',def:def.id,category:def.category,title:def.title,text:def.text.replaceAll('{R}',region?.name||'一处州府').replaceAll('{C}',country?.name||'邻国').replaceAll('{A}',official?.name||'一名主官'),choices:JSON.parse(JSON.stringify(def.choices)),created:this.s.turn,expires:this.s.turn+2,resolved:false,targetRegion:region?.id||null,targetCountry:country?.id||null,targetNpc:official?.id||null,followup:!!options.def,parent:options.parent||null,development:region?this.cityDevelopment(region):null};
  this.s.pending.push(event);this.log(`${event.followup?'旧事来报':'本月大事'}：“${event.title}”。${region?region.name+'呈报，':''}两个月内需批复。`,'warning',event.targetNpc||null);return event;
 }
 incidentResolve(id,choice){
  const event=this.s.pending.find(i=>i&&i.id===id&&i.kind==='incident'&&!i.resolved),option=event?.choices?.[choice];if(!event||!option||this.s.phase!=='court')return {ok:false,message:'这份急报已经处理，或须在上朝时处置。'};
  const e=option.effects||{},cost=Object.fromEntries(Object.entries(e).filter(([k,v])=>['money','grain','wood','iron','horses'].includes(k)&&v<0).map(([k,v])=>[k,-v])),check=this.spend(cost);if(!check.ok)return check;
  const region=this.region(event.targetRegion),country=this.s.countries.find(c=>c.id===event.targetCountry),person=this.npc(event.targetNpc),labels={money:'银',grain:'粮',wood:'木',iron:'铁',horses:'马',stability:'稳定',morale:'士气',intel:'情报'};
  const details=[];for(const [k,v] of Object.entries(e)){
   if(['money','grain','wood','iron','horses'].includes(k)){if(v>0)this.s[k]+=v;continue;}
   if(k==='populationRate'&&region){region.population=Math.max(2000,Math.floor(region.population*(1+v/100)));details.push(`${region.name}人口 ${v>=0?'+':''}${v}%`);continue;}
   if(k==='population'&&region){region.population=Math.max(2000,region.population+v);details.push(`${region.name}人口 ${v>=0?'+':''}${v}`);continue;}
   if(k==='loyalty'&&region){region.loyalty=this.clamp(region.loyalty+v);details.push(`${region.name}民心 ${v>=0?'+':''}${v}`);continue;}
   if(k==='prosperity'&&region){region.prosperity=this.clamp(region.prosperity+v);details.push(`${region.name}繁荣 ${v>=0?'+':''}${v}`);continue;}
   if(k==='relation'&&country){country.relation=this.clamp(country.relation+v,-100,100);details.push(`${country.name}关系 ${v>=0?'+':''}${v}`);continue;}
   if(k==='friend'&&person){this.changeNPC(person,'friend',v);details.push(`${person.name}好感 ${v>=0?'+':''}${v}`);continue;}
   if(k==='loyalty'&&person){this.changeNPC(person,'loyalty',v);details.push(`${person.name}忠诚 ${v>=0?'+':''}${v}`);continue;}
   if(k==='clanDelta'&&person){const clan=this.s.clans.find(c=>c.id===person.clan);if(clan){clan.attitude=this.clamp(clan.attitude+v);details.push(`${clan.id}氏支持 ${v>=0?'+':''}${v}`);}continue;}
   if(k==='evidence'){let ca=this.s.cases.find(c=>!c.closed);if(ca){ca.evidence=this.clamp(ca.evidence+v,0,3);details.push(`${ca.title}证据 +${v}`);}continue;}
   if(k in this.s&&typeof this.s[k]==='number'){this.s[k]=['stability','morale','intel'].includes(k)?this.clamp(this.s[k]+v):Math.max(0,this.s[k]+v);details.push(`${labels[k]||k} ${v>=0?'+':''}${v}`);}
  }
  event.resolved=true;event.choice=choice;event.resolvedTurn=this.s.turn;
  if(option.follow){this.s.flags.eventThreads=this.s.flags.eventThreads||[];this.s.flags.eventThreads.push({def:option.follow,due:this.s.turn+2,region:event.targetRegion,country:event.targetCountry,parent:event.id});}
  const spent=Object.entries(cost).map(([k,v])=>`${labels[k]||k} -${v}`).join('、');return this.finish(`处理急报“${event.title}”：${option.label}。${spent?spent+'；':''}${details.join('；')||'局势暂时稳住'}。${option.follow?'已派人跟进，日后会有回报。':''}`,'warning',event.targetNpc||null);
 }
 incidentContinuations(){const threads=this.s.flags.eventThreads||[];this.s.flags.eventThreads=threads.filter(t=>t.due>this.s.turn);for(const t of threads.filter(t=>t.due<=this.s.turn))this.incidentOffer(t);}
  incidentExpire(){for(const event of this.s.pending.filter(i=>i&&i.kind==='incident'&&!i.resolved&&i.expires<=this.s.turn)){event.resolved=true;event.expired=true;const r=this.region(event.targetRegion),hard=r&&this.cityDevelopment(r)<35;if(r){r.loyalty=this.clamp(r.loyalty-(hard?3:1));r.prosperity=this.clamp(r.prosperity-(hard?2:1));}this.s.stability=Math.max(1,this.s.stability-1);this.log(`急报“${event.title}”逾期未处理，${r?r.name+'民心 -'+(hard?3:1)+'、繁荣 -'+(hard?2:1)+'，稳定 -1':''}。`,'warning',event.targetNpc||null);}}
 decide(id,choice){
  const story=this.s.stories.find(s=>s.id===id);if(!story||story.status!=='active'||story.due>this.s.turn||![0,1].includes(choice))return {ok:false,message:'这件事已处理，或尚未到下一阶段。'};
  const row=this.storyText(story),e=row[3+choice];const check=this.spend(Object.fromEntries(Object.entries(e).filter(([k,v])=>['money','grain','wood','iron','horses'].includes(k)&&v<0).map(([k,v])=>[k,-v])));if(!check.ok)return check;
  // Costs were paid by spend; apply only positive or non-resource effects.
  const applied=Object.fromEntries(Object.entries(e).filter(([k,v])=>!(['money','grain','wood','iron','horses'].includes(k)&&v<0)));
  let result=this.applyEffects(applied,story);const costs=Object.entries(e).filter(([k,v])=>['money','grain','wood','iron','horses'].includes(k)&&v<0).map(([k,v])=>`${{money:'国库',grain:'粮食',wood:'木材',iron:'铁矿',horses:'战马'}[k]} ${v}`);
  result=[...costs,result].filter(Boolean).join('；');
  const supporters=this.storyStances(story);supporters.forEach(({p,side})=>{const d=side===choice?3:-3;this.changeNPC(p,'friend',d);this.changeNPC(p,'loyalty',d>0?1:-1);});
  if(story.country){const co=this.s.countries.find(c=>c.id===story.country);if(co){const d=choice===0?10:-8;co.relation=this.clamp(co.relation+d,-100,100);result+=`；${co.name}关系 ${d>=0?'+':''}${d}`;}}
  story.history.push({turn:this.s.turn,choice:row[1+choice],result});story.lastChoice=choice;story.stage++;story.due=this.s.turn+(story.def==='oldlove'?3:2);if(story.stage>=this.storyLength(story)){story.status='complete';this.s.history.unshift({turn:this.s.turn,title:story.title,text:'故事告一段落，相关关系和经营结果已保留。'});}
  this.s.resolved.push(id+':'+(story.stage-1));
  const other=this.s.stories.find(s=>s.id!==id&&s.status==='active'&&s.actors.some(a=>story.actors.includes(a)));
  if(other&&story.stage===2){other.due=Math.max(this.s.turn+1,other.due-1);this.log(`“${story.title}”的消息传到了“${other.title}”的当事人那里，下次会面提前了。`,'story');}
  return this.finish(`【${story.title}】你决定：${row[1+choice]}。${result}。${supporters.map(({p,side})=>p.name+(side===choice?'赞同，好感 +3、忠诚 +1':'不赞同，好感 -3、忠诚 -1')).join('；')}。`,'action',story.actors[0]);
 }
 storyStances(story){return [this.npc(story.actors[0])||this.npc('xu'),this.npc(story.actors[1])||this.npc('ye')].map((p,i)=>({p,side:(story.stance+i+(p.friend>60?0:1))%2}));}
 output(r){
  if(r.owner!=='liang')return {grain:0,money:0,wood:0,iron:0,horses:0};
  const b=r.buildings,worker=Math.min(1,r.population/22000),loyal=.45+r.loyalty/180,admin=this.npc(r.governor)?.admin||40;
  const gov=this.npc(r.governor),clan=this.s.clans.find(c=>c.id===gov?.clan),cooperation=.8+(gov?.loyalty||40)/500+(clan?.attitude||50)/1000;
  const eff=worker*loyal*(.75+admin/200)*cooperation,trade=this.s.countries.filter(c=>c.trade&&!c.war).length;
  return {grain:Math.floor(b.farm*480*eff),money:Math.floor((r.population/500+b.market*130)*this.s.tax/12*eff*(1+trade*.06)),wood:Math.floor(b.mine*35*eff),iron:Math.floor(b.mine*18*eff),horses:Math.floor(b.pasture*8*eff)};
 }
 budget(){
  const totals={money:0,grain:0,wood:0,iron:0,horses:0};for(const r of this.s.regions){const o=this.output(r);for(const k in totals)totals[k]+=o[k];}
  const population=this.s.regions.filter(r=>r.owner==='liang').reduce((a,r)=>a+r.population,0);
  const army=Math.floor(this.s.soldiers*.13),civil=170+Object.keys(this.s.offices).length*8,palace=80+this.s.people.filter(p=>p.consort&&!p.dead).length*35,projects=this.s.builds.length*45;
  const upkeep=army+civil+palace+projects,food=Math.ceil(population/160+this.s.soldiers*.25),trade=this.s.countries.filter(c=>c.trade&&!c.war).reduce((a,c)=>a+Math.floor(c.prosperity*1.3),0);
  const finance=this.npc(this.s.offices['户部尚书']),collection=.75+(finance?.admin||0)/400;const income=Math.floor(totals.money*collection)+trade;
  return {income,upkeep,net:income-upkeep,grain:totals.grain,food,grainNet:totals.grain-food,wood:totals.wood,iron:totals.iron,horses:totals.horses,population,army,civil,palace,projects,trade};
 }
 tax(rate){if(![8,12,18].includes(rate))return {ok:false,message:'税率无效。'};const c=this.spend({});if(!c.ok)return c;const delta=rate-this.s.tax;this.s.tax=rate;let d=delta>0?-4:delta<0?4:0;for(const r of this.s.regions)if(r.owner==='liang')r.loyalty=this.clamp(r.loyalty+d);this.s.stability=this.clamp(this.s.stability+d);return this.finish(`税率定为 ${rate}%。${d<0?'加税能缓一时之急，各州民心 -4、稳定 -4，长期还会抑制人口。':d>0?'百姓松了口气，各州民心 +4、稳定 +4，国库收入相应减少。':'税率不变。'}`);}
 aid(id){const r=this.region(id);if(!r||r.owner!=='liang')return {ok:false,message:'请选择本国州府。'};const c=this.spend({money:180,grain:220});if(!c.ok)return c;r.loyalty=this.clamp(r.loyalty+10);r.population+=240;this.s.stability=this.clamp(this.s.stability+3);return this.finish(`向${r.name}拨银 180、粮 220。民心 +10，流民落户 +240，稳定 +3。`);}
 build(id,key){const r=this.region(id),d=BUILDINGS[key];if(!r||r.owner!=='liang'||!d)return {ok:false,message:'请选择本国州府和有效建筑。'};
  if(this.s.built)return {ok:false,message:'本月已开工，下月再建。'};if(key==='palace'&&!r.capital)return {ok:false,message:'后宫只能建在京城。'};
  if(this.s.builds.some(b=>b.region===id&&b.key===key))return {ok:false,message:'这项工程还没完工。'};
  const level=r.buildings[key];if(level>=5)return {ok:false,message:'建筑已到五级。'};
  const factor=1+level*.7,cost={money:Math.ceil(d.money*factor),wood:Math.ceil(d.wood*factor),iron:Math.ceil(d.iron*factor)};
  const c=this.spend(cost);if(!c.ok)return c;const duration=level+1;this.s.built=true;this.s.builds.push({id:++this.s.uid,region:id,key,level:level+1,total:duration,remaining:duration});
  return this.finish(`${r.name}开工修建${d.name} ${level+1}级。银 -${cost.money}、木 -${cost.wood}、铁 -${cost.iron}，工期 ${duration}个月；完工后才增加产出。`);
 }
 train(){if(this.s.trained)return {ok:false,message:'本月已练兵，下月再训。'};const c=this.spend({money:140,grain:180});if(!c.ok)return c;let bonus=this.int(4,10)+Math.floor((this.npc(this.s.offices['兵部尚书'])?.military||40)/25);let before=this.s.training;this.s.training=this.clamp(before+bonus);this.s.morale=this.clamp(this.s.morale+3);this.s.trained=true;return this.finish(`校场练兵，银 -140、粮 -180。训练 +${this.s.training-before}，士气 +3。含兵部尚书加成。`);}
 recruit(){const c=this.spend({money:240,grain:300});if(!c.ok)return c;const pool=this.s.regions.filter(r=>r.owner==='liang'&&r.population>5000);if(!pool.length){this.s.money+=240;this.s.grain+=300;this.s.courtAP++;return {ok:false,message:'地方已无足够人口可征募。'};}let r=this.pick(pool);r.population-=300;this.s.soldiers+=300;this.s.training=Math.floor(this.s.training*.91);return this.finish(`${r.name}征募 300人，银 -240、粮 -300，地方人口 -300。新兵降低训练，每月多耗钱粮。`);}
 forge(){const c=this.spend({money:120,iron:40,wood:30});if(!c.ok)return c;this.s.weapons+=300;return this.finish('锻造武器 300套，银 -120、铁 -40、木 -30。武器不足会削弱实际战力。');}
 combat(){return Math.floor(this.s.soldiers*(.35+this.s.training/100)*(.4+this.s.morale/120)*Math.min(1,this.s.weapons/Math.max(1,this.s.soldiers))*(1+Math.min(.25,this.s.horses/Math.max(1,this.s.soldiers))));}
 appoint(office,id){const p=this.npc(id);if(!p||p.dead||p.age<18||!OFFICE_DEFS.some(x=>x[0]===office))return {ok:false,message:'此人无法任职。'};if(p.consort)return {ok:false,message:'后宫成员不能任官。'};
  const old=this.npc(this.s.offices[office]);if(old?.id===id)return {ok:false,message:'此人已任该职。'};const c=this.spend({money:30});if(!c.ok)return c;
  const previous=Object.entries(this.s.offices).filter(([k,v])=>v===id);previous.forEach(([k])=>delete this.s.offices[k]);this.s.offices[office]=id;p.office=office;let result=this.changeNPC(p,'friend',5)+'、'+this.changeNPC(p,'loyalty',4);
  if(old){if(!Object.values(this.s.offices).includes(old.id))old.office='候补官员';result+='；'+this.changeNPC(old,'friend',-10)+'、'+this.changeNPC(old,'loyalty',-6);this.s.clans.filter(cl=>cl.id===old.clan).forEach(cl=>cl.attitude=this.clamp(cl.attitude-4));}
  for(const friend of this.adults().filter(q=>old&&q.id!==old.id&&this.bond(q.id,old.id).friend>25)){this.changeNPC(friend,'friend',-2);result+=`；${friend.name}好感 -2`;}
  this.record(p,`奉旨就任${office}。`);return this.finish(`任${p.name}为${office}，调任文书银 -30。${result}。${previous.length?'原职'+previous.map(x=>x[0]).join('、')+'已空缺，待补任。':''}`,'action',id);
 }
 governor(region,id){const r=this.region(region),p=this.npc(id);if(!r||!p||p.age<18||p.dead||p.consort||r.owner!=='liang')return {ok:false,message:'此项任命无效。'};if(r.governor===id)return {ok:false,message:'此人已在任。'};const c=this.spend({money:40});if(!c.ok)return c;const old=this.npc(r.governor);r.governor=id;this.changeNPC(p,'friend',4);this.changeNPC(p,'loyalty',3);if(old){this.changeNPC(old,'friend',-6);this.changeNPC(old,'loyalty',-3);}return this.finish(`任${p.name}掌${r.name}，银 -40，新任好感 +4、忠诚 +3${old?`；${old.name}好感 -6、忠诚 -3`:''}。州府产出随新任治理能力变化。`);}
 newCase(title,suspect,evidence=0){this.s.cases.push({id:'c'+(++this.s.uid),title,suspect,evidence,closed:false,source:this.pick(['东厂','西厂','都察院']),created:this.s.turn});}
 caseAction(id,kind){const ca=this.s.cases.find(c=>c.id===id);if(!ca||ca.closed)return {ok:false,message:'此案已结。'};if(!['investigate','protect','punish'].includes(kind))return {ok:false,message:'无效的案件处置。'};
  if(kind==='investigate'&&ca.investigation)return {ok:false,message:'调查中，下月由刑部尚书汇报。'};
  if(kind==='investigate'&&ca.evidence>=3)return {ok:false,message:'证据已齐，可处理。'};
  const p=this.npc(ca.suspect);const c=this.spend(kind==='investigate'?{money:100}:{});if(!c.ok)return c;
  if(kind==='investigate'){ca.investigation={due:this.s.turn+1,gain:this.s.intel>65?2:1};this.record(p,'因案卷疑点接受核查，尚未定罪。');return this.finish(`已派人调查“${ca.title}”，银 -100、上朝行动 -1。下回上朝由刑部尚书呈报结果，现有证据仍为 ${ca.evidence}/3。`);}
  delete ca.investigation;
  if(kind==='protect'){ca.closed=true;this.changeNPC(p,'friend',12);this.changeNPC(p,'loyalty',5);const censor=this.npc('pei');if(censor)this.changeNPC(censor,'friend',-8);this.s.stability=this.clamp(this.s.stability-5);this.s.clans.filter(cl=>cl.id===p.clan).forEach(cl=>cl.attitude=this.clamp(cl.attitude+6));return this.finish(`你压下“${ca.title}”。${p.name}好感 +12、忠诚 +5${censor?`；${censor.name}好感 -8`:''}；${p.clan}氏支持 +6，稳定 -5。`);}
  if(kind==='punish'){ca.closed=true;let fair=ca.evidence>=2,friendDelta=fair?-3:-7;this.s.money+=fair?360:100;this.s.stability=this.clamp(this.s.stability+(fair?4:-9));this.changeNPC(p,'friend',fair?-14:-24);this.changeNPC(p,'loyalty',fair?-5:-15);this.record(p,fair?'因证据确凿被罚俸追赃。':'在证据不足时被问罪，向亲友诉说冤情。');const clanMembers=this.adults().filter(q=>q.clan===p.clan&&q.id!==p.id);clanMembers.forEach(q=>this.changeNPC(q,'friend',friendDelta));const clanText=clanMembers.length?clanMembers.map(q=>`${q.name}好感 ${friendDelta>=0?'+':''}${friendDelta}`).join('、'):'无同族成员受影响';return this.finish(`“${ca.title}”判罚追赃，国库 +${fair?360:100}。${p.name}好感 ${fair?-14:-24}、忠诚 ${fair?-5:-15}；${clanText}；稳定 ${fair?'+4':'-9（证据不足）'}。`);}
  return {ok:false,message:'无效处置。'};
 }
 diplomacy(id,kind){const country=this.s.countries.find(c=>c.id===id);if(!country)return {ok:false,message:'请选择国家。'};
  if(kind==='war'){
   if(country.war||this.s.war)return {ok:false,message:'已有战事，先解决眼前的战争。'};
   const c=this.spend({money:600,grain:900});if(!c.ok)return c;country.war=true;country.trade=false;country.relation=-90;this.s.war={country:id,remaining:3,our:0,their:0};this.s.stability=this.clamp(this.s.stability-5);return this.finish(`向${country.name}宣战。银 -600、粮 -900，稳定 -5，关系降至 -90；此后三个月每月耗银 220、粮 350，并按双方实力结算战损。`);
  }
  if(kind==='trade'&&(country.trade||country.war||country.relation<15))return {ok:false,message:country.trade?'双方已有商约。':'贸易需关系≥15，且未交战。'};
  if(kind==='peace'&&!country.war)return {ok:false,message:'两国当前没有交战。'};
  if(kind==='alliance'&&(country.relation<50||country.alliance))return {ok:false,message:country.alliance?'双方已有盟约。':'结盟需关系≥50。'};
  const costs={gift:180,trade:260,alliance:400,peace:500},cost=costs[kind];if(!cost)return {ok:false,message:'无效外交行动。'};const c=this.spend({money:cost});if(!c.ok)return c;
  if(kind==='gift'){country.relation=this.clamp(country.relation+18,-100,100);return this.finish(`向${country.name}派使者交好，银 -180、关系 +18。当前关系 ${country.relation}。`);}
  if(kind==='trade'){country.trade=true;return this.finish(`与${country.name}签署商约，银 -260。下月开始增加关税并进口${{horses:'战马',wood:'木材',grain:'粮食',iron:'铁矿'}[country.resource]}。交战或关系恶化会中断商路。`);}
  if(kind==='alliance'){country.alliance=true;country.relation=this.clamp(country.relation+10,-100,100);return this.finish(`与${country.name}结盟，银 -400、关系 +10。盟友减少边境摩擦，并提供战场支援。`);}
  this.s.invasions=(this.s.invasions||[]).filter(w=>w.country!==id);if(this.s.war?.country===id)this.s.war=null;country.war=false;country.relation=-15;return this.finish(`与${country.name}议和，银 -500。两国停战，关系回到 -15。`);
 }
 exploreTile(x,y){if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=WORLD_MAP.cols||y<0||y>=WORLD_MAP.rows)return {ok:false,message:'这片疆域尚不能开发。'};if(this.s.regions.some(r=>r.x===x&&r.y===y))return {ok:false,message:'此地已经设府。'};
  if(!this.s.regions.some(r=>r.owner==='liang'&&Math.abs(r.x-x)+Math.abs(r.y-y)===1))return {ok:false,message:'只能开拓相邻荒地。'};
  const c=this.spend({money:500,grain:400,wood:80});if(!c.ok)return c;const r={id:'r'+(++this.s.uid),x,y,name:this.pick(['云','栖','怀','松','定','安'])+this.pick(['川','州','宁','原','陵']),tag:'新垦',owner:'liang',population:8000,loyalty:45,prosperity:20,garrison:100,governor:'shen',buildings:{farm:0,market:0,mine:0,pasture:0,homes:0,palace:0}};this.s.regions.push(r);return this.finish(`开拓${r.name}，银 -500、粮 -400、木 -80。八千流民入籍；尚无产出，须先建设农田和居民地。`);
 }
 examOffer(){const ids=[];for(let i=0;i<6;i++){let p=this.generateNPC();p.office='应试举子';this.s.people.push(p);ids.push(p.id);}this.s.exam={year:Math.floor(this.s.turn/12)+1,ids,chosen:[],closed:false};}
 examCost(){return this.s.flags.examRecruited?60:0;}
 examChoose(id){const ex=this.s.exam;if(!ex||ex.closed||!ex.ids.includes(id)||ex.chosen.includes(id)||ex.chosen.length>=3)return {ok:false,message:'本届最多录取三人。'};const cost=this.examCost(),c=this.spend({money:cost});if(!c.ok)return c;ex.chosen.push(id);this.s.flags.examRecruited=true;this.npc(id).office='新科进士';this.changeNPC(this.npc(id),'loyalty',15);this.s.stability=this.clamp(this.s.stability+1);if(ex.chosen.length===3)ex.closed=true;return this.finish(`录取${this.npc(id).name}为新科进士，${cost?'银 -60':'首次录取免银两'}、上朝行动 -1，此人忠诚 +15，稳定 +1。本届已取 ${ex.chosen.length}/3，可在吏部任用。`);}
 selectionOffer(){
  const waiting=this.s.people.filter(p=>p.location==='掖庭'&&!p.consort&&!p.dead).length;
  const room=Math.max(0,this.capacity()-this.s.people.filter(p=>p.consort&&!p.dead).length);
  const count=Math.min(7,Math.max(0,15-waiting)),ids=[];
  const ranks=['清流世家嫡支','勋贵旁支','商籍新贵','边军人家','寒门秀户','地方官宦'];
  const looks=['眉眼清秀，眼尾微微上挑','鼻梁挺直，轮廓利落','肤色白净，唇色很淡','肤色偏深，眉骨清晰','眼睛明亮，笑时露出一点虎牙','身形修长，站姿挺拔','眉目温和，脸颊有一颗小痣','发髻梳得整齐，鬓边留着碎发'];
  const talents=['善理家账，能看懂盐引与商契','熟悉琴棋书画，落笔很有自己的章法','懂骑射和马政，谈起边地时眼睛会亮','擅长照料花木，也记得住宫中人情','读过不少经史，答话稳妥，不爱抢风头','会做小食和香囊，手艺在族中很有名'];
  for(let i=0;i<count;i++){let p=this.generateNPC();p.age=this.int(18,25);p.office='选秀候选';p.art=this.int(55,95);p.location='掖庭';p.selectionNote={rank:this.pick(ranks),appearance:this.pick(looks),talent:this.pick(talents),virtue:this.pick(['谨慎','直爽','温和','要强','寡言','爱操心']),};p.bio=`${p.bio||''} 此次入选${p.selectionNote.rank}候选，${p.selectionNote.appearance}。${p.selectionNote.talent}。`;this.s.people.push(p);ids.push(p.id);}
  this.s.selection={year:Math.floor(this.s.turn/12)+1,ids,chosen:[],rejected:[],maxChoices:room,closed:room===0||count===0};
 }
 capacity(){return 5+this.s.regions.filter(r=>r.capital).reduce((a,r)=>a+r.buildings.palace*2,0);}
 selectionChoose(id){const sel=this.s.selection,p=this.npc(id);if(!sel||sel.closed||!sel.ids.includes(id)||sel.chosen.includes(id)||sel.rejected?.includes(id)||!p||p.age<18)return {ok:false,message:sel?.closed?'选秀已结束，未选者留在掖庭。':'此人不在本届名册。'};
  const occupied=this.s.people.filter(p=>p.consort&&!p.dead).length;if(occupied>=this.capacity()||sel.chosen.length>=sel.maxChoices)return {ok:false,message:'本届名额已满，未选者留在掖庭。'};
  const c=this.spend({money:100});if(!c.ok)return c;sel.chosen.push(id);p.consort=true;p.office='才人';
  const rooms=Array.from({length:Math.max(1,(this.capacity()-1)/2)},(_,i)=>'偏殿'+(i+1));const room=rooms.find(room=>this.s.people.filter(q=>q.room===room&&!q.dead).length<2)||rooms[rooms.length-1];p.room=room;p.location=room;p.recent=[{turn:this.s.turn,text:`在选秀中被册为才人，入住${room}。`},...(p.recent||[])].slice(0,8);this.changeNPC(p,'friend',5);if(sel.chosen.length>=sel.maxChoices)sel.closed=true;return this.finish(`${p.name}册为才人，入住${p.room}，银 -100、上朝行动 -1、好感 +5，爱情仍为 ${p.love}。${sel.closed?'本届可用宫位已满，选秀暂告一段落。':''}宫中入住 ${this.s.people.filter(p=>p.consort&&!p.dead).length}/${this.capacity()}。`);}
 selectionDismiss(id){const sel=this.s.selection,p=this.npc(id);if(!sel||!sel.ids.includes(id)||sel.chosen.includes(id)||sel.rejected?.includes(id)||!p||p.dead)return {ok:false,message:'此人不在候选名单。'};const c=this.spend({},'court');if(!c.ok)return c;sel.rejected=sel.rejected||[];sel.rejected.push(id);p.location='原籍';p.office='落选归家';p.recent=[{turn:this.s.turn,text:'选秀落选，已回原籍。'},...(p.recent||[])].slice(0,8);if(sel.rejected.length+sel.chosen.length>=sel.ids.length)sel.closed=true;return this.finish(`准${p.name}落选归家，保留其家世与人际往来；本次选秀不再考虑此人。`,'action',id);}
 selectionClose(){const sel=this.s.selection;if(!sel||sel.closed)return {ok:false,message:'本届选秀已结束。'};sel.closed=true;const left=sel.ids.filter(id=>!sel.chosen.includes(id)&&!sel.rejected?.includes(id)).length;return this.finish(`本届选秀结束。${left?`余下${left}人暂留掖庭，最多容纳十五人；以后可在后宫继续查看。`:'候选人已全部安置。'}`,'action');}
 dismissConsort(id){const p=this.npc(id);if(!p||!p.consort||p.office==='皇后')return {ok:false,message:'皇后的安排须随叶氏主线处理。'};const c=this.spend({money:160});if(!c.ok)return c;p.consort=false;p.office='出宫归家';p.room=null;this.changeNPC(p,'friend',-12);return this.finish(`准${p.name}出宫，安置银 -160，好感 -12，空出一处居所。`);}
 relationGroup(p){return p.love>=20?'暧昧':p.friend>=35?'好友':p.friend<=-40?'厌恶':p.friend<0?'疏远':'普通';}
 dialogueTier(p){
  if((p.chatCount||0)===0&&p.friend>-20)return '初遇';
  if(p.friend<=-80)return '恩断义绝';
  if(p.friend<=-60)return '关系极差';
  if(p.friend<=-40)return '关系特别差';
  if(p.friend<=-20)return '关系较差';
  if(p.friend<0)return '失望';
  if(p.love>=85)return '最爱';
  if(p.love>=55)return '暧昧';
  if(p.friend>=80)return '永远的朋友';
  if(p.friend>=55)return '朋友';
  if(p.friend>=30)return '关系上升';
  return '关系一般';
 }
 dialogueSubject(p){return {琴艺:'琴声和花','笔墨':'字和书','经史':'旧书和文章','骑射':'弓马和校场','商道':'铺子和账','弈棋':'棋局和输赢','花草':'花木和时节','小动物':'猫狗和小事'}[p.hobby]||'近日的琐事';}
 npcDialogue(p,tier){
  if(p.id==='ye-jin'){
   const lines={
    '初遇':['臣叫叶锦，家中排行……倒也没什么特别的。平日里喜欢看看书，偶尔练练字，日子过得还算清闲。','陛下今日这身衣裳真好看，颜色也衬人。臣方才便想说了，又怕显得太唐突。','臣在家时，母亲总嫌臣坐不住，明明书还没读完，便惦记着去院子里看花。如今想来，倒真有些孩子气了。','家中兄长性子比臣稳重得多，小时候总爱管着臣。如今倒好，臣进了宫，耳根子总算清静了些。','臣听说御花园的海棠开了，倒有些想去看看。家里也种了几株，每年春日开花时，母亲总要叫人仔细照料。','臣闲时喜欢临帖，不过字写得也算不上多好。兄长总说臣写字太秀气，少了些筋骨，臣倒觉得这样也挺好。','臣从前常听家里人说，京郊的桃花开得极好。可惜每年都赶不上花期，今年倒不知还有没有机会瞧见。','臣一时也不知该说些什么，陛下莫怪。臣平日里话倒不少，只是到了您面前，反倒有些不知所措了。','臣从前便听人说起过陛下，今日亲眼见了，倒觉得传言还是说得少了些。臣没有奉承的意思，是真心觉得陛下很好看。','臣有时也觉得自己性子太慢了些，旁人做一件事的工夫，臣还在想从哪里开始。母亲倒不着急，总说慢些也没什么不好。'],
    '关系一般':['臣今日在院子里待了好一会儿，才发现有株花不知什么时候开了。明明日日都经过，竟没留意到。','臣最近在学画竹子，可总觉得画出来差了些意思。兴许还是练得不够，改日得再试试。','家里的小妹从前总爱跟着臣，臣走到哪里，她便跟到哪里。如今倒好，怕是早就把臣忘了。','臣发现宫里的四季好像比家里过得还快些，才觉得天气暖和，转眼又要入夏了。'],
    '关系上升':['臣前些日子做了个梦，梦见自己还在家里，什么都不用操心。醒来才想起，已经进宫好些日子了。','臣倒觉得，陛下有时也挺有趣的。原先以为您总是那么严肃，熟悉之后才发现不是这样。','今日路过园子时，看见一只小鸟在树枝上跳来跳去，臣站着看了半天。旁人都说臣闲得很，臣倒觉得挺有意思。','臣如今倒是比刚进宫时自在多了，至少不会像最初那样，说句话都要在心里想上好几遍。'],
    '朋友':['今日有件小事，臣第一个想到要告诉您。说来也没什么要紧，只是觉得您会想听。','臣把新曲弹熟了，先给您听。若弹错了，您可别笑臣；若好听，也请您说一声。','臣今日心情不错，想在园子里多走一圈。您若也得空，陪我走一小段便好。'],
    '永远的朋友':['臣知道您有许多事要顾，可您若哪天只想安静坐着，也可以来找臣。臣不会追问。','臣把家里寄来的花种分了一半出来，给您留着。以后每年开花，便都算我们一起养的。','不论旁人怎么说，臣总愿意先听您把话讲完。我们认识这么久，这点信任总该有。'],
    '暧昧':['臣今日换了件新衣，原本没想让谁看见……您若觉得好看，臣便算没有白挑。','您今日见了谁、说了什么，臣本不该多问。可您若一直不说，臣又会忍不住猜。','臣弹琴时总会分心，想着您是不是就在门外。这样下去，琴谱要被臣弹坏了。'],
    '最爱':['臣不求您时时陪着我，只求您忙完以后，心里还记得有个人在等您回头。','您若要去很远的地方，提前告诉臣。臣会担心，但不会拦您；只求您平安回来。','臣这一生能遇见您，已经是最好的运气。旁的得失，忽然都没那么要紧了。'],
    '失望':['臣没生您的气，只是有些话不敢再当真了。等臣想明白，再来同您说。'],
    '关系较差':['臣知道自己不讨您喜欢，今日便不多留。该办的事，臣仍会办好。'],
    '关系特别差':['您若只是想听顺耳话，臣今日恐怕帮不上忙。臣先告退。'],
    '关系极差':['臣不想再解释。您既已认定如此，臣说什么都像是在求情。'],
    '恩断义绝':['从今以后，臣只按规矩办事。旧日那些话，您不必再提，臣也不会再信。']
   };return this.pick(lines[tier]||lines['关系一般']);
  }
  const style=p.personality||'';const subject=this.dialogueSubject(p),name=p.name;
  const warm=style.includes('温')||style.includes('明朗')||style.includes('慷慨'),strict=style.includes('严肃')||style.includes('清正')||style.includes('克制'),witty=style.includes('圆滑')||style.includes('笑里');
  const lines={
   '初遇':warm?[`臣是${name}，初入宫中，若有失礼之处，还请陛下提醒。`,`臣平日爱${subject}，说起来有些琐碎，陛下若不嫌烦，臣可以讲两句。`,`臣一路都在想该怎么行礼，真见到陛下，反倒只记得先问安了。`,`臣在宫里还认不全路，若走错了地方，陛下只管让人把臣领回来。`]:strict?[`臣${name}，见过陛下。臣不善寒暄，但该说的话一定说清。`,`初次见面，臣先把本分做好，不敢让陛下费心。`,`臣今日只带了这份实话进宫，若陛下愿听，臣便不绕弯子。`,`臣不知陛下喜欢听什么，先说一件最要紧的：臣会把差事办完。`]:[`臣${name}，见过陛下。臣一时有些紧张，若说得不妥，还请陛下见谅。`,`臣平日喜欢${subject}，除此之外，生活也没什么特别。`,`臣昨夜把要说的话想了三遍，结果现在只剩一句“陛下安好”。`,`宫里的规矩臣还在学，若见臣站得不对，陛下提醒一句便好。`],
   '关系一般':[`臣最近常想起${subject}，宫里和家中到底还是不一样。`,`今日有件小事，臣本想过后再说，想想也不是什么秘密，便告诉陛下了。`,`臣今天在门口听见两个宫人争一把伞，谁也不肯先让，最后一起淋了雨。`,`臣近来才知道，宫里最难找的不是路，是一顿不用应酬的饭。`,`臣刚把${subject}收好，转头又有人来借。臣嘴上说不，手还是递过去了。`],
   '关系上升':warm?[`臣近来见到${subject}，总想起要同陛下说一说。`,`臣如今在陛下面前放松多了，连些小心思也敢讲了。`,`臣今天遇到一点麻烦，第一反应竟是来问您。说完才想起，您未必有空。`,`臣发现自己说起家里的事时，不再先想该说到哪一句了。`]:strict?[`臣有件事想听陛下的看法，不是公事，只是想知道您会怎么想。`,`臣原先以为人与人相处只看规矩，后来发现信任也要慢慢攒。`,`臣把一件不太体面的事告诉您，您若笑臣，臣也认了，至少不用自己憋着。`,`臣今日来得早了些，不是有急事，只是不想错过和您说两句话。`]:[`臣今日来，不为公事。只是路过这里，忽然想同陛下坐一会儿。`,`臣发现自己越来越习惯把${subject}说给陛下听。`,`臣刚才在廊下想起一句话，走到您面前才发现，其实是想见您。`,`臣有时会猜您今日心情如何，猜中了便高兴，猜错了也想再试一次。`],
   '朋友':[`臣有话直说，陛下别嫌臣烦。真正的朋友，偶尔说句不中听的，总比一直客气好。`,`若陛下今日不想谈朝事，我们便聊${subject}，总有一件能让人轻松些。`,`臣替您留了个位置，靠窗，风不大，茶也不会凉得太快。您若来了，便算臣没有白等。`,`臣今日做错了一件小事，先来告诉您，免得从别人嘴里听见。`,`臣不怕您看见我没精神，反正朋友之间，不必每次都端着。`],
   '永远的朋友':[`陛下若有难处，尽管叫臣。臣未必能替您解决，但一定不会先走。`,`这些年看过太多聚散，能把话放心交给一个人，已经很难得。臣愿意一直站在您这边。`,`旁人问臣为何总替您说话，臣想了想，只说因为您值得有人把话说完。`,`您若哪天做了一个很难的决定，别急着听所有人夸您，先来听臣把后果讲清楚。`,`臣可以与您争，也可以与您和好，但不会拿今日的亲近去换明日的筹码。`],
   '暧昧':witty?[`臣本来只是来送句话，见到陛下以后，倒把原先要说的忘了。`,`陛下若再这样看臣，臣可要误会了。`,`臣今日特意绕远路，路过这里三次，您若问原因，臣只好说迷路。`,`陛下见别人时也是这样笑吗？若不是，臣便当自己听错了。`]:[`臣明知不该在意，却还是会留意陛下今日见了谁。`,`臣有时觉得，自己等的不是召见，只是想见陛下一面。`,`臣原本想装得自然些，可您一开口，臣连茶盏放哪儿都要想一想。`,`臣若说臣没有吃醋，您会信吗？不信也好，省得臣再解释。`],
   '最爱':[`臣不敢说能替陛下挡住所有风雨，但您回头时，臣一定还在。`,`臣最安心的时候，不是事情都办妥，而是知道陛下愿意把真话告诉臣。`,`您可以有很多人陪着，却不必在臣面前假装什么都不累。臣认得您的沉默。`,`若有一日臣先老了，您别嫌臣话多。臣只是想把还能陪您的日子都用上。`],
   '失望':[`臣原先以为，至少我们之间可以说真话。如今看来，是臣想多了。`,`臣会把该做的事做好。至于私下的话，往后少说便是。`,`臣不是来讨一句好听话的，只是想知道，您当时有没有认真听过臣说的。`,`臣今日仍会替您办事，只是不再把办完之后的那点高兴告诉您了。`],
   '关系较差':strict?[`臣领命。若无别的事，臣先退下。`,`臣知道陛下对臣有疑虑，臣会用结果说话。`,`臣不求您现在信我，但请把查证的机会留给事实。`]:[`臣今日不想争辩。您若有吩咐，直说便是。`,`臣也有自尊，不能每次都装作没听见那些话。`,`臣会避开您的眼色，把该办的事办好。这样对您对臣都省心。`],
   '关系特别差':[`臣来这里只为办事，不为讨好。请陛下把吩咐说完。`,`您不信臣，臣明白。只是别把没有做过的事也算在臣头上。`,`臣今日带来的不是解释，是凭据。您若还要问，臣愿意一件件答。`,`若您只想看臣低头，臣恐怕要让您失望了。`],
   '关系极差':[`臣不求您喜欢，只求您别再随意定我的罪。`,`既然彼此都不痛快，往后照章办事，少见为好。`,`臣来之前已经想过，今日无论听见什么都不辩。不是认错，是不想再把话浪费在这里。`,`您若要收回成命，请给臣一道明旨；若没有，臣仍会照办。`],
   '恩断义绝':[`从今以后，臣与陛下只有君臣公事。旧情旧话，一笔勾销。`,`臣不会再来求见，也不会再把真心交出去。陛下保重。`,`往日的恩，臣记着；今日的断，臣也记着。以后各自守好本分。`,`若您有诏，臣会来。若只是想叙旧，臣就不奉陪了。`]
  };return this.pick(lines[tier]||lines['关系一般']);
 }
  conversationScript(p){
   const s={
    xu:{topic:'祖父的旧稿',first:'臣前些日子整理书架，翻出祖父留下的一册旧稿。原想收起来，翻了两页，又舍不得放下。',open:'臣今日把那册旧稿带来了。里头有几处批注，笔迹已经淡了，倒还看得出他当年的脾气。',close:'有件旧东西，臣想给您看看。不是公文，是祖父留下的一册旧稿。',follow:'臣回去又翻了几页，发现有一处批注从前一直读错了。',choices:[['你祖父当年也是这样严谨吗？','比臣还要严些。臣小时候怕他查功课，如今倒常想起那时候。'],['这册书你一直留着？','家里清点旧物时，旁的都能放下，只有这一册，臣始终没舍得交出去。'],['读不明白的地方，可以一起看看。','好。臣先把不懂的地方标出来，免得又拿一堆纸来烦您。']]},
    jiang:{topic:'经筵讲义',first:'臣新修了一份经筵讲义，原想明日再呈，今日先问问您，近来读书可还顺手？',open:'经筵的讲义改了几处。臣本想照旧例讲，后来想起您从前最不喜欢只背章句，便换了个说法。',close:'臣今日不来讲规矩。只是经筵讲义里有一句话，读了许多年，近日才觉得另有一层意思。',follow:'臣后来照您说的，又把那段旧注看了一遍。',choices:[['你从前教我时，也这样讲过。','那时您年纪还小，听完便问臣：若道理都在书里，读书人为何还会做错事。臣记到今日。'],['这回换个讲法，我想听听。','好。臣明日少讲些章句，多讲讲这句话在朝堂上该如何用。'],['你也该歇一歇，别总操心我的功课。','臣知道。只是教了您这些年，一时改不过来。往后会少念叨几句。']]},
    xie:{topic:'值房的白猫',first:'谢无咎笑着把袖口往后一拢：“陛下，值房那只白猫又闯祸了。奴才先说明，这回真不是奴才惯的。”',open:'谢无咎倚着门，手里拿着一小包鱼干：“那只猫今日挑食，只肯吃新鲜的。奴才倒觉得，它比不少大人还会挑时候。”',close:'谢无咎难得没先行礼，抬手示意你看窗下：“它今日又来了。陛下要不要替奴才评评理？”',follow:'奴才照您的话换了个窝。它倒好，转头睡到案卷上了。',choices:[['你倒把它照顾得很周到。','那是自然。它不问来历，也不打听差事，跟它相处省心。'],['它究竟是谁养的？','陛下这话问得好。奴才查过三回，查到最后，喂它的人倒有四个。'],['别总拿猫挡话。你今日是不是有事？','果然瞒不过您。是有一桩小事，不过眼下还没查实，奴才不想先拿来扰您。']]},
    ye:{topic:'家里的小女儿',first:'叶承筠说起家事时，语气比平日松了些：“小女儿近来认字，写出来的字倒比臣的账目还大。”',open:'家中小女儿近来学写字，昨日寄来一张纸，整张只写了一个“叶”字，偏偏把最后一笔拖到了纸外。',close:'臣家里有件小事，原本不值一提。只是她把写坏的字寄来，倒叫臣看了半日。',follow:'臣后来又收到一封家书。她说这回写得没出格，非要臣拿给人看。',choices:[['她还小，写成这样已经很好了。','臣也这样说。夫人却说不能夸得太早，免得她下回只写一个字来交差。'],['你是不是很疼这个女儿？','三个孩子里，她最会缠人。臣嘴上嫌她闹，回府若没听见她喊一声，反倒觉得屋里太静。'],['下次把她的字带来给我看看。','好。臣回去便告诉她，省得她又追着问这张纸送到哪里去了。']]},
    'ye-jin':{topic:'母亲寄来的家书',first:'叶锦捏着一封还没拆开的信：“我收到家里的信了。本来想等您有空再看，后来又怕自己忍不住先拆了。”',open:'叶锦把一封家书放在案边：“母亲来信了，问的还是那些事。衣裳够不够，宫里住得惯不惯……倒没问我过得高不高兴。”',close:'叶锦把信收进袖中：“本来想等您来了再拆，看来还是没忍住。”',follow:'我后来还是回了信，只写了些日常，没敢把烦心事也写回去。',choices:[['你很想家吗？','有一点。倒不是非要回去，只是从前在家时，总觉得日子长，现在想起来，都是些很小的事。'],['你母亲平日也常给你写信？','她不常亲自写，更多时候让人带话。哪怕只问一句衣裳够不够，也要绕上好几个人。'],['不想回的事，也可以慢慢说。','我知道。只是有些话写在信上，怕家里看了又要多想，等哪日见面再说吧。']]},
    'ye-zhen':{topic:'叶锦的近况',first:'叶桢问得很轻：“陛下近来可有见过叶锦？他寄回来的信比从前短了，我有些放心不下。”',open:'叶桢近日收到叶锦的信，字里行间倒是轻松，只是比从前短了许多。他把信折好，没再往下说。',close:'叶桢把一封信收进袖中：“是叶锦写来的。没什么大事，只是想问问他在宫里是不是一切都好。”',follow:'臣后来给他回了信。他只回了两个字：知道。还是老样子。',choices:[['他在宫里有自己的日子，你不必事事替他担心。','我明白。只是从小看着他，习惯了先替他多想一步。'],['你们兄弟小时候也常吵架吗？','常有。他嫌我管得多，我嫌他总不把事情放在心上。真要说起来，倒也没少一起闯祸。'],['你可以直接问他，不必总猜。','我会写信问他。只是这回，想听他自己说，不替他答。']]},
    lu:{topic:'受伤老兵',first:'陆景明把手背往袖子里藏了藏：“前些日子那几个受伤的老兵，药钱已经送过去了。没花多少，您不必记在账上。”',open:'陆景明刚从兵营回来，靴边还沾着泥：“上回受伤的老兵能下地了，就是走得慢。营里几个年轻的，轮着替他搬饭。”',close:'陆景明把一包药放在桌上：“不是给陛下的，是给营里那位老兵带的。今日正好路过，想起您上回问过他。”',follow:'他现在能自己走到营门口了，就是还不肯闲着。',choices:[['你自己也受过不少伤吧？','不算什么。军中谁没磕碰过，只是有些老伤到了阴雨天才闹腾。'],['你总把自己的钱拿去帮别人？','也不是总这样。就是看见他们还惦记着守边，觉得一包药不算什么。'],['让军中把伤病名册认真做起来。','这个主意好。我回去便和军医说，别等人倒下了才想起来记名字。']]},
    pei:{topic:'御史台的旧案',first:'裴照微把一份旧卷放在桌上：“这案子当年没查完。臣今日重看，发现当时漏问了一个人。”',open:'裴照微今日难得没带弹章，只带来一页旧案抄录：“不是急案。只是臣看见一个名字，觉得当年不该就这样放过去。”',close:'裴照微在门外停了片刻才进来：“臣有一件旧事想说，不是来弹劾谁的。”',follow:'臣已经找到当年漏问的证人，只是还得等他愿意开口。',choices:[['你想重新查，就按规矩查。','臣会如此。即便最后查不出什么，也比留着一个疑点不管要好。'],['这件事与你自己有关吗？','有一点。当年写结案文书的人，是臣的叔父。臣不愿替他遮掩，也不想先入为主。'],['别总把所有事都揽到自己身上。','臣知道自己有这个毛病。只是规矩若连自己家里都不敢用，便算不得规矩。']]}
   };
   if(s[p.id])return s[p.id];
   const topic={琴艺:'新学的曲子',笔墨:'一页旧字',经史:'一段旧注',骑射:'校场的新弓',商道:'铺子里的新账法',弈棋:'一盘残局',花草:'窗下的新芽',小动物:'廊下的小猫'}[p.hobby]||'近日的小事';
   const open={琴艺:'这支曲子练了几日，偏偏最后两句总弹不顺。今日越想弹好，越容易错。',笔墨:'今日临帖时，发现自己总把同一个字写得太紧。越想改，落笔越不自然。',经史:'读到一段旧注，注书的人和原作者争了几百字。臣看着看着，倒觉得两边都有道理。',骑射:'校场新送来一张弓，弓身比旧的轻，拉起来却更费劲。几个年轻人不服气，非要比试。',商道:'城东有家铺子换了账法，把赊账和现银分开记。看着繁琐，月底倒省了不少争执。',弈棋:'棋盘上还留着昨日那盘残局。看着像是只差一步，真落子时才发现前面有三处都走不通。',花草:'窗下那盆花又冒了新芽。前几日还以为养不活，今日一看，倒是自己多操心了。',小动物:'廊下有只小猫最近不怕人了。昨日还躲在柱子后，今日已经敢在门边睡觉。'}[p.hobby]||'近来身边有件小事，原本不值一提，今日想起，倒觉得有趣。';
   const choices=[['说来听听。','其实也没什么大事，只是觉得有人愿意听，便不算白记住。'],['这事后来怎么样了？','后来总算有了个结果，虽不算圆满，也没有更坏。'],['下次再有这样的事，也告诉我。','好。若不是什么机密，我便记着同您说。']];
   return {topic,open,follow:'后来又有了点后续，日子里总有些不起眼的事，过几天才看出意思。',choices};
  }
  createConversation(p,tier){
   const s=this.conversationScript(p),last=(p.dialogueMemory||[]).slice(-1)[0];
   let opener=tier==='初遇'&&s.first?s.first:((tier==='暧昧'||tier==='最爱')&&s.close?s.close:s.open);
   if(last&&this.s.turn>=last.turn&&this.s.turn-last.turn<=3){
    const bridge={xu:'同您谈起',jiang:'您问过',xie:'您提起',ye:'谈到','ye-jin':'同您说起','ye-zhen':'您问起',lu:'说到',pei:'谈到'}[p.id]||'同您说起';
    opener=(this.s.turn===last.turn?'方才':'上回')+bridge+last.topic+'。'+s.follow;
   }
   return {topic:s.topic,opener,choices:s.choices.map(c=>({text:c[0],reply:c[1]})),turn:this.s.turn,status:'open',tier};
  }
  replyDialogue(id,index){
   const p=this.npc(id),d=p?.dialogueSession;
   if(!p||p.dead||!d||d.status!=='open')return {ok:false,message:'这段交谈已经结束。'};
   if(d.turn!==this.s.turn)return {ok:false,message:'时日已过，这句话不必再接了。'};
   const c=d.choices?.[index];if(!c)return {ok:false,message:'请选择一句回应。'};
   d.status='answered';d.selected=c.text;d.reply=c.reply;d.answeredTurn=this.s.turn;
   p.dialogueMemory=[...(p.dialogueMemory||[]),{turn:this.s.turn,topic:d.topic,opener:d.opener,player:c.text,reply:c.reply}].slice(-8);
   this.record(p,'与女帝谈起'+d.topic+'；女帝回应：“'+c.text+'”');
   this.log('女帝：“'+c.text+'” '+p.name+'：“'+c.reply+'”','action',id);
   return {ok:true,message:p.name+'：'+c.reply};
  }
 interact(id,kind){const p=this.npc(id);if(!p||p.dead)return {ok:false,message:'此人无法召见。'};
  if(['flirt','sleep'].includes(kind)&&this.related(id,this.s.player.id))return {ok:false,message:'亲族之间只有日常关怀与教养互动。'};
  if(['flirt','sleep'].includes(kind)&&(p.age<18||this.s.player.age<18))return {ok:false,message:'未成年人只有关心、教育等日常互动。'};
  if(['flirt','sleep'].includes(kind)&&p.spouse&&this.npc(p.spouse)&&!this.npc(p.spouse).dead)return {ok:false,message:'对方已婚，不接受邀约。'};
  if(kind==='flirt'&&p.friend<(p.romanceGate||25))return {ok:false,message:`${p.name}与您还不够亲近（好感需达到 ${p.romanceGate||25}）。`};
  const k=id+':'+kind;
  const c=this.spend({},'private');if(!c.ok)return c;this.s.acted[k]=true;
  let text='',effects=[];
  if(kind==='chat'){
    const tier=this.dialogueTier(p),session=this.createConversation(p,tier);
    p.dialogueSession=session;p.chatCount=(p.chatCount||0)+1;
    const firstTalk=p.chatCount===1,softFirst=firstTalk&&['温柔识局','明朗直率','精明慷慨'].includes(p.personality);if(softFirst)effects.push(this.changeNPC(p,'friend',1));
    this.record(p,'与女帝闲谈，谈及'+session.topic+'。');
    this.log(p.name+'：“'+session.opener+'”','action',id);
    return {ok:true,message:p.name+'：'+session.opener,dialogue:{id}};
   }else if(kind==='care'){const careLines={
   'xie':'谢无咎先说没事，见你把药盒推回他手边，才收了笑：“那就留着。今晚我不逞强。”',
   'jiang':'姜禹瀛把添好的软垫往旁边推了推，过了一会儿还是坐下：“臣只是腰酸，不值得惊动陛下。”',
   'ye-jin':'叶锦说自己没事，手却一直捏着袖口。你没有追问，他反倒先开口：“家里又来信了，我还没想好怎么回。”',
   'lu':'陆景明把缠伤的手藏到身后：“小伤。”你叫太医来，他只好叹气：“好吧，别让他们把我绑成粽子。”',
   'pei':'裴照微本想说不必，看到你把案上的折子收走，才低声道：“臣只是昨夜没睡好，明日还给您一个清醒的答复。”'
  };text=careLines[p.id]||`${p.name}原本说自己无妨，见你没有立刻走开，才把今日卡在心里的那件小事说了出来。`;effects.push(this.changeNPC(p,'friend',7));p.health=this.clamp((p.health||90)+4);
  }
  else if(kind==='activity'){const stat=['骑射'].includes(p.hobby)?'military':['琴艺','花草'].includes(p.hobby)?'art':'literature';let resonance=this.s.player[stat]>=40?4:0;const scene=p.hobby==='骑射'?`${p.name}在校场先替你把弓弦调松：“别急着拉满，手腕会吃不住。”`:p.hobby==='琴艺'?`${p.name}弹错一音，自己先笑了：“这一段总在这里走神。”`:p.hobby==='商道'?`${p.name}带你绕去两家小铺，指着门楣说：“看见没有？同样的货，他们的账法不一样。”`:p.hobby==='小动物'?`${p.name}蹲在廊下给猫梳毛，猫不领情，挠了他一下，他还护着猫说是自己手笨。`:`${p.name}把书页翻到做过记号的地方，讲起那一段时，连茶凉了都没察觉。`;text=scene;effects.push(this.changeNPC(p,'friend',7+resonance));this.s.player[stat]+=2;effects.push(`${{military:'武',art:'艺',literature:'文'}[stat]} +2${resonance?'，共同爱好额外好感 +4':''}`);
  }
  else if(kind==='flirt'){const flirtLines={
   'jiang':'姜禹瀛手里的书页停了很久：“陛下若只是逗臣，最好现在收回。臣年纪大了，禁不起这样的玩笑。”',
   'xu':'许知衡搁下笔，静了片刻：“这句话若是认真的，臣会记住；若不是，请陛下别让臣猜。”',
   'xie':'谢无咎仍在笑，手里的茶却忘了添：“陛下，奴才会当真的。到时候可别说是奴才自作多情。”',
   'ye-jin':'叶锦耳尖红了，仍努力看着你：“臣本来准备了一肚子话，您这样一说，倒一句也想不起来了。”'
  };text=flirtLines[p.id]||`${p.name}先移开目光，过了半晌才说：“这话若只对臣说，臣便当真了。”`;effects.push(this.changeNPC(p,'love',8),this.changeNPC(p,'friend',3));
  }else if(kind==='scold'){
   const tier=this.dialogueTier({...p,friend:p.friend-10});const scold={
    '恩断义绝':'臣听见了。从今往后，臣只做分内的事。',
    '关系极差':'臣会记住这次训斥。只是请陛下也记住，臣不是没有尊严。',
    '关系特别差':'臣领训。若要问罪，请把证据一并拿来。',
    '关系较差':'臣知道陛下失望了，臣会把该补的补上。',
    '失望':'臣不辩解。只是这句话，臣会记很久。',
    '关系一般':'臣明白了。下回臣会先把话说清楚。',
    '关系上升':'臣知道您是恼我，不是要把我赶走。臣会改。',
    '朋友':'臣认错。您若愿意，再给臣一次说明的机会。',
    '永远的朋友':'臣确实做错了，您骂得对。只是别因此不理臣。',
    '暧昧':'臣知道您生气，可您这样看我，我反而更难受。',
    '最爱':'臣愿意听您训，只求您训完还肯留我。'
   };text=scold[tier]||'臣明白了，之后会谨慎些。';effects.push(this.changeNPC(p,'friend',-10),this.changeNPC(p,'loyalty',-4));
  }
  else if(kind==='sleep'){const sleepLines={'ye-jin':'夜深后，叶锦把最后一盏灯拨暗，轻声说：“明早若有人催，您替臣说一句，今日暂不见客。”','xie':'谢无咎难得没有说笑。更声过了一遍，他才道：“今夜的事，奴才不拿去和任何人换好处。”','lu':'陆景明把佩刀放到门边：“明日还要练兵，今夜便不说军务了。陛下若想听闲话，臣能讲到天亮。”'};text=sleepLines[p.id]||'灯影渐低，两人把白日里的话慢慢说完。临别时，他替你留了盏温茶，才退到帘外。';effects.push(this.changeNPC(p,'love',10),this.changeNPC(p,'friend',5));if(!this.s.pregnancy&&this.rand()<.38&&this.s.player.age<=48){this.s.pregnancy={partner:id,father:id,due:this.s.turn+9};effects.push('太医将留意您的身体变化');}}
  else {this.s.privateAP++;delete this.s.acted[k];return {ok:false,message:'无效互动。'};}
  this.record(p,`与女帝${{chat:'闲谈',care:'说起近况',activity:'共度闲暇',flirt:'说了心意',scold:'因事受训',sleep:'共度良宵'}[kind]}。`);
  return this.finish(`${p.name}：${text} ${effects.join('；')}。`,'action',id);
 }
 gift(id,treasureId){const p=this.npc(id),i=this.s.treasures.findIndex(t=>t.id===treasureId);if(!p||p.dead||i<0)return {ok:false,message:'宝物或收礼人已不在。'};const c=this.spend({},'private');if(!c.ok)return c;const t=this.s.treasures.splice(i,1)[0],d=t.hobby===p.hobby?14:7;this.changeNPC(p,'friend',d);this.record(p,`收到女帝赏赐的${t.name}。`);p.wealth=(p.wealth||0)+t.value;return this.finish(`将${t.name}赏给${p.name}，好感 +${d}${d===14?'（投其所好）':''}。他打开盒子看了两遍，才想起来谢恩。`,'action',id);}
 practice(stat){if(!['literature','military','art'].includes(stat))return {ok:false,message:'无效修习。'};const c=this.spend({},'private');if(!c.ok)return c;const n=this.int(2,5);this.s.player[stat]+=n;const matching=this.adults().filter(p=>(stat==='military'?p.hobby==='骑射':stat==='art'?['琴艺','花草'].includes(p.hobby):['经史','笔墨','弈棋'].includes(p.hobby)));const p=matching.length?this.pick(matching):null;let extra='';if(p&&this.s.player[stat]>=35){this.changeNPC(p,'friend',2);extra=`${p.name}听说后颇有兴致，好感 +2。`;}
  return this.finish(`${stat==='literature'?'在书房读书临帖':stat==='military'?'到校场习武': '在殿内练琴作画'}，${{literature:'文',military:'武',art:'艺'}[stat]} +${n}。${extra}`);
 }
 agency(kind,target){if(kind==='appoint'){const p=this.npc(target);if(!p||p.dead||p.age<18||p.consort)return {ok:false,message:'此人不能担任厂卫职务。'};const c=this.spend({money:90},'private');if(!c.ok)return c;const old=this.npc(this.s.offices['东厂提督']);for(const [office,id]of Object.entries(this.s.offices))if(id===p.id&&office!=='东厂提督')delete this.s.offices[office];this.s.offices['东厂提督']=p.id;p.office='东厂提督';if(old&&old.id!==p.id&&!Object.values(this.s.offices).includes(old.id))old.office='候补官员';this.changeNPC(p,'friend',5);if(old&&old.id!==p.id)this.changeNPC(old,'friend',-10);return this.finish(`任${p.name}掌东厂，银 -90，新任好感 +5${old&&old.id!==p.id?`；${old.name}好感 -10`:''}。西厂与锦衣卫另按现任官职行事。`);}
  const cost={train:140,talent:180,consort:160,treasure:160,investigate:110}[kind];if(!cost)return {ok:false,message:'无效厂务。'};const p=this.npc(target);if(kind==='investigate'&&(!p||p.dead))return {ok:false,message:'请选择在世人物。'};
  const c=this.spend({money:cost},'private');if(!c.ok)return c;
  if(kind==='train'){const d=this.int(5,9);this.s.intel=this.clamp(this.s.intel+d);return this.finish(`整训厂卫，银 -${cost}，情报能力 +${d}。调查进度与寻访收获会随能力改善。`);}
  if(kind==='talent'||kind==='consort'){let p=this.generateNPC();this.s.people.push(p);p.office=kind==='talent'?'寻访人才':'掖庭候选';p.location=kind==='talent'?'京城':'掖庭';if(kind==='consort'){const waiting=this.s.people.filter(q=>q.location==='掖庭'&&!q.consort).length;if(waiting>15){this.s.people.pop();this.s.money+=cost;this.s.privateAP++;return {ok:false,message:'掖庭候选已满十五人，先安置现有人选。'};}if(!this.s.selection)this.s.selection={year:1,ids:[],chosen:[],closed:false};this.s.selection.closed=false;this.s.selection.ids.push(p.id);}
   return this.finish(`厂卫寻得${p.name}，银 -${cost}。${kind==='talent'?'已入人才名录，可在吏部任用。':'已入掖庭名册，可查看后决定是否册封。'}`,'action',p.id);}
  if(kind==='treasure'){const t={id:++this.s.uid,name:this.pick(['雨过天青盏','古谱残卷','雕花小弓','百年松烟墨','错金棋子','香木琴']),hobby:this.pick(['笔墨','琴艺','骑射','弈棋','花草']),value:this.int(60,160)};this.s.treasures.push(t);return this.finish(`厂卫从旧市寻回${t.name}，银 -${cost}。已收入内府，可赏赐他人。`);}
  this.s.flags['investigated-'+target]=true;if(target==='xie')this.s.flags.xieInvestigated=true;p.secrets=p.secrets||[];let secret=`查得${p.name}与${this.pick(this.adults().filter(q=>q.id!==target)).name}最近有银钱往来，仍需核实缘由。`;p.secrets.push(secret);this.s.intel=this.clamp(this.s.intel+2);let ca=this.s.cases.find(q=>!q.closed&&q.suspect===target);if(ca)ca.evidence=this.clamp(ca.evidence+1,0,3);return this.finish(`调查${p.name}，银 -${cost}、情报 +2。${target==='xie'?'宫籍里找不到他当年入宫的记录，看来还得找个合适的时候问清。':secret}${ca?'相关案件证据 +1。':''}`);
 }
 outing(place){const defs={teahouse:{cost:40,name:'听雨茶楼'},market:{cost:120,name:'东市宝铺'},theatre:{cost:60,name:'春和戏楼'},temple:{cost:70,name:'城隍庙'},dock:{cost:50,name:'渡口'},clinic:{cost:90,name:'仁心医馆'}};const d=defs[place];if(!d)return {ok:false,message:'此地尚不能探索。'};const c=this.spend({money:d.cost},'private');if(!c.ok)return c;
  let result='';if(place==='market'){const t={id:++this.s.uid,name:this.pick(['碧玉香囊','新刻话本','细骨折扇','青瓷茶盏']),hobby:this.pick(['花草','笔墨','琴艺']),value:100};this.s.treasures.push(t);result=`买下${t.name}，已入宝物库。`;}
  else if(place==='temple'){this.s.stability=this.clamp(this.s.stability+2);result='听百姓说了修桥与粮价的事，命人登记诉求。稳定 +2。';}
  else if(place==='clinic'){const p=this.pick(this.adults());p.health=this.clamp((p.health||80)+10);result=`碰见${p.name}替家人抓药，你替他付了药钱。好感 +6。`;this.changeNPC(p,'friend',6);this.record(p,'在医馆遇见女帝，受赠一包药。');}
  else {const p=this.pick(this.adults());this.changeNPC(p,'friend',4);this.record(p,`在${d.name}偶遇女帝。`);result=`你在${d.name}碰见${p.name}，他正${this.pick(['跟店家讨价还价，说好只买一册书却抱了一摞','替朋友挡酒，一抬眼先认出了你','认真听两个老伯争论朝廷的新税率'])}。好感 +4。`;if(place==='teahouse'&&this.s.stories.filter(s=>s.status==='active').length<7){let def=this.pick(STORY_DEFS.filter(d=>!d.triggerOnly&&!this.s.stories.some(s=>s.def===d.id&&s.status==='active')));if(def){this.startStory(def.id);result+=`听到一件新鲜事：“${def.title}”，已入奏疏。`;}}}
  return this.finish(`微服至${d.name}，银 -${d.cost}。${result}`);
 }
 childCare(id,kind){const p=this.npc(id);if(!p||!this.s.children.includes(id)||p.dead)return {ok:false,message:'请选择皇嗣。'};const c=this.spend({},'private');if(!c.ok)return c;if(kind==='care'){p.health=this.clamp(p.health+8);p.friend=this.clamp(p.friend+8);return this.finish(`陪${p.name}用了晚膳，听孩子讲完今日的事。健康 +8、亲近 +8。`);}if(!['literature','military','art'].includes(kind)){this.s.privateAP++;return {ok:false,message:'无效教养。'};}const d=this.int(3,7);p[kind]+=d;p.friend=this.clamp(p.friend+3);return this.finish(`教${p.name}${{literature:'识字读书',military:'习武锻炼',art:'琴画'}[kind]}，${{literature:'文',military:'武',art:'艺'}[kind]} +${d}、亲近 +3。`);}
 succession(id){const p=this.npc(id);if(!p||!this.s.children.includes(id)||p.age<18||p.dead)return {ok:false,message:'须选择年满十八岁、在世的皇嗣。'};if(this.s.player.age<55&&!this.s.lost)return {ok:false,message:'女帝年满五十五岁后可禅位，当前尚早。'};
  const old=this.s.player;this.s.history.unshift({turn:this.s.turn,title:'禅位',text:`${old.name}禅位于${p.name}，国家、世家和案件继续延续。`});this.npc(old.id).office='太上皇';p.office='女帝';this.s.player={id:p.id,name:p.name,age:p.age,literature:p.literature,military:p.military,art:p.art};for(const q of this.alive()){q.friend=this.bond(q.id,p.id).friend;q.love=this.bond(q.id,p.id).love;}this.s.children=this.s.people.filter(q=>q.parents?.includes(p.id)).map(q=>q.id);this.s.lost=false;this.s.phase='court';this.s.courtAP=5;this.s.privateAP=6;return this.finish(`新帝${p.name}即位。国库、疆域、家史、亲属网络与未结故事全部保留。`,'system');}
 endCourt(){if(this.s.phase!=='court')return {ok:false,message:'已经下朝。'};this.s.phase='private';return this.finish(`散朝。上朝余下 ${this.s.courtAP}次留在朝堂，下朝活动独立可用 ${this.s.privateAP}/6次。`,'system');}
 simulatePeople(){
  const living=this.s.people.filter(p=>!p.dead&&p.id!==this.s.player.id),adults=living.filter(p=>p.age>=18),notes=[];
  for(const p of living){
   let line;const spouse=p.spouse&&this.npc(p.spouse)&&!this.npc(p.spouse).dead?this.npc(p.spouse):null;
   if(p.age<12)line=this.pick(['在族学背完一段课文，午后又偷偷跑去看鸽子','把长辈的印章藏进书箱，直到晚饭前才想起来','和同龄孩子为一只纸鸢吵了两句，转眼又一起放飞']);
   else if(p.age<18)line=this.pick(['在族学替同窗抄完一页功课，自己那页只剩最后一行','听说城南有新戏，整日想着散学后怎么溜出去','把第一次写好的家书揉成一团，重新写到夜里']);
   else if(spouse&&this.rand()<.35)line=this.pick([`与${spouse.name}为家中账目算到灯芯烧短，最后各退了一步`,`替${spouse.name}留了半碗热汤，自己出门前才想起没吃饭`,`陪${spouse.name}去见一位长辈，回程时顺手买了两包蜜饯`]);
   else if(p.consort)line=this.pick(['在宫里学着认新茶，记住了哪一盏是女帝常喝的','把家书读了两遍，回信写到一半又停下','在偏殿练字，听见外头脚步声便抬头看了一眼']);
   else if(p.office&&p.office!=='待选人才')line=this.pick([`在${p.office}的案头压住三份急件，先替最远的州府回了信`,`下值后绕去市集买了些东西，回府才发现袖口还沾着墨`,`被同僚拉住商量一桩差事，原说一刻钟，抬头已过了晚饭时辰`]);
   else line=this.pick(['在书铺和掌柜争一本旧书的价钱，走时还是多付了两文','替家里跑了一趟差事，回来时顺手给自己买了碗热汤','收到一封旧友的信，回信写了许久仍没提起最想说的那件事']);
   this.record(p,line);if(this.rand()<.08)notes.push([p,line]);
  }
  const single=adults.filter(p=>!p.spouse&&!p.consort&&p.id!=='empress');
  if(single.length>1&&this.rand()<.55){const a=this.pick(single),cs=single.filter(p=>p.id!==a.id&&!this.related(a.id,p.id));if(cs.length){const b=this.pick(cs);this.changeBond(a.id,b.id,4,2,'新识');a.spouse=b.id;b.spouse=a.id;const line=`${a.name}在${this.pick(['书铺门口','族中寿宴','渡口候船处','校场边'])}认识了${b.name}。两人起初只谈各自的差事，分别时却都回头看了一眼。`;this.record(a,line);this.record(b,line);notes.push([a,line]);}}
  const couples=adults.filter(p=>p.spouse&&this.npc(p.spouse)&&p.id<this.npc(p.spouse).id&&!this.related(p.id,this.npc(p.spouse).id));
  if(couples.length&&this.s.people.length<180&&this.rand()<.18){const a=this.pick(couples),b=this.npc(a.spouse),child=this.generateNPC(a.clan);child.id='n'+(++this.s.uid);child.name=this.pick(['安','宁','清','承','昭'])+this.pick(['禾','宁','晏','月','珩','嘉']);child.age=0;child.parents=[a.id,b.id];child.spouse=null;child.office='家中幼儿';child.location=a.location||'家中';child.friend=0;child.love=0;child.loyalty=50;child.recent=[{turn:this.s.turn,text:`出生于${this.date()}，家中为他（她）添了一盏长明灯。`}];this.s.people.push(child);this.changeBond(child.id,a.id,20);this.changeBond(child.id,b.id,20);const line=`${a.name}与${b.name}家中添了孩子。报喜的人赶到时，${b.name}还在问：“名字取好了吗？”`;this.record(a,line);this.record(b,line);this.log(line,'world',a.id);}
  for(const [p,line]of notes)this.log(`${p.name}${this.pick(['今日','这一月','下值后'])}${line}`,'world',p.id);
 }
 randomLifeEvent(){
  const pool=this.adults().filter(p=>p.id!==this.s.player.id&&!p.dead);if(pool.length<2)return;
  const a=this.pick(pool),others=pool.filter(p=>p.id!==a.id),b=this.pick(others),kind=this.int(0,5);let text='';
  if(kind===0){this.changeBond(a.id,b.id,6);this.changeNPC(a,'friend',2);this.changeNPC(b,'friend',2);text=`${a.name}在朝会上替${b.name}接了一句被问住的话。散朝后${b.name}追到廊下道谢，${a.name}只说：“下回把账带齐，别让我再替你挡。”两人交情 +6。`;}
  if(kind===1){this.changeBond(a.id,b.id,-7);this.changeNPC(a,'friend',-2);this.changeNPC(b,'friend',-2);text=`${a.name}与${b.name}因${this.pick(['族中铺子该由谁管、账目又该怎么算','一场临时改期却没人通知的会面','替长辈垫钱后谁来还这笔账','一份被擅自改过的荐书'])}起了争执。${a.name}以为${b.name}故意瞒着自己，${b.name}却说那只是怕把事情闹大；两人见面时都先看向别处。交情 -7。`;}
  if(kind===2){this.changeNPC(a,'loyalty',-3);this.changeNPC(b,'friend',-3);this.record(b,`听见${a.name}在席间议论自己，回去后把那封准备好的回信烧了。`);text=`席间有人提起${b.name}的旧事，${a.name}顺口接了一句，原以为只是玩笑，没想到隔着两张桌子也传到了${b.name}耳中。${b.name}好感 -3，${a.name}忠诚 -3。`;}
  if(kind===3){this.changeNPC(a,'loyalty',2);this.changeNPC(b,'friend',4);this.record(a,`替${b.name}挡下了一桩家中麻烦，回府后才发现自己的差事也没做完。`);text=`${b.name}家里突然来人，要他回去处理一桩难堪的家事。${a.name}替他把差事接过来，没在众人面前提这份帮忙。${a.name}忠诚 +2，${b.name}好感 +4。`;}
  if(kind===4){this.changeNPC(a,'loyalty',-4);this.changeNPC(a,'friend',-2);this.record(a,`办差时漏看一页批注，${b.name}替他连夜补齐了缺口。`);text=`${a.name}办差时漏看一页批注，直到下值才发现数字对不上。${b.name}陪他在灯下重算，第二天还是把错误记在了${a.name}名下。${a.name}忠诚 -4、好感 -2。`;}
  if(kind===5){this.changeBond(a.id,b.id,5,0,'旧识');this.changeNPC(a,'friend',3);this.changeNPC(b,'friend',3);text=`${a.name}在旧书铺认出${b.name}，两人说起少年时一起挨罚的那回。掌柜催了两次关门，他们还站在檐下笑。双方好感 +3。`;}
  this.record(a,text);this.record(b,text);this.log(`本月人物动态：${text}`,'world',a.id);
 }
 autonomous(){
  const pool=this.adults();
  for(let i=0;i<8;i++){
   const a=this.pick(pool);if(!a)continue;const familiar=pool.filter(p=>p.id!==a.id&&(this.bond(a.id,p.id).friend!==0||p.clan===a.clan)),others=pool.filter(p=>p.id!==a.id),b=this.pick(familiar.length&&this.rand()<.65?familiar:others);if(!b)continue;
   const bond=this.bond(a.id,b.id),kind=this.int(0,5);let text='';
   if(kind===0){this.changeBond(a.id,b.id,6);text=`${a.name}到${b.name}家吃饭，顺手带走一包点心。${b.name}追到门口：“盒子记得还！”两人交情 +6。`;}
   if(kind===1){this.changeBond(a.id,b.id,-7);text=`${a.name}与${b.name}因${this.pick(['族中铺子该由谁管、账目又该怎么算','一场临时改期却没人通知的会面','替长辈垫钱后谁来还这笔账','一份被擅自改过的荐书'])}起了争执。${a.name}以为${b.name}故意瞒着自己，${b.name}却说那只是怕把事情闹大；两人见面时都先看向别处。交情 -7。`;}
   if(kind===2){const amount=Math.min(40,a.wealth||0);a.wealth=(a.wealth||0)-amount;b.wealth=(b.wealth||0)+amount;this.changeBond(a.id,b.id,amount?4:2);text=amount?`${a.name}替${b.name}垫了 ${amount}两银子，说是借，连张借据也没要。交情 +4。`:`${a.name}自己手头也紧，便替${b.name}找熟人宽了几日账期。交情 +2。`;}
   if(kind===3){a.art=this.clamp((a.art||40)+1);text=`${a.name}${this.pick(['请了半日假去探望长辈，回来时拎着一篮家里塞的菜','在书铺遇见旧日同窗，站在门口聊到打烊','学做一道新点心，最后只肯给家里人尝','为家中小辈挑先生，比自己当年赴考还紧张','听说族中有人病了，连夜送去一车药'])}。艺 +1。`;}
   if(kind===4){if(a.clan!==b.clan&&bond.friend>15){this.changeBond(a.id,b.id,5,0,'盟友');text=`${a.name}与${b.name}私下约好：下一次${this.pick(['工部建设','州府任命','商税议案'])}，彼此帮着说句话。盟友交情 +5。`;}else {this.changeBond(a.id,b.id,3);text=`${a.name}在吏部廊下把荐书递给${b.name}：“先看人，别急着看我的名字。若不合用，退回来就是。”${b.name}把信收进袖中，没当场答应。交情 +3。`;}}
   if(kind===5){const single=!a.spouse&&!b.spouse&&!a.consort&&!b.consort&&a.clan!==b.clan&&!this.related(a.id,b.id);if(single&&bond.friend>12){this.changeBond(a.id,b.id,3,5,'旧识渐近');text=`${a.name}与${b.name}一道赏灯，散场后又绕远路走了一圈。两人交情 +3、爱情 +5。`;if(this.bond(a.id,b.id).love>=25){a.spouse=b.id;b.spouse=a.id;this.changeBond(a.id,b.id,8,0,'夫妻');text+=` 两家同意议婚，婚讯已写入族谱。`;}}else {this.changeBond(a.id,b.id,2);text=`${a.name}替${b.name}保留了一张戏票，自己却先忙得忘了时辰。交情 +2。`;}}
   this.record(a,text);this.record(b,text);this.log(text,'world',a.id);
  }
  // Unseen officials continue to govern; neglect is not an automatic romance gain.
  for(const p of pool){if(!Object.values(this.s.offices).includes(p.id)&&!p.consort)continue;if(p.consort&&p.love>0&&!p.recent?.some(r=>r.turn===this.s.turn&&r.text.includes('女帝'))&&this.rand()<.35){this.changeNPC(p,'friend',-1);this.log(`${p.name}把等凉的茶倒了，转头去做自己的事。久未相见，好感 -1。`,'world',p.id);}}
 }
 caseReports(turn=this.s.turn){return this.s.cases.flatMap(c=>(c.reports||[]).filter(r=>r.turn===turn).map(r=>({...r,caseId:c.id,title:c.title})));}
 resolveInvestigations(){
  const minister=this.npc(this.s.offices['刑部尚书']),reporter=minister&&!minister.dead?minister:null;
  for(const ca of this.s.cases){const task=ca.investigation;if(!task||task.due>this.s.turn)continue;delete ca.investigation;if(ca.closed)continue;
   const before=ca.evidence;ca.evidence=this.clamp(before+task.gain,0,3);
   const finding=ca.evidence>=3?'账本、证词和签押都对上了，证据已经核实。':ca.evidence>=2?'账本和证词基本对上了，已经可以依法处置。':'查到了一处账目出入，但还有几笔对不上，得继续查，眼下还不能定罪。';
   const speaker=reporter?`刑部尚书${reporter.name}`:'刑部主事（尚书暂缺）',text=`${speaker}呈报：“陛下，${ca.title}查过了。${finding}” 证据 ${before}/3 → ${ca.evidence}/3。`;
   ca.reports=ca.reports||[];ca.reports.push({turn:this.s.turn,reporter:reporter?.id||null,speaker,text,evidence:ca.evidence});
   this.record(reporter,`上朝呈报“${ca.title}”的调查结果，证据 ${ca.evidence}/3。`);this.log(text,'court',reporter?.id||null);
  }
 }
 settleTreasury(net){const balance=this.s.money+net,shortfall=Math.max(0,-balance);this.s.money=Math.max(0,balance);this.s.flags.arrears=(this.s.flags.arrears||0)+shortfall;
  const paid=Math.min(this.s.money,this.s.flags.arrears);this.s.money-=paid;this.s.flags.arrears-=paid;if(paid)this.log(`户部从结余中补发欠饷 ${paid}两，尚欠 ${this.s.flags.arrears}两。`,'economy');return shortfall;}
 mutinyRisk(){if(!(this.s.flags.arrears>0))return 0;const minister=this.npc(this.s.offices['兵部尚书']);return Math.min(70,12+(this.s.flags.deficitMonths||0)*8+Math.max(0,45-this.s.morale)/2+Math.max(0,50-(minister?.loyalty??30))/2);}
 repayArrears(){const debt=this.s.flags.arrears||0,amount=Math.min(debt,this.s.money);if(!debt)return {ok:false,message:'目前没有拖欠的军饷。'};if(amount<=0)return {ok:false,message:'国库已空，先筹到银两再补发。'};const cost=this.spend({money:amount});if(!cost.ok)return cost;this.s.flags.arrears-=amount;this.s.morale=this.clamp(this.s.morale+5);if(!this.s.flags.arrears)this.s.flags.deficitMonths=0;return this.finish(`补发欠饷 ${amount}两，军中士气 +5，尚欠 ${this.s.flags.arrears}两。${this.s.flags.arrears?'余款未清，仍有哗变风险。':'欠饷已清，因欠饷引发的谋反风险解除；已有叛乱仍需处理。'}`);}
 financialTrouble(){
  if(!(this.s.flags.arrears>0)){this.s.flags.deficitMonths=0;return;}
  this.s.flags.deficitMonths=(this.s.flags.deficitMonths||0)+1;this.s.morale=this.clamp(this.s.morale-10);this.s.stability=this.clamp(this.s.stability-6);
  const urgent=id=>{if(!this.s.stories.some(st=>st.def===id&&st.status==='active'))return this.startStory(id);};urgent('paycrisis');
  this.log(`户部报：军饷还未补齐，尚欠 ${this.s.flags.arrears}两。军中士气 -10、稳定 -6。本回谋反风险 ${Math.round(this.mutinyRisk())}%；可在“国事”筹银，在“钱粮”补发欠饷。`,'warning');
  if(this.rand()*100>=this.mutinyRisk())return;
  const regions=this.s.regions.filter(r=>r.owner==='liang'&&!r.capital),r=regions.length?this.pick(regions):null;
  const candidates=this.adults().filter(p=>!p.consort&&(p.military||0)>=40).sort((a,b)=>a.loyalty-b.loyalty),instigator=candidates[0];
  if(r){r.owner='rebel';r.loyalty=this.clamp(r.loyalty-20);this.s.stability=this.clamp(this.s.stability-4);}
  if(instigator){this.changeNPC(instigator,'loyalty',-8);this.record(instigator,`因拖欠军饷，参与煽动${r?r.name:'京中守军'}哗变。`);}
  urgent('paymutiny');this.log(`${instigator?.name||'营中军官'}趁欠饷煽动谋反。${r?r.name+'守军关门拒令，当地税粮中断，稳定 -4；可点击地图派兵平叛。':'京中出现串联军官的传单，厂卫已开始追查。'}“有人答应明日发饷，大家就跟着走了。”谋反线索已列入朝议。`,'warning',instigator?.id||null);
 }
 foreignNote(country,text){country.chronicle=country.chronicle||[];country.chronicle.unshift({turn:this.s.turn,text});country.chronicle=country.chronicle.slice(0,24);this.log(text,'foreign');}
 foreignMonth(){
  const countries=this.s.countries,links=this.s.flags.foreignLinks||(this.s.flags.foreignLinks={});
  for(const c of countries){
   const before=c.relation,delta=this.pick([-9,-6,-3,3,6,9]);c.relation=this.clamp(before+delta,-100,100);if(c.relation===before)c.relation=this.clamp(before-delta,-100,100);
   const reason=c.relation>before?this.pick(['边市商人替两国修好了一段运货路','使者送回了走失在边境的商队','边将放回一批误入的牧民','礼部互送了新修的历书']):this.pick(['巡边骑兵驱散了越界的商队','商人在关口被重复征税','边境牧民为水源起了争执','使臣的车驾在城门受了盘查']);
   if(c.trade&&c.relation<0){c.trade=false;this.foreignNote(c,`${c.name}撤走商官，暂停与大梁通商。进口和关税收入随之中断。`);}
   if(c.alliance&&(c.relation<10||c.war)){c.alliance=false;this.foreignNote(c,`${c.name}退回盟书，称本国朝臣不愿再守旧约。`);}
   const cities=this.s.regions.filter(r=>r.owner===c.id),policy=this.int(0,4);c.treasury=Math.max(0,(c.treasury??1600)+cities.length*12-120);c.stock=Math.max(0,(c.stock??2200)+cities.length*18-220);
   let change;
   if(policy===0){c.prosperity=this.clamp(c.prosperity+2);c.treasury=Math.max(0,c.treasury-140);change='减免沿河商税，码头重新挤满货船，繁荣 +2';}
   else if(policy===1){c.power=this.clamp(c.power+2);c.stock=Math.max(0,c.stock-120);change='从各城征募新兵，校场连着数夜亮灯，军力 +2';}
   else if(policy===2){c.prosperity=this.clamp(c.prosperity-2);c.stock=Math.max(0,c.stock-180);change='有数城歉收，官府开仓后仍有人迁走，繁荣 -2';}
   else if(policy===3){c.power=this.clamp(c.power-1);c.prosperity=this.clamp(c.prosperity+1);change='撤下一批年老守军回乡，军力 -1、繁荣 +1';}
   else{c.power=this.clamp(c.power+1);c.prosperity=this.clamp(c.prosperity+1);change='修通驿路，军粮和商货终于能共走一条道，军力 +1、繁荣 +1';}
   if(cities.length){const r=this.pick(cities);r.prosperity=this.clamp(r.prosperity+(policy===2?-3:2));r.population=Math.max(2000,Math.floor(r.population*(policy===2?.997:1.002)));r.garrison=Math.max(100,r.garrison+(policy===1?35:policy===3?-20:0));if(policy===0||policy===4){const key=policy===0?'market':'farm';if(r.buildings[key]<5)r.buildings[key]++;}}
   this.foreignNote(c,`${c.name}${change}。${reason}，对梁关系 ${c.relation-before>0?'+':''}${c.relation-before}（现为${c.relation}）。`);
  }
  // 各国之间的商约和战事不经玩家批准，也会改变疆域与国力。
  for(const [key,link]of Object.entries(links)){
   if(link.cooldown>0)link.cooldown--;
   if(!link.remaining)continue;
   const [a,b]=key.split('|').map(id=>countries.find(c=>c.id===id));if(!a||!b)continue;
   const win=a.power*(.7+this.rand()*.6)>=b.power;link.wins=(link.wins||0)+(win?1:0);link.remaining--;a.power=this.clamp(a.power-1);b.power=this.clamp(b.power-1);
   this.foreignNote(a,`${a.name}与${b.name}在边关交战，${win?a.name:b.name}暂占上风，两国军力各 -1。`);
   if(!link.remaining){const winner=link.wins>=2?a:b,loser=winner===a?b:a,city=this.pick(this.s.regions.filter(r=>r.owner===loser.id&&!r.royal));if(city){city.owner=winner.id;city.loyalty=30;city.prosperity=this.clamp(city.prosperity-8);}link.relation=-35;link.cooldown=4;link.wins=0;const text=`${winner.name}与${loser.name}停战，${city?city.name+'割归'+winner.name:'双方退回原有边界'}。失城的官员已被召回问责。`;this.foreignNote(winner,text);loser.chronicle.unshift({turn:this.s.turn,text});loser.chronicle=loser.chronicle.slice(0,24);}
  }
  const pairs=[];for(let i=0;i<countries.length;i++)for(let j=i+1;j<countries.length;j++)pairs.push([countries[i],countries[j]]);
  for(let i=0;i<2&&pairs.length;i++){
   const pair=pairs.splice(this.int(0,pairs.length-1),1)[0],[a,b]=pair,key=[a.id,b.id].sort().join('|'),link=links[key]||(links[key]={relation:0,trade:false,remaining:0,cooldown:0,wins:0});if(link.remaining)continue;
   const delta=this.pick([-12,-8,6,10]);link.relation=this.clamp(link.relation+delta,-100,100);let text;
   if(link.relation<=-20&&!link.cooldown){link.remaining=3;link.wins=0;link.trade=false;text=`${a.name}与${b.name}为边境水源谈崩了。使臣尚未出城，前线已燃起烽火；两国商队被迫绕道。`;}
   else if(delta>0){link.trade=true;a.treasury+=90;b.treasury+=90;a.prosperity=this.clamp(a.prosperity+1);b.prosperity=this.clamp(b.prosperity+1);text=`${a.name}与${b.name}在边市互换货单，终于谈妥盐马交易，两国繁荣各 +1、库银各 +90。`;}
   else{link.trade=false;a.prosperity=this.clamp(a.prosperity-1);b.prosperity=this.clamp(b.prosperity-1);text=`${a.name}扣下一队${b.name}商人的货，对方关了边市。两国繁荣各 -1，关系 ${delta}。`;}
   this.foreignNote(a,text);b.chronicle.unshift({turn:this.s.turn,text});b.chronicle=b.chronicle.slice(0,24);
  }
 }
 launchInvasion(){
  const ongoing=this.s.invasions||(this.s.invasions=[]),eligible=this.s.countries.filter(c=>!ongoing.some(w=>w.country===c.id));
  const independent=eligible.filter(c=>!c.alliance&&!c.war),candidates=independent.length?independent:eligible;if(!candidates.length)return;
  const c=this.weightedPick(candidates,c=>Math.max(1,110-c.relation+c.power)),r=this.pick(this.s.regions.filter(r=>r.owner==='liang'&&!r.capital))||this.s.regions.find(r=>r.owner==='liang');if(!r)return;
  const wasAlly=c.alliance;c.war=true;c.alliance=false;c.trade=false;c.relation=Math.min(-65,c.relation-30);ongoing.push({id:'invasion-'+(++this.s.uid),country:c.id,region:r.id,started:this.s.turn,remaining:3,held:0,lost:0,preparedTurn:-1});
  this.s.flags.lastInvasionTurn=this.s.turn;this.foreignNote(c,`${c.name}${wasAlly?'撕毁盟约，趁边防松懈':'以边境争端为由'}进攻${r.name}。驿骑带着折断的箭赶到朝堂：“敌军已过界，请陛下定夺！”三个月内将连续结算守城战，可在军队页面增援或议和。`);
 }
 prepareDefense(id){const w=(this.s.invasions||[]).find(w=>w.id===id);if(!w)return {ok:false,message:'这一路敌军已经撤走。'};if(w.preparedTurn===this.s.turn)return {ok:false,message:'本月已为这座城派出增援。'};const cost=this.spend({money:120,grain:160});if(!cost.ok)return cost;w.preparedTurn=this.s.turn;const r=this.region(w.region);if(r)r.garrison+=80;return this.finish(`向${r?.name||'边关'}运送粮械并增派守军80人，银 -120、粮 -160。下次守城战防御提高35%。`);}
 resolveInvasions(){
  for(const w of [...(this.s.invasions||[])]){const c=this.s.countries.find(c=>c.id===w.country),r=this.region(w.region);if(!c||!r)continue;
   const fortification=1+Math.min(.45,r.buildings.homes*.06+r.buildings.mine*.04),reinforced=w.preparedTurn===this.s.turn-1?1.35:1,support=this.s.countries.filter(q=>q.alliance&&!q.war).length*180;
   const defense=(this.combat()+(r.garrison||0)*.7+support)*fortification*reinforced,attack=c.power*27,held=defense*(.8+this.rand()*.4)>=attack;
   const casualties=Math.min(this.s.soldiers,this.int(held?30:80,held?80:170));this.s.soldiers-=casualties;this.s.weapons=Math.max(0,this.s.weapons-Math.floor(casualties*.6));this.settleTreasury(-100);this.s.grain=Math.max(0,this.s.grain-140);r.garrison=Math.max(0,r.garrison-this.int(held?10:30,held?35:70));w.remaining--;if(held)w.held++;else w.lost++;
   this.foreignNote(c,`${r.name}守城${held?'击退一次攻势':'失去一段外墙'}，对阵${c.name}，损兵${casualties}，军费银100、粮140。还需守${w.remaining}个月。`);
   if(!w.remaining){const won=w.held>=2;let text;if(won){c.power=this.clamp(c.power-4);this.s.morale=this.clamp(this.s.morale+5);text=`${c.name}撤军，${r.name}守住了。城里开始清理箭矢，士气 +5，对方军力 -4。`;}
    else{r.prosperity=this.clamp(r.prosperity-8);r.population=Math.max(2000,Math.floor(r.population*.98));this.s.stability=this.clamp(this.s.stability-2);if(r.owner==='liang'&&!r.capital){r.owner=c.id;r.governor=null;r.loyalty=25;text=`${r.name}失守，归${c.name}占领，税粮收入中断。人口流失2%、繁荣 -8、稳定 -2。`;}else text=`${c.name}劫掠${r.name}近郊后撤退。人口流失2%、繁荣 -8、稳定 -2。`;}
    this.s.invasions=this.s.invasions.filter(q=>q.id!==w.id);c.war=this.s.war?.country===c.id||this.s.invasions.some(q=>q.country===c.id);this.foreignNote(c,text);this.s.history.unshift({turn:this.s.turn,title:'边境战事',text});
   }
  }
 }
 nextTurn(){
  if(this.s.lost)return {ok:false,message:'本局已结束，请读档、传位或重新开局。'};
  if(this.s.phase!=='private')return {ok:false,message:'请先下朝，再结束本月。'};
  const b=this.budget(),before={money:this.s.money,grain:this.s.grain};this.settleTreasury(b.net);this.s.grain=Math.max(0,this.s.grain+b.grainNet);this.s.wood+=b.wood;this.s.iron+=b.iron;this.s.horses+=b.horses;
  if(before.grain+b.grainNet<0){this.s.stability=this.clamp(this.s.stability-9);this.s.morale=this.clamp(this.s.morale-5);for(const r of this.s.regions){if(r.owner==='liang'){r.population=Math.floor(r.population*.98);r.loyalty=this.clamp(r.loyalty-4);}}this.log('缺粮。地方人口流失 2%、民心 -4，稳定 -9、士气 -5。修农田、减兵或进口粮食才能缓解。','warning');}
  this.autonomous();
  this.s.turn++;
  this.simulatePeople();
  this.randomLifeEvent();
  this.log(`本月结算：收入 ${b.income}，支出 ${b.upkeep}，银 ${b.net>=0?'+':''}${b.net}；粮产 ${b.grain}、耗粮 ${b.food}，结余 ${b.grainNet>=0?'+':''}${b.grainNet}。`,'economy');
  for(const r of this.s.regions){if(r.owner!=='liang')continue;const pop=this.s.grain>0&&r.loyalty>35?Math.ceil(r.population*.004*Math.max(.1,1-this.s.tax/25)):-Math.floor(r.population*.004);const cap=22000+r.buildings.homes*25000;r.population=Math.max(2000,Math.min(cap,r.population+pop));r.loyalty=this.clamp(r.loyalty+(this.s.tax===8?1:this.s.tax===18?-2:0));r.prosperity=this.clamp(r.prosperity+(this.s.tax===18?-1:r.buildings.market>0?1:0));
   if(r.loyalty<18&&this.rand()<.25){r.owner='rebel';this.s.stability=this.clamp(this.s.stability-6);this.log(`${r.name}因民心过低发生叛乱，税粮中断。可在地图派兵平叛。`,'warning');}}
  for(const build of [...this.s.builds]){build.remaining--;if(build.remaining<=0){this.region(build.region).buildings[build.key]=build.level;this.s.builds=this.s.builds.filter(b=>b.id!==build.id);this.log(`${this.region(build.region).name}的${BUILDINGS[build.key].name} ${build.level}级完工，开始计入下月产出。`,'economy');}}
  for(const co of this.s.countries){
   if(co.trade&&!co.war){const amount=co.resource==='grain'?180:co.resource==='wood'?25:co.resource==='iron'?18:5;this.s[co.resource]+=amount;this.log(`${co.name}商队送到${{grain:'粮',wood:'木',iron:'铁',horses:'马'}[co.resource]} ${amount}，商税已计入本月收入。`,'economy');}
  }
  if(this.s.war){const w=this.s.war,co=this.s.countries.find(c=>c.id===w.country);if(co){this.settleTreasury(-220);this.s.grain=Math.max(0,this.s.grain-350);const support=this.s.countries.filter(c=>c.alliance&&!c.war).length*160,ratio=(this.combat()+support)/(co.power*30),win=ratio*(.75+this.rand()*.5)>1;const casualties=Math.min(this.s.soldiers,this.int(win?60:180,win?180:360));this.s.soldiers-=casualties;this.s.weapons=Math.max(0,this.s.weapons-Math.floor(casualties*.7));w.our+=win?1:0;w.their+=win?0:1;w.remaining--;this.log(`对${co.name}战事：${win?'此役得胜':'此役失利'}，损兵 ${casualties}，军费银 -220、粮 -350。`,'warning');if(w.remaining===0){co.relation=-65;if(w.our>=2){co.power=Math.max(10,co.power-12);this.s.money+=800;this.s.stability=this.clamp(this.s.stability+6);const capital=this.s.regions.find(r=>r.capital),taken=this.s.regions.filter(r=>r.owner===co.id).sort((a,b)=>(Math.abs(a.x-capital.x)+Math.abs(a.y-capital.y))-(Math.abs(b.x-capital.x)+Math.abs(b.y-capital.y)))[0];if(taken){taken.owner='liang';taken.tag='新附';taken.loyalty=27;taken.garrison=180;taken.governor='lu';taken.royal=false;}this.log(`战胜${co.name}，获赔银 800、稳定 +6，${taken?taken.name+'归附': '对方已无可割让城池'}；新附民众忠诚较低。`,'system');}else{this.s.stability=this.clamp(this.s.stability-10);this.s.morale=this.clamp(this.s.morale-12);this.log(`对${co.name}战败，稳定 -10、士气 -12，朝臣要求重整军备。`,'warning');}this.s.war=null;co.war=this.s.invasions.some(q=>q.country===co.id);}}}
  // 边境战事与诸国朝局都在月末自行推进；玩家可以同时面对自己的远征和外敌入侵。
  this.resolveInvasions();
  this.foreignMonth();
  if(this.s.turn>0&&this.s.turn%10===0)this.launchInvasion();
  if(this.s.pregnancy&&this.s.pregnancy.due<=this.s.turn){let p=this.generateNPC('皇室');p.name=this.pick(['昭','承','明'])+this.pick(['宁','安','晏','和','珩']);p.age=0;const partnerId=this.s.pregnancy.partner||this.s.pregnancy.father;p.parents=[this.s.player.id,partnerId];p.office='皇嗣';p.friend=15;p.love=0;p.literature=5;p.military=3;p.art=5;p.location='重华宫';p.bio=`${this.s.player.name}与${this.npc(partnerId).name}之子女，出生于${this.date()}。`;this.s.people.push(p);this.s.children.push(p.id);this.s.pregnancy=null;this.s.stability=this.clamp(this.s.stability+4);this.log(`皇嗣${p.name}降生，稳定 +4，已入重华宫与皇室族谱。`,'system');}
  if(this.s.turn%12===0){this.s.player.age++;for(const p of this.s.people){if(p.dead)continue;p.age++;if(p.age>72&&this.rand()<.14){p.dead=true;if(p.id===this.s.player.id){this.s.lost=true;this.log('女帝驾崩。可在重华宫选择成年皇嗣承继，也可读档或另起一朝。','system');}p.consort=false;p.consort=false;for(const [o,id]of Object.entries(this.s.offices))if(id===p.id)delete this.s.offices[o];this.log(`${p.name}辞世，亲族与旧交前往吊唁，履历已留入家史。`,'world',p.id);this.s.history.unshift({turn:this.s.turn,title:p.name+'辞世',text:`${p.clan}氏，享年${p.age}。${p.bio||''}`});}}
   this.npc(this.s.player.id).age=this.s.player.age;this.examOffer();this.log('新年开科，本届六名应试人才已入礼部名册，最多选三名。','system');
   if(this.s.turn%48===0){this.selectionOffer();this.log('四年一届的选秀开始，新候选人已入掖庭；总待诏超过十五人会按年资遣还。','system');}
  }
  const waiting=this.s.people.filter(p=>p.location==='掖庭'&&!p.consort&&!p.dead);if(waiting.length>15){for(const p of waiting.slice(0,waiting.length-15)){p.location='原籍';p.office='归乡候选';if(this.s.selection)this.s.selection.ids=this.s.selection.ids.filter(id=>id!==p.id);}}
  if(this.s.turn%3===0&&this.s.stories.filter(s=>s.status==='active').length<6){let choices=STORY_DEFS.filter(d=>!d.triggerOnly&&!this.s.stories.some(s=>s.def===d.id));if(!choices.length)choices=STORY_DEFS.filter(d=>!d.triggerOnly&&!d.actors&&!this.s.stories.some(s=>s.def===d.id&&s.status==='active'));if(choices.length){const d=this.pick(choices),st=this.startStory(d.id);this.log(`新奏折：“${d.title}”。此事已在朝中传开。`,'story',st?.actors[0]);}}
  if(this.s.turn%5===0&&this.s.cases.filter(c=>!c.closed).length<4){const p=this.pick(this.adults().filter(p=>!p.consort));this.newCase(this.pick(['私卖官田疑案','军需价银疑案','河堤虚报工料','借官威侵占铺面']),p.id);this.log(`${p.name}卷入一桩新案，刑部已登记，未调查前不能视为定罪。`,'court',p.id);}
  if(this.s.turn%4===0){const r=this.pick(this.s.regions.filter(r=>r.owner==='liang'));if(r){const bad=this.rand()<.5;if(bad){this.s.grain=Math.max(0,this.s.grain-180);r.loyalty=this.clamp(r.loyalty-3);this.log(`${r.name}连日大雨冲坏仓顶，粮 -180、民心 -3。`,'warning');}else{this.s.money+=150;r.prosperity=this.clamp(r.prosperity+3);this.log(`${r.name}集市热闹，额外入税银 150，繁荣 +3。`,'economy');}}}
  this.incidentExpire();
  this.incidentContinuations();
  // 每月朝堂至少有一件新大事；续报会与当月新急报并列，形成能追下去的故事线。
  this.incidentOffer();
  this.s.trained=false;this.s.built=false;this.s.acted={};this.s.courtAP=5;this.s.privateAP=6;this.s.phase='court';
  if(this.s.stability<=0){this.s.lost=true;this.log('朝廷失去控制，本局结束。可以导入旧档，或重新起步。','system');}
  this.financialTrouble();
  if(this.s.stability<=0&&!this.s.lost){this.s.lost=true;this.log('欠饷与叛乱使朝廷失去控制，本局结束。','system');}
  const result=this.finish(`${this.date()}，自动上朝。朝堂行动 5次、下朝行动 6次分别重置；${this.readyStories().length}件故事等待决策。`,'system');
  this.resolveInvestigations();return result;
 }
 suppress(id){const r=this.region(id);if(!r||r.owner!=='rebel')return {ok:false,message:'此地没有叛乱。'};if(this.combat()<500)return {ok:false,message:'战力须达到 500，先整顿武器和训练。'};const c=this.spend({money:240,grain:350});if(!c.ok)return c;const loss=this.int(60,180);this.s.soldiers=Math.max(0,this.s.soldiers-loss);r.owner='liang';r.loyalty=30;this.s.stability=this.clamp(this.s.stability+3);return this.finish(`平定${r.name}，银 -240、粮 -350、士兵 -${loss}；当地恢复税粮，民心 30、稳定 +3。`);}
 static validate(s){
  try{
    const finite=(v,min=0,max=1e15)=>Number.isFinite(v)&&v>=min&&v<=max, record=v=>v&&typeof v==='object'&&!Array.isArray(v), arrays=['people','clans','regions','countries','stories','pending','resolved','logs','cases','builds','treasures','children','appointments','history','invasions'];
   if(!s||s.version!==1||!Number.isInteger(s.turn)||!finite(s.turn,0,23999)||!['court','private'].includes(s.phase)||!arrays.every(k=>Array.isArray(s[k])&&s[k].length<10000)||!['offices','player','flags','relations','acted'].every(k=>record(s[k])))return false;
   if(!['money','grain','wood','iron','horses','soldiers','weapons','seed','uid'].every(k=>finite(s[k]))||!['stability','training','morale','intel'].every(k=>finite(s[k],0,100))||!finite(s.courtAP,0,5)||!finite(s.privateAP,0,6)||![8,12,18].includes(s.tax))return false;
   const ids=new Set(s.people.map(p=>p?.id));if(ids.size!==s.people.length||!ids.has(s.player.id)||!s.people.length||!s.clans.length||!s.countries.length)return false;
   if(!s.people.every(p=>record(p)&&typeof p.id==='string'&&typeof p.name==='string'&&finite(p.age,0,2100)&&Array.isArray(p.parents)&&p.parents.every(id=>ids.has(id)&&id!==p.id)&&Array.isArray(p.recent)))return false;
   if(!['age','literature','military','art'].every(k=>finite(s.player[k]))||!Object.values(s.offices).every(id=>ids.has(id))||!s.children.every(id=>ids.has(id)))return false;
   if(!s.regions.every(r=>r&&typeof r.id==='string'&&finite(r.population)&&finite(r.loyalty,0,100)&&finite(r.prosperity,0,100)&&finite(r.garrison)&&record(r.buildings)&&Object.keys(BUILDINGS).every(k=>Number.isInteger(r.buildings[k])&&finite(r.buildings[k],0,5))))return false;
   if(!s.pending.every(i=>record(i)&&(!i.kind||(i.kind==='incident'&&typeof i.id==='string'&&typeof i.title==='string'&&typeof i.text==='string'&&Array.isArray(i.choices)&&i.choices.length===2&&Number.isInteger(i.created)&&Number.isInteger(i.expires)&&typeof i.resolved==='boolean'))))return false;
    if(!s.countries.every(c=>c&&typeof c.id==='string'&&typeof c.name==='string'))return false;
   if(!s.stories.every(st=>st&&STORY_DEFS.some(d=>d.id===st.def)&&Array.isArray(st.actors)&&st.actors.every(id=>ids.has(id))&&Array.isArray(st.history)&&Number.isInteger(st.stage)&&st.stage>=0&&st.stage<=(st.stages||STORY_DEFS.find(d=>d.id===st.def).stages).length&&finite(st.due)))return false;
   if(!s.builds.every(b=>s.regions.some(r=>r.id===b.region)&&BUILDINGS[b.key]&&finite(b.remaining,1,5)&&finite(b.level,1,5))||!s.cases.every(c=>c&&ids.has(c.suspect)&&finite(c.evidence,0,3)))return false;
   if(s.flags.arrears!==undefined&&!finite(s.flags.arrears))return false;if(s.flags.deficitMonths!==undefined&&(!Number.isInteger(s.flags.deficitMonths)||!finite(s.flags.deficitMonths)))return false;
   for(const c of s.cases){if(c.investigation&&(!record(c.investigation)||!Number.isInteger(c.investigation.due)||!finite(c.investigation.due)||![1,2].includes(c.investigation.gain)))return false;
    if(c.reports!==undefined&&(!Array.isArray(c.reports)||!c.reports.every(r=>record(r)&&Number.isInteger(r.turn)&&finite(r.turn,0,s.turn)&&(r.reporter===null||ids.has(r.reporter))&&typeof r.speaker==='string'&&typeof r.text==='string'&&finite(r.evidence,0,3))))return false;}
   for(const offer of [s.exam,s.selection])if(offer&&(!Array.isArray(offer.ids)||!Array.isArray(offer.chosen)||!offer.ids.every(id=>ids.has(id))||!offer.chosen.every(id=>offer.ids.includes(id))))return false;
   if(s.selection){if(!Array.isArray(s.selection.rejected||[])||!(s.selection.rejected||[]).every(id=>s.selection.ids.includes(id))||!Number.isInteger(s.selection.maxChoices)||!finite(s.selection.maxChoices,0,20)||s.selection.chosen.some(id=>s.selection.rejected.includes(id)))return false;}
   if(s.pregnancy&&(!ids.has(s.pregnancy.partner||s.pregnancy.father)||!finite(s.pregnancy.due)))return false;
    if(s.war&&(!s.countries.some(c=>c.id===s.war.country)||!finite(s.war.remaining,1,3)))return false;
   return true;
   }catch{return false;}
 }
}
if(typeof module!=='undefined')module.exports=LiangGame;

/* 0.4.1 — 在原有治国玩法之上增加 NPC 自主生活；不替换原有任何系统。 */
LiangGame.prototype.ensureLifeProfile = function(p){
  if(!p || p.dead) return null;
  if(!p.life){
    const label=p.personality||'',traits={initiative:48,sociability:48,empathy:48,caution:48,ambition:48,attachment:48};
    if(/温柔|细腻|体贴|慷慨/.test(label)){traits.empathy+=23;traits.attachment+=17;}
    if(/清冷|寡言|孤僻/.test(label)){traits.sociability-=20;traits.caution+=18;}
    if(/果决|强势|好胜/.test(label)){traits.initiative+=18;traits.ambition+=22;}
    if(/圆滑|机敏|精明/.test(label)){traits.sociability+=12;traits.caution+=10;traits.ambition+=10;}
    if(/守礼|谨慎|沉稳|克制/.test(label)){traits.caution+=24;traits.initiative-=7;}
    for(const k of Object.keys(traits))traits[k]=this.clamp(traits[k]+this.int(-5,5));
    const goalMap={
      xu:['功成名就','求知创作'],jiang:['家族兴盛','功成名就'],xie:['自由自在','情感归属'],
      ye:['家族兴盛','功成名就'],'ye-zhen':['家族兴盛','功成名就'],'ye-jin':['情感归属','求知创作'],
      lu:['功成名就','自由自在'],pei:['求知创作','功成名就'],shen:['功成名就','安稳一生']
    };
    const goals=goalMap[p.id]||[p.hobby==='经史'?'求知创作':this.pick(['安稳一生','自由自在','家族兴盛']),this.pick(['情感归属','求知创作','功成名就'])];
    p.life={traits,goal:goals[0],secondaryGoal:goals[1],mood:60,stress:12,progress:0,lastAction:'',repeat:0,memories:[],decision:null};
  }
  p.life.traits=p.life.traits||{};p.life.memories=p.life.memories||[];
  p.life.mood=this.clamp(p.life.mood??60);p.life.stress=this.clamp(p.life.stress??12);
  return p.life;
};
LiangGame.prototype.autonomousLives = function(){
  this.s.lifeChronicle=this.s.lifeChronicle||[];
  const living=this.alive().filter(p=>!p.dead),highlights=[];
  for(const p of living){
    const life=this.ensureLifeProfile(p);if(!life)continue;
    const t=life.traits;
    const pool=this.alive().filter(q=>q.id!==p.id&&!q.dead);
    const kin=pool.filter(q=>this.related(p.id,q.id)||p.spouse===q.id);
    const eligible=pool.filter(q=>q.age>=18&&p.age>=18&&!p.consort&&!q.consort&&!p.spouse&&!q.spouse&&!this.related(p.id,q.id));
    const targetPool=pool.filter(q=>!this.related(p.id,q.id));
    const target=targetPool.length?this.pick(targetPool):null;
    const bond=target?this.bond(p.id,target.id):{friend:0,love:0,label:'相识'};
    const actions=[];
    const add=(id,label,weight,reason=[])=>{if(weight>0)actions.push({id,label,weight,reason});};
    const goalWeight=life.goal==='功成名就'?t.ambition*.12+t.initiative*.06:life.goal==='家族兴盛'?t.attachment*.09:life.goal==='情感归属'?t.attachment*.13+t.empathy*.06:life.goal==='自由自在'?t.initiative*.07+(100-t.caution)*.07:life.goal==='求知创作'?(p.hobby==='经史'||p.hobby==='笔墨'?16:8):t.caution*.1;
    add('pursue','为人生抱负做准备',4+goalWeight+t.initiative*.035,['人生抱负','主动性']);
    add('hobby','做自己喜欢的事',5+(p.hobby?5:0)+t.caution*.025+life.stress*.045,['个人喜好','当前压力']);
    add('rest','暂时歇一歇',2+life.stress*.18+(100-life.mood)*.04+t.caution*.025,['压力','情绪']);
    if(p.age<18)add('study','读书或学习',7+t.ambition*.07+t.caution*.035,['年龄阶段']);
    else if(p.office&&p.office!=='候补官员'&&p.office!=='地方士人'&&p.office!=='闲居')add('duty','处理手头事务',4+t.ambition*.07+t.caution*.04,['身份职责','抱负']);
    if(kin.length)add('family','探望家人',3+t.attachment*.085+t.empathy*.05,['亲缘','依恋倾向']);
    if(target){
      const r=this.bond(p.id,target.id);
      add('visit','主动拜访某人',2+t.sociability*.105+t.attachment*.05+r.friend*.025,['社交性','双方交情']);
      add('letter','写信问候',1+t.attachment*.095+t.empathy*.05+r.friend*.03,['依恋倾向','共情度']);
      if(r.friend<0)add('reconcile','试着修复关系',2+t.empathy*.1+t.attachment*.06+Math.abs(r.friend)*.035,['共情度','旧怨']);
      if(r.friend<-12||life.stress>65)add('avoid','暂时回避某人',1+t.caution*.08+Math.abs(Math.min(0,r.friend))*.04,['谨慎度','关系压力']);
      if(r.friend<-5||life.stress>48)add('argue','因旧事发生争执',.5+t.ambition*.02+life.stress*.04+Math.abs(Math.min(0,r.friend))*.025,['争胜心','旧怨']);
      if(eligible.some(q=>q.id===target.id))add('romance','试探一段亲近关系',1+t.attachment*.055+t.sociability*.025+Math.max(0,r.friend)*.06+(this.bond(target.id,p.id).friend>0?3:0),['依恋倾向','关系基础']);
    }
    for(const a of actions)if(a.id===life.lastAction)a.weight*=Math.max(.2,.45/(1+life.repeat*.75));
    const total=actions.reduce((n,a)=>n+a.weight,0);if(!total)continue;
    let roll=this.rand()*total,chosen=actions[actions.length-1];
    for(const a of actions){roll-=a.weight;if(roll<=0){chosen=a;break;}}
    life.decision={turn:this.s.turn,action:chosen.id,label:chosen.label,reasons:chosen.reason,probability:chosen.weight/total};
    const q=target,familyTarget=kin.length?this.pick(kin):null;let line='';
    switch(chosen.id){
      case'pursue': life.progress=this.clamp(life.progress+this.int(4,9)+t.ambition*.025);life.stress=this.clamp(life.stress+2);line=p.name+'为“'+life.goal+'”忙了一阵，把搁置许久的计划重新写了下来。';break;
      case'hobby': life.stress=this.clamp(life.stress-8);life.mood=this.clamp(life.mood+5);if(p.hobby==='骑射')p.military=this.clamp((p.military||0)+1);else if(p.hobby==='琴艺'||p.hobby==='花草')p.art=this.clamp((p.art||0)+1);else p.literature=this.clamp((p.literature||0)+1);line=p.name+'忙完手头的事，抽空'+({笔墨:'写了几页字',经史:'翻了半卷旧书',琴艺:'独自试了新曲',弈棋:'摆了一局棋',骑射:'去校场练了几箭',花草:'修剪了窗边花木',商道:'核了几笔旧账',小动物:'给院里的猫添了些吃食',戏曲:'听了一折旧戏',烹茶:'煮了一壶新茶'}[p.hobby]||'做了些喜欢的事')+'。';break;
      case'rest': life.stress=this.clamp(life.stress-12);life.mood=this.clamp(life.mood+4);line=p.name+'推掉一桩不急的邀约，在住处安静待了一日。';break;
      case'study': life.progress=this.clamp(life.progress+5);p.literature=this.clamp((p.literature||0)+1);line=p.name+'在书案前坐了大半日，把前几日没弄懂的问题重新查了一遍。';break;
      case'duty': life.progress=this.clamp(life.progress+4);life.stress=this.clamp(life.stress+3);if(p.admin!==undefined)p.admin=this.clamp(p.admin+1);line=p.name+'把手头差事逐件理清，最后一份文书送出去时，天已经暗了。';break;
      case'family': if(familyTarget){this.changeBond(p.id,familyTarget.id,2,0,'亲属');line=p.name+'去看了家人'+familyTarget.name+'。本来只说坐一会儿，临走时又替对方把一件小事办妥了。';}break;
      case'visit': if(q){this.changeBond(p.id,q.id,3,0,'相识');line=p.name+'去拜访'+q.name+'，谈起近况，散场时又多留了一会儿。';}break;
      case'letter': if(q){this.changeBond(p.id,q.id,2,0,'旧识');line=p.name+'给'+q.name+'写了一封信。信里说的都是近来琐事，真正想问的那句话，却在落笔前又删掉了。';}break;
      case'reconcile': if(q){this.changeBond(p.id,q.id,5,0,'和解中');line=p.name+'终于主动找'+q.name+'说了几句话。两人没有立刻和好，但僵着的场面松动了一些。';}break;
      case'avoid': if(q){this.changeBond(p.id,q.id,-1,0,'疏远');line=p.name+'听说'+q.name+'也在场，便改了原定的行程。';}break;
      case'argue': if(q){this.changeBond(p.id,q.id,-6,0,'有嫌隙');life.mood=this.clamp(life.mood-7);line=p.name+'与'+q.name+'因为一件没说清的旧事起了争执，散场后谁也没先回头。';}break;
      case'romance': if(q){this.changeBond(p.id,q.id,3,5,'心意渐近');line=p.name+'找了个由头与'+q.name+'多说了几句话。旁人没觉得有什么不同，只有他自己记了很久。';}break;
    }
    if(!line)continue;
    if(life.lastAction===chosen.id)life.repeat++;else life.repeat=0;life.lastAction=chosen.id;
    const partner=chosen.id==='family'?familyTarget:(['visit','reconcile','argue','romance'].includes(chosen.id)?q:null);life.memories.unshift({turn:this.s.turn,text:line,action:chosen.id,target:partner?.id||(['letter','avoid'].includes(chosen.id)?q?.id:null),shared:!!partner,importance:['argue','reconcile','romance'].includes(chosen.id)?3:1});life.memories=life.memories.slice(0,16);
    this.record(p,line);
    if(partner&&partner.id!==p.id){
      const otherLife=this.ensureLifeProfile(partner);
      const otherText=chosen.id==='argue'?p.name+'与'+partner.name+'因旧事起了争执，双方都没有立刻让步。':chosen.id==='reconcile'?p.name+'主动来谈旧事，两人总算把话说开了一些。':chosen.id==='romance'?p.name+'今日来访，两人比往常多说了几句话。':p.name+'今日去探望'+partner.name+'，临走前还替对方办妥了一件小事。';
      otherLife.memories.unshift({turn:this.s.turn,text:otherText,action:'social',target:p.id,shared:true,importance:['argue','reconcile','romance'].includes(chosen.id)?3:1});otherLife.memories=otherLife.memories.slice(0,16);this.record(partner,otherText);
    }
    if(this.rand()<.025)highlights.push(line);
  }
  for(const p of this.alive()){
    const l=this.ensureLifeProfile(p);if(!l)continue;
    l.stress=this.clamp(l.stress-2);l.mood=this.clamp(l.mood+(l.mood<55?2:-1));
  }
  if(highlights.length){
    const text=highlights.slice(0,4).join(' ');
    this.s.lifeChronicle.unshift({turn:this.s.turn,date:this.date(),text});
    this.s.lifeChronicle=this.s.lifeChronicle.slice(0,80);
    this.log('人间近况：'+text,'world');
  }
  return living.length;
};
const __oldNextTurnLife=LiangGame.prototype.nextTurn;
LiangGame.prototype.nextTurn=function(){
  const result=__oldNextTurnLife.call(this);
  if(result&&result.ok)this.autonomousLives();
  return result;
};


/* 0.8.0 — NPC-led conversations: complete scenes, shared memories and natural endings. */
LiangGame.prototype.conversationScenes=function(p){
 const scripts={
 xu:[
  ['祖父的旧稿','书案旁的旧稿','内阁值房 · 午后','许知衡将案头一摞公文挪开，露出压在下面的一册旧稿。纸页边缘已经发黄，几处批注却仍然清楚。','“这是祖父留下的。小时候嫌他批注太多，读一页书，旁边能写半页话。如今再看，倒觉得那些话比正文还要紧。”','“这一句我从前一直不赞同。近来重新核过旧档，才发现是我当年看得太浅。”'],
  ['书院旧友','一封旧友来信','内阁值房 · 傍晚','许知衡手边放着一封拆开的信，旁边压着一张未写完的回笺。','“书院里的一位旧友来信，说他如今在地方做县学教谕。信里抱怨学生难教，末了又说，还是愿意再教十年。”','“当年我们都觉得入仕才算有用。如今想来，各人能把一件事做好，也不坏。”']
 ],
 jiang:[
  ['经筵讲义','讲义上的一处改动','崇文殿 · 午后','姜禹瀛把一册新修的讲义放在桌上，几页纸间夹着细窄的书签。','“这几页臣改了三遍。原先照着旧注讲，句句都没有错，可讲完之后，未必有人知道该怎么做。”','“臣如今愈发觉得，读书不难，难的是知道什么时候不能只照书上办。”'],
  ['旧宅雨声','一场旧日的雨','含章殿外 · 雨后','雨刚停，檐角还在滴水。姜禹瀛站在廊下，看了一会儿庭中积水。','“臣年轻时住过一处旧宅，屋檐漏雨。每逢这样的天气，书案总要挪来挪去。”','“后来搬了许多次家，反倒记得那间最旧的屋子。人年纪大了，记性有时很不讲道理。”']
 ],
 xie:[
  ['值房的白猫','又闯祸的白猫','东厂值房 · 午后','谢无咎倚着窗边，案卷上趴着一只白猫。猫尾巴压住半页纸，他也没急着赶。','“它今早把一整碟鱼干拖到了窗台上，自己倒只吃了一口。奴才问它为何挑食，它自然是不肯答的。”','“不过它近来认得路了。每日这个时辰都来，倒比有些人守时。”'],
  ['宫门外的消息','一件尚未查实的小事','宫门值房 · 入夜','谢无咎今日没有带平日那副散漫神情，只将一张折得很小的纸收进袖中。','“外头有件小事，暂时还没有查实。奴才不愿拿半句风声来扰您，等查清楚了，再把前因后果一并送来。”','他停了一下，又恢复了笑意：“今日就不说这些了。值房那只猫倒是有了新本事，已经会自己推门。”']
 ],
 ye:[
  ['叶令仪习字','小女儿寄来的字','户部值房 · 午后','叶承筠从袖中取出一张折得方方正正的纸。纸上只写了一个“叶”字，最后一笔拖出了格子。','“小女儿近来学写字，昨日非要把这张送来。夫人说不能夸得太早，免得她往后每回都只写一个字交差。”','“家中三个孩子，倒是她最不怕我。写坏了也敢送来，写好了更要追着人看。”'],
  ['夫人的安排','叶家的家事','宫中廊下 · 日暮','叶承筠说起家中时，语气比议政时松快一些。他没有急着谈朝中事务。','“夫人近来把家中几处人事都重新排了。臣有时觉得她管得太细，她倒说，若真等出了纰漏再补，便晚了。”','“她说得有道理的时候不少，只是当面承认，总要费些工夫。”']
 ],
 'ye-jin':[
  ['母亲寄来的家书','母亲的家书','御花园 · 午后','叶锦把一封拆开的家书放在石桌上，信纸被仔细抚平，边角没有一点折痕。','“母亲来信了，问的还是衣裳够不够、宫里住得惯不惯。她总是这样，真正想问的话反倒不写在信上。”','“我回了好几句，说花开得好，说近来天气暖。至于别的……等下回再想想怎么写吧。”'],
  ['妹妹的涂鸦','一张画得不太像的画','坤宁宫偏殿 · 午后','叶锦从书页里抽出一张小纸，上面画着两个人和一只圆滚滚的鸟，旁边歪歪扭扭写着他的名字。','“令仪寄来的。她说画的是我和兄长，可我怎么看都觉得，画里那个高个子把我画得太矮了。”','“我本来想回信说她画得不好，后来想想，还是夸一句吧。她大概等着呢。”']
 ],
 'ye-zhen':[
  ['叶锦的近况','一封写得很短的信','宫中书房 · 午后','叶桢将一封家书折好，收进袖中。信上的字迹工整，只是比往常短了许多。','“叶锦近来回信少了。我知道宫里有宫里的规矩，也不该事事过问，可他从小就不擅长把烦心事写出来。”','“我会再写一封。问得太紧，他又要嫌我多管闲事。”'],
  ['兄弟小时候','小时候的旧事','宫中回廊 · 傍晚','叶桢经过回廊时停了一下，像是想起很久以前的事。','“小时候叶锦总跟在我后头。明明是他先闯祸，最后却总是我替他向母亲解释。”','“如今倒好，他在宫里，我在家中，各自都觉得对方不肯说实话。”']
 ],
 lu:[
  ['受伤老兵','营里的老兵','兵营外 · 午后','陆景明刚从兵营回来，靴边还沾着泥。他把一张药钱清单放到桌上，最末一行被人添了几笔。','“上回受伤的老兵已经能下地了，就是走得慢。营里几个年轻的轮着替他搬饭，他嘴上嫌他们多事，饭却一口没落下。”','“军中总说伤好便归队，可有些人要先学会好好走路。这个也得算进军医的账里。”'],
  ['校场的新兵','校场上的新面孔','西校场 · 午后','陆景明说起校场时，手指在桌面上敲了两下，像是在数人。','“新来的几个兵，力气倒不小，就是总想一上来便拉满弓。我让他们先练站姿，结果有人站了半个时辰，回去说腿比肩膀还疼。”','“年轻时我也这样。总觉得快些便是本事，后来才知道，能稳稳当当地做完一件事更难。”']
 ],
 pei:[
  ['御史台的旧案','一份没有结清的旧卷','都察院值房 · 午后','裴照微带来一页旧案抄录，纸上只标了一个名字，旁边没有写结论。','“这案子当年没查完。臣重看时发现少问了一个人。如今再查，未必还能找到证人，但至少不该把疑点当作没有发生。”','“规矩若只用来约束别人，便算不得规矩。”'],
  ['叔父旧事','不愿回避的家事','都察院外 · 雨后','裴照微今日没有带弹章，只在廊下站了一会儿。雨水顺着瓦当落下，地上积着一小片水。','“当年写那份结案文书的人，是臣的叔父。臣不愿替他遮掩，也不想因为是自家人，便先认定他有错。”','“所以才一直留着那份卷宗。若有一天查清了，至少能给当年的当事人一个交代。”']
 ]
 };
 const hobbies={
  琴艺:['新学的曲子','一支没练熟的曲子','偏厅 · 午后','琴案上放着一页新谱，末尾几处音符被反复圈了起来。','“这支曲子练了几日，偏偏最后两句总弹不顺。今日越想弹好，越容易错。”'],
  笔墨:['一页旧字','写坏的一页字','书房 · 午后','案上摊着几张练字的纸，最上面一张被墨点染坏了。','“今日临帖时，发现自己总把同一个字写得太紧。越想改，落笔越不自然。”'],
  经史:['一段旧注','读到一段旧注','书房 · 午后','他在书页边写了两行批注，旁边另抄着一段不同版本的注释。','“读到一段旧注，注书的人和原作者争了几百字。看着看着，倒觉得两边都有道理。”'],
  骑射:['校场的新弓','校场送来的新弓','校场 · 午后','他提到新弓时，手指下意识比了个拉弦的动作。','“校场新送来一张弓，弓身比旧的轻，拉起来却更费劲。几个年轻人不服气，非要比试。”'],
  商道:['铺子里的新账法','一间铺子的新账法','京城东市 · 午后','他拿出一张小小的账纸，上面分列着现银、赊账和货物损耗。','“城东有家铺子换了账法，把赊账和现银分开记。看着繁琐，月底倒省了不少争执。”'],
  弈棋:['一盘残局','没有下完的残局','偏厅 · 午后','棋盘上还留着昨日那盘残局，黑白棋子都没有收起。','“看着像是只差一步，真落子时才发现前面有三处都走不通。”'],
  花草:['窗下的新芽','窗下冒出的新芽','庭院 · 午后','窗下那盆花又冒了新芽。前几日还以为养不活，今日一看，倒是自己多操心了。','“养花有时也得忍住不管。我原想着把它挪到日头好的地方，园丁却说先别动。”'],
  小动物:['廊下的小猫','廊下新来的小猫','回廊 · 午后','廊下有只小猫最近不怕人了。昨日还躲在柱子后，今日已经敢在门边睡觉。','“它起初见人就跑，后来发现没人赶它，便一天比一天大胆。”']
 };
 if(scripts[p.id])return scripts[p.id].map(s=>({topic:s[0],title:s[1],setting:s[2],paragraphs:[{kind:'stage',text:s[3]},{kind:'speech',text:s[4]},{kind:'speech',text:s[5]}]}));
 const h=hobbies[p.hobby];if(h)return [{topic:h[0],title:h[1],setting:h[2],paragraphs:[{kind:'stage',text:h[3]},{kind:'speech',text:h[4]},{kind:'speech',text:'“日子大多是这样过的。真正记得住的，未必是什么大事。”'}]}];
 return [{topic:'近日的见闻',title:'最近的一点见闻',setting:p.location||'宫中',paragraphs:[{kind:'stage',text:p.name+'今日没有急着谈公事，像是想起了一件寻常小事。'},{kind:'speech',text:'“近日遇见一件小事，让我想了好一会儿。说出来不算什么大事，只是一直没找到合适的时候提起。”'}]}];
};
LiangGame.prototype.lifeConversationScene=function(p,life){
 const m=(life.memories||[]).find(x=>x.shared&&this.s.turn-(x.turn||0)<=1&&['family','visit','reconcile','argue','romance','social'].includes(x.action)&&x.target);
 if(!m)return null;const other=this.npc(m.target);if(!other||other.dead)return null;
 const topic=m.action==='argue'?'一桩不快':m.action==='reconcile'?'一次和解':m.action==='romance'?'近日的往来':m.action==='family'?'家中近况':'一位旧识';
 const opening=m.action==='argue'?'“近来我和'+other.name+'有些不愉快。说到底也不是什么大事，只是有句话一直没能说开。”':m.action==='reconcile'?'“我前些日子找'+other.name+'说了说旧事。没有一下子和好，不过总算不像从前那样僵着了。”':m.action==='family'?'“前几日去看了'+other.name+'。原以为只坐一会儿，最后倒把家里的琐事说了许多。”':'“前些日子与'+other.name+'见了一面。本来只是问候几句，后来不知怎么，竟聊了很久。”';
 const follow=m.action==='argue'?'“我还没想好要不要再提。若只是争个输赢，倒没什么意思；可若一直不说，也不见得就过去了。”':m.action==='reconcile'?'“有些关系不是一句话就能修好。至少这回，我们都愿意先听对方把话说完。”':'“我原以为没什么可说的，真坐下来才发现，平日里那些小事也值得记一记。”';
 return {topic,title:m.action==='argue'?'还没说开的话':m.action==='family'?'家中近况':'近日的一次往来',setting:'近日 · 人物近况',source:'life',paragraphs:[{kind:'stage',text:'他今日提起了近来的一次往来。说起对方时，没有刻意避开，也没有把事情说得很重。'},{kind:'speech',text:opening},{kind:'speech',text:follow}]};
};
LiangGame.prototype.createConversation=function(p,tier){
 const life=this.ensureLifeProfile(p),history=p.dialogueMemory||[],used=history.filter(m=>this.s.turn-(m.turn||0)<=2).map(m=>m.topic);
 if(p.friend<=-60)return {topic:'君臣分寸',title:'一段简短的会面',setting:p.location||'宫中',paragraphs:[{kind:'stage',text:p.name+'听完来意，仍按礼数行礼，只是没有像从前那样多作停留。'},{kind:'speech',text:'“若是公事，臣会照章办妥。私下的闲话，今日便不多说了。”'}],turn:this.s.turn,status:'complete',tier};
 if(life.stress>=90)return {topic:'手头事务',title:'暂时抽不开身',setting:p.location||'宫中',paragraphs:[{kind:'stage',text:p.name+'手边还有几件事情未处理完，见你到来，先将案上的纸收拢。'},{kind:'speech',text:'“今日手头实在有些忙乱，怕是不能好好说话。等事情理顺了，再来向您请安。”'}],turn:this.s.turn,status:'complete',tier};
 const scenes=this.conversationScenes(p),dynamic=this.lifeConversationScene(p,life);let scene=dynamic&&!used.includes(dynamic.topic)?dynamic:null;
 if(!scene){let candidates=scenes.filter(x=>!used.includes(x.topic));if(!candidates.length){const last=history.slice(-1)[0];candidates=scenes.filter(x=>x.topic!==last?.topic);}scene=this.pick(candidates.length?candidates:scenes);}
 return {topic:scene.topic,title:scene.title,setting:scene.setting,paragraphs:scene.paragraphs,turn:this.s.turn,status:'complete',tier,source:scene.source||'authored'};
};
const __interactBeforeNoChoice=LiangGame.prototype.interact;
LiangGame.prototype.interact=function(id,kind){
 if(kind!=='chat')return __interactBeforeNoChoice.call(this,id,kind);
 const p=this.npc(id);if(!p||p.dead)return {ok:false,message:'此人无法召见。'};
 if((p.dialogueMemory||[]).some(m=>m.turn===this.s.turn))return {ok:false,message:'本月已经与此人闲谈过，下月再来吧。'};
 const paid=this.spend({},'private');if(!paid.ok)return paid;
 this.s.acted[id+':chat']=true;const scene=this.createConversation(p,this.dialogueTier(p));
 p.dialogueSession=scene;p.chatCount=(p.chatCount||0)+1;
 p.dialogueMemory=[...(p.dialogueMemory||[]),{turn:this.s.turn,topic:scene.topic,title:scene.title,source:scene.source||'authored'}].slice(-12);
 this.ensureLifeProfile(p).lastConversationTurn=this.s.turn;
 this.record(p,'与女帝闲谈，谈及'+scene.topic+'。');this.log('与'+p.name+'闲谈：'+scene.title+'。','action',id);
 return {ok:true,message:p.name+'今日与你闲谈。',dialogue:{id}};
};
delete LiangGame.prototype.replyDialogue;

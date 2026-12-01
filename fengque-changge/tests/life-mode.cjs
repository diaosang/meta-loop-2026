const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'..','life-mode.js'),'utf8');
const cut=source.indexOf('const css=`');
assert(cut>0,'simulation section exists');
const engine=source.slice(0,cut)+'window.LiangLifeMode={LifeGame,TRAITS,GOALS,HOBBIES};})();';
const people=[
['xu','许知衡',21,'许','首辅','清冷克制','笔墨'],['jiang','姜禹瀛',37,'姜','太傅','严肃守礼','经史'],['xie','谢无咎',26,'无','东厂提督','笑里藏刀','小动物'],['ye','叶承筠',35,'叶','户部尚书','圆滑务实','商道'],['ye-zhen','叶桢',18,'叶','叶氏继承人','沉稳果决','弈棋'],['ye-jin','叶锦',18,'叶','皇后','温柔识局','琴艺'],['lu','陆景明',23,'陆','兵部尚书','明朗直率','骑射'],['pei','裴照微',28,'裴','左都御史','清正倔强','经史'],['shen','沈听澜',24,'沈','工部尚书','精明慷慨','商道']
].map(([id,name,age,clan,office,personality,hobby])=>({id,name,age,clan,office,personality,hobby,color:'#81917f',bio:'测试人物',parents:[]}));
const context=vm.createContext({window:{},CORE_PEOPLE:people,Date,Math,JSON,Object,Array,Set,Number,String,Boolean,RegExp,localStorage:{getItem(){return null;},setItem(){},removeItem(){}}});
vm.runInContext(engine,context);
const {LifeGame}=context.window.LiangLifeMode;
const game=new LifeGame();game.s.seed=20261201;
assert(game.s.people.length>=14,'main and supporting cast exists');
assert(game.person('ye-jin')&&game.person('ye-sister'),'key Ye family members retained');
for(const p of game.s.people){assert.equal(Object.keys(p.traits).length,6);assert(p.goal&&p.secondGoal);}
let acted=0;for(let i=0;i<12;i++)acted+=game.advance();
assert.equal(game.s.turn,12);assert(acted>=120,'NPCs perform monthly autonomous actions');
const reverse=game.rel('ye','xu')?.affection||0;game.change('xu','ye',{affection:8});assert.equal(game.rel('ye','xu')?.affection||0,reverse,'relationships are directional');
const before=game.rel('xu','ye')?.trust||0;game.event('test','测试事件','验证玩家选择。',['xu','ye'],[['当面说开',{trust:6},'两人把话说开。']]);const ev=game.s.events.find(e=>e.status==='pending');assert(ev&&game.choose(ev.id,0));assert((game.rel('xu','ye')?.trust||0)>=before,'event choice changes relationship');
const saved=JSON.parse(game.export()),restored=new LifeGame(saved);assert.equal(restored.s.turn,12);assert.equal(restored.s.people.length,game.s.people.length);assert.equal(restored.s.relations.length,game.s.relations.length);
const family=restored.person('ye');const wife=restored.person('ye-wife');assert.equal(family.spouse,'ye-wife');assert.equal(wife.spouse,'ye');
console.log(JSON.stringify({ok:true,initialPeople:game.s.people.length,turn:game.s.turn,autonomousActions:acted,events:game.s.events.length,relationships:game.s.relations.length},null,2));
const long=new LifeGame();long.s.seed=20261202;for(let i=0;i<360;i++)long.advance();
const marriages=long.s.people.filter(p=>p.spouse&&p.id<p.spouse).length;
assert.equal(long.s.turn,360);assert(long.s.chronicle.length<=160);assert(long.s.events.filter(e=>e.status==='pending').length<=6);
assert(marriages>=1,'long-running NPC simulation can form marriages');
console.log(JSON.stringify({longRunYears:30,turn:long.s.turn,people:long.s.people.length,marriages,children:long.s.people.filter(p=>p.id.startsWith('child-')).length,pending:long.s.events.filter(e=>e.status==='pending').length},null,2));

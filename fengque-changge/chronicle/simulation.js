'use strict';

class PalaceChronicle {
  constructor(data, seed, save = null) {
    this.data = data;
    this.templates = Object.fromEntries(data.events.map(event => [event.id, event]));
    this.actions = Object.fromEntries(data.actions.map(action => [action.id, action]));
    this.choiceSets = Object.fromEntries(data.choiceSets.map(set => [set.id, set.choices]));
    this.agendas = Object.fromEntries(data.agendas.map(agenda => [agenda.id,agenda]));
    if (save) {
      this.state = save;
      this.state.agenda ??= {active:'', actionTurn:-1, cases:[]};
      return;
    }
    this.state = {
      version: data.version, turn: 0, rng: (seed >>> 0) || 1, nextPerson: 1, nextEntry: 1,
      people: data.people.map(person => this.makePerson(person, 0)),
      relations: structuredClone(data.relations), entries: [], notes: [], cooldowns: {},
      agenda: {active:'', actionTurn:-1, cases:[]},
      families: [...new Set(data.people.map(person => person.clan))].map(clan => ({
        clan, wealth: 40, renown: 20, heir: '', legacies: []
      }))
    };
    this.family('叶').heir = 'ye';
    this.byId('ye-jin').mood = -14;
    this.byId('shen').mood = -9;
    this.event('opening', this.byId('ye-jin'), this.byId('shen'), null, 70);
    this.event('old-mark', this.byId('jiang'), this.byId('ye'), null, 27);
    this.note('hall', '苏婉试了新曲', '散席以后，她把新谱唱给何昭听。', 'daily', ['su-wan','he-zhao']);
  }

  makePerson(definition, turn) {
    const { memory, ...person } = structuredClone(definition);
    return {
      ...person, startAge: person.age, joined: turn, alive: true, mood: 0, health: 88,
      progress: 0, endowments: 0, lastAction: '', recentTarget: '', scene: 'garden',
      marriedAt: person.spouse ? turn : null, lastBirth: null, died: null, secretKnown: false,
      memories: memory ? [{turn, text: memory}] : [], legacies: [], partnerHistory: person.spouse ? [person.spouse] : []
    };
  }

  static validSave(save, version) {
    if (save?.version !== version || !Number.isInteger(save.turn) || save.turn < 0 ||
        !Number.isInteger(save.rng) || save.rng < 1 || !Number.isInteger(save.nextPerson) ||
        !Number.isInteger(save.nextEntry) || !save.cooldowns ||
        !Array.isArray(save.people) || !save.people.length) return false;
    return save.people.every(person => person && typeof person.id === 'string' &&
      typeof person.name === 'string' && Array.isArray(person.traits) && person.traits.length === 6 &&
      person.traits.every(value => Number.isFinite(value) && value >= 0 && value <= 100) &&
      Array.isArray(person.parents) && Array.isArray(person.memories) && Array.isArray(person.interests) &&
      Array.isArray(person.legacies) && Array.isArray(person.partnerHistory)) &&
      ['relations','entries','notes','families'].every(key => Array.isArray(save[key]));
  }

  random() {
    // Xorshift32 uses the same unsigned state in JavaScript and C#.
    let n = this.state.rng;
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    this.state.rng = n >>> 0;
    return this.state.rng / 4294967296;
  }

  integer(min, max) { return min + Math.floor(this.random() * (max - min + 1)); }

  weighted(candidates, weight) {
    const weights = candidates.map(weight);
    let draw = this.random() * weights.reduce((sum, value) => sum + value, 0);
    return candidates.find((_, index) => (draw -= weights[index]) < 0) ?? candidates.at(-1);
  }

  byId(id) { return this.state.people.find(person => person.id === id); }
  living() { return this.state.people.filter(person => person.alive); }
  family(clan) { return this.state.families.find(family => family.clan === clan); }

  age(person) {
    return person.startAge + Math.floor(((person.died ?? this.state.turn) - person.joined) / 12);
  }

  date(turn = this.state.turn) {
    const offset = this.data.startMonth - 1 + turn;
    const month = offset % 12 + 1;
    return {year: this.data.startYear + Math.floor(offset / 12), month, season: Math.floor((month - 1) / 3)};
  }

  relation(a, b, create = false) {
    const edge = this.state.relations.find(item => (item.a === a && item.b === b) || (item.a === b && item.b === a));
    if (edge || !create) return edge ?? {affinity: 24, trust: 30, contacts: 0, last: -100};
    const current = {a,b,affinity:24,trust:30,contacts:0,last:-100};
    this.state.relations.push(current);
    return current;
  }

  changeRelation(edge, affinity, trust) {
    edge.affinity = PalaceChronicle.clamp(edge.affinity + affinity);
    edge.trust = PalaceChronicle.clamp(edge.trust + trust);
  }

  memory(person, text) {
    if (!person) return;
    person.memories.unshift({turn:this.state.turn,text});
    person.memories.length = Math.min(person.memories.length, 12);
  }

  note(scene, title, text, type, actors = []) {
    this.state.notes.unshift({turn:this.state.turn,scene,title,text,type,actors});
    this.state.notes.length = Math.min(this.state.notes.length, 180);
  }

  format(text, a, b, c) {
    return text.replace(/\{([ABC])\}/g, (_, key) =>
      ({A:a?.name,B:b?.name,C:c?.name})[key] ?? '来客');
  }

  event(id, a, b = null, c = null, priority = 0) {
    const template = this.templates[id];
    const actors = [a,b,c].filter(Boolean).map(person => person.id);
    const entry = {
      id:this.state.nextEntry++, template:id, turn:this.state.turn,
      actors, priority, text:this.format(template.text,a,b,c), result:'', choice:-1, accepted:null
    };
    this.state.entries.unshift(entry);
    this.state.entries.length = Math.min(this.state.entries.length, 240);
    if (template.type !== 'life' || template.choiceSet !== 'witness') {
      const key = id + ':' + [...actors].sort().join('|');
      this.state.cooldowns[key] = this.state.turn + template.cooldown;
    }
    return entry;
  }

  resolve(id, choiceIndex) {
    const entry = this.state.entries.find(item => item.id === id);
    if (!entry || entry.result) return null;
    const template = this.templates[entry.template];
    const choice = this.choiceSets[template.choiceSet][choiceIndex];
    if (!choice) return null;
    const [a,b] = entry.actors.map(person => this.byId(person));
    const edge = b ? this.relation(a.id,b.id,true) : null;
    const chance = choice.acceptance + (edge ? (edge.trust - 50) * .45 : 0) +
      (a.traits[0] - 50) * .18 - ((b?.traits[3] ?? 50) - 50) * .28 + a.mood * .18;
    const accepted = choice.acceptance === 100 || this.random() * 100 < PalaceChronicle.clamp(chance, 10, 94);
    entry.choice = choiceIndex;
    entry.accepted = accepted;
    entry.result = accepted ? this.format(choice.result,a,b) :
      a.name + '婉拒了这次安排，想等自己准备好再开口。';
    if (accepted) {
      if (edge) this.changeRelation(edge,choice.affinity,choice.trust);
      a.mood = PalaceChronicle.clamp(a.mood + choice.mood,-50,50);
      if (b) b.mood = PalaceChronicle.clamp(b.mood + choice.mood,-50,50);
      a.progress = PalaceChronicle.clamp(a.progress + (choice.progress ?? 0));
      if (choice.legacy) this.archive(entry,a,b);
    } else {
      a.mood = PalaceChronicle.clamp(a.mood - 2,-50,50);
    }
    this.memory(a, entry.result);
    if (b) this.memory(b, entry.result);
    this.note(template.scene,template.title,entry.result,template.type,entry.actors);
    return entry;
  }

  archive(entry,a,b) {
    const legacy = {turn:this.state.turn, text:entry.text, actors:entry.actors};
    for (const clan of new Set([a.clan,b?.clan].filter(Boolean))) {
      const list = this.family(clan).legacies;
      list.unshift(legacy);
      list.length = Math.min(list.length,12);
    }
    if (entry.template === 'secret' && b) b.secretKnown = true;
  }

  agendaAvailable() {
    return this.data.agendas.filter(agenda =>
      agenda.actors.every(id => this.byId(id)?.alive) &&
      !this.state.agenda.cases.some(record => record.id === agenda.id));
  }

  activeAgenda() {
    const ledger = this.state.agenda;
    return ledger.cases.find(record => record.id === ledger.active);
  }

  beginAgenda(id) {
    const ledger = this.state.agenda;
    if (ledger.active || ledger.actionTurn === this.state.turn ||
        !this.agendaAvailable().some(agenda => agenda.id === id)) return null;
    const record = {id, start:this.state.turn, prepared:false, outcome:'', followUp:null, history:[]};
    ledger.active = id;
    ledger.cases.push(record);
    return record;
  }

  agendaOptions() {
    const record = this.activeAgenda();
    if (!record || this.state.agenda.actionTurn === this.state.turn) return [];
    const agenda = this.agendas[record.id];
    const [a,b] = agenda.actors.map(id => this.byId(id));
    if (!a?.alive || !b?.alive) return [];
    const edge = this.relation(a.id,b.id);
    const willingness = (edge.trust - 50) * .48 + (a.traits[0] - 50) * .12 -
      (b.traits[3] - 50) * .29 + (b.traits[2] - 50) * .12 + b.mood * agenda.moodWeight;
    const preparation = record.prepared ? 25 : 0;
    return (record.prepared ? ['ask','press'] : ['prepare','ask','press']).map(kind => {
      const action = agenda[kind];
      const chance = kind === 'prepare' ? 100 :
        PalaceChronicle.clamp(Math.round(action.chance + willingness + preparation),8,98);
      return {kind,label:action.label,detail:action.detail,chance};
    });
  }

  takeAgendaAction(kind) {
    const option = this.agendaOptions().find(item => item.kind === kind);
    if (!option) return null;
    const record = this.activeAgenda();
    const agenda = this.agendas[record.id];
    const [a,b] = agenda.actors.map(id => this.byId(id));
    const action = agenda[kind];
    const edge = this.relation(a.id,b.id,true);
    const before = [edge.affinity,edge.trust,a.progress];
    const accepted = option.chance === 100 || this.random() * 100 < option.chance;
    const text = kind === 'prepare' ? action.text : accepted ? action.accepted : action.refused;
    this.state.agenda.actionTurn = this.state.turn;
    if (accepted) {
      this.changeRelation(edge,action.affinity,action.trust);
      b.mood = PalaceChronicle.clamp(b.mood + action.mood,-50,50);
      a.progress = PalaceChronicle.clamp(a.progress + action.progress);
      if (kind === 'prepare') record.prepared = true;
      else {
        this.endAgenda(record,kind);
        record.followUp = this.state.turn + 1;
        const family = this.family(a.clan);
        family.renown = Math.max(0,family.renown + (action.renown ?? 0));
        if (action.heirloom) this.archive({text:action.heirloom,actors:agenda.actors},a,b);
      }
    } else {
      this.changeRelation(edge,0,kind === 'press' ? -7 : 0);
      b.mood = PalaceChronicle.clamp(b.mood - (kind === 'press' ? 9 : 3),-50,50);
    }
    const [affinity,trust,progress] = [edge.affinity,edge.trust,a.progress].map((value,index) => value - before[index]);
    const step = {kind,turn:this.state.turn,accepted,text,affinity,trust,progress};
    record.history.push(step);
    this.memory(a,text);
    this.memory(b,text);
    this.note(agenda.scene,action.label,text,'agenda',agenda.actors);
    return step;
  }

  endAgenda(record,outcome) {
    record.outcome = outcome;
    this.state.agenda.active = '';
  }

  advanceAgendas() {
    const record = this.activeAgenda();
    if (record) {
      const agenda = this.agendas[record.id];
      const present = agenda.actors.every(id => this.byId(id)?.alive);
      if (!present || this.state.turn >= record.start + 3) {
        this.endAgenda(record,present ? 'expired' : 'ended');
        const text = present ? agenda.slipped : '此事因一位当事人离世而搁下。';
        record.history.push({kind:'ending',turn:this.state.turn,text});
        this.note(agenda.scene,agenda.title,text,'agenda',agenda.actors);
      }
    }
    for (const closed of this.state.agenda.cases) {
      if (closed.followUp !== this.state.turn) continue;
      const agenda = this.agendas[closed.id];
      const people = agenda.actors.map(id => this.byId(id));
      closed.followUp = null;
      if (people.some(person => !person?.alive)) continue;
      const text = agenda[closed.outcome].later;
      closed.history.push({kind:'follow-up',turn:this.state.turn,text});
      for (const person of people) this.memory(person,text);
      this.note(agenda.scene,agenda.title,text,'agenda',agenda.actors);
    }
  }

  actionWeight(person,action) {
    const scene = this.data.scenes.find(item => item.id === action.scene);
    const modifiers = person.traits.reduce((sum,value,index) =>
      sum + (value - 50) * action.traitWeights[index],0);
    const supports = id => action.ambitions.includes(id);
    const season = this.date().season;
    const weather = (action.scene === 'garden' && season === 0 ? 6 : 0) +
      (action.scene === 'market' && season === 3 ? -8 : 0);
    const affinity = person.recentTarget ? this.relation(person.id,person.recentTarget) : null;
    const rememberedConflict = person.memories.some(memory => this.state.turn - memory.turn < 4 &&
      /争执|回避|重话/.test(memory.text));
    const tension = affinity && affinity.trust < 38 || rememberedConflict;
    return Math.max(2,action.base + modifiers + (supports(person.primary) ? 12 : 0) +
      (supports(person.secondary) ? 5 : 0) +
      person.interests.filter(interest => action.interests.includes(interest)).length * 4 +
      (scene.atmosphere === person.setting ? 6 : 0) +
      (person.social === action.socialStyle ? 7 : 0) +
      (person.mood * (action.moodWeight ?? 0)) + weather +
      (tension && action.id === 'write' ? 9 : 0) -
      (tension && action.id === 'visit' ? 10 : 0) -
      (action.id === person.lastAction ? 14 : 0) +
      (action.id === 'rest' ? Math.max(0,70 - person.health) * .8 : 0));
  }

  act(person, action, adults, candidates) {
    const others = adults.filter(other => other.id !== person.id);
    const colocated = others.filter(other => other.scene === action.scene);
    const pool = colocated.length ? colocated : others;
    const target = pool.length && (action.social || this.random() < .47) ? this.weighted(pool, other => {
      const edge = this.relation(person.id,other.id);
      return 12 + (edge.affinity + edge.trust) * .32 +
        other.interests.filter(interest => action.interests.includes(interest)).length * 7 -
        (other.id === person.recentTarget ? 10 : 0);
    }) : null;
    person.lastAction = action.id;
    person.mood = PalaceChronicle.clamp(Math.round(person.mood * .82) + this.integer(-5,5),-50,50);
    person.health = PalaceChronicle.clamp(person.health + (action.health ?? 0) + this.integer(-2,1));
    if (action.progress) {
      const extra = action.ambitions.includes(person.primary) ? 2 : 0;
      const before = person.progress;
      person.progress = PalaceChronicle.clamp(before + action.progress + extra);
      if (before < 100 && person.progress === 100) {
        const family = this.family(person.clan);
        family.renown += 6;
        family.wealth += 8;
        this.memory(person,'终于完成了多年来的打算。');
      }
    }
    const text = target || !action.social ? this.format(action.log,person,target) :
      person.name + '在' + this.data.scenes.find(scene => scene.id === action.scene).name + '独自待了一会儿。';
    this.note(action.scene,person.name + '的近况',text,'daily',[person.id,...(target ? [target.id] : [])]);
    if (!target) return;
    person.recentTarget = target.id;
    const edge = this.relation(person.id,target.id,true);
    const previousContact = edge.last;
    const shared = person.interests.some(interest => target.interests.includes(interest));
    const conflict = person.traits[4] + target.traits[4] > 128 && edge.trust < 48 &&
      this.random() < .18 + Math.max(0,-person.mood) / 160;
    const oldTrust = edge.trust;
    this.changeRelation(edge,conflict ? -8 : this.integer(1,3) + (shared ? 2 : 0),
      conflict ? -10 : this.integer(1,3));
    edge.last = this.state.turn;
    edge.contacts++;
    if (conflict) {
      this.memory(person,'与' + target.name + '为席间一句话起了争执。');
      this.memory(target,'与' + person.name + '为席间一句话起了争执。');
      person.mood = Math.max(-50,person.mood - 9);
      target.mood = Math.max(-50,target.mood - 7);
    }
    for (const id of action.events) {
      if (id === 'quiet' && (person.traits[2] < 65 || target.mood >= -4)) continue;
      if (id === 'rivalry' && person.traits[4] + target.traits[4] < 135) continue;
      if (id === 'quarrel' && !conflict) continue;
      if (id === 'reunion' && !(edge.contacts > 1 && previousContact < this.state.turn - 6)) continue;
      if (id === 'exam' && person.primary !== 'renown' && person.primary !== 'art') continue;
      if (id === 'journey' && person.primary !== 'freedom' && person.secondary !== 'freedom') continue;
      if (id === 'debut' && !person.interests.includes('琴艺')) continue;
      if (id === 'house' && person.primary !== 'peace' && person.primary !== 'family') continue;
      this.offer(candidates,id,person,target);
    }
    if (conflict) this.offer(candidates,'quarrel',person,target,20);
    if (!conflict && edge.contacts > 3 && oldTrust < 48 && edge.trust >= 39)
      this.offer(candidates,'apology',person,target,14);
    if (edge.contacts > 5 && edge.affinity >= 74 && edge.trust >= 62 && this.canCourt(person,target))
      this.offer(candidates,'affection',person,target,12);
    if (!target.secretKnown && edge.trust >= 69 && this.random() < .22)
      this.offer(candidates,'secret',person,target,12);
    if (person.clan !== target.clan && this.random() < .18) {
      const inherited = person.legacies.length || target.legacies.length;
      const variant = inherited ? 'legacy' : (edge.trust < 40 ? 'dispute' : 'heirloom');
      this.offer(candidates,variant,person,target,inherited ? 24 : 6);
    }
  }

  offer(candidates,id,a,b,bonus = 0) {
    const template = this.templates[id];
    const pair = [a.id,b.id].sort().join('|');
    const key = id + ':' + pair;
    if ((this.state.cooldowns[key] ?? -1) > this.state.turn ||
        candidates.some(candidate => candidate.key === key)) return;
    candidates.push({id,a,b,key,weight:template.weight + bonus});
  }


  ancestors(person, depth) {
    if (!depth) return [];
    return person.parents.flatMap(id => {
      const parent = this.byId(id);
      return parent ? [id,...this.ancestors(parent,depth - 1)] : [id];
    });
  }

  canCourt(a,b) {
    if (!a.alive || !b.alive || a.id === b.id || this.age(a) < 18 || this.age(b) < 18 ||
        a.spouse || b.spouse || a.role === '皇后' || b.role === '皇后' ||
        a.clan === b.clan || Math.abs(this.age(a) - this.age(b)) > 26) return false;
    const kin = new Set([a.id,...this.ancestors(a,3)]);
    return ![b.id,...this.ancestors(b,3)].some(id => kin.has(id));
  }

  uniqueName(clan) {
    const names = ['宁','安','怀瑾','长乐','知微','明霜','春和','允章','时晏','庭兰','月白','同舟','映山','见秋','疏桐','听雨'];
    const start = this.integer(0,names.length - 1);
    const name = names.map((_,index) => clan + names[(index + start) % names.length])
      .find(candidate => !this.state.people.some(person => person.name === candidate));
    return name ?? clan + '小' + this.state.nextPerson;
  }

  addPerson(definition) {
    const person = this.makePerson({...definition,id:'person-' + this.state.nextPerson++},this.state.turn);
    this.state.people.push(person);
    if (!this.family(person.clan)) this.state.families.push({
      clan:person.clan,wealth:30,renown:10,heir:person.id,legacies:[]
    });
    return person;
  }

  newChild(a,b) {
    const family = this.family(b.clan);
    const inherit = (first,second) => this.random() < .5 ? first : second;
    const child = this.addPerson({
      name:this.uniqueName(b.clan),clan:b.clan,role:'幼童',sex:this.random() < .5 ? 'f' : 'm',
      age:0,color:inherit(a.color,b.color),parents:[a.id,b.id],spouse:'',
      traits:a.traits.map((value,index) =>
        PalaceChronicle.clamp(Math.round((value + b.traits[index] + 50) / 3) + this.integer(-18,18))),
      primary:inherit(a.primary,b.primary),secondary:inherit(a.secondary,b.secondary),
      interests:[inherit(a.interests[0],b.interests[0]),inherit(a.interests.at(-1),b.interests.at(-1))],
      setting:inherit(a.setting,b.setting),social:inherit(a.social,b.social),secret:'愿有一天走出小院，去看看外面的天地。'
    });
    if (child.primary === child.secondary)
      child.secondary = this.data.ambitions.find(ambition => ambition.id !== child.primary).id;
    const maternalFamily = this.family(a.clan);
    child.legacies = structuredClone([...family.legacies.slice(0,1),...maternalFamily.legacies.slice(0,1)]);
    child.endowments = Math.floor((family.wealth + maternalFamily.wealth) / 8);
    for (const parent of [a,b]) {
      const edge = this.relation(parent.id,child.id,true);
      this.changeRelation(edge,53,50);
      this.memory(parent,'孩子' + child.name + '平安出生。');
      parent.lastBirth = this.state.turn;
    }
    this.memory(child,'出生于' + b.clan + '氏。');
    this.event('birth',a,b,child,95);
  }

  succession(person, living) {
    const family = this.family(person.clan);
    if (family.heir && family.heir !== person.id) return;
    const next = living.find(candidate => candidate.parents.includes(person.id) && candidate.clan === person.clan) ||
      living.find(candidate => candidate.clan === person.clan);
    family.heir = next?.id ?? '';
    if (!next) return;
    const legacy = {turn:this.state.turn,text:person.name + '留下一封私信，叮嘱后辈日后再启。',actors:[person.id]};
    family.legacies.unshift(legacy);
    family.legacies.length = Math.min(family.legacies.length,12);
    next.legacies.unshift(legacy, ...person.legacies.slice(0,1));
    next.legacies.length = Math.min(next.legacies.length,8);
    next.endowments += Math.floor(family.wealth / 3);
    this.memory(next,legacy.text);
    this.event('inherit',next,person,null,96);
  }

  life() {
    const turn = this.state.turn;
    for (const person of this.living()) {
      const age = this.age(person);
      if (age === 18 && turn - person.joined === 216) {
        person.role = '家族后辈';
        this.event('maturity',person,null,null,92);
        this.memory(person,'今日走过了成人礼。');
      }
      const mortality = Math.max(0,age - 56) * .0019 + Math.max(0,25 - person.health) * .0009;
      if (age >= 88 || (age >= 56 && this.random() < mortality)) {
        person.alive = false;
        person.died = turn;
        const spouse = this.byId(person.spouse);
        if (spouse) {
          spouse.spouse = '';
          spouse.marriedAt = null;
          spouse.mood = -35;
          this.memory(spouse,person.name + '在家中离世。');
        }
        this.succession(person,this.living());
        this.event('death',person,null,null,100);
      }
    }
    for (const person of this.living()) {
      const age = this.age(person);
      if (person.sex !== 'f' || age < 18 || age > 43) continue;
      const partner = this.byId(person.spouse);
      if (!partner?.alive || partner.sex !== 'm' || this.age(partner) > 60 || turn - person.marriedAt < 10) continue;
      const first = person.lastBirth === null;
      if ((!first && turn - person.lastBirth < 36) ||
          this.state.people.filter(child => child.parents.includes(person.id)).length >= 3) continue;
      const familyBonus = [person,partner].filter(parent => parent.primary === 'family').length * .019;
      if (this.random() < (first ? .10 : .05) + familyBonus) this.newChild(person,partner);
    }
    const possible = this.state.relations.filter(edge => edge.contacts >= 6 && edge.affinity >= 75 &&
      edge.trust >= 66 && this.canCourt(this.byId(edge.a),this.byId(edge.b)));
    for (const edge of possible) {
      const a = this.byId(edge.a), b = this.byId(edge.b);
      if (a.sex === b.sex || !this.canCourt(a,b) || this.random() > .10) continue;
      a.spouse = b.id;
      b.spouse = a.id;
      a.marriedAt = b.marriedAt = turn;
      a.partnerHistory.push(b.id);
      b.partnerHistory.push(a.id);
      this.changeRelation(edge,10,8);
      this.memory(a,'与' + b.name + '交换了婚书。');
      this.memory(b,'与' + a.name + '交换了婚书。');
      this.event('marriage',a,b,null,90);
    }
    if (turn % 6 === 0 && this.living().length < 9) {
      const clans = ['温','秦','段','傅','云','章','萧','周'];
      const clan = clans.find(item => !this.family(item)) ?? clans[this.integer(0,clans.length - 1)];
      const base = this.data.people[this.integer(0,this.data.people.length - 1)];
      const person = this.addPerson({...base,name:this.uniqueName(clan),clan,role:'新入京',age:this.integer(19,30),
        traits:base.traits.map(value => PalaceChronicle.clamp(value + this.integer(-19,19))),
        parents:[],spouse:'',memory:'第一次走进梁宫。'});
      this.note('market','京城来了新客',person.name + '抵京，在朱雀街寻得落脚处。','daily',[person.id]);
    }
  }

  month() {
    // Leftover choices resolve with the observer's last, non-intervention option.
    for (const entry of this.state.entries.filter(item => item.turn === this.state.turn && !item.result)) {
      const choices = this.choiceSets[this.templates[entry.template].choiceSet];
      this.resolve(entry.id,choices.length - 1);
    }
    this.state.turn++;
    const candidates = [];
    const adults = this.living().filter(person => this.age(person) >= 18);
    const itinerary = adults.map(person => ({
      person,action:this.weighted(this.data.actions,action => this.actionWeight(person,action))
    }));
    for (const {person,action} of itinerary) person.scene = action.scene;
    for (const {person,action} of itinerary) this.act(person,action,adults,candidates);
    this.life();
    const uniqueEvents = new Set();
    const current = candidates.filter(candidate => candidate.a.alive && candidate.b.alive);
    for (let slot = 0; slot < 3; slot++) {
      const eligible = current.filter(candidate => !uniqueEvents.has(candidate.id));
      if (!eligible.length) break;
      const chosen = this.weighted(eligible,candidate => candidate.weight);
      this.event(chosen.id,chosen.a,chosen.b,null,chosen.weight);
      uniqueEvents.add(chosen.id);
    }
    this.advanceAgendas();
    for (const key of Object.keys(this.state.cooldowns)) {
      if (this.state.cooldowns[key] <= this.state.turn) delete this.state.cooldowns[key];
    }
    return this.state.turn;
  }

  static clamp(value,min = 0,max = 100) { return Math.min(max,Math.max(min,value)); }
}

if (typeof module === 'object') module.exports = PalaceChronicle;

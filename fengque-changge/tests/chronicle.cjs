'use strict';
const assert = require('node:assert/strict');
const data = require('../chronicle/game-data.json');
const Chronicle = require('../chronicle/simulation.js');

assert.equal(data.people.length,10);
assert.equal(data.events.length,31);
assert.equal(data.scenes.length,4);
for (const action of data.actions)
  assert(action.events.every(id => data.events.some(event => event.id === id)));
for (const event of data.events) {
  assert(data.scenes.some(scene => scene.id === event.scene));
  assert(data.choiceSets.some(set => set.id === event.choiceSet));
}

const original = new Chronicle(data,99);
const opening = original.state.entries.find(entry => entry.template === 'opening');
const unchanged = original.relation('ye-jin','shen').trust;
assert.equal(original.resolve(opening.id,2).accepted,true);
assert.equal(original.relation('ye-jin','shen').trust,unchanged);
assert.equal(original.resolve(opening.id,0),null);
assert(original.byId('ye-jin').memories.some(memory => memory.text === opening.result));
original.month();
assert.equal(original.date().month,4);
assert(original.state.entries.filter(entry => entry.turn === 0).every(entry => entry.result));
const snapshot = JSON.parse(JSON.stringify(original.state));
assert(Chronicle.validSave(snapshot,data.version));
assert(!Chronicle.validSave({version:data.version},data.version));
const restored = new Chronicle(data,1,snapshot);
for (let i = 0; i < 36; i++) {
  original.month();
  restored.month();
  assert.deepEqual(restored.state,original.state);
}
console.log('PASS timeline, choices, repeat protection, and deterministic save/resume');

const longGame = new Chronicle(data,99);
const milestones = new Set();
for (let i = 0; i < 420; i++) {
  longGame.month();
  for (const entry of longGame.state.entries.filter(item => item.turn === longGame.state.turn))
    milestones.add(entry.template);
  for (const person of longGame.living()) {
    if (person.spouse) assert.equal(longGame.byId(person.spouse).spouse,person.id);
  }
}
for (const id of ['marriage','birth','maturity','inherit','death','legacy'])
  assert(milestones.has(id),id);
const grandchild = longGame.state.people.find(person => person.parents.some(id => longGame.byId(id).startAge === 0));
assert(grandchild);
assert(grandchild.traits.every(trait => trait >= 0 && trait <= 100));
assert(longGame.state.people.some(person => person.endowments > 0 && person.legacies.length));
const alternate = new Chronicle(data,27);
for (let i = 0; i < 420; i++) alternate.month();
assert.notDeepEqual(longGame.state.people,alternate.state.people);
console.log('PASS marriage, births, death, inheritance, descendants, and seed variation');

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const galaxy = require('../dist/galaxy.js');
const dictionary = require('../dist/model.js');
const {layout} = require('../dist/world-shapes.js');

const context = vm.createContext({window:{WordWeb:dictionary}});
for (const file of ['name-spellings', 'name-meanings', 'personal-names', 'galaxy-data', 'world-shape-samples']) {
  vm.runInContext(fs.readFileSync(require.resolve('../dist/' + file + '.js'), 'utf8'), context);
}
const data = context.window.WORD_GALAXY_DATA;
const model = dictionary.restoreModel(require('../dist/soz-core.json'));
context.window.SozPersonalNames.attach(model);
const canonical = JSON.stringify(data);
const original = galaxy.createAtlas(data, model);
const preview = galaxy.createAtlas(data, model, layout);
assert.equal(JSON.stringify(data), canonical);
assert.equal(preview.byWord.size, original.byWord.size);
assert.equal(preview.edges.length, original.edges.length);
assert.equal(preview.regions.length, 11);

const occupied = new Map();
for (const point of preview.points) {
  const previous = original.byWord.get(point.word);
  assert.equal(point.node, previous.node);
  assert.equal(point.region, previous.region);
  assert.equal(point.cluster, previous.cluster);
  assert([point.x, point.y, point.z].every(Number.isFinite));
  if (point.region === preview.names.region.index) continue;
  const cell = Math.floor(point.x / 900) + ',' + Math.floor(point.y / 900);
  assert(!occupied.has(cell) || occupied.get(cell) === point.region, 'Separate worlds occupy separate cells');
  occupied.set(cell, point.region);
}
for (const [index, region] of preview.regions.entries()) {
  assert.equal(region.count, original.regions[index].count);
  assert.equal(region.id, original.regions[index].id);
  const words = preview.points.filter(point => point.region === index);
  assert(words.every(point => Math.hypot(point.x - region.x, point.y - region.y) <= region.radius));
  if (region.id === 'personal-names') continue;
  assert(words.some(point => point.x !== original.byWord.get(point.word).x));
  for (const [width, height] of [[320, 568], [390, 780], [1440, 900]]) {
    const project = galaxy.transform(galaxy.area(region, width, height), width, height);
    assert(words.every(point => {
      const pixel = project(point);
      return pixel.x >= 0 && pixel.x <= width && pixel.y >= 0 && pixel.y <= height;
    }), region.id + ' fits its world camera');
  }
}

const daily = preview.regions.find(region => region.id === 'daily');
const loop = preview.points.filter(point => point.region === daily.index);
assert(loop.every(point => Math.hypot(point.x - daily.x, point.y - daily.y) > .33 * daily.radius), 'The daily loop has an open centre');

const time = preview.regions.find(region => region.id === 'world');
const hourglass = preview.points.filter(point => point.region === time.index);
const middle = hourglass.filter(point => Math.abs(point.y - time.y) < .12 * time.radius);
const ends = hourglass.filter(point => Math.abs(point.y - time.y) > .65 * time.radius);
const span = points => Math.max(...points.map(point => point.x)) - Math.min(...points.map(point => point.x));
assert(span(middle) < span(ends) * .38, 'The hourglass narrows in the middle');

const shared = preview.byWord.get('nəsib');
const home = [shared.x, shared.y, shared.z];
original.names.activate(true);
preview.names.activate(true);
for (const node of model.nameMembers.values()) {
  const before = original.byWord.get(node.w), after = preview.byWord.get(node.w);
  assert(Math.abs((before.x - original.names.region.x) - (after.x - preview.names.region.x)) < 1e-8);
  assert(Math.abs((before.y - original.names.region.y) - (after.y - preview.names.region.y)) < 1e-8);
  assert.equal(before.z, after.z);
}
preview.names.activate(false);
assert.deepEqual([shared.x, shared.y, shared.z], home);

const samples = context.window.SozWorldShapeSamples;
assert.equal(samples.length, preview.regions.length);
for (const {id, label, shape, dots} of samples) {
  assert.equal(preview.regions.find(region => region.id === id).label, label);
  assert(shape && Buffer.from(dots, 'base64').length === 4400);
}
console.log('PASS eleven distinct world samples, unchanged dictionary identities and links, world fit and spacing, and the original Names wave');

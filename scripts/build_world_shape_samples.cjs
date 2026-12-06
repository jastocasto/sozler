// Make a small contact sheet from the actual word coordinates in the preview.
const fs = require('node:fs');
const path = require('node:path');
const atlasMath = require('../dist/galaxy.js');
const dictionary = require('../dist/model.js');
const {layout} = require('../dist/world-shapes.js');

global.window = {WordWeb:dictionary};
for (const file of ['name-spellings', 'name-meanings', 'personal-names', 'galaxy-data']) {
  require('../dist/' + file + '.js');
}
const model = dictionary.restoreModel(require('../dist/soz-core.json'));
window.SozPersonalNames.attach(model);
const atlas = atlasMath.createAtlas(window.WORD_GALAXY_DATA, model, layout);
const shapes = {
  'personal-names': 'Dalğa',
  world: 'Qum saatı',
  nature: 'Yarpaq',
  concepts: 'Spiral',
  science: 'Qoşa spiral',
  culture: 'Tağ',
  actions: 'Kometa',
  descriptions: 'Yelpik',
  daily: 'Halqa',
  society: 'Yolayrıcı',
  people: 'Qoşa bulud'
};
const rank = point => Math.imul(point.node.id + 1, 2654435761) >>> 0;

function sample(region, words) {
  const camera = atlasMath.area(region, 390, 730);
  const project = atlasMath.transform(camera, 390, 730);
  const points = words.map(point => ({...project(point), rank:rank(point)}));
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const {x, y} of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const scale = Math.min(222 / (right - left), 114 / (bottom - top));
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  const selected = points.sort((a, b) => a.rank - b.rank).slice(0, 2200);
  const dots = Buffer.alloc(selected.length * 2);
  for (const [i, point] of selected.entries()) {
    dots[2 * i] = Math.round(128 + (point.x - x) * scale);
    dots[2 * i + 1] = Math.round(69 + (point.y - y) * scale);
  }
  return {id:region.id, label:region.label, shape:shapes[region.id], color:region.color, dots:dots.toString('base64')};
}

const samples = new Map();
for (const region of atlas.regions) {
  const names = region.id === 'personal-names';
  atlas.names.activate(names);
  const words = atlas.points.filter(point => point.region === region.index || (names && point.nameCluster !== undefined));
  samples.set(region.id, sample(region, words));
}
const ordered = Object.keys(shapes).map(id => samples.get(id));
const file = path.join(__dirname, '../dist/world-shape-samples.js');
fs.writeFileSync(file, 'window.SozWorldShapeSamples=' + JSON.stringify(ordered) + ';\n');
console.log('Wrote ' + ordered.length + ' world shapes from ' + atlas.points.length + ' word positions.');

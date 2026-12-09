/* World geometry for the Kainat map. Word IDs, connections and the source atlas stay canonical. */
(function (root) {
'use strict';

const TAU = 2 * Math.PI;
const grain = seed => (Math.imul(seed + 1, 1597334677) >>> 0) / 4294967296;
const taper = t => Math.sin(Math.PI * t);
const profiles = {
  descriptions(t, across) {
    const angle = 2.4 * (t - .5);
    const rim = .95 + .065 * Math.cos(5 * angle);
    const radius = rim * (.21 + .79 * Math.sqrt((across + 1) / 2));
    return [Math.sin(angle) * radius, .56 - Math.cos(angle) * radius, Math.cos(angle * 3) * 55];
  },
  actions(t, across) {
    const x = 2 * t - 1;
    const width = .04 + .39 * t ** 1.8 * (1 - t ** 12);
    return [x, .43 * (x * x - .5) - .24 * x + across * width, (t - .5) * 190];
  },
  nature(t, across) {
    const x = 2 * t - 1;
    const width = .57 * taper(t) ** .82;
    return [x + across * width * .24, -.33 * x + .17 * taper(t) + across * width, 110 * (1 - across * across)];
  },
  people(t, across) {
    const x = 2 * t - 1;
    const width = .64 * taper(t) ** .45 * (.46 + .54 * Math.sin(TAU * t) ** 2);
    return [x, .21 * x + across * width, 105 * Math.sin(TAU * t)];
  },
  daily(t, across) {
    const angle = TAU * t + .25;
    const radius = .79 + across * (.17 + .035 * Math.sin(angle * 3));
    return [radius * Math.cos(angle), .69 * radius * Math.sin(angle), 115 * Math.sin(angle + .4)];
  },
  culture(t, across) {
    const angle = Math.PI * (1.07 - t * 1.14);
    const radius = .84 + across * (.15 + .06 * taper(t));
    return [radius * Math.cos(angle), .39 - .96 * radius * Math.sin(angle), 90 * Math.sin(angle)];
  },
  society(t, across, strand) {
    const x = 2 * t - 1;
    const width = .25 * taper(t) ** .4;
    return [x, strand * .68 * x + across * width, 70 * strand];
  },
  science(t, across, strand) {
    const angle = TAU * 1.18 * t - .4;
    const width = .13 * (.40 + .60 * taper(t) ** .4);
    return [2 * t - 1, strand * .40 * Math.sin(angle) + across * width, strand * 115 * Math.cos(angle)];
  },
  world(t, across) {
    const y = 2 * t - 1;
    const width = .064 + .77 * Math.abs(y) ** 1.35;
    return [across * width + .14 * y, .87 * y, (Math.abs(y) - .5) * 170];
  },
  concepts(t, across) {
    const angle = TAU * 1.52 * t - .63;
    const radius = .06 + .88 * t ** .9 + across * (.053 + .071 * t);
    return [radius * Math.cos(angle), .89 * radius * Math.sin(angle), 160 * (t - .5)];
  }
};

const cell = 900;
const steps = [];
for (let dy = -24; dy <= 24; dy++) {
  for (let dx = -24; dx <= 24; dx++) steps.push([dx, dy]);
}
steps.sort(([ax, ay], [bx, by]) => ax * ax + ay * ay - bx * bx - by * by);

function enclose(area, words, padding) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity, depth = 0;
  for (const p of words) {
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    top = Math.min(top, p.y);
    bottom = Math.max(bottom, p.y);
    depth += p.z;
  }
  area.x = (left + right) / 2;
  area.y = (top + bottom) / 2;
  area.z = depth / words.length;
  area.radius = words.reduce((radius, p) => Math.max(radius, Math.hypot(p.x - area.x, p.y - area.y)), 0) + padding;
}

function shapeRegion(region, clusters, grouped) {
  const groups = region.clusters.map(index => clusters[index]).filter(c => grouped[c.index].length);
  groups.sort((a, b) => a.x - b.x || a.index - b.index);
  const count = groups.reduce((total, group) => total + grouped[group.index].length, 0);
  const scale = Math.min(region.radius * .94, 105 * Math.sqrt(count));
  const profile = profiles[region.id];
  const points = [];
  let slot = 0;
  for (const group of groups) {
    const words = grouped[group.index];
    words.sort((a, b) => a.x - b.x || a.node.id - b.node.id);
    for (const point of words) {
      const t = (slot++ + .5) / count;
      // Keep each topic's words together along the profile and retain depth grain.
      const spread = 2 * grain(point.node.id) - 1;
      const offset = (point.y - group.y) / Math.max(1, group.radius);
      const across = .72 * spread + .28 * Math.max(-1, Math.min(1, offset));
      const strand = (Math.imul(point.node.id + 3, 2654435761) >>> 0) < 0x80000000 ? -1 : 1;
      const [x, y, z] = profile(t, across, strand);
      point.x = x * scale;
      point.y = y * scale;
      point.z = z + .49 * (point.z - (group.z || 0));
      points.push(point);
    }
  }
  return points;
}

function layout(regions, clusters, points) {
  const grouped = clusters.map(() => []);
  for (const point of points) grouped[point.cluster].push(point);
  const shaped = regions.filter(region => Object.hasOwn(profiles, region.id))
    .sort((a, b) => b.count - a.count || a.index - b.index);
  // Pack occupied parts of the new shapes, leaving the holes in loops and arches open.
  const reserved = new Set();
  let rightEdge = -Infinity;
  for (const region of shaped) {
    const words = shapeRegion(region, clusters, grouped);
    if (!words.length) continue;
    const cells = new Map();
    let left = Infinity;
    for (const point of words) {
      const x = Math.floor(point.x / cell), y = Math.floor(point.y / cell);
      cells.set(x + ',' + y, [x, y]);
      left = Math.min(left, x);
    }
    const footprint = [...cells.values()];
    const homeX = Math.round(region.x / cell), homeY = Math.round(region.y / cell);
    const [dx, dy] = steps.find(([dx, dy]) => footprint.every(([x, y]) =>
      !reserved.has((x + homeX + dx) + ',' + (y + homeY + dy)))) || [rightEdge - left - homeX + 3, 0];
    const centerX = homeX + dx, centerY = homeY + dy;
    for (const [x, y] of footprint) {
      rightEdge = Math.max(rightEdge, x + centerX);
      for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) {
        reserved.add((x + centerX + ix) + ',' + (y + centerY + iy));
      }
    }
    for (const point of words) {
      point.x += centerX * cell;
      point.y += centerY * cell;
    }
    enclose(region, words, 300);
    for (const index of region.clusters) {
      if (grouped[index].length) enclose(clusters[index], grouped[index], 140);
    }
  }
}

const api = {layout};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.SozWorldShapes = api;
})(typeof window !== 'undefined' ? window : globalThis);

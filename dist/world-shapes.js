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
    const waist = Math.hypot(y, .08) - .08;
    const width = .064 + .84 * waist ** 1.35;
    return [across * width + .14 * y, .87 * y, (waist - .5) * 170];
  },
  concepts(t, across) {
    const angle = TAU * 1.52 * t - .63;
    const radius = .06 + .88 * t ** .9 + across * (.053 + .071 * t);
    return [radius * Math.cos(angle), .89 * radius * Math.sin(angle), 160 * (t - .5)];
  }
};

// The atlas exaggerates altitude at overview scale. These three heights set
// the centre and the rise along each local axis at a layout scale of 10,000.
const terrain = {
  descriptions: [290,-260,85], actions: [-270,315,-170], nature: [420,-175,250],
  people: [-365,100,320], daily: [190,140,-220], culture: [-160,-240,-150],
  society: [320,210,260], science: [-475,175,-210], world: [-185,-120,300],
  concepts: [20,-175,150]
};

const cell = 900;
const steps = [];
for (let dy = -52; dy <= 52; dy++) {
  for (let dx = -52; dx <= 52; dx++) steps.push([dx, dy]);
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
  const [altitude, riseX, riseY] = terrain[region.id];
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
      const height = (altitude + riseX * x + riseY * y + 1.45 * z) * scale / 10000;
      point.z = height + .49 * (point.z - (group.z || 0));
      points.push(point);
    }
  }
  return points;
}

function footprintPacker() {
  // Protect actual ink both overhead and at the opening camera's pitch
  // (vertical relief × tan(pitch) ≈ 13). Open space inside an arch stays usable.
  const views = [0, 13].map(slope => ({slope, occupied: new Set()}));
  const stride = 65536;
  const key = (x, y) => x + stride * y;
  let leftEdge = Infinity, rightEdge = -Infinity, topEdge = Infinity, bottomEdge = -Infinity;
  return function place(points, anchor, fixed = false) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    const footprints = views.map(({slope}) => {
      const cells = new Set();
      for (const point of points) {
        const x = Math.floor(point.x / cell), y = Math.floor((point.y - slope * point.z) / cell);
        cells.add(key(x, y));
        if (!slope) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
      return [...cells];
    });
    const homeX = Math.round(anchor.x / cell), homeY = Math.round(anchor.y / cell);
    const fits = ([dx, dy]) => {
      const offset = key(homeX + dx, homeY + dy);
      return views.every(({occupied}, i) => footprints[i].every(pos => !occupied.has(pos + offset)));
    };
    let best = Infinity, position = [0, 0];
    if (!fixed && Number.isFinite(rightEdge)) {
      position = [rightEdge - left - homeX + 3, 0];
      for (const candidate of steps) {
        const [dx, dy] = candidate;
        const x = homeX + dx, y = homeY + dy;
        const width = Math.max(rightEdge, x + right) - Math.min(leftEdge, x + left);
        const height = Math.max(bottomEdge, y + bottom) - Math.min(topEdge, y + top);
        // The long map axis runs across a desktop and down a phone. Balance
        // its footprint in that frame with distance from the world's neighbours.
        const cost = width * width + 2.75 * height * height + 2 * (dx * dx + dy * dy);
        if (cost < best && fits(candidate)) {
          best = cost;
          position = candidate;
        }
      }
    }
    const x = homeX + position[0], y = homeY + position[1], offset = key(x, y);
    for (const [i, {occupied}] of views.entries()) {
      for (const pos of footprints[i]) {
        const at = pos + offset;
        occupied.add(at);
        occupied.add(at - 1); occupied.add(at + 1);
        occupied.add(at - stride); occupied.add(at + stride);
      }
    }
    leftEdge = Math.min(leftEdge, x + left); rightEdge = Math.max(rightEdge, x + right);
    topEdge = Math.min(topEdge, y + top); bottomEdge = Math.max(bottomEdge, y + bottom);
    return {x: x * cell, y: y * cell};
  };
}

function layout(regions, clusters, points) {
  const grouped = clusters.map(() => []);
  for (const point of points) grouped[point.cluster].push(point);
  const shaped = regions.filter(region => Object.hasOwn(profiles, region.id))
    .sort((a, b) => b.count - a.count || a.index - b.index);
  if (!shaped.length) return;
  const place = footprintPacker();
  const fixed = points.filter(point => !Object.hasOwn(profiles, regions[point.region].id));
  if (fixed.length) place(fixed, {x:0, y:0}, true);
  for (const region of shaped) {
    const words = shapeRegion(region, clusters, grouped);
    if (!words.length) continue;
    const center = place(words, {x: region.x * .55, y: region.y * .55});
    for (const point of words) {
      point.x += center.x;
      point.y += center.y;
    }
    enclose(region, words, 300);
    for (const index of region.clusters) {
      if (grouped[index].length) enclose(clusters[index], grouped[index], 140);
    }
  }
  return place;
}

const api = {layout};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.SozWorldShapes = api;
})(typeof window !== 'undefined' ? window : globalThis);

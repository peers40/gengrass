(function (GG) {
'use strict';

/** Parameter panel and HTTP schema. Paths match GrassOptions. */
const HEAD_TYPES = [
  'none',
  'spike',
  'awn',
  'panicle',
  'plume',
  'foxtail',
  'tassel',
  'umbel',
  'spikelet',
  'mace',
];

const SECTIONS = [
  {
    id: 'clump',
    title: 'Clump',
    fields: [
      { path: 'clump.blades', label: 'Basal blades', type: 'int', min: 0, max: 36, step: 1, hint: 'Leaves growing from the ground. Use 0 for a single culm.' },
      { path: 'clump.radius', label: 'Radius', type: 'float', min: 0, max: 0.8, step: 0.005, hint: 'Meters. How wide the crown of the clump is.' },
      { path: 'clump.lean', label: 'Lean', type: 'float', min: 0, max: 1.2, step: 0.01, hint: 'Radians from vertical.' },
      { path: 'clump.leanVariation', label: 'Lean variation', type: 'float', min: 0, max: 0.8, step: 0.01 },
      { path: 'clump.yawJitter', label: 'Yaw jitter', type: 'float', min: 0, max: 3.14, step: 0.01 },
      { path: 'clump.scaleVariation', label: 'Scale variation', type: 'float', min: 0, max: 0.8, step: 0.01 },
    ],
  },
  {
    id: 'blade',
    title: 'Blade',
    fields: [
      { path: 'blade.length', label: 'Length', type: 'float', min: 0.04, max: 3.5, step: 0.01, hint: 'Meters.' },
      { path: 'blade.lengthVariation', label: 'Length variation', type: 'float', min: 0, max: 0.8, step: 0.01 },
      { path: 'blade.width', label: 'Width', type: 'float', min: 0.001, max: 0.12, step: 0.001 },
      { path: 'blade.widest', label: 'Widest at', type: 'float', min: 0.05, max: 0.85, step: 0.01, hint: 'Fraction along the blade where it is widest.' },
      { path: 'blade.arch', label: 'Arch', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'blade.droop', label: 'Droop', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'blade.curl', label: 'Curl', type: 'float', min: 0, max: 1.5, step: 0.01, hint: 'Folds the blade into a V. Needs at least 2 width segments.' },
      { path: 'blade.twist', label: 'Twist', type: 'float', min: -3, max: 3, step: 0.01 },
      { path: 'blade.segments', label: 'Segments', type: 'int', min: 2, max: 16, step: 1 },
      { path: 'blade.widthSegments', label: 'Width segments', type: 'int', min: 1, max: 4, step: 1 },
      { path: 'blade.raggedness', label: 'Raggedness', type: 'float', min: 0, max: 1, step: 0.01 },
    ],
  },
  {
    id: 'stem',
    title: 'Stem',
    enabledPath: 'stem.enabled',
    fields: [
      { path: 'stem.enabled', label: 'Culm', type: 'bool', hint: 'A stalk with leaves and an optional seed head.' },
      { path: 'stem.count', label: 'Culms', type: 'int', min: 1, max: 6, step: 1 },
      { path: 'stem.height', label: 'Height', type: 'float', min: 0.08, max: 6, step: 0.01 },
      { path: 'stem.heightVariation', label: 'Height variation', type: 'float', min: 0, max: 0.6, step: 0.01 },
      { path: 'stem.radius', label: 'Radius', type: 'float', min: 0.001, max: 0.06, step: 0.001 },
      { path: 'stem.sides', label: 'Sides', type: 'int', min: 3, max: 8, step: 1 },
      { path: 'stem.segments', label: 'Segments', type: 'int', min: 3, max: 24, step: 1 },
      { path: 'stem.arch', label: 'Arch', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'stem.droop', label: 'Droop', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'stem.lean', label: 'Lean', type: 'float', min: 0, max: 1.2, step: 0.01 },
      { path: 'stem.nodeCount', label: 'Nodes', type: 'int', min: 0, max: 18, step: 1, hint: 'Bamboo-style rings.' },
      { path: 'stem.nodeBulge', label: 'Node bulge', type: 'float', min: 0, max: 1.2, step: 0.01 },
      { path: 'stem.leaves', label: 'Leaves on culm', type: 'int', min: 0, max: 14, step: 1 },
      { path: 'stem.leafStart', label: 'Leaf start', type: 'float', min: 0, max: 0.9, step: 0.01, hint: 'Fraction up the culm where leaves begin.' },
      { path: 'stem.leafLength', label: 'Leaf length', type: 'float', min: 0.04, max: 2.2, step: 0.01 },
      { path: 'stem.leafWidth', label: 'Leaf width', type: 'float', min: 0.002, max: 0.14, step: 0.001 },
      { path: 'stem.leafAngle', label: 'Leaf angle', type: 'float', min: 0, max: 140, step: 1, hint: 'Degrees out from the culm.' },
      { path: 'stem.leafDroop', label: 'Leaf droop', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'stem.leafArch', label: 'Leaf arch', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'stem.leafCurl', label: 'Leaf curl', type: 'float', min: 0, max: 1.5, step: 0.01 },
      { path: 'stem.phyllotaxy', label: 'Phyllotaxy', type: 'float', min: 0, max: 360, step: 1, hint: 'Degrees between successive leaves. 137.5 is a golden spiral, 180 is alternate.' },
      { path: 'stem.color', label: 'Culm color', type: 'color' },
    ],
  },
  {
    id: 'head',
    title: 'Seed head',
    fields: [
      { path: 'head.type', label: 'Type', type: 'enum', values: HEAD_TYPES },
      { path: 'head.length', label: 'Length', type: 'float', min: 0.02, max: 1.4, step: 0.01 },
      { path: 'head.width', label: 'Width', type: 'float', min: 0.002, max: 0.25, step: 0.001 },
      { path: 'head.density', label: 'Density', type: 'int', min: 3, max: 48, step: 1 },
      { path: 'head.droop', label: 'Droop', type: 'float', min: 0, max: 2.5, step: 0.01 },
      { path: 'head.whip', label: 'Whip', type: 'float', min: 0, max: 2, step: 0.01, hint: 'Extra wind bend on the head, added on top of the culm.' },
      { path: 'head.bones', label: 'Head bones', type: 'int', min: 1, max: 4, step: 1 },
      { path: 'head.color', label: 'Color', type: 'color' },
      { path: 'head.sizeVariation', label: 'Size variation', type: 'float', min: 0, max: 1, step: 0.01 },
    ],
  },
  {
    id: 'color',
    title: 'Color',
    fields: [
      { path: 'color.base', label: 'Base', type: 'color' },
      { path: 'color.tip', label: 'Tip', type: 'color' },
      { path: 'color.variation', label: 'Variation', type: 'float', min: 0, max: 1, step: 0.01 },
      { path: 'color.senescence', label: 'Dry tips', type: 'float', min: 0, max: 1, step: 0.01 },
      { path: 'color.senescent', label: 'Dry color', type: 'color' },
      { path: 'color.midrib', label: 'Midrib', type: 'float', min: 0, max: 1, step: 0.01 },
      { path: 'color.roughness', label: 'Roughness', type: 'float', min: 0.15, max: 1, step: 0.01 },
    ],
  },
  {
    id: 'wind',
    title: 'Wind',
    fields: [
      { path: 'wind.direction', label: 'Direction', type: 'float', min: 0, max: 360, step: 1, hint: 'Degrees. 0 blows toward +X, 90 toward +Z.' },
      { path: 'wind.strength', label: 'Strength', type: 'float', min: 0, max: 1.4, step: 0.01, hint: 'Tip bend in radians at full signal, before the head whip.' },
      { path: 'wind.speed', label: 'Speed', type: 'float', min: 0, max: 2, step: 0.01, hint: 'Cycles per second.' },
      { path: 'wind.gust', label: 'Gust', type: 'float', min: 0, max: 1, step: 0.01 },
      { path: 'wind.stiffness', label: 'Stiffness', type: 'float', min: 0, max: 1, step: 0.01, hint: 'Pushes the bend out of the base and into the tip.' },
      { path: 'wind.turbulence', label: 'Turbulence', type: 'float', min: 0, max: 1, step: 0.01, hint: 'Phase difference between blades.' },
      { path: 'wind.bias', label: 'Bias', type: 'float', min: 0, max: 1, step: 0.01, hint: 'Constant lean along the wind, so the loop is not centered on upright.' },
      { path: 'wind.bones', label: 'Bones', type: 'int', min: 2, max: 5, step: 1, hint: 'Joints along each blade and culm.' },
      { path: 'wind.clipSeconds', label: 'Loop seconds', type: 'float', min: 0.8, max: 8, step: 0.1 },
      { path: 'wind.samples', label: 'Loop samples', type: 'int', min: 8, max: 32, step: 1 },
    ],
  },
  {
    id: 'lod',
    title: 'LOD',
    fields: [
      { path: 'lod.enabled', label: 'Include LOD', type: 'bool', hint: 'LOD1 and LOD2 share the same wind bones and are packed with MSFT_lod.' },
      { path: 'lod.midDistance', label: 'LOD1 distance', type: 'float', min: 1, max: 40, step: 0.5, hint: 'Multiples of plant height.' },
      { path: 'lod.farDistance', label: 'LOD2 distance', type: 'float', min: 2, max: 80, step: 0.5 },
      { path: 'lod.farKeep', label: 'LOD2 blades kept', type: 'float', min: 0.25, max: 1, step: 0.01 },
    ],
  },
];

function eachField() {
  const fields = [];
  for (const section of SECTIONS) {
    for (const field of section.fields) fields.push(field);
  }
  return fields;
}

Object.assign(GG, { HEAD_TYPES, SECTIONS, eachField });
})((globalThis.GG = globalThis.GG || {}));

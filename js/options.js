(function (GG) {
'use strict';

const { findPreset } = GG;
const { HEAD_TYPES, SECTIONS, eachField } = GG;

const DEFAULTS = {
  id: 'custom',
  name: 'Custom',
  group: '',
  blurb: '',
  seed: 1,
  clump: {
    blades: 18,
    radius: 0.07,
    lean: 0.22,
    leanVariation: 0.12,
    yawJitter: 1.1,
    scaleVariation: 0.16,
  },
  blade: {
    length: 0.4,
    lengthVariation: 0.22,
    width: 0.011,
    widest: 0.22,
    arch: 0.32,
    droop: 0.26,
    curl: 0.55,
    twist: 0.12,
    segments: 6,
    widthSegments: 2,
    raggedness: 0.12,
  },
  stem: {
    enabled: false,
    count: 1,
    height: 0.8,
    heightVariation: 0.1,
    radius: 0.004,
    sides: 5,
    segments: 8,
    arch: 0.06,
    droop: 0.04,
    lean: 0.05,
    nodeCount: 0,
    nodeBulge: 0.35,
    leaves: 0,
    leafStart: 0.25,
    leafLength: 0.3,
    leafWidth: 0.012,
    leafAngle: 38,
    leafDroop: 0.4,
    leafArch: 0.2,
    leafCurl: 0.35,
    phyllotaxy: 137.5,
    color: '#5f8c46',
  },
  head: {
    type: 'none',
    length: 0.14,
    width: 0.02,
    density: 14,
    droop: 0.3,
    whip: 0.8,
    bones: 2,
    color: '#d2c48a',
    sizeVariation: 0.22,
  },
  color: {
    base: '#1c4c2a',
    tip: '#8ec75c',
    variation: 0.16,
    senescence: 0.05,
    senescent: '#a7843f',
    midrib: 0.2,
    roughness: 0.8,
  },
  wind: {
    direction: 28,
    strength: 0.4,
    speed: 0.38,
    gust: 0.3,
    stiffness: 0.48,
    turbulence: 0.7,
    bias: 0.14,
    bones: 3,
    clipSeconds: 3,
    samples: 20,
  },
  lod: {
    enabled: true,
    midDistance: 6,
    farDistance: 14,
    farKeep: 0.6,
  },
};

function getPath(obj, path) {
  return path.split('.').reduce((o, key) => (o == null ? undefined : o[key]), obj);
}

function setPath(obj, path, value) {
  const keys = path.split('.');
  let cursor = obj;
  for (let i = 0; i < keys.length - 1; i++) cursor = cursor[keys[i]];
  cursor[keys[keys.length - 1]] = value;
}

function mergeOptions(base, patch) {
  if (!patch || typeof patch !== 'object') return base;
  for (const [key, value] of Object.entries(patch)) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      base[key] &&
      typeof base[key] === 'object' &&
      !Array.isArray(base[key])
    ) {
      mergeOptions(base[key], value);
    } else if (value !== undefined) {
      base[key] = value;
    }
  }
  return base;
}

function clampNumber(value, field, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  const rounded = field.type === 'int' ? Math.round(n) : n;
  return Math.min(field.max, Math.max(field.min, rounded));
}

/** Clamp every schema field. Unknown species fields are left for the caller. */
function clampOptions(options) {
  if (!Number.isFinite(options.seed)) options.seed = 1;
  options.seed = options.seed | 0;
  for (const field of eachField()) {
    const current = getPath(options, field.path);
    const fallback = getPath(DEFAULTS, field.path);
    if (field.type === 'bool') {
      setPath(options, field.path, Boolean(current));
    } else if (field.type === 'enum') {
      const ok = field.values.includes(current);
      setPath(options, field.path, ok ? current : fallback);
    } else if (field.type === 'color') {
      const hex = typeof current === 'string' && /^#?[0-9a-fA-F]{6}$/.test(current.trim())
        ? (current.trim().startsWith('#') ? current.trim() : `#${current.trim()}`)
        : fallback;
      setPath(options, field.path, hex.toLowerCase());
    } else {
      setPath(options, field.path, clampNumber(current, field, fallback));
    }
  }
  if (!HEAD_TYPES.includes(options.head.type)) options.head.type = 'none';
  if (options.lod.farDistance < options.lod.midDistance + 0.5) {
    options.lod.farDistance = options.lod.midDistance + 0.5;
  }
  return options;
}

/**
 * Merge a species preset and any overrides into a complete options object.
 * `input` may be `{ preset, seed, options, lod }` or omitted.
 */
function resolveOptions(input = {}) {
  const options = structuredClone(DEFAULTS);
  if (input.preset && input.preset !== 'custom') {
    const preset = findPreset(input.preset);
    if (!preset) {
      const error = new Error(`Unknown species "${input.preset}".`);
      error.status = 400;
      throw error;
    }
    mergeOptions(options, preset.options);
    options.id = preset.id;
    options.name = preset.name;
    options.group = preset.group;
    options.blurb = preset.blurb;
  }
  if (input.options) mergeOptions(options, input.options);
  if (input.seed !== undefined && input.seed !== null && input.seed !== '') {
    options.seed = Number(input.seed);
  }
  if (input.lod === false || input.lod === '0' || input.lod === 'false') options.lod.enabled = false;
  clampOptions(options);
  const known = findPreset(options.id);
  if (known) {
    options.group = options.group || known.group;
    options.blurb = options.blurb || known.blurb;
    if (!options.name || options.name === 'Custom') options.name = known.name;
  }
  return options;
}

/** New seed plus a small nudge of every numeric field, for a sibling of the current plant. */
function jitterOptions(options) {
  const next = structuredClone(options);
  next.seed = (Math.random() * 0x7fffffff) | 0;
  for (const field of eachField()) {
    if (field.type !== 'float' && field.type !== 'int') continue;
    if (field.path === 'wind.bones' || field.path === 'wind.samples' || field.path === 'stem.sides') continue;
    const value = getPath(next, field.path);
    const span = field.max - field.min;
    const delta = field.type === 'int'
      ? (Math.random() < 0.5 ? -1 : 1)
      : (Math.random() * 2 - 1) * span * 0.08;
    setPath(next, field.path, value + delta);
  }
  clampOptions(next);
  return next;
}

Object.assign(GG, { DEFAULTS, getPath, setPath, mergeOptions, clampOptions, resolveOptions, jitterOptions });
})((globalThis.GG = globalThis.GG || {}));

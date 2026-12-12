(function (GG) {
'use strict';

const THREE = globalThis.THREE;
const { makeRng } = GG;
const { clampOptions } = GG;
const { GeoBuf, emitHead, emitRibbon, emitTube, framesFromPoints, frameAt, integrateCurve, sampleFrames } = GG;
const { buildWindClip, captureRest, placeChain, skinAt } = GG;

const BONE_CAP = 180;

function directionFrom(yaw, lean) {
  const h = Math.sin(lean);
  const v = Math.cos(Math.min(Math.max(lean, 0), 1.45));
  return new THREE.Vector3(Math.cos(yaw) * h, v, Math.sin(yaw) * h).normalize();
}

function rgbOf(hex) {
  const c = new THREE.Color(hex);
  return { r: c.r, g: c.g, b: c.b };
}

function shiftHex(hex, hue, sat, lit) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    (hsl.h + hue + 1) % 1,
    THREE.MathUtils.clamp(hsl.s + sat, 0, 1),
    THREE.MathUtils.clamp(hsl.l + lit, 0, 1),
  );
  return { r: c.r, g: c.g, b: c.b };
}

function varyPair(baseHex, tipHex, rng, amount) {
  const hue = rng.signed(amount * 0.05);
  const sat = rng.signed(amount * 0.1);
  const lit = rng.signed(amount * 0.14);
  return {
    base: shiftHex(baseHex, hue, sat, lit),
    tip: shiftHex(tipHex, hue, sat * 0.4, lit),
  };
}

function boneCount(o) {
  const b = o.wind.bones;
  let n = 1 + o.clump.blades * b;
  if (o.stem.enabled) {
    const head = o.head.type === 'none' ? 0 : Math.max(1, o.head.bones);
    n += o.stem.count * (b + o.stem.leaves * b + head);
  }
  return n;
}

function fitBudget(options, notes) {
  const before = {
    blades: options.clump.blades,
    leaves: options.stem.leaves,
    bones: options.wind.bones,
    stems: options.stem.count,
  };
  if (options.head.type !== 'none' && !options.stem.enabled) {
    options.stem.enabled = true;
    options.stem.count = Math.max(1, options.stem.count);
    options.stem.leaves = 0;
    options.stem.height = Math.max(options.stem.height, options.blade.length);
    notes.push('Added a culm so the seed head has a stalk.');
  }
  while (boneCount(options) > BONE_CAP && options.stem.leaves > 2) options.stem.leaves -= 1;
  while (boneCount(options) > BONE_CAP && options.clump.blades > 4) options.clump.blades -= 1;
  while (boneCount(options) > BONE_CAP && options.wind.bones > 2) options.wind.bones -= 1;
  while (boneCount(options) > BONE_CAP && options.stem.count > 1) options.stem.count -= 1;
  if (options.clump.blades !== before.blades) notes.push(`Basal blades reduced to ${options.clump.blades} to stay under ${BONE_CAP} bones.`);
  if (options.stem.leaves !== before.leaves) notes.push(`Culm leaves reduced to ${options.stem.leaves} to stay under ${BONE_CAP} bones.`);
  if (options.wind.bones !== before.bones) notes.push(`Bones per chain reduced to ${options.wind.bones}.`);
  if (options.stem.count !== before.stems) notes.push(`Culms reduced to ${options.stem.count}.`);
  if (!options.stem.enabled && options.clump.blades < 1) {
    options.clump.blades = 8;
    notes.push('Added basal blades so the plant is not empty.');
  }
}

function createRecipe(options) {
  const rng = makeRng(options.seed >>> 0 || 1);
  const basal = [];
  for (let i = 0; i < options.clump.blades; i++) {
    const yaw = rng() * Math.PI * 2;
    const face = yaw + rng.signed(options.clump.yawJitter);
    const lean = Math.max(0, options.clump.lean + rng.signed(options.clump.leanVariation));
    const radius = options.clump.radius * Math.pow(rng(), 0.62);
    const colors = varyPair(options.color.base, options.color.tip, rng, options.color.variation);
    let length = options.blade.length * (1 + rng.signed(options.blade.lengthVariation)) * (1 + rng.signed(options.clump.scaleVariation));
    length *= 1 - options.blade.raggedness * rng() * 0.4;
    const width = Math.max(0.001, options.blade.width * (1 + rng.signed(0.18)));
    basal.push({
      origin: new THREE.Vector3(Math.cos(yaw) * radius, 0, Math.sin(yaw) * radius),
      direction: directionFrom(face, lean),
      bend: new THREE.Vector3(Math.cos(face), 0, Math.sin(face)),
      length: Math.max(0.03, length),
      width,
      arch: options.blade.arch * (0.72 + rng() * 0.55),
      droop: options.blade.droop * (0.72 + rng() * 0.55),
      curl: options.blade.curl * (0.82 + rng() * 0.36),
      twist: options.blade.twist + rng.signed(0.12),
      kink: options.blade.raggedness * width * rng.signed(1.2),
      phase: rng() * options.wind.turbulence * Math.PI * 2,
      colorBase: colors.base,
      colorTip: colors.tip,
      widest: options.blade.widest,
      segments: options.blade.segments,
      widthSegments: options.blade.widthSegments,
    });
  }

  const stems = [];
  if (options.stem.enabled) {
    for (let s = 0; s < options.stem.count; s++) {
      const yaw = options.stem.count === 1 ? rng() * Math.PI * 2 : (s / options.stem.count) * Math.PI * 2 + rng.signed(0.3);
      const face = yaw + rng.signed(0.35);
      const lean = Math.max(0, options.stem.lean * (0.45 + rng()));
      const radius = options.clump.radius * 0.4 * Math.pow(rng(), 0.5);
      const phase = rng() * options.wind.turbulence * Math.PI * 2;
      const leaves = [];
      const phy = THREE.MathUtils.degToRad(options.stem.phyllotaxy);
      for (let L = 0; L < options.stem.leaves; L++) {
        const span = Math.max(0.05, 0.9 - options.stem.leafStart);
        const attach = options.stem.leafStart + ((L + 0.5) / Math.max(1, options.stem.leaves)) * span;
        const colors = varyPair(options.color.base, options.color.tip, rng, options.color.variation);
        leaves.push({
          attach: THREE.MathUtils.clamp(attach, 0.02, 0.95),
          yaw: face + L * phy + rng.signed(0.18),
          length: Math.max(0.04, options.stem.leafLength * (1 + rng.signed(0.16))),
          width: Math.max(0.002, options.stem.leafWidth * (1 + rng.signed(0.12))),
          angle: THREE.MathUtils.degToRad(options.stem.leafAngle),
          droop: options.stem.leafDroop * (0.8 + rng() * 0.4),
          arch: options.stem.leafArch * (0.8 + rng() * 0.4),
          curl: options.stem.leafCurl,
          twist: rng.signed(0.18),
          phase: phase + 0.9 + L * 0.37,
          widest: options.blade.widest,
          segments: Math.max(3, options.blade.segments - 1),
          widthSegments: Math.max(2, options.blade.widthSegments),
          colorBase: colors.base,
          colorTip: colors.tip,
        });
      }
      let head = null;
      if (options.head.type !== 'none') {
        head = {
          type: options.head.type,
          length: Math.max(0.02, options.head.length * (1 + rng.signed(0.06))),
          width: options.head.width,
          density: options.head.density,
          droop: options.head.droop,
          whip: options.head.whip,
          bones: options.head.bones,
          color: rgbOf(options.head.color),
          sizeVariation: options.head.sizeVariation,
          seed: (options.seed + 10007 * (s + 1)) >>> 0,
        };
      }
      stems.push({
        origin: new THREE.Vector3(Math.cos(yaw) * radius, 0, Math.sin(yaw) * radius),
        direction: directionFrom(face, lean),
        bend: new THREE.Vector3(Math.cos(face), 0, Math.sin(face)),
        face,
        length: Math.max(0.08, options.stem.height * (1 + rng.signed(options.stem.heightVariation))),
        radius: options.stem.radius,
        sides: options.stem.sides,
        segments: options.stem.segments,
        arch: options.stem.arch,
        droop: options.stem.droop,
        nodeCount: options.stem.nodeCount,
        nodeBulge: options.stem.nodeBulge,
        phase,
        color: rgbOf(options.stem.color),
        leaves,
        head,
      });
    }
  }

  return {
    options,
    basal,
    stems,
    bones: options.wind.bones,
    wind: options.wind,
    color: {
      senescence: options.color.senescence,
      senescent: rgbOf(options.color.senescent),
      midrib: options.color.midrib,
      roughness: options.color.roughness,
      tip: rgbOf(options.color.tip),
    },
  };
}

function organFrames(spec, steps) {
  const points = integrateCurve({
    origin: spec.origin,
    direction: spec.direction,
    bend: spec.bend,
    length: spec.length,
    arch: spec.arch,
    droop: spec.droop,
    steps: Math.max(4, steps | 0),
  });
  return framesFromPoints(points, spec.bend, spec.twist || 0, spec.kink || 0);
}

function bladeColorAt(recipe, base, tip) {
  const sen = new THREE.Color(recipe.color.senescent.r, recipe.color.senescent.g, recipe.color.senescent.b);
  const baseC = new THREE.Color(base.r, base.g, base.b);
  const tipC = new THREE.Color(tip.r, tip.g, tip.b);
  return (t, u) => {
    const col = baseC.clone().lerp(tipC, t * 0.35 + t * t * 0.65);
    if (recipe.color.senescence > 0) {
      const u = Math.min(1, Math.max(0, (t - 0.6) / 0.4));
      col.lerp(sen, recipe.color.senescence * u * u * (3 - 2 * u));
    }
    const mid = 1 + recipe.color.midrib * (1 - u * u) - 0.1 * u * u;
    col.multiplyScalar(THREE.MathUtils.clamp(mid, 0.45, 1.55));
    col.offsetHSL(0, 0, Math.sin(t * 18 + u * 3) * 0.015);
    col.r = THREE.MathUtils.clamp(col.r, 0, 1);
    col.g = THREE.MathUtils.clamp(col.g, 0, 1);
    col.b = THREE.MathUtils.clamp(col.b, 0, 1);
    return col;
  };
}

function kept(items, fraction, lengthOf) {
  if (!items.length || fraction >= 0.999) return items.map((_, i) => i);
  const order = items
    .map((item, i) => ({ i, length: lengthOf(item) }))
    .sort((a, b) => b.length - a.length || a.i - b.i);
  const n = Math.max(1, Math.round(items.length * fraction));
  return order.slice(0, n).map((entry) => entry.i).sort((a, b) => a - b);
}

function rowCount(authored, bones, scale) {
  if (scale <= 0) return Math.max(2, bones);
  return Math.max(bones, Math.round(authored * scale));
}

function buildLevel(recipe, detail) {
  const options = recipe.options;
  const boneList = [];
  const root = new THREE.Bone();
  root.name = `${detail.name}_root`;
  root.userData.gengrass = { role: 'root', chain: -1, along: 0, flex: 0, phase: 0, whip: 0 };
  boneList.push(root);

  const buf = new GeoBuf();
  const stiffness = options.wind.stiffness;
  const basalIds = kept(recipe.basal, detail.basalKeep, (b) => b.length);
  const stemIds = kept(recipe.stems, detail.stemKeep, (s) => s.length);

  for (const i of basalIds) {
    const blade = recipe.basal[i];
    const frames = organFrames(blade, Math.max(8, blade.segments));
    const chain = placeChain(root, frames.map((f) => f.point), recipe.bones, `${detail.name}_b${i}`, boneList, {
      phase: blade.phase,
      whip: 1,
      stiffness,
      role: 'blade',
      chain: i,
    });
    const rows = rowCount(blade.segments, recipe.bones, detail.segmentScale);
    emitRibbon(buf, sampleFrames(frames, rows), {
      width: blade.width,
      widthScale: detail.widthScale,
      widthSegments: detail.widthSegments || blade.widthSegments,
      widest: blade.widest,
      curl: detail.flat ? blade.curl * 0.25 : blade.curl,
      colorAt: bladeColorAt(recipe, blade.colorBase, blade.colorTip),
    }, (t) => skinAt(chain, t));
  }

  for (const s of stemIds) {
    const stem = recipe.stems[s];
    const frames = organFrames(stem, Math.max(8, stem.segments));
    const stemChain = placeChain(root, frames.map((f) => f.point), recipe.bones, `${detail.name}_s${s}`, boneList, {
      phase: stem.phase,
      whip: 1,
      stiffness,
      role: 'stem',
      chain: 100 + s,
    });
    const stemRows = rowCount(stem.segments, recipe.bones, detail.segmentScale);
    const stemColor = new THREE.Color(stem.color.r, stem.color.g, stem.color.b);
    const tipColor = new THREE.Color(recipe.color.tip.r, recipe.color.tip.g, recipe.color.tip.b);
    emitTube(
      buf,
      sampleFrames(frames, stemRows),
      (t) => {
        let radius = stem.radius * (1 - 0.28 * t);
        if (stem.nodeCount > 0) {
          const x = t * stem.nodeCount;
          const d = Math.abs(x - Math.round(x));
          const ring = Math.max(0, 1 - d * 7);
          radius *= 1 + stem.nodeBulge * ring;
        }
        return Math.max(0.0006, radius);
      },
      detail.flat ? Math.min(4, stem.sides) : stem.sides,
      (t) => skinAt(stemChain, t),
      (t) => stemColor.clone().lerp(tipColor, t * 0.15),
    );

    stem.leaves.forEach((leaf, L) => {
      if (detail.leafStride > 1 && L % detail.leafStride !== 0) return;
      const at = frameAt(frames, leaf.attach);
      const radial = new THREE.Vector3(Math.cos(leaf.yaw), 0, Math.sin(leaf.yaw));
      const origin = at.point.clone().addScaledVector(radial, stem.radius * 1.15);
      const direction = at.tangent.clone().multiplyScalar(Math.cos(leaf.angle)).addScaledVector(radial, Math.sin(leaf.angle)).normalize();
      const leafFrames = organFrames({
        origin,
        direction,
        bend: radial,
        length: leaf.length,
        arch: leaf.arch,
        droop: leaf.droop,
        twist: leaf.twist,
        kink: 0,
      }, Math.max(6, leaf.segments));
      const parentBone = stemChain.bones[Math.min(stemChain.bones.length - 1, Math.floor(leaf.attach * (stemChain.bones.length - 1)))];
      const chain = placeChain(parentBone, leafFrames.map((f) => f.point), recipe.bones, `${detail.name}_s${s}l${L}`, boneList, {
        phase: leaf.phase,
        whip: 0.45,
        stiffness,
        role: 'leaf',
        chain: 200 + s * 20 + L,
      });
      emitRibbon(buf, sampleFrames(leafFrames, rowCount(leaf.segments, recipe.bones, detail.segmentScale)), {
        width: leaf.width,
        widthScale: detail.widthScale,
        widthSegments: detail.flat ? 1 : leaf.widthSegments,
        widest: leaf.widest,
        curl: detail.flat ? leaf.curl * 0.2 : leaf.curl,
        colorAt: bladeColorAt(recipe, leaf.colorBase, leaf.colorTip),
      }, (t) => skinAt(chain, t));
    });

    if (stem.head) {
      const tip = frames[frames.length - 1];
      const short = stem.head.type === 'umbel' || stem.head.type === 'tassel';
      const headFrames = organFrames({
        origin: tip.point.clone(),
        direction: tip.tangent.clone(),
        bend: stem.bend,
        length: short ? Math.min(stem.head.length * 0.18, 0.08) : stem.head.length,
        arch: 0.04,
        droop: short ? stem.head.droop * 0.25 : stem.head.droop,
        twist: 0,
        kink: 0,
      }, 8);
      const headChain = placeChain(stemChain.bones[stemChain.bones.length - 1], headFrames.map((f) => f.point), Math.max(2, stem.head.bones), `${detail.name}_s${s}h`, boneList, {
        phase: stem.phase + 0.35,
        whip: stem.head.whip,
        stiffness,
        role: 'head',
        chain: 300 + s,
      });
      emitHead(buf, headFrames, stem.head, (t) => skinAt(headChain, t), detail.headFraction);
    }
  }

  if (buf.count < 3 || buf.idx.length < 3) {
    // Degenerate requests still produce a visible marker so export never writes an empty mesh.
    const skin = { indices: [0, 0, 0, 0], weights: [1, 0, 0, 0] };
    const c = new THREE.Color(recipe.color.tip.r, recipe.color.tip.g, recipe.color.tip.b);
    const a = buf.add(new THREE.Vector3(0, 0, 0), UP.clone(), c, 0, 0, skin);
    const b = buf.add(new THREE.Vector3(0.01, 0, 0), UP.clone(), c, 1, 0, skin);
    const d = buf.add(new THREE.Vector3(0, 0.05, 0), UP.clone(), c, 0.5, 1, skin);
    buf.idx.push(a, b, d);
  }

  const geometry = buf.toGeometry();
  const material = new THREE.MeshStandardMaterial({
    name: 'grass',
    vertexColors: true,
    roughness: recipe.color.roughness,
    metalness: 0,
    side: THREE.DoubleSide,
    shadowSide: THREE.FrontSide,
  });
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.name = detail.name;
  mesh.add(root);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(boneList));
  mesh.normalizeSkinWeights();
  mesh.updateMatrixWorld(true);
  captureRest(root);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.gengrass = {
    lod: detail.name,
    distance: detail.distance,
  };

  const clipName = detail.name === 'LOD0' ? 'Wind' : `Wind_${detail.name}`;
  const clip = buildWindClip(root, recipe.wind, clipName);
  const triangles = geometry.index ? geometry.index.count / 3 : 0;

  return {
    name: detail.name,
    object: mesh,
    mesh,
    clip,
    distance: detail.distance,
    triangles,
    vertices: geometry.getAttribute('position').count,
    bones: boneList.length,
  };
}

function lodDetails(options, height) {
  const mid = Math.max(0.6, height * options.lod.midDistance);
  const far = Math.max(mid + 0.4, height * options.lod.farDistance);
  const levels = [
    {
      name: 'LOD0',
      segmentScale: 1,
      widthSegments: 0,
      widthScale: 1,
      flat: false,
      basalKeep: 1,
      stemKeep: 1,
      leafStride: 1,
      headFraction: 1,
      distance: 0,
    },
  ];
  if (!options.lod.enabled) return levels;
  levels.push(
    {
      name: 'LOD1',
      segmentScale: 0.5,
      widthSegments: 0,
      widthScale: 1,
      flat: false,
      basalKeep: 1,
      stemKeep: 1,
      leafStride: 1,
      headFraction: 0.65,
      distance: mid,
    },
    {
      name: 'LOD2',
      segmentScale: 0,
      widthSegments: 1,
      widthScale: 1.15,
      flat: true,
      basalKeep: options.lod.farKeep,
      stemKeep: Math.max(options.lod.farKeep, 0.65),
      leafStride: 2,
      headFraction: 0.4,
      distance: far,
    },
  );
  return levels;
}

/**
 * @param {object} options resolved GrassOptions
 * @returns {{ options: object, notes: string[], height: number, levels: object[], stats: object }}
 */
function generateGrass(options) {
  const resolved = structuredClone(options);
  clampOptions(resolved);
  const notes = [];
  fitBudget(resolved, notes);
  const recipe = createRecipe(resolved);
  // Height estimate from the recipe, then distances, then a real measure from LOD0.
  let guess = 0.2;
  for (const blade of recipe.basal) guess = Math.max(guess, blade.length * 0.85);
  for (const stem of recipe.stems) {
    guess = Math.max(guess, stem.length + (stem.head ? stem.head.length * 0.5 : 0));
  }
  const details = lodDetails(resolved, guess);
  const levels = details.map((detail) => buildLevel(recipe, detail));
  levels[0].mesh.geometry.computeBoundingBox();
  const box = levels[0].mesh.geometry.boundingBox;
  const height = Math.max(0.05, box.max.y);
  // Distances were based on the guess. Rewrite them from the real height so
  // the preview and the file agree, without rebuilding the meshes.
  if (levels.length > 1) {
    levels[1].distance = Math.max(0.6, height * resolved.lod.midDistance);
    levels[2].distance = Math.max(levels[1].distance + 0.4, height * resolved.lod.farDistance);
    levels[1].mesh.userData.gengrass.distance = levels[1].distance;
    levels[2].mesh.userData.gengrass.distance = levels[2].distance;
  }

  const stats = {
    name: resolved.name,
    id: resolved.id,
    seed: resolved.seed,
    height,
    notes,
    windClip: 'Wind',
    levels: levels.map((level) => ({
      name: level.name,
      distance: level.distance,
      vertices: level.vertices,
      triangles: level.triangles,
      bones: level.bones,
    })),
  };

  return { options: resolved, notes, height, levels, stats };
}

function disposePlant(plant) {
  if (!plant) return;
  const geometries = new Set();
  const materials = new Set();
  for (const level of plant.levels) {
    level.object.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) materials.add(obj.material);
      if (obj.skeleton) obj.skeleton.dispose();
    });
  }
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

Object.assign(GG, { generateGrass, disposePlant });
})((globalThis.GG = globalThis.GG || {}));

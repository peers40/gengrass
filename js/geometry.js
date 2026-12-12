(function (GG) {
'use strict';

const THREE = globalThis.THREE;
const { makeRng } = GG;

const UP = new THREE.Vector3(0, 1, 0);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

function smoothstep(e0, e1, x) {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function safeNormalize(v, fallback) {
  if (v.lengthSq() < 1e-12) return fallback.clone();
  return v.normalize();
}

class GeoBuf {
  constructor() {
    this.pos = [];
    this.nrm = [];
    this.uv = [];
    this.col = [];
    this.skinI = [];
    this.skinW = [];
    this.idx = [];
  }

  get count() {
    return this.pos.length / 3;
  }

  add(pos, normal, color, u, v, skin) {
    const i = this.count;
    this.pos.push(pos.x, pos.y, pos.z);
    this.nrm.push(normal.x, normal.y, normal.z);
    this.uv.push(u, v);
    this.col.push(color.r, color.g, color.b);
    this.skinI.push(skin.indices[0], skin.indices[1], skin.indices[2] || 0, skin.indices[3] || 0);
    this.skinW.push(skin.weights[0], skin.weights[1], skin.weights[2] || 0, skin.weights[3] || 0);
    return i;
  }

  toGeometry() {
    const geo = new THREE.BufferGeometry();
    const IndexArray = this.count > 65535 ? Uint32Array : Uint16Array;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('skinIndex', new THREE.Float32BufferAttribute(this.skinI, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinW, 4));
    geo.setIndex(new THREE.BufferAttribute(new IndexArray(this.idx), 1));
    geo.computeBoundingSphere();
    if (geo.boundingSphere) geo.boundingSphere.radius *= 1.35;
    return geo;
  }
}

function addTriOutward(buf, a, b, c, nref) {
  const ax = buf.pos[a * 3];
  const ay = buf.pos[a * 3 + 1];
  const az = buf.pos[a * 3 + 2];
  const bx = buf.pos[b * 3] - ax;
  const by = buf.pos[b * 3 + 1] - ay;
  const bz = buf.pos[b * 3 + 2] - az;
  const cx = buf.pos[c * 3] - ax;
  const cy = buf.pos[c * 3 + 1] - ay;
  const cz = buf.pos[c * 3 + 2] - az;
  const nx = by * cz - bz * cy;
  const ny = bz * cx - bx * cz;
  const nz = bx * cy - by * cx;
  if (nx * nx + ny * ny + nz * nz < 1e-16) return;
  const dot = nx * nref.x + ny * nref.y + nz * nref.z;
  if (dot < 0) buf.idx.push(a, c, b);
  else buf.idx.push(a, b, c);
}

function arcLengths(points) {
  const arc = [0];
  for (let i = 1; i < points.length; i++) arc.push(arc[i - 1] + points[i].distanceTo(points[i - 1]));
  return arc;
}

function pointAtArc(points, arc, s) {
  if (s <= 0) return points[0].clone();
  const total = arc[arc.length - 1];
  if (s >= total) return points[points.length - 1].clone();
  let i = 1;
  while (arc[i] < s) i++;
  const span = arc[i] - arc[i - 1] || 1;
  return points[i - 1].clone().lerp(points[i], (s - arc[i - 1]) / span);
}

/**
 * Grow a polyline. arch bends toward `bend` (horizontal). droop bends toward -Y.
 * Both are dimensionless art controls, not radians per meter.
 */
function integrateCurve({ origin, direction, bend, length, arch, droop, steps }) {
  const n = Math.max(2, steps | 0);
  const pts = [origin.clone()];
  let pos = origin.clone();
  let dir = safeNormalize(direction.clone(), UP.clone());
  const ds = length / n;
  const bendH = bend ? bend.clone() : new THREE.Vector3();
  bendH.y = 0;
  if (bendH.lengthSq() > 1e-8) bendH.normalize();
  for (let i = 1; i <= n; i++) {
    const down = droop * 2.15 * (ds / Math.max(length, 1e-4));
    const out = arch * 1.7 * (ds / Math.max(length, 1e-4));
    dir.addScaledVector(new THREE.Vector3(0, -1, 0), down);
    if (bendH.lengthSq() > 0) dir.addScaledVector(bendH, out);
    dir = safeNormalize(dir, UP.clone());
    pos = pos.clone().addScaledVector(dir, ds);
    pts.push(pos);
  }
  return pts;
}

function framesFromPoints(points, bend, twist = 0, kink = 0) {
  const bendH = bend ? bend.clone() : new THREE.Vector3(1, 0, 0);
  bendH.y = 0;
  if (bendH.lengthSq() < 1e-8) bendH.set(1, 0, 0);
  bendH.normalize();
  let side = new THREE.Vector3(-bendH.z, 0, bendH.x);
  if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
  side.normalize();

  const arc = arcLengths(points);
  const total = arc[arc.length - 1] || 1;
  const frames = [];

  const t0 = safeNormalize(points[Math.min(1, points.length - 1)].clone().sub(points[0]), UP.clone());
  const n0 = new THREE.Vector3().crossVectors(t0, side);
  if (n0.dot(bendH) < 0) side.negate();

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const tangent = safeNormalize(next.clone().sub(prev), UP.clone());
    side.addScaledVector(tangent, -side.dot(tangent));
    side = safeNormalize(side, new THREE.Vector3(-bendH.z, 0, bendH.x));
    const t = arc[i] / total;
    const twistQ = new THREE.Quaternion().setFromAxisAngle(tangent, twist * t);
    const twistedSide = side.clone().applyQuaternion(twistQ);
    const normal = safeNormalize(new THREE.Vector3().crossVectors(tangent, twistedSide), bendH);
    const point = points[i].clone();
    if (kink) point.addScaledVector(twistedSide, kink * smoothstep(0.65, 1, t));
    frames.push({ t, point, tangent: tangent.clone(), side: twistedSide, normal });
  }
  return frames;
}

function frameAt(frames, t) {
  if (t <= 0) return frames[0];
  if (t >= 1) return frames[frames.length - 1];
  let i = 1;
  while (i < frames.length - 1 && frames[i].t < t) i++;
  const a = frames[i - 1];
  const b = frames[i];
  const f = THREE.MathUtils.clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
  return {
    t,
    point: a.point.clone().lerp(b.point, f),
    tangent: safeNormalize(a.tangent.clone().lerp(b.tangent, f), UP.clone()),
    side: safeNormalize(a.side.clone().lerp(b.side, f), new THREE.Vector3(1, 0, 0)),
    normal: safeNormalize(a.normal.clone().lerp(b.normal, f), new THREE.Vector3(0, 0, 1)),
  };
}

function sampleFrames(frames, count) {
  const n = Math.max(2, count | 0);
  if (n >= frames.length) return frames;
  const out = [];
  for (let i = 0; i < n; i++) out.push(frameAt(frames, i / (n - 1)));
  return out;
}

function widthProfile(t, widest) {
  const w = THREE.MathUtils.clamp(widest, 0.08, 0.85);
  let s;
  if (t <= w) s = Math.sin((t / w) * Math.PI * 0.5);
  else s = Math.cos(((t - w) / (1 - w)) * Math.PI * 0.5);
  return Math.max(0.04, s);
}

function clampColor(c) {
  c.r = THREE.MathUtils.clamp(c.r, 0, 1);
  c.g = THREE.MathUtils.clamp(c.g, 0, 1);
  c.b = THREE.MathUtils.clamp(c.b, 0, 1);
  return c;
}

function emitRibbon(buf, frames, spec, skinForT) {
  if (!frames || frames.length < 2) return;
  const cols = Math.max(1, spec.widthSegments | 0) + 1;
  const start = buf.count;
  const normals = [];
  for (let r = 0; r < frames.length; r++) {
    const f = frames[r];
    const skin = skinForT(f.t);
    const half = spec.width * 0.5 * (spec.widthScale || 1) * widthProfile(f.t, spec.widest ?? 0.2);
    for (let c = 0; c < cols; c++) {
      const u = cols === 1 ? 0 : (c / (cols - 1)) * 2 - 1;
      const curl = (spec.curl || 0) * half * (1 - u * u);
      const pos = f.point.clone().addScaledVector(f.side, u * half).addScaledVector(f.normal, curl);
      const n = safeNormalize(f.normal.clone().addScaledVector(f.side, u * 0.4), f.normal);
      normals.push(n);
      const color = clampColor(spec.colorAt(f.t, u));
      buf.add(pos, n, color, u * 0.5 + 0.5, f.t, skin);
    }
  }
  for (let r = 0; r < frames.length - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = start + r * cols + c;
      const b = a + 1;
      const cIdx = a + cols;
      const d = cIdx + 1;
      const nref = normals[r * cols + c];
      addTriOutward(buf, a, b, cIdx, nref);
      addTriOutward(buf, b, d, cIdx, nref);
    }
  }
}

function emitTube(buf, frames, radiusAt, sides, skinForT, colorAt) {
  if (frames.length < 2) return;
  const nSides = Math.max(3, sides | 0);
  const start = buf.count;
  for (let r = 0; r < frames.length; r++) {
    const f = frames[r];
    const radius = radiusAt(f.t);
    const skin = skinForT(f.t);
    const color = colorAt(f.t);
    for (let s = 0; s < nSides; s++) {
      const a = (s / nSides) * Math.PI * 2;
      const radial = f.side.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.normal, Math.sin(a));
      const n = safeNormalize(radial, f.normal);
      const pos = f.point.clone().addScaledVector(n, radius);
      buf.add(pos, n, color, s / nSides, f.t, skin);
    }
  }
  for (let r = 0; r < frames.length - 1; r++) {
    for (let s = 0; s < nSides; s++) {
      const s2 = (s + 1) % nSides;
      const a = start + r * nSides + s;
      const b = start + r * nSides + s2;
      const c = a + nSides;
      const d = b + nSides;
      const nref = new THREE.Vector3(buf.nrm[a * 3], buf.nrm[a * 3 + 1], buf.nrm[a * 3 + 2]);
      addTriOutward(buf, a, b, c, nref);
      addTriOutward(buf, b, d, c, nref);
    }
  }
}

function emitCard(buf, a, b, width, normalHint, skin, color) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 1e-5 || width <= 0) return;
  dir.multiplyScalar(1 / len);
  let side = new THREE.Vector3().crossVectors(dir, normalHint);
  side = safeNormalize(side, new THREE.Vector3().crossVectors(dir, UP));
  const n = safeNormalize(new THREE.Vector3().crossVectors(dir, side), normalHint);
  const hw = width * 0.5;
  const i0 = buf.add(a.clone().addScaledVector(side, -hw), n, color, 0, 0, skin);
  const i1 = buf.add(a.clone().addScaledVector(side, hw), n, color, 1, 0, skin);
  const i2 = buf.add(b.clone().addScaledVector(side, hw), n, color, 1, 1, skin);
  const i3 = buf.add(b.clone().addScaledVector(side, -hw), n, color, 0, 1, skin);
  addTriOutward(buf, i0, i1, i3, n);
  addTriOutward(buf, i1, i2, i3, n);
}

function emitDiamond(buf, center, tangent, side, length, width, skin, color) {
  const n = safeNormalize(new THREE.Vector3().crossVectors(tangent, side), UP.clone());
  const a = center.clone().addScaledVector(tangent, -length * 0.5);
  const b = center.clone().addScaledVector(side, width * 0.5);
  const c = center.clone().addScaledVector(tangent, length * 0.5);
  const d = center.clone().addScaledVector(side, -width * 0.5);
  const i0 = buf.add(a, n, color, 0.5, 0, skin);
  const i1 = buf.add(b, n, color, 1, 0.5, skin);
  const i2 = buf.add(c, n, color, 0.5, 1, skin);
  const i3 = buf.add(d, n, color, 0, 0.5, skin);
  addTriOutward(buf, i0, i1, i2, n);
  addTriOutward(buf, i0, i2, i3, n);
}

function colorOf(rgb, lift = 0) {
  const c = new THREE.Color(rgb.r, rgb.g, rgb.b);
  if (lift) c.offsetHSL(0, 0, lift);
  return clampColor(c);
}

function takeFraction(list, fraction) {
  if (!list.length || fraction >= 0.999) return list;
  const n = Math.max(1, Math.round(list.length * fraction));
  if (n >= list.length) return list;
  const out = [];
  for (let i = 0; i < n; i++) out.push(list[Math.floor((i * list.length) / n)]);
  return out;
}

function headElements(head) {
  const rng = makeRng(head.seed >>> 0 || 1);
  const list = [];
  const n = head.density | 0;
  for (let i = 0; i < n; i++) {
    list.push({
      i,
      t: (i + 0.5) / n,
      yaw: rng() * Math.PI * 2,
      size: 1 + rng.signed(head.sizeVariation || 0),
    });
  }
  return list;
}

function hairRibbon(buf, origin, dir, bend, length, droop, width, skin, color) {
  const bendH = bend.clone();
  bendH.y = 0;
  if (bendH.lengthSq() < 1e-8) bendH.copy(dir);
  bendH.y = 0;
  if (bendH.lengthSq() < 1e-8) bendH.set(1, 0, 0);
  bendH.normalize();
  const pts = integrateCurve({
    origin,
    direction: dir,
    bend: bendH,
    length,
    arch: 0.05,
    droop,
    steps: 3,
  });
  const frames = framesFromPoints(pts, bendH, 0, 0);
  emitRibbon(
    buf,
    frames,
    {
      width,
      widthScale: 1,
      widthSegments: 1,
      widest: 0.2,
      curl: 0,
      colorAt: () => color,
    },
    () => skin,
  );
}

/**
 * Seed head attached to a rachis that has already been framed.
 * `fraction` keeps a spread-out subset for lower LODs.
 */
function emitHead(buf, frames, head, skinForT, fraction) {
  const color = colorOf(head.color);
  const skinTip = skinForT(1);
  if (head.type === 'mace') {
    emitTube(
      buf,
      frames,
      (t) => head.width * Math.sin(Math.PI * t) ** 0.55,
      7,
      skinForT,
      () => color,
    );
    return;
  }

  if (head.type === 'umbel') {
    const n = Math.max(5, Math.round(head.density * fraction));
    const tip = frames[frames.length - 1].point;
    for (let i = 0; i < n; i++) {
      const yaw = i * GOLDEN;
      const pitch = 0.4 + ((i % 7) / 6) * 1.15;
      const dir = new THREE.Vector3(Math.cos(yaw) * Math.sin(pitch), Math.cos(pitch), Math.sin(yaw) * Math.sin(pitch));
      dir.normalize();
      const bend = new THREE.Vector3(dir.x, 0, dir.z);
      const len = head.length * (0.75 + (i % 5) * 0.06);
      hairRibbon(buf, tip, dir, bend, len, head.droop * 0.35, Math.max(0.0015, head.width * 0.35), skinTip, colorOf(head.color, ((i % 5) - 2) * 0.02));
    }
    return;
  }

  if (head.type === 'tassel') {
    const n = Math.max(3, Math.round(head.density * fraction * 0.45));
    const tip = frames[frames.length - 1].point;
    for (let i = 0; i < n; i++) {
      const yaw = i * GOLDEN;
      const dir = new THREE.Vector3(Math.cos(yaw) * 0.55, 0.84, Math.sin(yaw) * 0.55).normalize();
      const bend = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      hairRibbon(buf, tip, dir, bend, head.length * (0.85 + (i % 4) * 0.08), head.droop, Math.max(0.002, head.width * 0.45), skinTip, colorOf(head.color, ((i % 4) - 1.5) * 0.03));
    }
    return;
  }

  const elements = takeFraction(headElements(head), fraction);

  if (head.type === 'spike' || head.type === 'awn') {
    emitRibbon(buf, frames, {
      width: head.width,
      widthScale: 1,
      widthSegments: 2,
      widest: 0.45,
      curl: 0.35,
      colorAt: (t) => colorOf(head.color, -0.04 + t * 0.08),
    }, skinForT);
    for (const el of elements) {
      const f = frameAt(frames, el.t);
      const skin = skinForT(el.t);
      const radial = new THREE.Vector3(Math.cos(el.yaw), 0, Math.sin(el.yaw));
      const bractEnd = f.point.clone().addScaledVector(f.tangent, head.width * 0.8).addScaledVector(radial, head.width * 0.9);
      emitDiamond(buf, bractEnd, f.tangent, f.side, head.width * 1.4 * el.size, head.width * 0.7, skin, colorOf(head.color, 0.04));
      if (head.type === 'awn') {
        const needleDir = safeNormalize(f.tangent.clone().addScaledVector(radial, 0.35), f.tangent);
        const needleEnd = bractEnd.clone().addScaledVector(needleDir, head.length * 0.85 * el.size);
        emitCard(buf, bractEnd, needleEnd, Math.max(0.0008, head.width * 0.12), f.normal, skin, colorOf(head.color, 0.08));
      }
    }
    return;
  }

  if (head.type === 'foxtail' || head.type === 'plume') {
    const plume = head.type === 'plume';
    emitTube(buf, frames, (t) => head.width * (plume ? 0.18 : 0.28) * (1 - t * 0.4), 4, skinForT, () => color);
    for (const el of elements) {
      const f = frameAt(frames, el.t);
      const radial = new THREE.Vector3(Math.cos(el.yaw), 0, Math.sin(el.yaw));
      const dir = safeNormalize(radial.clone().multiplyScalar(plume ? 0.9 : 1).addScaledVector(f.tangent, plume ? 0.45 : 0.2), radial);
      const len = head.width * (plume ? 7.5 : 2.8) * el.size * (0.55 + 0.45 * Math.sin(el.t * Math.PI));
      hairRibbon(buf, f.point, dir, radial, Math.max(0.01, len), head.droop * (plume ? 1 : 0.25), Math.max(0.0008, head.width * (plume ? 0.1 : 0.14)), skinForT(el.t), colorOf(head.color, ((el.i % 5) - 2) * 0.025));
    }
    return;
  }

  if (head.type === 'panicle') {
    emitTube(buf, frames, (t) => Math.max(0.001, head.width * 0.22 * (1 - t * 0.7)), 3, skinForT, () => color);
    for (const el of elements) {
      const f = frameAt(frames, el.t);
      const radial = new THREE.Vector3(Math.cos(el.yaw), 0.15, Math.sin(el.yaw));
      radial.normalize();
      const dir = safeNormalize(radial.clone().addScaledVector(f.tangent, 0.55), radial);
      const len = head.length * 0.42 * el.size;
      const end = f.point.clone().addScaledVector(dir, len).add(new THREE.Vector3(0, -head.droop * len * 0.45, 0));
      emitCard(buf, f.point, end, Math.max(0.001, head.width * 0.16), f.normal, skinForT(el.t), color);
      emitDiamond(buf, end, dir, f.side, head.width * 1.6 * el.size, head.width * 0.7 * el.size, skinForT(Math.min(1, el.t + 0.05)), colorOf(head.color, 0.06));
    }
    return;
  }

  if (head.type === 'spikelet') {
    emitTube(buf, frames, (t) => Math.max(0.0008, head.width * 0.16 * (1 - t * 0.5)), 3, skinForT, () => color);
    for (const el of elements) {
      const f = frameAt(frames, el.t);
      const swing = new THREE.Vector3(Math.cos(el.yaw) * 0.25, -1, Math.sin(el.yaw) * 0.25).normalize();
      const len = head.length * 0.34 * el.size;
      const end = f.point.clone().addScaledVector(swing, len);
      emitCard(buf, f.point, end, Math.max(0.0007, head.width * 0.12), f.normal, skinForT(el.t), color);
      emitDiamond(buf, end, swing, f.side, head.width * 2.4 * el.size, head.width * 1.6 * el.size, skinForT(el.t), colorOf(head.color, 0.05));
    }
  }
}

Object.assign(GG, { smoothstep, GeoBuf, addTriOutward, arcLengths, pointAtArc, integrateCurve, framesFromPoints, frameAt, sampleFrames, widthProfile, emitRibbon, emitTube, emitHead });
})((globalThis.GG = globalThis.GG || {}));

(function (GG) {
'use strict';

/** Species presets. Each one is a partial GrassOptions merged onto the defaults. */
const P = (id, name, group, blurb, options) => ({ id, name, group, blurb, options });

const GROUP_ORDER = ['Turf', 'Meadow', 'Cereal', 'Wetland', 'Ornamental', 'Dune', 'Tropical'];

const PRESETS = [
  P('kentucky-bluegrass', 'Kentucky Bluegrass', 'Turf', 'Dense lawn bunch. Fine blades, mild curl, a soft green.', {
    seed: 11,
    clump: { blades: 22, radius: 0.055, lean: 0.18, leanVariation: 0.08, yawJitter: 1.4, scaleVariation: 0.14 },
    blade: { length: 0.22, lengthVariation: 0.18, width: 0.0055, widest: 0.18, arch: 0.16, droop: 0.22, curl: 0.72, twist: 0.15, segments: 5, widthSegments: 2, raggedness: 0.08 },
    color: { base: '#1a522c', tip: '#8ed15f', variation: 0.14, senescence: 0.04, senescent: '#b08a3e', midrib: 0.22, roughness: 0.78 },
    wind: { strength: 0.32, stiffness: 0.62, speed: 0.46, turbulence: 0.8 },
  }),
  P('bermudagrass', 'Bermudagrass', 'Turf', 'Low, wiry, and a little yellow. Spreads into a tight mat.', {
    seed: 19,
    clump: { blades: 26, radius: 0.07, lean: 0.42, leanVariation: 0.16, yawJitter: 1.6, scaleVariation: 0.12 },
    blade: { length: 0.12, lengthVariation: 0.2, width: 0.0038, widest: 0.15, arch: 0.28, droop: 0.18, curl: 0.4, twist: 0.05, segments: 4, widthSegments: 2, raggedness: 0.06 },
    color: { base: '#3d6a22', tip: '#c6d36a', variation: 0.12, senescence: 0.1, senescent: '#c2a15a', midrib: 0.12, roughness: 0.84 },
    wind: { strength: 0.22, stiffness: 0.7, speed: 0.55 },
  }),
  P('zoysia', 'Zoysia', 'Turf', 'Short stiff carpet. Dark, even, and slow to bend.', {
    seed: 23,
    clump: { blades: 24, radius: 0.05, lean: 0.12, leanVariation: 0.05, yawJitter: 0.8, scaleVariation: 0.08 },
    blade: { length: 0.1, lengthVariation: 0.1, width: 0.0048, widest: 0.2, arch: 0.08, droop: 0.08, curl: 0.5, twist: 0.02, segments: 4, widthSegments: 2, raggedness: 0.04 },
    color: { base: '#174828', tip: '#3f8f45', variation: 0.08, senescence: 0.02, midrib: 0.1, roughness: 0.86 },
    wind: { strength: 0.16, stiffness: 0.82, speed: 0.4 },
  }),
  P('perennial-ryegrass', 'Perennial Ryegrass', 'Turf', 'Glossy upright blades. The clumps look combed.', {
    seed: 29,
    clump: { blades: 16, radius: 0.045, lean: 0.1, leanVariation: 0.06, yawJitter: 0.5, scaleVariation: 0.1 },
    blade: { length: 0.28, lengthVariation: 0.12, width: 0.007, widest: 0.16, arch: 0.1, droop: 0.12, curl: 0.35, twist: 0.04, segments: 5, widthSegments: 2, raggedness: 0.05 },
    color: { base: '#1e5a30', tip: '#b6e07a', variation: 0.1, senescence: 0.03, midrib: 0.28, roughness: 0.55 },
    wind: { strength: 0.28, stiffness: 0.58, speed: 0.42 },
  }),
  P('tall-fescue', 'Tall Fescue', 'Turf', 'Coarse bunchgrass. Longer, wider, and a bit untidy.', {
    seed: 31,
    clump: { blades: 14, radius: 0.09, lean: 0.28, leanVariation: 0.14, yawJitter: 1.3, scaleVariation: 0.2 },
    blade: { length: 0.55, lengthVariation: 0.24, width: 0.012, widest: 0.24, arch: 0.34, droop: 0.3, curl: 0.48, twist: 0.2, segments: 6, widthSegments: 2, raggedness: 0.16 },
    color: { base: '#245433', tip: '#9ccc62', variation: 0.18, senescence: 0.08, midrib: 0.16, roughness: 0.82 },
    wind: { strength: 0.4, stiffness: 0.45, speed: 0.34 },
  }),
  P('meadow-foxtail', 'Meadow Foxtail', 'Meadow', 'Soft meadow stems topped with a short silky bottlebrush.', {
    seed: 41,
    clump: { blades: 8, radius: 0.08, lean: 0.2, scaleVariation: 0.16 },
    blade: { length: 0.32, width: 0.008, arch: 0.25, droop: 0.3, curl: 0.4 },
    stem: { enabled: true, count: 5, height: 0.72, heightVariation: 0.12, radius: 0.0022, lean: 0.08, arch: 0.12, droop: 0.08, leaves: 2, leafStart: 0.2, leafLength: 0.22, leafWidth: 0.007, leafAngle: 28, leafDroop: 0.35, color: '#6a9550' },
    head: { type: 'foxtail', length: 0.07, width: 0.012, density: 22, droop: 0.15, whip: 0.9, color: '#cbb56a', sizeVariation: 0.2 },
    color: { base: '#2a6236', tip: '#a4d36e', variation: 0.14 },
    wind: { strength: 0.38, stiffness: 0.4, turbulence: 0.75 },
  }),
  P('timothy', 'Timothy', 'Meadow', 'Upright hay grass with a long tight cylindrical head.', {
    seed: 43,
    clump: { blades: 6, radius: 0.07, lean: 0.12 },
    blade: { length: 0.36, width: 0.009, arch: 0.18, droop: 0.16, curl: 0.3 },
    stem: { enabled: true, count: 4, height: 0.95, radius: 0.0024, lean: 0.04, arch: 0.06, droop: 0.04, leaves: 3, leafStart: 0.15, leafLength: 0.28, leafWidth: 0.008, leafAngle: 32, leafDroop: 0.25, color: '#7d9a58' },
    head: { type: 'foxtail', length: 0.14, width: 0.01, density: 28, droop: 0.08, whip: 0.7, color: '#d7c48a' },
    color: { base: '#31693c', tip: '#b7dc78' },
    wind: { strength: 0.34, stiffness: 0.55 },
  }),
  P('quaking-grass', 'Quaking Grass', 'Meadow', 'Hair-thin stalks with dangling lockets that shiver.', {
    seed: 47,
    clump: { blades: 4, radius: 0.06, lean: 0.15 },
    blade: { length: 0.22, width: 0.004, curl: 0.2, droop: 0.2 },
    stem: { enabled: true, count: 6, height: 0.48, heightVariation: 0.18, radius: 0.0011, lean: 0.1, arch: 0.2, droop: 0.15, leaves: 1, leafLength: 0.12, leafWidth: 0.004, leafAngle: 40, color: '#8aaa62' },
    head: { type: 'spikelet', length: 0.16, width: 0.008, density: 10, droop: 0.8, whip: 1.3, color: '#e4d7a2', sizeVariation: 0.35 },
    color: { base: '#4e7a40', tip: '#d5e6a4', variation: 0.12 },
    wind: { strength: 0.55, stiffness: 0.25, speed: 0.7, gust: 0.45, turbulence: 0.9 },
  }),
  P('wild-oats', 'Wild Oats', 'Meadow', 'Arching stems and an open, nodding panicle.', {
    seed: 53,
    clump: { blades: 5, radius: 0.08, lean: 0.25 },
    blade: { length: 0.4, width: 0.01, arch: 0.4, droop: 0.35, curl: 0.3 },
    stem: { enabled: true, count: 4, height: 0.85, radius: 0.0026, lean: 0.12, arch: 0.45, droop: 0.35, leaves: 3, leafStart: 0.18, leafLength: 0.3, leafWidth: 0.01, leafAngle: 42, leafDroop: 0.55, color: '#c2b07a' },
    head: { type: 'panicle', length: 0.22, width: 0.016, density: 14, droop: 0.7, whip: 1, color: '#e6d7a4' },
    color: { base: '#5a7040', tip: '#d2c48a', senescence: 0.2, senescent: '#c6ae72' },
    wind: { strength: 0.42, stiffness: 0.35 },
  }),
  P('little-bluestem', 'Little Bluestem', 'Meadow', 'Prairie bunch. Blue at the base, copper at the tips, small spikes.', {
    seed: 59,
    clump: { blades: 16, radius: 0.08, lean: 0.16, yawJitter: 0.7 },
    blade: { length: 0.48, width: 0.0045, widest: 0.12, arch: 0.15, droop: 0.12, curl: 0.65, twist: 0.1, raggedness: 0.1 },
    stem: { enabled: true, count: 3, height: 0.7, radius: 0.0016, leaves: 2, leafLength: 0.2, leafWidth: 0.004, leafAngle: 22, color: '#8a5a48' },
    head: { type: 'spike', length: 0.08, width: 0.008, density: 10, droop: 0.1, color: '#c47a55', whip: 0.6 },
    color: { base: '#6e8494', tip: '#c4623a', variation: 0.16, senescence: 0.35, senescent: '#a34b32', midrib: 0.08 },
    wind: { strength: 0.36, stiffness: 0.5 },
  }),
  P('wheat', 'Wheat', 'Cereal', 'Straw culms, a few broad leaves, and an awned ear.', {
    seed: 61,
    clump: { blades: 3, radius: 0.04, lean: 0.1 },
    blade: { length: 0.25, width: 0.01, arch: 0.2, droop: 0.25, curl: 0.25 },
    stem: { enabled: true, count: 4, height: 0.95, heightVariation: 0.08, radius: 0.0032, lean: 0.04, arch: 0.05, droop: 0.03, leaves: 3, leafStart: 0.12, leafLength: 0.28, leafWidth: 0.012, leafAngle: 30, leafDroop: 0.4, leafCurl: 0.2, phyllotaxy: 180, color: '#d2c48a' },
    head: { type: 'awn', length: 0.1, width: 0.012, density: 16, droop: 0.12, whip: 0.55, bones: 2, color: '#e0c56a', sizeVariation: 0.15 },
    color: { base: '#6d8f45', tip: '#d8c878', variation: 0.1, senescence: 0.25, senescent: '#c6ae62', roughness: 0.74 },
    wind: { strength: 0.3, stiffness: 0.6, speed: 0.32 },
  }),
  P('barley', 'Barley', 'Cereal', 'Like wheat, with a longer beard and a heavier nod.', {
    seed: 67,
    clump: { blades: 2, radius: 0.04 },
    blade: { length: 0.22, width: 0.009 },
    stem: { enabled: true, count: 4, height: 0.82, radius: 0.003, lean: 0.08, arch: 0.18, droop: 0.12, leaves: 3, leafLength: 0.26, leafWidth: 0.011, leafAngle: 34, leafDroop: 0.45, phyllotaxy: 180, color: '#cbb888' },
    head: { type: 'awn', length: 0.16, width: 0.014, density: 18, droop: 0.55, whip: 0.9, color: '#e6d48a' },
    color: { base: '#7d9450', tip: '#e2d29a', senescence: 0.3, senescent: '#c8b070' },
    wind: { strength: 0.36, stiffness: 0.42 },
  }),
  P('rice', 'Rice', 'Cereal', 'Slender arching leaves and an airy panicle.', {
    seed: 71,
    clump: { blades: 6, radius: 0.07, lean: 0.3 },
    blade: { length: 0.45, width: 0.008, arch: 0.7, droop: 0.55, curl: 0.25, segments: 7 },
    stem: { enabled: true, count: 5, height: 0.7, radius: 0.002, lean: 0.1, arch: 0.35, droop: 0.2, leaves: 3, leafLength: 0.32, leafWidth: 0.008, leafAngle: 36, leafDroop: 0.6, color: '#7aaa58' },
    head: { type: 'panicle', length: 0.18, width: 0.01, density: 16, droop: 0.65, whip: 1, color: '#efe6c0' },
    color: { base: '#2f7a48', tip: '#cfe6a0', variation: 0.1 },
    wind: { strength: 0.4, stiffness: 0.32, speed: 0.36 },
  }),
  P('corn', 'Corn', 'Cereal', 'One thick stalk, broad drooping leaves, and a tassel.', {
    seed: 73,
    clump: { blades: 0, radius: 0.05 },
    stem: { enabled: true, count: 1, height: 1.85, radius: 0.016, sides: 6, segments: 10, lean: 0.03, arch: 0.04, droop: 0.02, leaves: 7, leafStart: 0.18, leafLength: 0.72, leafWidth: 0.07, leafAngle: 52, leafDroop: 0.7, leafArch: 0.25, leafCurl: 0.45, phyllotaxy: 180, color: '#7ea24a' },
    head: { type: 'tassel', length: 0.28, width: 0.02, density: 14, droop: 0.85, whip: 1.1, color: '#efe3a8' },
    blade: { segments: 6, widthSegments: 2 },
    color: { base: '#1f6a32', tip: '#b6dc62', variation: 0.08, midrib: 0.3, roughness: 0.7 },
    wind: { strength: 0.28, stiffness: 0.62, bones: 4, speed: 0.28 },
  }),
  P('sorghum', 'Sorghum', 'Cereal', 'Tall cane with long leaves and a dense reddish panicle.', {
    seed: 79,
    clump: { blades: 2, radius: 0.06 },
    blade: { length: 0.4, width: 0.02, droop: 0.3 },
    stem: { enabled: true, count: 1, height: 1.6, radius: 0.01, segments: 8, leaves: 6, leafStart: 0.2, leafLength: 0.55, leafWidth: 0.04, leafAngle: 40, leafDroop: 0.5, leafCurl: 0.3, phyllotaxy: 180, color: '#8a9a55' },
    head: { type: 'panicle', length: 0.28, width: 0.04, density: 22, droop: 0.25, whip: 0.7, color: '#a85048' },
    color: { base: '#3d6e34', tip: '#c4b15a', senescence: 0.15, senescent: '#a68448' },
    wind: { strength: 0.32, stiffness: 0.5, bones: 3 },
  }),
  P('common-reed', 'Common Reed', 'Wetland', 'Tall phragmites. Long straps below, a soft plume above.', {
    seed: 83,
    clump: { blades: 10, radius: 0.12, lean: 0.18 },
    blade: { length: 1.1, width: 0.018, widest: 0.15, arch: 0.35, droop: 0.28, curl: 0.2, segments: 7, raggedness: 0.08 },
    stem: { enabled: true, count: 3, height: 2.3, radius: 0.006, lean: 0.04, arch: 0.08, droop: 0.04, leaves: 2, leafStart: 0.35, leafLength: 0.45, leafWidth: 0.016, leafAngle: 25, color: '#d8d2b0' },
    head: { type: 'plume', length: 0.38, width: 0.03, density: 26, droop: 0.45, whip: 1.15, color: '#f0e6c8' },
    color: { base: '#3e6e58', tip: '#c5d6a4', variation: 0.1 },
    wind: { strength: 0.34, stiffness: 0.4, speed: 0.3 },
  }),
  P('cattail', 'Cattail', 'Wetland', 'Upright straps and a brown sausage on a bare stalk.', {
    seed: 89,
    clump: { blades: 8, radius: 0.08, lean: 0.08, yawJitter: 0.4 },
    blade: { length: 1.35, width: 0.02, widest: 0.12, arch: 0.12, droop: 0.18, curl: 0.22, segments: 7, raggedness: 0.05 },
    stem: { enabled: true, count: 2, height: 1.45, radius: 0.004, lean: 0.02, arch: 0.02, droop: 0.02, leaves: 0, color: '#6d8a48' },
    head: { type: 'mace', length: 0.16, width: 0.018, density: 8, droop: 0.02, whip: 0.4, color: '#6a4028', bones: 2 },
    color: { base: '#1e5a38', tip: '#8fb85a', midrib: 0.12 },
    wind: { strength: 0.26, stiffness: 0.7 },
  }),
  P('papyrus', 'Papyrus', 'Wetland', 'A naked triangular culm under an umbrella of rays.', {
    seed: 97,
    clump: { blades: 0, radius: 0.02 },
    stem: { enabled: true, count: 1, height: 1.7, radius: 0.008, sides: 3, segments: 8, lean: 0.02, leaves: 0, nodeCount: 0, color: '#3e8a48' },
    head: { type: 'umbel', length: 0.34, width: 0.004, density: 36, droop: 0.15, whip: 0.85, color: '#2f8a44' },
    color: { base: '#1f6a38', tip: '#7ec85a' },
    wind: { strength: 0.3, stiffness: 0.55, bones: 3 },
  }),
  P('sedge', 'Sedge', 'Wetland', 'Sharply folded leaves in a fountain. A few short spikes.', {
    seed: 101,
    clump: { blades: 18, radius: 0.1, lean: 0.35, leanVariation: 0.12 },
    blade: { length: 0.6, width: 0.01, widest: 0.2, arch: 0.55, droop: 0.4, curl: 0.95, twist: 0.05, segments: 6 },
    stem: { enabled: true, count: 3, height: 0.55, radius: 0.002, lean: 0.15, arch: 0.2, leaves: 0, color: '#5a8a48' },
    head: { type: 'spike', length: 0.05, width: 0.008, density: 8, droop: 0.2, whip: 0.5, color: '#6a5430' },
    color: { base: '#1a6840', tip: '#b7d878', variation: 0.12, midrib: 0.05 },
    wind: { strength: 0.36, stiffness: 0.4 },
  }),
  P('blue-fescue', 'Blue Fescue', 'Ornamental', 'A tight steel-blue cushion of rolled needles.', {
    seed: 103,
    clump: { blades: 28, radius: 0.06, lean: 0.22, leanVariation: 0.1, yawJitter: 1.5, scaleVariation: 0.12 },
    blade: { length: 0.18, lengthVariation: 0.16, width: 0.0032, widest: 0.12, arch: 0.22, droop: 0.18, curl: 1.05, twist: 0.08, segments: 4, raggedness: 0.06 },
    color: { base: '#5d7e8c', tip: '#d5e4ea', variation: 0.1, senescence: 0.02, midrib: 0.05, roughness: 0.9 },
    wind: { strength: 0.3, stiffness: 0.4, speed: 0.5, turbulence: 0.85 },
  }),
  P('blood-grass', 'Japanese Blood Grass', 'Ornamental', 'Upright blades that go from green to red at the tip.', {
    seed: 107,
    clump: { blades: 16, radius: 0.06, lean: 0.08, yawJitter: 0.4 },
    blade: { length: 0.5, width: 0.008, widest: 0.2, arch: 0.08, droop: 0.1, curl: 0.3, twist: 0.02, raggedness: 0.04 },
    color: { base: '#2c6a32', tip: '#c42e2a', variation: 0.1, senescence: 0.15, senescent: '#8e2420', midrib: 0.18 },
    wind: { strength: 0.26, stiffness: 0.68, speed: 0.36 },
  }),
  P('fountain-grass', 'Fountain Grass', 'Ornamental', 'Arching mound with foxtail culms spilling outward.', {
    seed: 109,
    clump: { blades: 16, radius: 0.14, lean: 0.55, leanVariation: 0.15 },
    blade: { length: 0.7, width: 0.006, arch: 0.9, droop: 0.65, curl: 0.45, segments: 7, raggedness: 0.1 },
    stem: { enabled: true, count: 4, height: 0.85, radius: 0.0022, lean: 0.35, arch: 0.7, droop: 0.4, leaves: 1, leafLength: 0.25, leafWidth: 0.005, leafAngle: 30, color: '#7a8a48' },
    head: { type: 'foxtail', length: 0.12, width: 0.016, density: 20, droop: 0.35, whip: 1, color: '#e7d7c0' },
    color: { base: '#3a6230', tip: '#c5d48a', variation: 0.12 },
    wind: { strength: 0.45, stiffness: 0.3, speed: 0.34 },
  }),
  P('feather-reed', 'Feather Reed Grass', 'Ornamental', 'Strictly upright. Narrow plumes, almost a row of spears.', {
    seed: 113,
    clump: { blades: 8, radius: 0.05, lean: 0.06, yawJitter: 0.2 },
    blade: { length: 0.45, width: 0.007, arch: 0.06, droop: 0.05, curl: 0.25 },
    stem: { enabled: true, count: 5, height: 1.35, radius: 0.0028, lean: 0.02, arch: 0.03, droop: 0.02, leaves: 2, leafStart: 0.15, leafLength: 0.32, leafWidth: 0.008, leafAngle: 18, leafDroop: 0.12, color: '#8ea868' },
    head: { type: 'plume', length: 0.22, width: 0.012, density: 18, droop: 0.08, whip: 0.45, color: '#f3efe0' },
    color: { base: '#3e6840', tip: '#dfe6c4' },
    wind: { strength: 0.22, stiffness: 0.78, speed: 0.3 },
  }),
  P('miscanthus', 'Miscanthus', 'Ornamental', 'A tall fan of arching blades and silver plumes.', {
    seed: 127,
    clump: { blades: 14, radius: 0.16, lean: 0.4 },
    blade: { length: 1.3, width: 0.01, widest: 0.18, arch: 0.65, droop: 0.4, curl: 0.3, segments: 8, raggedness: 0.06 },
    stem: { enabled: true, count: 3, height: 1.8, radius: 0.004, lean: 0.08, arch: 0.2, droop: 0.1, leaves: 2, leafLength: 0.5, leafWidth: 0.01, leafAngle: 24, color: '#cfc6a4' },
    head: { type: 'plume', length: 0.32, width: 0.02, density: 24, droop: 0.35, whip: 1.05, color: '#f7f1e4' },
    color: { base: '#4a7040', tip: '#e4e0c0', variation: 0.1, senescence: 0.12, senescent: '#c2b48a' },
    wind: { strength: 0.38, stiffness: 0.36, speed: 0.28 },
  }),
  P('pampas-grass', 'Pampas Grass', 'Ornamental', 'A huge basal fountain and tall cream plumes.', {
    seed: 131,
    clump: { blades: 16, radius: 0.22, lean: 0.6, leanVariation: 0.12 },
    blade: { length: 1.15, width: 0.012, arch: 0.85, droop: 0.55, curl: 0.35, segments: 7, raggedness: 0.14 },
    stem: { enabled: true, count: 3, height: 2.1, radius: 0.006, lean: 0.06, arch: 0.1, droop: 0.05, leaves: 1, leafLength: 0.4, leafWidth: 0.01, leafAngle: 20, color: '#ddd4b8' },
    head: { type: 'plume', length: 0.55, width: 0.045, density: 30, droop: 0.4, whip: 1.2, color: '#fbf6ea', bones: 3 },
    color: { base: '#6a7848', tip: '#ddd6b0', variation: 0.1, senescence: 0.18, senescent: '#c8c0a0' },
    wind: { strength: 0.4, stiffness: 0.32, speed: 0.26, bones: 3 },
  }),
  P('marram', 'Marram Grass', 'Dune', 'Stiff rolled dune grass. It leans with the prevailing wind and barely flexes at the base.', {
    seed: 137,
    clump: { blades: 14, radius: 0.08, lean: 0.32, leanVariation: 0.06, yawJitter: 0.35 },
    blade: { length: 0.7, width: 0.005, widest: 0.1, arch: 0.12, droop: 0.06, curl: 1.15, twist: 0.35, segments: 6, raggedness: 0.05 },
    color: { base: '#6a8060', tip: '#d2d4b0', variation: 0.08, senescence: 0.12, senescent: '#c2b48a', roughness: 0.88 },
    wind: { direction: 20, strength: 0.24, stiffness: 0.88, bias: 0.35, speed: 0.34, turbulence: 0.3 },
  }),
  P('bamboo', 'Bamboo', 'Tropical', 'A segmented culm with a crown of lance-shaped leaves.', {
    seed: 139,
    clump: { blades: 0, radius: 0.04 },
    stem: { enabled: true, count: 1, height: 3.2, radius: 0.022, sides: 8, segments: 18, lean: 0.03, arch: 0.05, droop: 0.01, nodeCount: 11, nodeBulge: 0.55, leaves: 12, leafStart: 0.62, leafLength: 0.28, leafWidth: 0.018, leafAngle: 48, leafDroop: 0.35, leafArch: 0.15, leafCurl: 0.15, phyllotaxy: 160, color: '#d2b56a' },
    head: { type: 'none' },
    blade: { widthSegments: 2, segments: 4 },
    color: { base: '#3d7a32', tip: '#c6dc72', variation: 0.08, midrib: 0.16, roughness: 0.62 },
    wind: { strength: 0.22, stiffness: 0.72, bones: 4, speed: 0.24 },
  }),
  P('sugarcane', 'Sugarcane', 'Tropical', 'Thick jointed cane, long broad leaves, and a dusty plume.', {
    seed: 149,
    clump: { blades: 0, radius: 0.06 },
    stem: { enabled: true, count: 1, height: 2.4, radius: 0.018, sides: 7, segments: 12, nodeCount: 7, nodeBulge: 0.28, leaves: 8, leafStart: 0.15, leafLength: 0.85, leafWidth: 0.045, leafAngle: 42, leafDroop: 0.55, leafCurl: 0.25, phyllotaxy: 140, color: '#e2d2a0' },
    head: { type: 'plume', length: 0.4, width: 0.03, density: 20, droop: 0.3, whip: 0.8, color: '#efe6d4' },
    color: { base: '#3f7a30', tip: '#dfe6b0', midrib: 0.2, roughness: 0.68 },
    wind: { strength: 0.3, stiffness: 0.55, bones: 3, speed: 0.26 },
  }),
];

function listSpecies() {
  return [...PRESETS].sort((a, b) => {
    const ga = GROUP_ORDER.indexOf(a.group);
    const gb = GROUP_ORDER.indexOf(b.group);
    if (ga !== gb) return ga - gb;
    return a.name.localeCompare(b.name);
  }).map(({ id, name, group, blurb }) => ({ id, name, group, blurb }));
}

function findPreset(query) {
  if (!query) return undefined;
  const q = String(query).trim().toLowerCase();
  return PRESETS.find((preset) => preset.id === q || preset.name.toLowerCase() === q);
}

Object.assign(GG, { GROUP_ORDER, PRESETS, listSpecies, findPreset });
})((globalThis.GG = globalThis.GG || {}));

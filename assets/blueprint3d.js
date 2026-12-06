/* Hutsol architectural drawings. Metres, positive Y up. */
(function (root) {
  "use strict";

  const W = 8, D = 3.5, H = 2.6, RIDGE = H + D, CUT = 3.65, OPEN = -2.35;
  const PAL = {
    service: { bg: "#f5f8fc", ink: "#1a2330", accent: "#1f5fa6", cut: "#294257", rust: "#7891aa",
      brick: "#b4562a", buff: "#c2a581" },
    build: { bg: "#183a63", ink: "#ffffff", accent: "#80beae", cut: "#ffe2cc", rust: "#b4562a",
      brick: "#b4562a", buff: "#ffe2cc" },
    sketch: { bg: "#fffefa", ink: "#272824", accent: "#485349", cut: "#302d28", rust: "#a9b8a0",
      brick: "#302d28", buff: "#938d81" },
    // Painted drawings (owner 2026-12-05): cream / brick sheets, buildings in material colours.
    paintLight: { bg: "#f4eee5", ink: "#2b2a28", accent: "#9c4a36", cut: "#6e4b3a", rust: "#b08c62",
      brick: "#a5533b", buff: "#d8c4a0" },
    paintDark: { bg: "#4a2a22", ink: "#f6eee4", accent: "#e3c9a3", cut: "#f0c9a8", rust: "#c2603f",
      brick: "#a5533b", buff: "#d8c4a0" }
  };
  // Material colours for the painted looks; strength = share of the colour over the sheet.
  const PAINT = {
    brick: ["#a5533b", .96], buff: ["#d8c4a0", .96], roof: ["#4a4744", .92], darkRoof: ["#33312f", .95],
    metal: ["#7b8086", .92], frame: ["#2b2a28", .9], darkFrame: ["#26241f", .95], glass: ["#9cc3d2", .9],
    reveal: ["#8a6f60", .8], deck: ["#b48a5e", .9], timber: ["#b48a5e", .9], floor: ["#cdb38c", .9],
    laminate: ["#c49a6c", .95], gypsum: ["#ece6dc", .95], batt: ["#e8c867", .95], membrane: ["#6d8fa0", .9],
    slab: ["#aaa59c", .95], screed: ["#bdb7ad", .95], air: ["#e9e2d6", .6], soil: ["#8f7f5f", .7],
    leaf: ["#7d9b5e", .9], crown: ["#6f8f52", .9], crownLight: ["#8fae6b", .9], quay: ["#bcb7ad", .9],
    water: ["#6f97a8", .85]
  };
  for (const look of ["paintLight", "paintDark"])
    for (const [mat, [color]] of Object.entries(PAINT)) PAL[look]["m_" + mat] = color;
  // Width (CSS px), colour, opacity, and first-view draw order.
  const PEN = {
    datum: [.68, "accent", .16, 0],
    site: [.84, "ink", .43, .14],
    grain: [.69, "ink", .44, .42],
    mortar: [.61, "ink", .23, .42],
    seam: [.79, "ink", .55, .34],
    twig: [.77, "ink", .50, .40],
    fine: [.83, "ink", .65, .34],
    frame: [1.13, "ink", .91, .21],
    edge: [1.61, "ink", .98, .04],
    glass: [.71, "accent", .40, .49],
    technical: [.94, "accent", .97, .55],
    hatch: [.80, "cut", .76, .58],
    cut: [2.12, "cut", 1, .16]
  };
  // Detail pens that also fade when a canvas asks for lighter lines (data-bp-weight < 1).
  const LIGHT_PENS = new Set(["grain", "mortar", "seam", "fine", "hatch", "twig", "site"]);
  // Small tone differences separate materials while opaque faces suppress hidden edges.
  const FILL = {
    paper: ["ink", 0], roof: ["ink", .042], frame: ["ink", .14], glass: ["accent", .075],
    reveal: ["ink", .063], soil: ["accent", .032], leaf: ["accent", .066],
    deck: ["ink", .033], floor: ["ink", .052], gypsum: ["ink", .11], timber: ["rust", .55],
    batt: ["rust", .49], membrane: ["accent", .47], slab: ["rust", .68],
    screed: ["ink", .18], laminate: ["rust", .79], air: ["rust", .17],
    brick: ["brick", .22], buff: ["buff", .18], darkRoof: ["ink", .13],
    metal: ["ink", .105], darkFrame: ["ink", .75], crown: ["accent", .10],
    crownLight: ["accent", .075], quay: ["accent", .08], water: ["accent", .055]
  };

  function geometry() {
    const groups = {}, labels = [];
    let group;
    function use(name) {
      group = groups[name] || (groups[name] = { faces: {}, lines: {} });
    }
    function line(a, b, pen = "edge") {
      (group.lines[pen] ||= []).push([a, b]);
    }
    function poly(points, pen = "edge", closed = true) {
      for (let i = 1; i < points.length; i++) line(points[i - 1], points[i], pen);
      if (closed) line(points[points.length - 1], points[0], pen);
    }
    function face(points, material = "paper", pen) {
      const tris = group.faces[material] ||= [];
      for (let i = 2; i < points.length; i++) tris.push([points[0], points[i - 1], points[i]]);
      if (pen) poly(points, pen);
    }
    function zRect(a, b, c, d, z) {
      return [[a, b, z], [c, b, z], [c, d, z], [a, d, z]];
    }
    function xRect(a, b, c, d, x) {
      return [[x, b, a], [x, b, c], [x, d, c], [x, d, a]];
    }
    function yRect(a, b, c, d, y) {
      return [[a, y, b], [c, y, b], [c, y, d], [a, y, d]];
    }
    function prism(front, back, material, pen) {
      face(front, material, pen);
      face(back, material, pen);
      for (let i = 0; i < front.length; i++) {
        const j = (i + 1) % front.length;
        face([front[i], front[j], back[j], back[i]], material);
        if (pen) line(front[i], back[i], pen);
      }
    }
    function box(x0, y0, z0, x1, y1, z1, material = "paper", pen = "frame") {
      prism(zRect(x0, y0, x1, y1, z0), zRect(x0, y0, x1, y1, z1), material, pen);
    }
    function label(view, text, p, anchor = "middle", leader) {
      labels.push({ view, text, p, anchor, leader });
      if (leader) {
        const knee = [p[0], leader[1] + (p[1] - leader[1]) * .72, p[2]];
        line(leader, knee, "technical");
        line(knee, p, "technical");
        line([leader[0] - .07, leader[1] + .07, leader[2]], [leader[0] + .07, leader[1] - .07, leader[2]], "technical");
      }
    }
    function hatch(rect, step, crossHatch = false) {
      const [a, b, , d] = rect;
      const width = Math.hypot(...sub(b, a)), height = Math.hypot(...sub(d, a));
      const at = (u, v) => a.map((n, k) => n + (b[k] - n) * u / width + (d[k] - n) * v / height);
      for (let u = -height + step / 2; u < width; u += step) {
        const uv = [Math.max(0, -u), Math.min(height, width - u)];
        line(at(u + uv[0], uv[0]), at(u + uv[1], uv[1]), "hatch");
        if (crossHatch) line(at(u + uv[0], height - uv[0]), at(u + uv[1], height - uv[1]), "hatch");
      }
    }
    function dimX(view, a, b, z, from, text) {
      const y = -.02;
      line([a, y, z], [b, y, z], "technical");
      for (const x of [a, b]) {
        line([x, y, from], [x, y, z + .18], "technical");
        line([x - .1, y, z + .13], [x + .1, y, z - .13], "technical");
      }
      label(view, text, [(a + b) / 2, y + .09, z]);
    }
    function level(view, x, y, z, text) {
      poly([[x - .11, y + .13, z], [x, y, z], [x + .11, y + .13, z]], "technical");
      line([x - .11, y, z], [x + .61, y, z], "technical");
      label(view, text, [x + .16, y + .07, z], "start");
    }
    return { groups, labels, use, line, poly, face, zRect, xRect, yRect, prism, box, label, hatch, dimX, level };
  }

  function drawTree(g, x, z, height, radius, seed) {
    const { line, poly, face, box } = g;
    box(x - .055, -.07, z - .05, x + .055, height * .65, z + .05, "frame", "site");
    const rings = [[.52, .48], [1, .69], [.84, .89], [.26, 1.02]].map(([r, y], i) =>
      Array.from({ length: 14 }, (_, j) => {
        const theta = j * Math.PI / 7 + seed + i * .12;
        const wobble = 1 + .14 * Math.sin(i * 5 + j * 4.4 + seed);
        return [x + radius * r * wobble * Math.cos(theta), height * (y + .027 * Math.sin(j * 2.3 + i)),
          z + radius * r * wobble * Math.sin(theta) * .85];
      }));
    for (let i = 1; i < rings.length; i++) {
      for (let j = 0; j < rings[i].length; j++) {
        const next = (j + 1) % rings[i].length;
        const a = rings[i - 1][j], b = rings[i - 1][next], c = rings[i][next], d = rings[i][j];
        const material = Math.sin(i * 2 + j * .9 + seed) > .3 ? "crownLight" : "crown";
        face([a, b, c, d], material);
        if ((i + j) % 3 !== 0) line(a, b, "twig");
        if ((i * 3 + j) % 4 === 0) {
          const middle = a.map((n, k) => (n + b[k] + c[k] + d[k]) / 4);
          poly([a, [middle[0], middle[1] + .04, middle[2] + .055], d], "twig", false);
        }
      }
    }
    for (const ring of [rings[0], rings.at(-1)]) {
      const middle = [x, ring.reduce((sum, p) => sum + p[1], 0) / ring.length, z];
      ring.forEach((p, i) => face([middle, p, ring[(i + 1) % ring.length]], "crown"));
      poly(ring, "twig");
    }
  }

  function buildModel() {
    const shape = geometry();
    const { groups, labels, use, line, poly, face, zRect, xRect, yRect, prism, box, label, hatch, dimX, level } = shape;

    use("site");
    face(yRect(-11.3, -6.9, 15, 9.5, -.11), "paper", "site");
    for (let x = -10; x <= 14; x += 2) line([x, -.10, -6.9], [x, -.10, 9.5], "datum");
    for (let z = -6; z <= 9; z += 2) line([-11.3, -.10, z], [15, -.10, z], "datum");
    for (const x of [-11.3, 15]) for (const z of [-6.9, 9.5]) {
      line([x - .25, -.09, z], [x + .25, -.09, z], "site");
      line([x, -.09, z - .25], [x, -.09, z + .25], "site");
    }
    use("cutSite");
    face(yRect(-10.2, -5.7, 7.3, 6.1, -.96), "paper", "site");
    for (let x = -10; x < 7; x += 2) line([x, -.955, -5.7], [x, -.955, 6.1], "datum");
    for (let z = -5; z < 6; z += 2) line([-10.2, -.955, z], [7.3, -.955, z], "datum");

    const front = [[-6.55, .28, -5.76, 2.24], [-4.94, .28, -4.13, 2.24],
      [-1.23, .02, 1.11, 2.38, "entry"], [3.19, .28, 4.12, 2.24], [5.36, .28, 6.29, 2.24]];
    const rear = [[-6.51, .84, -5.32, 2.19], [-3.34, .84, -1.65, 2.19], [.50, .40, 1.6, 2.19]];

    function opening(w, z, side) {
      const [l, b, r, t, type] = w, back = z - side * (type === "entry" ? .70 : .26);
      const rim = zRect(l, b, r, t, z), reveal = zRect(l, b, r, t, back);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        face([rim[i], rim[j], reveal[j], reveal[i]], "reveal");
        line(rim[i], reveal[i], "fine");
      }
      poly(rim, "edge");
      poly(reveal, "frame");
      if (type === "entry") {
        const left = l + .20, split = left + 1.09, top = t - .13;
        face(zRect(l, b, r, t, back), "paper");
        face(zRect(left, b + .022, split, top, back + .014 * side), "frame", "edge");
        face(zRect(split + .075, b + .19, r - .20, top, back + .014 * side), "glass", "frame");
        poly(zRect(left + .06, b + .068, split - .06, top - .052, back + .021 * side), "fine");
        line([split - .19, 1.02, back + .028 * side], [split - .36, 1.02, back + .028 * side], "technical");
        box(l - .09, -.073, Math.min(z, back), r + .09, .018, Math.max(z, back) + .16, "deck");
      } else {
        const inner = zRect(l, b, r, t, z - side * .355);
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          face([inner[i], inner[j], reveal[j], reveal[i]], "reveal");
          line(inner[i], reveal[i], "fine");
        }
        poly(inner, "frame");
        face(zRect(l + .055, b + .062, r - .055, t - .055, back + .008 * side), "glass", "frame");
        const rail = b + (t - b) * .73;
        line([l + .055, rail, back], [r - .055, rail, back], "frame");
        face([[l - .09, b - .018, back], [r + .09, b - .018, back],
          [r + .09, b - .039, z + .105 * side], [l - .09, b - .039, z + .105 * side]], "frame", "frame");
      }
    }
    function sideWall(a, b, z, windows) {
      const side = Math.sign(z);
      const inside = z - .355 * side;
      const openings = windows.filter(w => w[0] >= a && w[2] <= b);
      let start = a;
      for (const w of openings) {
        for (const zz of [z, inside]) {
          face(zRect(start, .018, w[0], H, zz));
          if (w[1] > .025) face(zRect(w[0], .018, w[2], w[1], zz));
          face(zRect(w[0], w[3], w[2], H, zz));
        }
        opening(w, z, side);
        start = w[2];
      }
      for (const zz of [z, inside]) {
        face(zRect(start, .018, b, H, zz));
        poly(zRect(a, .018, b, H, zz), zz === z ? "edge" : "fine");
      }
      face(yRect(a, Math.min(z, inside), b, Math.max(z, inside), H));
      for (let i = 0, x = a + .055; x < b; x += .30) {
        const hole = openings.find(w => x > w[0] && x < w[2]);
        const zz = z + .002 * side;
        if (!hole || hole[1] > .033) line([x, .055, zz], [x, hole ? hole[1] : H, zz], "grain");
        if (hole) line([x, hole[3], zz], [x, H, zz], "grain");
      }
      for (const x of [a, b]) line([x + (x === a ? .045 : -.045), .018, z], [x + (x === a ? .045 : -.045), H, z], "frame");
    }
    function gableY(z) { return RIDGE - Math.abs(z); }
    function endWall() {
      masonryWall(shape, (u, y, d) => [-W - d, y, u], 2 * D, H, D, "paper");
      const end = x => [[x, .018, -D], [x, .018, D], [x, H, D], [x, RIDGE, 0], [x, H, -D]];
      const outside = end(-W), inside = end(-W + .355);
      face(inside, "paper", "fine");
      for (let i = 0; i < outside.length; i++) {
        const j = (i + 1) % outside.length;
        face([outside[i], outside[j], inside[j], inside[i]], "reveal");
      }
    }
    function plinth(a, b, z1 = D) {
      box(a, -.12, -D, b, .018, z1, "reveal");
      for (const z of [-D, z1]) {
        const zz = z + Math.sign(z) * .007;
        line([a, -.052, zz], [b, -.052, zz], "fine");
        for (let x = a + .15; x < b; x += .23) line([x, -.12, zz], [x, -.052, zz], "mortar");
      }
    }
    use("exterior");
    plinth(-W, W);
    sideWall(-W, W, D, front);
    sideWall(-W, W, -D, rear);
    endWall();

    use("glazed");
    const bays = [-3.5, -2.47, -1.47, -.53, .53, 1.47, 2.47, 3.5];
    function head(a, b, x, lower) {
      const top = [[x, gableY(b), b]];
      if (a < 0 && b > 0) top.push([x, RIDGE, 0]);
      top.push([x, gableY(a), a]);
      return [[x, lower, a], [x, lower, b], ...top];
    }
    bays.slice(1).forEach((b, i) => {
      const a = bays[i], l = a + .038, r = b - .038;
      const bottom = .038, top = 2.245, glazing = W - .115;
      face(head(l, r, glazing, top + .043), "glass", "frame");
      face(xRect(l, bottom, r, top, glazing), "glass", i === 3 ? "edge" : "frame");
      face(xRect(l, top, r, top + .043, glazing + .022), "frame", "frame");
      if (i !== 3) {
        line([glazing, 1.24, l], [glazing, 1.24, r], "frame");
        line([glazing + .003, 1.52, l + .17], [glazing + .003, 1.82, l + .37], "glass");
        line([glazing + .003, 1.53, l + .22], [glazing + .003, 1.74, l + .37], "glass");
      }
      if (i > 0) box(glazing - .053, bottom, a - .032, W - .037, gableY(a) - .072, a + .032, "frame");
    });
    const gable = x => [[x, .018, -D], [x, .018, D], [x, H, D], [x, RIDGE, 0], [x, H, -D]];
    poly(gable(W), "edge");
    poly(gable(W - .176), "frame");
    gable(W).forEach((p, i) => line(p, gable(W - .176)[i], "frame"));
    face(xRect(-.44, .085, .44, 2.16, W - .105), "glass", "frame");
    poly(xRect(-.50, .038, .50, 2.20, W - .086), "edge");
    line([W - .068, 1.044, .24], [W - .068, 1.044, .45], "frame");
    line([W - .068, .996, .45], [W - .068, 1.086, .45], "frame");
    for (const z of [-2.49, 2.49]) line([W - .083, H, z], [W - .083, H, 0], "frame");

    function roofPoint(x, z, lift = 0) { return [x, gableY(z) + lift, z]; }
    function roofRect(x0, x1, z0, z1, lift = 0) {
      return [roofPoint(x0, z0, lift), roofPoint(x1, z0, lift), roofPoint(x1, z1, lift), roofPoint(x0, z1, lift)];
    }
    const lights = [[-5.31, -4.31, 1.12, 2.19], [1.69, 2.69, 1.12, 2.19]];
    function roof(a, b, side, skylights = []) {
      let end = a;
      for (const [l, r, n, f] of skylights) {
        face(roofRect(end, l, 0, side * D), "roof");
        face(roofRect(l, r, 0, n), "roof");
        face(roofRect(l, r, f, side * D), "roof");
        face(roofRect(l, r, n, f, .006), "glass", "edge");
        poly(roofRect(l + .064, r - .064, n + .074, f - .074, .008), "frame");
        line(roofPoint(l + .13, f - .2, .009), roofPoint(r - .22, n + .28, .009), "glass");
        end = r;
      }
      face(roofRect(end, b, 0, side * D), "roof");
      poly(roofRect(a, b, 0, side * D), "edge");
      for (let x = a + .5; x < b - .04; x += .5) {
        const hole = skylights.find(w => x > w[0] && x < w[1]);
        line(roofPoint(x, 0, .009), roofPoint(x, hole ? hole[2] : side * D, .009), "fine");
        if (hole) line(roofPoint(x, hole[3], .009), roofPoint(x, side * D, .009), "fine");
      }
      line(roofPoint(a, side * .06, .012), roofPoint(b, side * .06, .012), "fine");
      line(roofPoint(a, side * (D - .043), .012), roofPoint(b, side * (D - .043), .012), "frame");
    }
    use("roof");
    roof(-W, W, -1);
    roof(-W, W, 1, lights);

    use("terrace");
    box(8.04, -.11, -3.58, 10.37, .007, 3.59, "deck");
    box(10.37, -.11, -3.59, 10.76, -.052, 3.59, "deck");
    box(8.03, -.11, 3.59, 10.37, -.052, 3.94, "deck");
    for (let x = 8.19; x < 10.33; x += .137) {
      line([x, .009, -3.57], [x, .009, 3.58], "fine");
      for (const z of [-3.42, 3.42]) line([x + .025, .009, z], [x + .055, .009, z], "grain");
    }
    line([10.59, -.05, -3.59], [10.59, -.05, 3.59], "fine");
    for (let z = 4.32; z < 9; z += .68) {
      face(yRect(-.88, z, .80, z + .60, -.063), "deck", "site");
      line([-.05, -.062, z], [-.05, -.062, z + .60], "site");
    }

    function tube(path, radius, sides, material, pen) {
      const rings = path.map((p, i) => {
        const along = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
        const one = norm(cross(along, Math.abs(along[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
        const two = cross(along, one);
        return Array.from({ length: sides }, (_, j) => {
          const angle = j * 2 * Math.PI / sides;
          return p.map((n, k) => n + radius * (one[k] * Math.cos(angle) + two[k] * Math.sin(angle)));
        });
      });
      for (let i = 1; i < rings.length; i++) prism(rings[i - 1], rings[i], material, pen);
    }
    use("annex");
    const ax = -7.94, bx = -2.52, az = 5.68, bz = 8.43;
    box(ax, 2.15, az, bx, 2.37, bz, "roof", "edge");
    for (let x = ax + .25; x < bx; x += .33) line([x, 2.374, az], [x, 2.374, bz], "grain");
    for (const x of [ax + .13, bx - .27]) for (const z of [az + .14, bz - .21]) {
      box(x, -.075, z, x + .14, 2.15, z + .14, "frame");
      box(x - .035, -.08, z - .035, x + .175, .025, z + .175, "reveal", "fine");
    }
    box(ax + .13, -.075, az + .06, bx - .14, 2.15, az + .20, "reveal");
    for (let x = ax + .15; x < bx - .14; x += .131) line([x, .04, az + .202], [x, 2.14, az + .202], "grain");
    box(ax + .07, -.115, az - .16, bx + .13, -.057, bz + .30, "deck", "site");
    for (let z = az; z < bz + .2; z += .47) line([ax + .07, -.055, z], [bx + .13, -.055, z], "site");

    use("gutter");
    const g = [[-.015, 0], [.027, -.09], [.102, -.135], [.175, -.115], [.219, -.05], [.228, 0]];
    for (let i = 1; i < g.length; i++) {
      const [u, v] = g[i - 1], [s, t] = g[i];
      face([[ax, 2.27 + v, bz + u], [bx, 2.24 + v, bz + u],
        [bx, 2.24 + t, bz + s], [ax, 2.27 + t, bz + s]], "reveal");
      line([ax, 2.27 + t, bz + s], [bx, 2.24 + t, bz + s], i === g.length - 1 ? "edge" : "fine");
    }
    for (const x of [ax, bx]) {
      const profile = g.map(([z, y]) => [x, (x === ax ? 2.27 : 2.24) + y, bz + z]);
      face(profile, "frame", "frame");
    }
    const spout = bx - .16;
    tube([[spout, 2.15, bz + .126], [spout, 1.99, bz + .126], [spout - .12, 1.84, bz + .045],
      [spout - .12, .17, bz + .045], [spout - .12, .085, bz + .13], [spout - .12, .085, bz + .24]], .051, 7, "frame", "fine");
    for (const y of [.44, 1.44]) box(spout - .19, y, bz - .105, spout - .044, y + .047, bz + .108, "reveal", "fine");
    for (let x = ax + .33; x < bx; x += .58) {
      poly(g.map(([z, y]) => [x, 2.27 + y - (x - ax) * .0057, bz + z + .003]), "fine", false);
    }

    use("garden");
    face(yRect(10.77, -4.16, 14.67, 8.53, -.073), "soil", "site");
    face(yRect(.83, 5.48, 10.77, 8.53, -.072), "soil", "site");
    for (let z = 5.83; z < 8.52; z += .37) line([.85, -.07, z], [10.77, -.07, z], "datum");
    for (let z = -3.83; z < 5.48; z += .42) line([10.8, -.07, z], [14.52, -.07, z], "datum");
    function hedge(x0, x1, z0) {
      const top = x => xRect(z0 + .115, -.076, z0 + .65, .85, x);
      const bevel = x => [top(x)[0], [x, -.076, z0 + .765], [x, .64, z0 + .765],
        top(x)[2], top(x)[3], [x, .64, z0], [x, -.076, z0]];
      prism(bevel(x0), bevel(x1), "leaf", "site");
      for (let x = x0 + .33; x < x1 - .08; x += .34) {
        const d = Math.sin(x * 13.8) * .028;
        poly([[x, .13 + d, z0 + .767], [x + .07, .42, z0 + .767],
          [x, .65, z0 + .761], [x + .04, .853, z0 + .58]], "site", false);
      }
      line([x0, .635, z0 + .767], [x1, .635, z0 + .767], "fine");
    }
    hedge(.94, 6.22, 8.32);
    hedge(7.21, 12.02, 8.32);
    const bed = [[10.31, -.056, 5.66], [12.87, -.056, 5.66], [13.52, -.056, 6.23],
      [13.52, -.056, 7.83], [12.91, -.056, 8.11], [10.31, -.056, 7.83]];
    face(bed, "deck", "site");
    for (let i = 0; i < 16; i++) {
      const x = 10.52 + i % 5 * .54 + Math.sin(i * 5) * .12, z = 5.94 + Math.floor(i / 5) * .51;
      for (let j = 0; j < 5; j++) {
        const th = j * 2.4 + i, r = .11 + Math.sin(i * 3.4 + j) ** 2 * .18;
        const dx = Math.cos(th) * r, dz = Math.sin(th) * r;
        poly([[x, -.052, z], [x + dx * .47, .12 + r * .38, z + dz * .47], [x + dx, .045, z + dz]], "site", false);
      }
    }
    drawTree(shape, 12.37, 6.77, 3.40, 1.27, .73);
    drawTree(shape, 13.13, -.53, 4.17, 1.54, 2.19);

    use("fence");
    const posts = [6.82, 8.54, 10.28, 12.02, 13.17], fz = -4.81;
    const leaf0 = 12.115, leaf1 = 13.079;
    for (const x of posts) {
      box(x - .061, -.084, fz - .061, x + .061, 1.74, fz + .076, "frame");
      box(x - .082, 1.74, fz - .078, x + .082, 1.777, fz + .091, "roof", "fine");
    }
    function fenceBay(a, b, gate) {
      for (const y of [.37, 1.35]) box(a, y - .052, fz + .018, b, y + .060, fz + .085, "frame", "frame");
      for (let x = a; x + .04 < b; x += .119) {
        const r = Math.min(x + .10, b), bottom = gate ? .14 : .075, top = gate ? 1.62 : 1.68;
        box(x, bottom, fz - .042, r, top, fz + .012, "paper", "fine");
        line([x + .024, bottom + .033, fz + .014], [x + .024, top - .033, fz + .014], "grain");
      }
    }
    for (let i = 0; i < 3; i++) fenceBay(posts[i] + .066, posts[i + 1] - .065, false);
    fenceBay(leaf0, leaf1, true);
    const brace = [[leaf1 - .013, .307, fz + .089], [leaf1 - .075, .356, fz + .089],
      [leaf0 + .012, 1.426, fz + .089], [leaf0 + .012, 1.285, fz + .089]];
    face(brace, "timber", "edge");
    for (const y of [.38, 1.39]) {
      box(leaf1 - .158, y - .035, fz + .086, posts[4] + .026, y + .035, fz + .108, "membrane", "fine");
      tube([[leaf1 + .039, y - .059, fz + .114], [leaf1 + .039, y + .059, fz + .114]], .021, 7, "frame", "fine");
    }
    box(leaf0 - .123, 1.02, fz + .086, leaf0 + .148, 1.057, fz + .115, "membrane", "fine");

    use("cutShell");
    sideWall(-W, OPEN, D, front);
    sideWall(-W, CUT, -D, rear);
    endWall();
    roof(-W, CUT, -1);
    roof(-W, OPEN, 1, [lights[0]]);
    function roofPack(a, b, fromZ, toZ) {
      for (const [lower, upper, material] of [[-.25, -.091, "timber"],
        [-.091, -.072, "membrane"], [-.072, -.022, "air"], [-.022, 0, "laminate"]]) {
        const strip = (x, z0, z1) => [roofPoint(x, z0, lower), roofPoint(x, z1, lower),
          roofPoint(x, z1, upper), roofPoint(x, z0, upper)];
        prism(strip(a, fromZ, toZ), strip(b, fromZ, toZ), material, "fine");
        const section = strip(b + .003, fromZ, toZ);
        poly(section, material === "batt" ? "cut" : "fine");
        if (material === "batt") hatch(section, .14);
      }
    }
    roofPack(CUT - .12, CUT, -D, 0);
    roofPack(OPEN - .12, OPEN, 0, D);
    poly([roofPoint(CUT, -D), roofPoint(CUT, 0), roofPoint(OPEN, 0), roofPoint(OPEN, D)], "cut", false);

    use("wallCut");
    const layers = [[0, .027, "timber"], [.027, .068, "air"], [.068, .079, "membrane"],
      [.079, .303, "batt"], [.303, .315, "membrane"], [.315, .344, "air"], [.344, .363, "gypsum"]];
    for (const [a, b, mat] of layers) for (const side of [-1, 1]) {
      const z0 = side * (D - b), z1 = side * (D - a);
      const lo = Math.min(z0, z1), hi = Math.max(z0, z1);
      const y1 = side === 1 ? .40 : H;
      const begin = side === 1 ? OPEN : CUT - .28;
      box(begin, .017, lo, CUT, y1, hi, mat, "fine");
      hatch(xRect(lo, .02, hi, y1, CUT + .003), mat === "batt" ? .103 : .17, mat === "batt");
    }
    for (let x = OPEN + .20; x + .05 < CUT; x += .59) {
      for (const [a, b] of [[.031, .065], [.082, .301], [.318, .342]]) {
        box(x, .023, D - b, x + .049, .403, D - a, "timber", "fine");
      }
    }
    box(CUT - .209, .022, -D + .081, CUT - .161, H + .002, -D + .300, "timber", "fine");
    poly(xRect(D - .363, .018, D, .4, CUT + .009), "cut");
    poly(xRect(-D, .018, -D + .363, H, CUT + .009), "cut");
    line([OPEN, .403, D], [CUT, .403, D], "cut");

    use("floor");
    const floorLayers = [[-.367, -.269, "slab"], [-.269, -.108, "batt"],
      [-.108, -.032, "screed"], [-.032, -.025, "membrane"], [-.025, 0, "laminate"]];
    for (const [a, b, mat] of floorLayers) {
      // The section is slightly raised above the drawing's ground plane.
      box(-W + .34, a, -D + .354, CUT + .008, b, D - .354, "floor", "fine");
      const section = xRect(-D + .354, a, D - .354, b, CUT + .013);
      face(section, mat);
      if (mat === "slab" || mat === "batt") hatch(section, mat === "slab" ? .15 : .16, mat === "batt");
    }
    poly(xRect(-D + .354, -.367, D - .354, 0, CUT + .017), "cut");
    for (let row = 0, z = -D + .354; z < D - .354; row++, z += .362) {
      const bottom = Math.min(z + .362, D - .354);
      line([-W + .344, .002, z], [CUT + .012, .002, z], "fine");
      for (let x = -W + .47 + (row % 4) * .296; x < CUT; x += 1.184) {
        line([x, .002, z], [x, .002, bottom], "fine");
      }
    }
    box(-W + .37, 0, -D + .351, CUT, .085, -D + .39, "gypsum", "frame");
    box(-W + .37, 0, D - .39, CUT, .085, D - .349, "gypsum", "frame");

    use("room");
    const wall = -1.52, jamb0 = -.83, jamb1 = .23, lintel = 2.11;
    box(wall - .12, 0, -D + .36, wall, H, jamb0, "paper", "edge");
    box(wall - .12, 0, jamb1, wall, H, D - .36, "paper", "edge");
    box(wall - .12, lintel, jamb0, wall, H, jamb1, "paper", "frame");
    box(wall - .124, 0, jamb0, wall + .033, lintel + .052, jamb0 + .049, "frame");
    box(wall - .124, 0, jamb1 - .046, wall + .033, lintel + .052, jamb1, "frame");
    box(wall - .124, lintel, jamb0, wall + .033, lintel + .052, jamb1, "frame");
    box(wall, 0, -D + .38, wall + .031, .083, jamb0, "gypsum");
    box(wall, 0, jamb1, wall + .031, .083, D - .38, "gypsum");
    const hinge = [wall + .005, jamb0 + .06], latch = [wall + .69, jamb0 + .69];
    const door = [[hinge[0], .019, hinge[1]], [latch[0], .019, latch[1]], [latch[0], 2.082, latch[1]], [hinge[0], 2.082, hinge[1]]];
    prism(door, door.map(([x, y, z]) => [x + .032, y, z - .031]), "gypsum", "edge");
    for (const y of [.41, 1.73]) line([hinge[0] + .018, y, hinge[1] - .016], [hinge[0] + .018, y + .084, hinge[1] - .016], "fine");
    poly([[latch[0] - .14, 1.018, latch[1] - .11], [latch[0] - .087, 1.018, latch[1] - .158],
      [latch[0] - .19, 1.018, latch[1] - .25]], "technical", false);
    use("roomEnvelope");
    const rearWindow = [.50, .40, 1.6, 2.19];
    sideWall(wall - .118, CUT - .28, -D, [rearWindow]);
    box(CUT - .28, 0, -D, CUT, H, -D + .36, "gypsum");
    box(wall, 0, -D + .36, CUT, .085, -D + .397, "gypsum", "frame");
    face(zRect(2.07, .306, 2.21, .433, -D + .361), "gypsum", "fine");
    line([2.114, .36, -D + .365], [2.168, .36, -D + .365], "fine");

    use("attic");
    const j0 = -7.49, j1 = .29, near = .65, far = -D + .36;
    box(-W + .36, H - .036, far, j1, H - .004, near, "gypsum", "frame");
    const xs = [];
    for (let x = j0; x < j1 - .18; x += .594) xs.push(x);
    xs.push(j1 - .052);
    xs.forEach((x, i) => {
      box(x, H, far, x + .052, H + .30, near + .033, "timber", "frame");
      if (i === xs.length - 1) return;
      const next = xs[i + 1];
      box(x + .052, H + .007, far, next, H + .294, near, "air", "fine");
      hatch(zRect(x + .055, H + .01, next - .003, H + .291, near + .003), .092, true);
      for (let z = far + .14; z < near; z += .175) {
        line([x + .056, H + .296, z], [next - .004, H + .296, Math.min(near, z + .28)], "hatch");
      }
    });
    line([-W + .36, H, near + .015], [j1, H, near + .015], "cut");

    use("secShell");
    plinth(-W, CUT);
    sideWall(-W, CUT, D, front);
    sideWall(-W, CUT, -D, rear);
    endWall();
    roof(-W, CUT, -1);
    roof(-W, CUT, 1, lights.filter(l => l[1] < CUT));

    // One vertical cut plane at x = CUT through the whole house (2026-12-05 redraw).
    use("secCut");
    for (const [a, b, mat] of layers) for (const side of [-1, 1]) {
      const z0 = side * (D - b), z1 = side * (D - a);
      const lo = Math.min(z0, z1), hi = Math.max(z0, z1);
      box(CUT - .28, .017, lo, CUT, H, hi, mat, "fine");
      hatch(xRect(lo, .02, hi, H, CUT + .003), mat === "batt" ? .103 : .17, mat === "batt");
    }
    box(CUT - .209, .022, -D + .081, CUT - .161, H + .002, -D + .300, "timber", "fine");
    box(CUT - .209, .022, D - .300, CUT - .161, H + .002, D - .081, "timber", "fine");
    poly(xRect(D - .363, .018, D, H, CUT + .009), "cut");
    poly(xRect(-D, .018, -D + .363, H, CUT + .009), "cut");
    roofPack(CUT - .12, CUT, -D, 0);
    roofPack(CUT - .12, CUT, 0, D);
    poly([roofPoint(CUT, -D), roofPoint(CUT, 0), roofPoint(CUT, D)], "cut", false);
    for (const side of [-1, 1]) {
      const lo = side > 0 ? D - .363 : -D, hi = side > 0 ? D : -D + .363;
      box(CUT - .28, -.95, lo, CUT, .017, hi, "slab", "fine");
      const footing = xRect(lo, -.95, hi, .017, CUT + .013);
      face(footing, "slab");
      hatch(footing, .15);
      poly(footing, "cut");
    }
    line([CUT + .02, -.12, -D - 1.6], [CUT + .02, -.12, -D], "cut");
    line([CUT + .02, -.12, D], [CUT + .02, -.12, D + 1.6], "cut");

    // Ceiling + loft insulation, wall to wall, over the whole cut length.
    use("secCeiling");
    const zi = D - .36, zt = RIDGE - .25 - H - .30;
    const loft = z => Math.max(H + .012, Math.min(H + .30, gableY(z) - .25));
    box(-W + .36, H - .036, -zi, CUT, H - .004, zi, "gypsum", "frame");
    const loftProfile = x => [[x, H, -zi], [x, H, zi], [x, loft(zi), zi], [x, H + .30, zt], [x, H + .30, -zt], [x, loft(zi), -zi]];
    prism(loftProfile(-W + .36), loftProfile(CUT), "reveal", "fine");
    const loftCut = loftProfile(CUT + .011);
    face(loftCut, "batt");
    hatch(xRect(-zt, H + .006, zt, H + .294, CUT + .012), .14, true);
    poly(loftCut, "cut");
    poly(xRect(-zi, H - .036, zi, H - .004, CUT + .011), "cut");

    use("outsideDims");
    dimX("service-dims", -W, W, 9.66, 8.86, "16 000");
    line([14.9, -.019, -D], [14.9, -.019, D], "technical");
    for (const z of [-D, D]) {
      line([14.45, -.019, z], [15.05, -.019, z], "technical");
      line([14.78, -.019, z + .11], [15.02, -.019, z - .11], "technical");
    }
    label("service-dims", "7 000", [14.9, .12, 0]);

    use("cutDims");
    level("build-overview", CUT + .95, .01, -D + .19, "±0.00");
    level("build-overview", CUT + .95, H, -D + .19, "+2.60");
    level("build-overview", CUT + .95, RIDGE, 0, "+6.10");

    use("windowsNotes");
    label("service-windows", "GLASFACADE", [10.06, 3.94, 2.52], "start", [W, 3.43, 2.46]);
    label("service-windows", "VINDUESFALS", [5.93, .73, 4.56], "end", [5.64, .70, D]);
    use("gutterNotes");
    label("service-gutters", "TAGRENDE", [-5.92, 3.05, 8.86], "middle", [-6.28, 2.23, bz + .22]);
    label("service-gutters", "NEDLØBSRØR", [-2.07, .81, 8.94], "start", [spout - .12, .81, bz + .105]);
    use("gardenNotes");
    label("service-garden", "HÆK", [5.96, 1.49, 8.91], "middle", [5.44, .84, 8.76]);
    label("service-garden", "PLANTEBED", [12.71, .47, 8.52], "middle", [12.18, -.03, 7.52]);
    use("floorNotes");
    label("build-floor", "LAMINAT", [2.20, .66, 2.88], "end", [1.18, .018, 2.20]);
    label("build-floor", "GULVOPBYGNING", [4.1, -.34, 3.31], "end", [CUT + .025, -.19, 2.32]);
    use("wallNotes");
    label("build-maintenance", "VÆGOPBYGNING", [4.9, .55, 5.2], "start", [CUT + .036, .34, D - .14]);
    label("build-maintenance", "TAGOPBYGNING", [4.16, 4.79, -1.72], "start", [CUT + .017, 4.36, -1.47]);
    use("roomNotes");
    label("room", "DØR MED KARM", [-.74, 3.35, .48], "start", [wall + .55, 1.92, jamb0 + .60]);
    use("fenceNotes");
    dimX("build-fence", posts[0], posts[4], -4.00, fz + .16, "6 350");
    label("build-fence", "HÆNGSLER", [13.47, 1.78, fz + .24], "start", [leaf1 + .04, 1.39, fz + .13]);
    label("build-fence", "SKRÅSTIVER", [11.77, 2.03, fz + .22], "middle", [12.54, .82, fz + .105]);
    use("atticNotes");
    label("build-attic", "300 mm ISOLERING", [CUT + .02, H + 1.25, -.9], "middle", [CUT + .015, H + .15, -.9]);
    label("build-attic", "GIPSLOFT", [CUT + .02, H - 1.0, -1.9], "middle", [CUT + .015, H - .02, -1.9]);
    const mark = .68;
    line([mark, H, near], [mark, H + .30, near], "technical");
    for (const y of [H, H + .30]) line([mark - .079, y - .056, near], [mark + .079, y + .056, near], "technical");

    return { groups, labels };
  }

  const COURSE = .21;
  const rectOpening = (l, b, r, t, kind = "glass") => ({ shape: [[l, b], [r, b], [r, t], [l, t]], kind });
  function archOpening(center, bottom, width, spring, rise, kind = "glass") {
    const shape = [[center - width / 2, bottom], [center + width / 2, bottom]];
    for (let i = 0; i <= 10; i++) {
      const a = i * Math.PI / 10;
      shape.push([center + width / 2 * Math.cos(a), spring + rise * Math.sin(a)]);
    }
    return { shape, kind };
  }
  function oval(u, y, rx, ry, count = 24) {
    return Array.from({ length: count }, (_, i) => {
      const a = i * 2 * Math.PI / count;
      return [u + rx * Math.cos(a), y + ry * Math.sin(a)];
    });
  }
  function boundsAt(shape, y) {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < shape.length; i++) {
      const [x0, y0] = shape[i], [x1, y1] = shape[(i + 1) % shape.length];
      if (y < Math.min(y0, y1) - 1e-8 || y > Math.max(y0, y1) + 1e-8) continue;
      const x = y0 === y1 ? x0 : lerp(x0, x1, clamp((y - y0) / (y1 - y0)));
      min = Math.min(min, x);
      max = Math.max(max, x);
    }
    return [min, max];
  }
  function recessedOpening(g, p, opening) {
    const { shape, kind } = opening, glass = kind === "glass" || kind === "oculus";
    const xs = shape.map(q => q[0]), ys = shape.map(q => q[1]);
    const low = Math.min(...ys), high = Math.max(...ys);
    const l = Math.min(...xs), r = Math.max(...xs), mid = (l + r) / 2;
    const outer = shape.map(([u, y]) => p(u, y, 0));
    const rim = shape.map(([u, y]) => p(u, y, -.30));
    const pane = shape.map(([u, y]) => p(lerp(u, mid, .072), lerp(y, (low + high) / 2, .052), -.294));
    g.poly(outer, "frame");
    g.poly(rim, "frame");
    g.face(pane, glass ? "glass" : kind === "gate" ? "metal" : "darkFrame", "fine");
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length;
      g.face([outer[i], outer[j], rim[j], rim[i]], "reveal");
      g.face([rim[i], rim[j], pane[j], pane[i]], "darkFrame");
    }
    if (glass || kind === "gate") {
      const head = high - (high - low) * .026;
      const sill = low + (high - low) * .026;
      g.line(p(mid, sill, -.288), p(mid, head, -.288), "frame");
      for (const fraction of (high - low > 3.2 ? [.36, .58, .77] : [.55])) {
        const y = lerp(sill, head, fraction);
        const [a, b] = boundsAt(shape, y);
        g.line(p(lerp(a, mid, .048), y, -.287), p(lerp(b, mid, .048), y, -.287), "frame");
      }
      if (kind === "glass") {
        g.line(p(l - .075, low - .035, .088), p(r + .075, low - .035, .088), "fine");
        const y = lerp(sill, head, .21);
        g.line(p(mid + (r - l) * .08, y, -.283), p(mid + (r - l) * .21, y + .24, -.283), "glass");
      }
    } else {
      g.line(p(l + .20, low + .96, -.279), p(l + .36, low + .96, -.279), "technical");
    }
    if (kind === "oculus") {
      const cy = (low + high) / 2;
      g.poly(oval(mid, cy, (r - l) / 2 + .14, (high - low) / 2 + .14).map(([x, y]) => p(x, y, .01)), "fine");
    } else {
      // Radial voussoirs follow curved heads. Flat heads use vertical soldiers.
      const head = shape.slice(2);
      const topPoint = ([x, y]) => p(x + (head.length > 3 ? (x - mid) / (r - l) * .31 : 0), y + .17, .01);
      g.poly(head.map(topPoint), "fine", false);
      for (let i = 1; i < head.length; i++) {
        const a = head[i - 1], b = head[i];
        const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .16));
        for (let j = 0; j < count; j++) {
          const q = a.map((n, k) => lerp(n, b[k], j / count));
          g.line(p(...q, .01), topPoint(q), "fine");
        }
      }
      g.line(p(...head.at(-1), .01), topPoint(head.at(-1)), "fine");
    }
  }
  function masonryWall(g, p, width, eave, rise, material, openings = []) {
    const half = width / 2;
    const outline = [[-half, 0], [half, 0], [half, eave]];
    if (rise) outline.push([0, eave + rise]);
    outline.push([-half, eave]);
    const levels = [...new Set([0, eave, eave + rise, ...openings.flatMap(w => w.shape.map(q => q[1]))])].sort((a, b) => a - b);
    const row = y => [boundsAt(outline, y), ...openings.map(w => boundsAt(w.shape, y))];
    const spans = (y, order) => {
      const [[l, r], ...holes] = row(y);
      const cuts = [l, ...order.flatMap(i => holes[i]), r];
      return cuts.filter((_, i) => i % 2 === 0).map((x, i) => [x, cuts[i * 2 + 1]]);
    };
    const orderAt = y => row(y).slice(1).map(([x], i) => [x, i]).filter(([x]) => Number.isFinite(x))
      .sort((a, b) => a[0] - b[0]).map(q => q[1]);
    for (let i = 1; i < levels.length; i++) {
      const a = levels[i - 1], b = levels[i], order = orderAt((a + b) / 2);
      const top = spans(b, order);
      spans(a, order).forEach(([l, r], j) => {
        g.face([p(l, a, 0), p(r, a, 0), p(top[j][1], b, 0), p(top[j][0], b, 0)], material);
      });
    }
    g.poly(outline.map(([x, y]) => p(x, y, 0)), "edge");
    for (let course = 1, y = COURSE; y < eave + rise; course++, y += COURSE) {
      const top = Math.min(y + COURSE, eave + rise);
      for (const [l, r] of spans(y, orderAt(y))) g.line(p(l, y, .009), p(r, y, .009), "mortar");
      const heights = [y + 1e-7, top - 1e-7, ...levels.filter(h => h > y && h < top)];
      const clear = heights.map(h => spans(h, orderAt(h)));
      const unit = .53;
      for (let x = -half + (course % 2 ? unit / 2 : unit); x < half; x += unit) {
        if (clear.every(parts => parts.some(([a, b]) => x > a && x < b))) {
          g.line(p(x, y, .009), p(x, top, .009), "mortar");
        }
      }
    }
    for (const [l, r] of spans(.14, orderAt(.14))) {
      g.line(p(l, .14, .011), p(r, .14, .011), "fine");
      for (let u = l + .145; u < r; u += .17) g.line(p(u, .018, .011), p(u, .14, .011), "fine");
    }
    if (rise) for (const sign of [-1, 1]) {
      const slope = u => eave + rise * (1 - u / half);
      g.line(p(0, slope(0) - .16, .014), p(sign * half, eave - .16, .014), "frame");
      for (let u = .12; u < half; u += .17) g.line(p(sign * u, slope(u), .014), p(sign * u, slope(u) - .16, .014), "fine");
    }
    for (const opening of openings) recessedOpening(g, p, opening);
  }

  function harbourRoof(g, at, half, back, front, eave, rise, metal) {
    const height = u => eave + rise * (1 - Math.abs(u) / half) + .11;
    for (const sign of [-1, 1]) {
      const end = sign * (half + .18);
      const roof = (u, z, lift = 0) => at(u, height(u) + lift, z);
      const surface = (z0, z1, lift) => [roof(0, z0, lift), roof(end, z0, lift), roof(end, z1, lift), roof(0, z1, lift)];
      g.prism(surface(back - .18, front + .24, -.09), surface(back - .18, front + .24, .04),
        metal ? "metal" : "darkRoof", "frame");
      for (let z = back + .28; z < front + .15; z += metal ? .62 : .46) {
        g.line(roof(0, z, .052), roof(end, z, .052), metal ? "seam" : "mortar");
      }
      if (!metal) for (let x = .32; x < half; x += .34) {
        g.line(roof(sign * x, back - .16, .05), roof(sign * x, front + .20, .05), "mortar");
      }
      const y = height(end) - .08;
      const gutter = z => [[end, y + .02], [end + sign * .065, y - .11],
        [end + sign * .17, y - .10], [end + sign * .21, y + .025]].map(([u, h]) => at(u, h, z));
      g.prism(gutter(back - .18), gutter(front + .18), "darkFrame", "frame");
      const z = front - .39;
      g.poly([[end + sign * .12, y - .09, z], [end + sign * .12, y - .36, z],
        [end - sign * .10, y - .63, z], [end - sign * .10, .24, z],
        [end + sign * .03, .14, z]].map(q => at(...q)), "edge", false);
    }
  }
  function harbourSection(g, at, half, eave, rise) {
    const z0 = -4.5, cut = 1.65, x0 = -half + .29, x1 = half - .29;
    const slab = (l, bottom, near, r, top, far, material, pen = "frame") => {
      const end = z => [[l, bottom, z], [r, bottom, z], [r, top, z], [l, top, z]].map(q => at(...q));
      g.prism(end(near), end(far), material, pen);
    };
    const cutFace = (l, b, r, t, z = cut + .009) =>
      [[l, b], [r, b], [r, t], [l, t]].map(([x, y]) => at(x, y, z));

    g.use("sectionBase");
    g.face([at(-half - .7, -.46, z0), at(half + .7, -.46, z0),
      at(half + .7, -.46, cut + .65), at(-half - .7, -.46, cut + .65)], "soil", "site");
    g.use("sectionWalls");
    for (const [l, r] of [[-half, x0], [x1, half]]) {
      slab(l, 0, z0, r, eave, cut, "brick");
      const section = cutFace(l, 0, r, eave);
      g.poly(section, "cut");
      g.hatch(section, .16);
    }
    slab(-half, 0, z0, half, eave, z0 + .28, "buff");
    g.use("sectionRoof");
    const roofY = x => eave + rise * (1 - Math.abs(x) / half);
    for (const end of [-half, half]) {
      const layer = (a, b, depth, material) => {
        const cross = z => [[0, roofY(0) + a], [end, roofY(end) + a],
          [end, roofY(end) + b], [0, roofY(0) + b]].map(([x, y]) => at(x, y, z));
        g.prism(cross(z0), cross(depth), material, "fine");
        g.poly(cross(depth + .009), "cut");
        if (material === "batt") g.hatch(cross(depth + .009), .23, true);
      };
      layer(0, .13, -1.05, "darkRoof");
      layer(-.25, 0, -1.05, "batt");
      for (const z of [-.29, .51, 1.3]) {
        const rafter = q => [[0, roofY(0) - .2], [end, roofY(end) - .2],
          [end, roofY(end) - .04], [0, roofY(0) - .04]].map(([x, y]) => at(x, y, q));
        g.prism(rafter(z), rafter(z + .08), "timber", "fine");
      }
    }
    g.use("sectionFloor");
    for (const [b, t, material] of [[-.40, -.26, "slab"], [-.26, -.085, "batt"],
      [-.085, -.028, "screed"], [-.028, 0, "laminate"]]) {
      slab(x0, b, z0, x1, t, cut, material, "fine");
      if (material === "slab" || material === "batt") g.hatch(cutFace(x0, b, x1, t), .19, material === "batt");
    }
    g.poly(cutFace(x0, -.40, x1, 0), "cut");
    for (let i = 0, z = z0 + .18; z < cut; z += .19, i++) {
      g.line(at(x0, .009, z), at(x1, .009, z), "fine");
      for (let x = x0 + .26 + i % 4 * .30; x < x1; x += 1.2) {
        g.line(at(x, .009, z), at(x, .009, Math.min(cut, z + .19)), "fine");
      }
    }
    g.use("sectionRoom");
    const wall = -1.56;
    slab(x0, 0, wall - .18, -.56, 2.8, wall, "paper");
    slab(.49, 0, wall - .18, x1, 2.8, wall, "paper");
    slab(-.56, 2.12, wall - .18, .49, 2.8, wall, "paper");
    g.poly(cutFace(-.56, .01, .49, 2.12, wall + .018), "frame");
    g.face([at(-.52, .035, wall), at(.15, .035, wall + .67), at(.15, 2.07, wall + .67),
      at(-.52, 2.07, wall)], "gypsum", "edge");
    g.line(at(.03, 1.02, wall + .557), at(.15, 1.02, wall + .67), "technical");
    g.use("sectionAttic");
    const y = eave - .17, start = -.77, end = cut;
    slab(x0, y - .04, start, x1, y, end, "gypsum", "fine");
    for (let x = x0, i = 0; x < x1 - .04; x += .60, i++) {
      const r = Math.min(x + .60, x1);
      slab(x, y, start, x + .055, y + .30, end, "timber", "fine");
      slab(x + .055, y + .012, start, r, y + .295, end, "batt", "fine");
      g.hatch(cutFace(x + .056, y + .012, r, y + .295), .15, true);
      for (let z = start + (i % 2) * .14; z < end - .05; z += .20) {
        g.line(at(x + .06, y + .303, z), at(r, y + .303, Math.min(end, z + .29)), "hatch");
      }
    }
    g.line(at(x0, y, cut + .018), at(x1, y, cut + .018), "cut");
  }

  function clippedHedge(g, a, b, z, height = .76) {
    const profile = x => [[x, -.035, z - .29], [x, -.035, z + .29], [x, height - .16, z + .29],
      [x, height, z + .18], [x, height, z - .18], [x, height - .16, z - .29]];
    g.prism(profile(a), profile(b), "leaf", "site");
    for (let x = a + .17; x < b - .10; x += .19) {
      const y = height - .16 + Math.sin(x * 13.2) * .07;
      g.poly([[x, y - .3, z + .298], [x + .08, y - .05, z + .299],
        [x + .01, height + .014, z + .171]], "twig", false);
    }
  }
  function harbourGarden(g, centers, z, shed) {
    g.use("planting");
    const left = centers[0] - 2.58, right = centers.at(-1) + 2.58;
    for (const [i, x] of centers.entries()) {
      const a = x - 2.58, b = x + 2.58, gap = x + (i % 2 ? 1.15 : -1.42);
      g.face([[a - .09, -.026, z - 1.63], [b - .09, -.026, z - 1.63], [b + .16, -.026, z - 1.29],
        [b + .16, -.026, z + .38], [a - .16, -.026, z + .38], [a - .16, -.026, z - 1.22]], "soil", "site");
      g.face([[gap - .74, -.019, z - 1.65], [gap + .56, -.019, z - 1.65],
        [gap + .62, -.019, z + .88], [gap - .61, -.019, z + .88]], "deck", "site");
      clippedHedge(g, a, gap - .62, z);
      clippedHedge(g, gap + .62, b, z);
      const bed = x + (i % 2 ? -.65 : 1.13);
      for (let j = 0; j < 8; j++) {
        const u = bed + (j % 4) * .34 + Math.sin(j * 7) * .10, v = z - .63 - Math.floor(j / 4) * .40;
        for (let k = -1; k < 2; k++) g.poly([[u, -.016, v], [u + k * .068, .14 + .056 * Math.cos(j + k), v],
          [u + k * .13, .11, v - .11 * Math.sin(j * 3 + k)]], "twig", false);
      }
    }
    drawTree(g, left - .76, z - .65, 3.2, 1.08, .74);
    drawTree(g, right + 1.08, z - 1.65, 3.8, 1.17, 1.23);
    g.use("gate");
    const x = centers[1] + 1.15;
    for (const side of [-1, 1]) g.box(x + side * .56 - .05, 0, z - .08, x + side * .56 + .05, 1.04, z + .08, "frame");
    for (const y of [.23, .79]) g.box(x - .50, y, z, x + .50, y + .055, z + .046, "timber", "fine");
    for (let u = x - .47; u < x + .49; u += .12) g.box(u, .105, z + .046, u + .068, .96, z + .075, "timber", "fine");
    g.line([x - .49, .24, z + .079], [x + .49, .84, z + .079], "frame");
    if (shed) {
      g.use("shed");
      const sx = centers.at(-1) + 3.16, sz = z - 2.82;
      g.box(sx, 0, sz, sx + 2.18, 1.78, sz + 1.58, "deck");
      g.face([[sx - .11, 1.80, sz - .15], [sx + 2.29, 1.80, sz - .15],
        [sx + 2.29, 2.03, sz + 1.73], [sx - .11, 2.03, sz + 1.73]], "metal", "frame");
      for (let u = sx + .14; u < sx + 2.18; u += .14) {
        g.line([u, 0, sz + 1.59], [u, 1.78, sz + 1.59], "fine");
      }
      g.poly(g.zRect(sx + .42, .015, sx + 1.81, 1.60, sz + 1.602), "frame");
      // Bicycle parking beside the shed.
      const bx = sx + .98, bz = sz + 2.0;
      for (const dx of [-.37, .37]) g.poly(oval(bx + dx, .28, .27, .27, 16).map(([u, y]) => [u, y, bz]), "fine");
      g.poly([[bx - .37, .28, bz], [bx - .12, .62, bz], [bx + .31, .60, bz], [bx + .37, .28, bz],
        [bx - .02, .28, bz], [bx - .12, .62, bz]], "fine", false);
      g.line([bx + .31, .60, bz], [bx + .25, .75, bz], "fine");
    }
  }

  const ROW = [
    { x: -8.7, front: 4.55, eave: 5.13, rise: 3.08 },
    { x: -2.9, front: 5.33, eave: 5.24, rise: 3.19 },
    { x: 2.9, front: 4.40, eave: 5.06, rise: 3.13 },
    { x: 8.7, front: 5.20, eave: 5.30, rise: 3.05 }
  ];
  const ROW_HALF = 2.875, WORK_EAVE = 4.38, WORK_RISE = 3.68;
  const rowAt = (x, y, z) => [ROW[2].x + x, y, z];
  const workshopAt = (x, y, z) => [z + 2.8, y, -x];

  function makeRow(g) {
    g.use("buildings");
    for (const [i, { x, front, eave, rise }] of ROW.entries()) {
      const half = ROW_HALF, back = front - 9.5, center = (front + back) / 2;
      const brick = i % 2 ? "buff" : "brick";
      const p = (u, y, d) => [x + u, y, front + d];
      const full = { shape: [[-.75, .23], [2.03, .23], [2.03, 5.65], [.69, 7.07], [-.75, 5.95]], kind: "glass" };
      const windows = i % 2 ? [rectOpening(-2.12, .43, -.41, 2.49), rectOpening(-2.0, 3.13, -.32, 4.86),
        rectOpening(.27, 3.18, 2.01, 4.9), rectOpening(-.67, 5.62, .68, 6.93)] : [full, rectOpening(-2.19, 3.22, -1.12, 4.93)];
      const door = i % 2 ? 1.16 : -1.66;
      windows.push(rectOpening(door - .52, .035, door + .52, 2.35, "door"));
      masonryWall(g, p, 2 * half, eave, rise, brick, windows);
      masonryWall(g, (u, y, d) => [x + u, y, back - d], 2 * half, eave, rise, brick,
        [rectOpening(-1.54, .33, .85, 2.45), rectOpening(-1.16, 3.12, 1.18, 4.8)]);
      for (const sign of [-1, 1]) {
        const side = (u, y, d) => [x + sign * (half + d), y, center + u];
        if (i === 0 && sign < 0 || i === ROW.length - 1 && sign > 0) {
          masonryWall(g, side, front - back, eave, 0, brick,
            [rectOpening(-1.62, 1.02, .38, 2.38), rectOpening(-1.62, 3.19, .38, 4.79)]);
        } else {
          g.face(g.xRect(back, 0, front, eave, x + sign * half), brick);
        }
      }
      g.box(x + door - .72, 2.47, front - .03, x + door + .72, 2.56, front + .84, "metal", "frame");
      g.box(x + door - .66, -.034, front, x + door + .66, .037, front + .59, "deck", "fine");
      harbourRoof(g, (u, y, z) => [x + u, y, z], half, back, front, eave, rise, false);

      const z = front - 2.01, y = eave + .80, dz = .79, u = 2.35;
      const cheek = [p(u, y, z - dz - front), p(u, y, z + dz - front),
        p(u, y + .95, z + dz - front), p(u, y + 1.36, z - dz - front)];
      g.prism(cheek, cheek.map(([, h, d]) => [x + .88, h, d]), "metal", "frame");
      const glass = g.xRect(z - .61, y + .12, z + .59, y + .81, x + u + .009);
      g.face(glass, "glass", "frame");
      g.line([x + u + .014, y + .12, z], [x + u + .014, y + .81, z], "frame");
      g.face([[x + .75, y + 1.40, z - .87], [x + u + .12, y + 1.40, z - .87],
        [x + u + .12, y + .97, z + .87], [x + .75, y + .97, z + .87]], "darkRoof", "frame");
    }
    g.use("site");
    g.face(g.yRect(-13.7, -5.9, 15.4, 9.08, -.085), "paper", "site");
    g.face(g.yRect(-13.7, 7.85, 15.4, 9.08, -.079), "deck", "site");
    g.face(g.zRect(-13.7, -.75, 15.4, -.08, 9.08), "quay", "frame");
    g.face(g.yRect(-13.7, 9.09, 15.4, 11.4, -.75), "water");
    g.line([-13.7, -.28, 9.09], [15.4, -.28, 9.09], "site");
    for (let x = -13.1; x < 15; x += 2.1) {
      g.line([x, -.279, 9.093], [x, -.75, 9.093], "site");
      const z = 9.9 + .66 * Math.sin(x);
      g.line([x, -.749, z], [x + .98, -.749, z], "site");
    }
    for (const x of [-10.2, -.55, 10.1]) g.box(x - .08, -.08, 8.65, x + .08, .27, 8.84, "darkFrame", "fine");
    harbourGarden(g, ROW.map(q => q.x), 7.06, true);
    g.use("planting");
    drawTree(g, -12.02, .1, 3.78, 1.12, 1.78);
    drawTree(g, 12.77, -1.62, 4.1, 1.36, 2.54);
    harbourSection(g, rowAt, ROW_HALF, ROW[2].eave, ROW[2].rise);
  }

  function makeWorkshop(g) {
    g.use("buildings");
    const half = 4, length = 12, eave = WORK_EAVE, rise = WORK_RISE;
    const front = (u, y, d) => [u, y, half + d];
    const arches = [-9.55, -6.73, -3.91, 4.68, 7.50, 10.24];
    masonryWall(g, front, 2 * length, eave, 0, "brick",
      [...arches.map(x => archOpening(x, .73, 1.51, 3.34, .41)), archOpening(.15, .035, 3.86, 3.53, .42, "gate")]);
    masonryWall(g, (u, y, d) => [u, y, -half - d], 2 * length, eave, 0, "brick",
      arches.map(x => archOpening(x, 1.04, 1.41, 3.31, .36)));
    for (const sign of [-1, 1]) {
      const p = (u, y, d) => [sign * (length + d), y, -u];
      masonryWall(g, p, 2 * half, eave, rise, "brick",
        [{ shape: oval(0, 6.01, .70, .70), kind: "oculus" },
          ...[-1.28, 1.28].map(x => archOpening(x, .80, 1.16, 3.33, .39))]);
      for (const z of [-3.23, 3.23]) {
        const x = sign * length;
        g.box(Math.min(x, x + sign * .18), .015, z - .26, Math.max(x, x + sign * .18), 4.44, z + .26, "brick", "frame");
        for (let y = .14; y < 4.44; y += COURSE) {
          g.line([x + sign * .188, y, z - .26], [x + sign * .188, y, z + .26], "mortar");
        }
      }
    }
    harbourRoof(g, (u, y, z) => [z, y, -u], half, -length, length, eave, rise, true);
    const rail = half + .12, gl = 1.28, gr = 3.28;
    g.box(-2.09, 4.06, rail, 3.56, 4.16, rail + .12, "darkFrame", "frame");
    for (const x of [gl + .31, gr - .26]) g.box(x - .058, 3.84, rail + .02, x + .058, 4.15, rail + .10, "frame");
    g.box(gl, .065, rail, gr, 3.86, rail + .11, "metal", "edge");
    for (let x = gl + .16; x < gr; x += .16) g.line([x, .10, rail + .116], [x, 3.84, rail + .116], "seam");
    g.line([gl + .19, 1.09, rail + .12], [gl + .41, 1.09, rail + .12], "frame");

    g.use("leanTo");
    const a = -15.1, b = -12.0, z0 = -3.02, z1 = 2.86;
    g.box(a, 0, z0, b, 2.32, z1, "brick");
    g.face([[a, 2.32, z1], [b, 2.32, z1], [b, 3.39, z1]], "brick", "frame");
    g.face([[a, 2.32, z0], [b, 2.32, z0], [b, 3.39, z0]], "brick", "frame");
    const slope = z => [[a - .13, 2.34, z], [b + .11, 3.47, z]];
    g.face([...slope(z0 - .18), ...slope(z1 + .18).reverse()], "metal", "edge");
    for (let z = z0; z < z1; z += .51) g.line([a - .13, 2.351, z], [b + .11, 3.481, z], "seam");
    g.face(g.zRect(a + .57, .025, b - .54, 2.06, z1 + .008), "darkFrame", "frame");
    for (let x = a + .74; x < b - .54; x += .18) g.line([x, .04, z1 + .014], [x, 2.04, z1 + .014], "fine");

    g.use("site");
    g.face(g.yRect(-16, -5.9, 15.2, 8.4, -.08), "paper", "site");
    g.face(g.yRect(-4.2, 4, 4.75, 8.38, -.058), "deck", "site");
    for (let z = 4.45; z < 8.30; z += .59) g.line([-4.15, -.051, z], [4.70, -.051, z], "datum");
    for (const x of [-3.4, 3.85]) g.box(x - .09, -.04, 5.1, x + .09, .66, 5.28, "metal", "frame");
    harbourGarden(g, [-10.8, 8.4], 6.88, false);
    harbourSection(g, workshopAt, half, eave, rise);
  }

  function buildHarbourModel(name) {
    const g = geometry();
    const row = name === "raekkehus";
    if (row) makeRow(g);
    else makeWorkshop(g);
    return g;
  }

  const OUTSIDE = ["site", "exterior", "roof", "glazed", "terrace"];
  const SECTION = ["cutSite", "secShell", "secCut", "floor", "secCeiling", "room"];
  // Orthographic framing preserves the structural proportions during the tour.
  function view(t, yaw, pitch, span, rise, parts, notes, sheet = false) {
    return { t, yaw, pitch, span, rise, parts, notes, sheet };
  }
  const STEPS = {
    service: {
      overview: view([1.40, 3.40, .40], .71, .47, 22.5, 13.4, OUTSIDE, null),
      windows: view([6.58, 2.71, 1.18], 1.06, .16, 13.30, 8.55,
        ["site", "exterior", "roof", "glazed", "terrace"], "windowsNotes"),
      gutters: view([-5.01, 1.27, 7.34], .38, .23, 8.62, 4.65,
        ["site", "annex", "gutter"], "gutterNotes"),
      garden: view([9.01, 1.36, 4.89], .49, .48, 17.15, 9.48,
        ["site", "terrace", "garden"], "gardenNotes"),
      cleaning: view([.82, 1.11, -.67], 1.02, .38, 9.77, 5.75,
        ["cutSite", "floor", "room", "roomEnvelope"], "roomNotes")
    },
    build: {
      overview: view([-1.2, 2.55, .11], 1.30, .20, 16.0, 11.2, SECTION, "cutDims", true),
      maintenance: view([2.28, 2.47, -.16], 1.17, .27, 11.28, 8.71, SECTION, "wallNotes", true),
      "move-out": view([.74, 1.05, -.74], 1.03, .37, 9.45, 5.5,
        ["cutSite", "floor", "room", "roomEnvelope"], "roomNotes", true),
      floor: view([1.83, .20, -.37], 1.34, .58, 8.65, 5.32,
        ["cutSite", "floor", "room"], "floorNotes", true),
      fence: view([10.24, 1.04, -4.74], .20, .17, 8.66, 4.24,
        ["site", "fence"], "fenceNotes", true),
      attic: view([1.6, 3.1, .0], 1.30, .22, 9.2, 5.2, SECTION, "atticNotes", true)
    }
  };
  const HARBOUR_SECTION = ["sectionBase", "sectionWalls", "sectionRoof", "sectionFloor", "sectionRoom", "sectionAttic"];
  function harbourViews(row) {
    const [, unit] = ROW, at = row ? rowAt : workshopAt;
    const outside = ["site", "buildings", "planting", "gate", row ? "shed" : "leanTo"];
    const room = ["sectionBase", "sectionFloor", "sectionRoom"];
    const overview = view(row ? [.48, 3.03, 2.43] : [-.35, 3.08, .95],
      row ? .29 : .56, .26, row ? 29.8 : 32.6, 13.8, outside);
    const interior = view(at(.03, 1.15, -.74), row ? .48 : 1.16, .37, 8.3, 5.3, room);
    const fence = row ? unit.x + 1.15 : 9.55;
    return {
      service: {
        overview,
        windows: view(row ? [3.38, 3.44, 4.12] : [5.9, 2.30, 4.18], row ? .24 : .22, .09,
          row ? 8.9 : 9.4, row ? 8.25 : 5.5, ["buildings"]),
        gutters: view(row ? [11.43, 4.59, 2.51] : [8.44, 4.23, 3.92], row ? .85 : .49,
          .27, row ? 7.95 : 10.1, 5.1, ["buildings"]),
        garden: view([fence + .55, .81, 6.84], .18, .49, 9.3, 5.5, ["site", "planting", "gate"]),
        cleaning: interior
      },
      build: {
        overview: { ...overview, pitch: .36 },
        maintenance: view(at(0, 3.63, -.65), row ? .43 : 1.14, .21, row ? 9.2 : 11.6, 9.6, HARBOUR_SECTION),
        "move-out": interior,
        floor: view(at(0, .04, -.44), row ? .39 : 1.22, .52, row ? 7.21 : 9.5, 5.1, room),
        fence: view([fence, .51, row ? 7.06 : 6.88], .26, .21, 5.75, 2.95, ["planting", "gate"]),
        attic: view(at(0, row ? ROW[2].eave + 1.11 : WORK_EAVE + 1.34, -.56),
          row ? .35 : 1.21, .45, row ? 8.28 : 10.77, 5.2, ["sectionRoof", "sectionAttic"])
      }
    };
  }
  const house = typeof module !== "undefined" && module.exports
    ? require("./coastal-house/house-model.js") : root.HutsolCoastalHouse;
  const MODELS = {
    ...(house ? { coastal: { views: house.views(view), build: () => house.build(geometry()) } } : {}),
    longhouse: { views: STEPS, build: buildModel },
    raekkehus: { views: harbourViews(true), build: () => buildHarbourModel("raekkehus") },
    vaerksted: { views: harbourViews(false), build: () => buildHarbourModel("vaerksted") }
  };
  const LEGACY = {
    exterior: ["service", "overview"], windows: ["service", "windows"],
    garden: ["service", "garden"], interior: ["build", "move-out"],
    attic: ["build", "attic"], fence: ["build", "fence"]
  };
  function sceneStep(scene, step) {
    if (scene === "home") return Object.hasOwn(LEGACY, step) ? LEGACY[step] : LEGACY.exterior;
    const palette = scene === "service" ? "service" : "build";
    return [palette, Object.hasOwn(STEPS[palette], step) ? step : "overview"];
  }
  function model(name) {
    const entry = MODELS[name];
    return entry.geometry ||= entry.build();
  }

  function sub(a, b) { return a.map((n, i) => n - b[i]); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function norm(a) { const size = Math.hypot(...a); return a.map(n => n / size); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function blendView(a, b, t) {
    return { t: a.t.map((n, i) => lerp(n, b.t[i], t)), yaw: lerp(a.yaw, b.yaw, t),
      pitch: lerp(a.pitch, b.pitch, t), span: lerp(a.span, b.span, t), rise: lerp(a.rise, b.rise, t) };
  }
  function camera(view, w, h, cx, orbit = 0) {
    const yaw = view.yaw + orbit, pitch = view.pitch;
    const f = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
    const r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = cross(r, f);
    const scale = Math.min(w * Math.max(.60, 1 - 2 * Math.abs(cx - .5)) / view.span, h / view.rise);
    return {
      rows: [
        [...r.map(n => n * 2 * scale / w), -dot(r, view.t) * 2 * scale / w + cx * 2 - 1],
        [...u.map(n => n * 2 * scale / h), -dot(u, view.t) * 2 * scale / h + .09],
        [...f.map(n => n / 43), -dot(f, view.t) / 43]
      ],
      point(p) {
        return [w * cx + (dot(r, p) - dot(r, view.t)) * scale,
          h * .455 - (dot(u, p) - dot(u, view.t)) * scale, dot(f, p) - dot(f, view.t)];
      }
    };
  }
  function hex(value) {
    const n = parseInt(value.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function mixColor(bg, ink, t) { return bg.map((n, i) => lerp(n, ink[i], t)); }
  function css(color) { return "rgb(" + color.map(n => Math.round(n * 255)).join(",") + ")"; }
  const COLORS = Object.fromEntries(Object.entries(PAL).map(([scene, colors]) =>
    [scene, Object.fromEntries(Object.entries(colors).map(([name, value]) => [name, hex(value)]))]));
  const SHEET = "HUTSOL BYG · 3D-SNIT";
  const FONTS = "ui-monospace,SFMono-Regular,Consolas,monospace";
  const FONT = "600 11px " + FONTS;
  function activeParts(v) { return v.notes ? [...v.parts, v.notes] : v.parts; }
  function annotations(v, cam, w, h, visibility, look) {
    const result = [];
    if (visibility <= 0 || look === "sketch" || look.startsWith("paint")) return result;
    const known = model(v.name).labels.filter(l => l.view === v.notesId || l.view === "room" && v.notes === "roomNotes");
    for (const l of known) {
      let [x, y] = cam.point(l.p);
      x = Math.min(w - 12, Math.max(12, x));
      y = Math.max(16, y);
      const length = l.text.length * 6.7;
      if (l.anchor === "middle") x -= length / 2;
      if (l.anchor === "end") x -= length;
      result.push({ text: l.text, x: Math.max(5, Math.min(w - length - 5, x)), y: y - 11, opacity: visibility });
    }
    if (v.sheet) result.push({ text: SHEET, x: w - 208, y: h - 26, opacity: visibility, sheet: true });
    return result;
  }
  function viewFor(scene, step, name = "longhouse", look = scene) {
    const v = MODELS[name].views[scene][step];
    const pitch = look === "sketch" && step === "overview" ? v.pitch + .16 : v.pitch;
    return { ...v, pitch, name, notesId: scene + "-" + step };
  }

  const FACE_VS = [
    "attribute vec3 p; uniform vec4 X,Y,Z;",
    "void main(){ vec4 pt=vec4(p,1.); gl_Position=vec4(dot(X,pt),dot(Y,pt),dot(Z,pt),1.); }"
  ].join("\n");
  const LINE_VS = [
    "attribute vec3 a,b; attribute vec3 corner;",
    "uniform vec4 X,Y,Z; uniform vec2 size;",
    "uniform mediump float width; uniform float reveal,age,sketch; varying mediump float across,weight;",
    "vec3 project(vec3 p){vec4 pt=vec4(p,1.);return vec3(dot(X,pt),dot(Y,pt),dot(Z,pt));}",
    "void main(){",
    "float visible=clamp((reveal-age-corner.z*.27)*7.,0.,1.);",
    "vec3 s=project(a),e=project(b);",
    "vec2 delta=(e.xy-s.xy)*size; float span=length(delta);",
    "vec2 tangent=delta/max(.001,span), normal=vec2(-tangent.y,tangent.x);",
    "float seed=dot(a,vec3(3.71,1.43,8.52))+dot(b,vec3(9.16,2.1,5.73));",
    "float wobble=sin(seed+corner.x*2.7), variation=cos(seed*.63);",
    "weight=width*(1.+sketch*(.29*variation+.14*wobble));",
    "vec3 p=mix(s,e,corner.x*visible);",
    "p.xy+=sketch*min(1.,span*.11)*(normal*wobble*.92+tangent*(corner.x-.5)*1.8)/size;",
    "across=corner.y*(weight*.5+.62);",
    "gl_Position=vec4(p.xy+normal*across*2./size,p.z-.000045,1.);",
    "}"
  ].join("\n");
  const LINE_FS = [
    "precision mediump float; uniform vec4 color; varying mediump float across,weight;",
    "void main(){float a=1.-smoothstep(max(0.,weight*.5-.38),weight*.5+.46,abs(across));",
    "gl_FragColor=vec4(color.rgb,color.a*a);}"
  ].join("\n");
  const TEXT_VS = [
    "attribute vec2 p,uv; attribute float opacity; uniform vec2 size;",
    "varying mediump vec2 tex; varying mediump float alpha;",
    "void main(){tex=uv;alpha=opacity;gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}"
  ].join("\n");
  const TEXT_FS = [
    "precision mediump float; uniform sampler2D atlas; varying mediump vec2 tex; varying mediump float alpha;",
    "void main(){vec4 c=texture2D(atlas,tex); gl_FragColor=vec4(c.rgb,c.a*alpha);}"
  ].join("\n");
  const CORNERS = [[0, -1], [1, -1], [0, 1], [1, 1]];
  const TRI = [0, 1, 2, 2, 1, 3];
  function shaderProgram(gl, vs, fs, attributes, uniforms) {
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const p = gl.createProgram();
    const vert = compile(gl.VERTEX_SHADER, vs), frag = compile(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, vert);
    gl.attachShader(p, frag);
    gl.linkProgram(p);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return {
      p, a: attributes.map(name => gl.getAttribLocation(p, name)),
      u: Object.fromEntries(uniforms.map(name => [name, gl.getUniformLocation(p, name)]))
    };
  }
  function WebGLRenderer(gl) {
    this.gl = gl;
    this.face = shaderProgram(gl, FACE_VS,
      "precision mediump float;uniform vec4 color;void main(){gl_FragColor=color;}",
      ["p"], ["X", "Y", "Z", "color"]);
    this.line = shaderProgram(gl, LINE_VS, LINE_FS, ["a", "b", "corner"],
      ["X", "Y", "Z", "color", "width", "size", "reveal", "age", "sketch"]);
    this.text = shaderProgram(gl, TEXT_VS, TEXT_FS, ["p", "uv", "opacity"], ["size", "atlas"]);
    this.fbuf = gl.createBuffer();
    this.lbuf = gl.createBuffer();
    this.ibuf = gl.createBuffer();
    this.tbuf = gl.createBuffer();
    this.textData = new Float32Array(6 * 5 * 16);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tbuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.textData.byteLength, gl.DYNAMIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  function packGeometry(name) {
    const gpu = {};
    const verts = [], lines = [], indices = [];
    for (const [part, group] of Object.entries(model(name).groups)) {
      const mesh = gpu[part] = { faces: {}, lines: {} };
      for (const [mat, tris] of Object.entries(group.faces)) {
        mesh.faces[mat] = { start: verts.length / 3, count: tris.length * 3 };
        for (const tri of tris) for (const p of tri) verts.push(...p);
      }
      for (const [pen, edges] of Object.entries(group.lines)) {
        mesh.lines[pen] = { start: indices.length, count: edges.length * 6 };
        edges.forEach(([a, b], i) => {
          const index = lines.length / 9;
          for (const [x, y] of CORNERS) lines.push(...a, ...b, x, y, i / edges.length);
          for (const j of TRI) indices.push(index + j);
        });
      }
    }
    if (lines.length / 9 > 65536) throw Error("Blueprint geometry exceeds WebGL1 index range");
    return { gpu, verts: new Float32Array(verts), lines: new Float32Array(lines), indices: new Uint16Array(indices) };
  }
  WebGLRenderer.prototype.setModel = function (name) {
    if (name === this.name) return;
    const gl = this.gl;
    const data = MODELS[name].packed ||= packGeometry(name);
    this.gpu = data.gpu;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fbuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.verts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lbuf);
    gl.bufferData(gl.ARRAY_BUFFER, data.lines, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    this.name = name;
  };
  function sheetBorder(ctx, x, y, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = .8;
    ctx.strokeRect(x - 9, y - 6, 201, 22);
    ctx.beginPath();
    ctx.moveTo(x + 185, y - 6);
    ctx.lineTo(x + 185, y + 16);
    ctx.stroke();
  }
  WebGLRenderer.prototype.buildAtlas = function () {
    const gl = this.gl;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.font = FONT;
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.8;
    const atlas = { labels: {}, texture: gl.createTexture() };
    const labels = [...new Set([...model("longhouse").labels.map(l => l.text), SHEET])];
    let x = 1, y = 1, row = 0;
    for (const scene of Object.keys(STEPS)) for (const text of labels) {
      const sheet = text === SHEET;
      const w = sheet ? 209 : Math.ceil(ctx.measureText(text).width) + 6;
      const h = sheet ? 28 : 17;
      if (x + w > 511) { x = 1; y += row + 1; row = 0; }
      const tx = x + (sheet ? 10 : 3), ty = y + (sheet ? 7 : 3);
      ctx.fillStyle = PAL[scene].accent;
      if (sheet) {
        ctx.clearRect(x, y, w, h);
        ctx.fillStyle = PAL[scene].bg;
        ctx.fillRect(tx - 9, ty - 6, 201, 22);
        sheetBorder(ctx, tx, ty, PAL[scene].accent);
        ctx.fillStyle = PAL[scene].accent;
      }
      ctx.strokeStyle = PAL[scene].bg;
      ctx.lineWidth = 4.5;
      ctx.strokeText(text, tx, ty);
      ctx.fillText(text, tx, ty);
      atlas.labels[scene + text] = { w, h, x, y, ox: tx - x, oy: ty - y };
      x += w + 1;
      row = Math.max(row, h);
    }
    gl.bindTexture(gl.TEXTURE_2D, atlas.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return atlas;
  };
  function bindCamera(gl, program, rows) {
    gl.useProgram(program.p);
    gl.uniform4fv(program.u.X, rows[0]);
    gl.uniform4fv(program.u.Y, rows[1]);
    gl.uniform4fv(program.u.Z, rows[2]);
  }
  function bindAttributes(gl, attrs, layout) {
    const stride = layout.reduce((a, b) => a + b, 0) * 4;
    let offset = 0;
    attrs.forEach((attr, i) => {
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr, layout[i], gl.FLOAT, false, stride, offset);
      offset += layout[i] * 4;
    });
  }
  function unbindAttributes(gl, attrs) { attrs.forEach(attr => gl.disableVertexAttribArray(attr)); }
  WebGLRenderer.prototype.draw = function ({ w, h, bw, bh, look, v, cam, reveal, weight = 1 }) {
    const gl = this.gl, colors = COLORS[look], parts = activeParts(v), sketch = look === "sketch";
    this.setModel(v.name);
    gl.viewport(0, 0, bw, bh);
    gl.clearColor(...colors.bg, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    bindCamera(gl, this.face, cam.rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fbuf);
    bindAttributes(gl, this.face.a, [3]);
    for (const part of parts) {
      for (const [mat, batch] of Object.entries(this.gpu[part].faces)) {
        const [ink, strength] = materialTone(mat, sketch, look);
        const tone = mixColor(colors.bg, colors[ink], strength * Math.min(1, reveal * 1.65));
        gl.uniform4f(this.face.u.color, ...tone, 1);
        gl.drawArrays(gl.TRIANGLES, batch.start, batch.count);
      }
    }
    unbindAttributes(gl, this.face.a);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.depthMask(false);
    gl.enable(gl.BLEND);
    bindCamera(gl, this.line, cam.rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lbuf);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibuf);
    bindAttributes(gl, this.line.a, [3, 3, 3]);
    gl.uniform2f(this.line.u.size, w, h);
    gl.uniform1f(this.line.u.reveal, reveal);
    gl.uniform1f(this.line.u.sketch, Number(sketch));
    for (const [pen, [width, ink, , age]] of Object.entries(PEN)) {
      const alpha = penOpacity(pen, reveal, sketch) * (weight < 1 && LIGHT_PENS.has(pen) ? .72 : 1);
      if (!alpha) continue;
      gl.uniform4f(this.line.u.color, ...colors[sketch ? "ink" : ink], alpha);
      gl.uniform1f(this.line.u.width, Math.max(.45, width * weight));
      gl.uniform1f(this.line.u.age, age);
      for (const part of parts) {
        const batch = this.gpu[part].lines[pen];
        if (batch) gl.drawElements(gl.TRIANGLES, batch.count, gl.UNSIGNED_SHORT, batch.start * 2);
      }
    }
    unbindAttributes(gl, this.line.a);
    this.drawText(annotations(v, cam, w, h, clamp((reveal - .76) * 4.2), look), look, w, h);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
  WebGLRenderer.prototype.drawText = function (labels, scene, w, h) {
    if (!labels.length) return;
    const gl = this.gl;
    this.atlas ||= this.buildAtlas();
    let n = 0;
    for (const label of labels) {
      const s = this.atlas.labels[scene + label.text];
      for (const index of TRI) {
        const dx = index % 2, dy = Math.floor(index / 2);
        this.textData[n++] = label.x - s.ox + s.w * dx;
        this.textData[n++] = label.y - s.oy + s.h * dy;
        this.textData[n++] = (s.x + s.w * dx) / 512;
        this.textData[n++] = (s.y + s.h * dy) / 256;
        this.textData[n++] = label.opacity;
      }
    }
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.text.p);
    gl.uniform2f(this.text.u.size, w, h);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas.texture);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tbuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.textData.subarray(0, n));
    bindAttributes(gl, this.text.a, [2, 2, 1]);
    gl.drawArrays(gl.TRIANGLES, 0, n / 5);
    unbindAttributes(gl, this.text.a);
  };

  function clamp(n) { return Math.min(1, Math.max(0, n)); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function visibleSegment(a, b, w, h) {
    let begin = 0, end = 1;
    for (const [k, max] of [[0, w], [1, h]]) {
      const d = b[k] - a[k];
      if (Math.abs(d) < .00001) {
        if (a[k] < -1 || a[k] > max + 1) return null;
        continue;
      }
      const u = (-1 - a[k]) / d, v = (max + 1 - a[k]) / d;
      begin = Math.max(begin, Math.min(u, v));
      end = Math.min(end, Math.max(u, v));
    }
    return begin < end ? [begin, end] : null;
  }
  // The fallback samples a small software depth buffer to remove obscured strokes.
  function drawing({ w, h, v, cam, reveal, look }, target) {
    const scale = target.surface ? 1.5 : Math.min(.95, 475 / Math.max(w, h));
    const dw = Math.ceil(w * scale), dh = Math.ceil(h * scale);
    const depth = new Float32Array(dw * dh).fill(Infinity);
    const surface = target.surface ? new Uint8Array(dw * dh * 3) : null;
    if (surface) {
      const background = COLORS[look].bg.map(n => Math.round(n * 255));
      for (let i = 0; i < surface.length; i += 3) surface.set(background, i);
    }
    const faces = [], parts = activeParts(v).map(key => model(v.name).groups[key]);
    const cache = new Map(), point = p => {
      if (!cache.has(p)) cache.set(p, cam.point(p));
      return cache.get(p);
    };
    for (const part of parts) for (const [material, tris] of Object.entries(part.faces)) {
      const fill = surface ? fillColor(look, material, reveal).match(/\d+/g).map(Number) : null;
      for (const tri of tris) {
        const [a, b, c] = tri.map(point);
        const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) * scale));
        const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) * scale));
        const x1 = Math.min(dw - 1, Math.ceil(Math.max(a[0], b[0], c[0]) * scale));
        const y1 = Math.min(dh - 1, Math.ceil(Math.max(a[1], b[1], c[1]) * scale));
        if (x0 > x1 || y0 > y1) continue;
        const dx = b[0] - a[0], dy = b[1] - a[1], ex = c[0] - a[0], ey = c[1] - a[1];
        const det = dx * ey - dy * ex;
        if (Math.abs(det) < .00001) continue;
        if (!surface) faces.push({ material, points: [a, b, c], z: (a[2] + b[2] + c[2]) / 3 });
        for (let y = y0; y <= y1; y++) {
          const py = (y + .5) / scale - a[1];
          for (let x = x0; x <= x1; x++) {
            const px = (x + .5) / scale - a[0];
            const u = (px * ey - py * ex) / det, v = (dx * py - dy * px) / det;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
            const idx = y * dw + x;
            if (z < depth[idx]) {
              depth[idx] = z;
              if (fill) surface.set(fill, idx * 3);
            }
          }
        }
      }
    }
    faces.sort((a, b) => b.z - a.z);
    for (const f of faces) target.face(f.points, f.material);
    if (surface) target.surface(dw, dh, surface);
    for (const [pen, [, , , age]] of Object.entries(PEN)) {
      if (!penOpacity(pen, reveal, look === "sketch")) continue;
      target.begin(pen);
      for (const part of parts) {
        const lines = part.lines[pen] || [];
        for (let i = 0; i < lines.length; i++) {
          const growth = clamp((reveal - age - i / lines.length * .27) * 7);
          if (!growth) break;
          const a = point(lines[i][0]), b = point(lines[i][1]);
          const bounds = visibleSegment(a, b, w, h);
          if (!bounds) continue;
          const [start, end] = [bounds[0], Math.min(bounds[1], growth)];
          if (start >= end) continue;
          const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
          const samples = Math.max(1, Math.ceil(Math.hypot(dx, dy) * (end - start) * scale));
          let interval = null;
          for (let j = 0; j < samples; j++) {
            const t = lerp(start, end, (j + .5) / samples);
            const x = Math.floor((a[0] + dx * t) * scale), y = Math.floor((a[1] + dy * t) * scale);
            const visible = x < 0 || x >= dw || y < 0 || y >= dh || a[2] + dz * t <= depth[y * dw + x] + .047;
            if (visible && interval === null) interval = lerp(start, end, j / samples);
            if (interval !== null && (!visible || j === samples - 1)) {
              const finish = lerp(start, end, (j + Number(visible)) / samples);
              target.line(a[0] + dx * interval, a[1] + dy * interval, a[0] + dx * finish, a[1] + dy * finish);
              interval = null;
            }
          }
        }
      }
      target.end(pen);
    }
    for (const l of annotations(v, cam, w, h, clamp((reveal - .76) * 4.2), look)) target.text(l);
  }
  function materialTone(material, sketch, look) {
    if (look && look.startsWith("paint") && PAINT[material]) return ["m_" + material, PAINT[material][1]];
    if (!sketch) return FILL[material];
    if (material === "crown" || material === "crownLight") return ["rust", material === "crown" ? .48 : .31];
    if (material === "leaf" || material === "soil") return ["rust", material === "leaf" ? .33 : .20];
    const [ink, strength] = FILL[material];
    return [ink === "rust" ? "ink" : ink, strength * .55];
  }
  function fillColor(look, material, reveal) {
    const colors = COLORS[look], [ink, strength] = materialTone(material, look === "sketch", look);
    return css(mixColor(colors.bg, colors[ink], strength * Math.min(1, reveal * 1.65)));
  }
  function penOpacity(pen, reveal, sketch) {
    if (sketch && pen === "datum") return 0;
    return PEN[pen][2] * (pen === "hatch" ? clamp((reveal - .56) * 3) : 1) *
      (sketch && pen === "mortar" ? .68 : 1);
  }
  function CanvasRenderer(ctx) { this.ctx = ctx; }
  CanvasRenderer.prototype.draw = function (args) {
    const { w, h, bw, bh, look, reveal } = args, ctx = this.ctx;
    const palette = PAL[look], sketch = look === "sketch";
    ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);
    const fill = Object.fromEntries(Object.keys(FILL).map(mat => [mat, fillColor(look, mat, reveal)]));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.font = FONT;
    ctx.textBaseline = "top";
    drawing(args, {
      face(p, mat) {
        ctx.fillStyle = fill[mat];
        ctx.beginPath();
        ctx.moveTo(p[0][0], p[0][1]);
        ctx.lineTo(p[1][0], p[1][1]);
        ctx.lineTo(p[2][0], p[2][1]);
        ctx.fill();
      },
      begin(pen) {
        ctx.beginPath();
        if (sketch) {
          ctx.strokeStyle = palette.ink;
          ctx.globalAlpha = penOpacity(pen, reveal, true);
          ctx.lineWidth = Math.max(.45, PEN[pen][0] * (args.weight || 1));
        }
      },
      line(x, y, a, b) {
        if (!sketch) { ctx.moveTo(x, y); ctx.lineTo(a, b); return; }
        const dx = a - x, dy = b - y, size = Math.hypot(dx, dy);
        const seed = x * .26 + y * .72 + a * 1.95 + b * .32;
        const loosen = Math.min(.38, size * .09);
        ctx.beginPath();
        ctx.lineWidth *= 1 + .26 * Math.cos(seed);
        ctx.moveTo(x + Math.sin(seed) * loosen, y + Math.cos(seed) * loosen);
        ctx.lineTo(a - Math.cos(seed) * loosen, b + Math.sin(seed) * loosen);
        ctx.stroke();
        ctx.lineWidth /= 1 + .26 * Math.cos(seed);
      },
      end(pen) {
        if (!sketch) {
          ctx.lineWidth = Math.max(.45, PEN[pen][0] * (args.weight || 1));
          ctx.strokeStyle = palette[PEN[pen][1]];
          ctx.globalAlpha = penOpacity(pen, reveal, false);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      },
      text(label) {
        const { text, x, y, opacity, sheet } = label;
        ctx.globalAlpha = opacity;
        if (sheet) {
          ctx.fillStyle = palette.bg;
          ctx.fillRect(x - 9, y - 6, 201, 22);
          sheetBorder(ctx, x, y, palette.accent);
        }
        ctx.strokeStyle = palette.bg;
        ctx.lineWidth = 2.8;
        ctx.strokeText(text, x, y);
        ctx.fillStyle = palette.accent;
        ctx.fillText(text, x, y);
      }
    });
    ctx.globalAlpha = 1;
  };
  function renderSVG(scene, step, w, h, cx = .5, options = {}) {
    // Keep the original renderSVG(step, width, height, center) entry point available.
    if (typeof step === "number") {
      cx = h ?? .5;
      h = w;
      w = step;
      [scene, step] = sceneStep("home", scene);
    }
    [scene, step] = sceneStep(scene, step);
    const look = options.look || scene;
    const v = viewFor(scene, step, options.model, look), s = PAL[look], n = x => Math.round(x * 10) / 10;
    if (options.notes === false) v.notes = null;
    const out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">',
      '<rect width="100%" height="100%" fill="' + s.bg + '"/>'];
    let path = "", material;
    function flush() {
      if (path) out.push('<path fill="' + fillColor(look, material, 1) + '" d="' + path + '"/>');
      path = "";
    }
    drawing({ w, h, v, cam: camera(v, w, h, cx), reveal: 1, look }, {
      surface: options.surface,
      face(p, mat) {
        if (mat !== material) flush();
        material = mat;
        path += "M" + n(p[0][0]) + " " + n(p[0][1]) + "L" + n(p[1][0]) + " " + n(p[1][1]) + "L" + n(p[2][0]) + " " + n(p[2][1]) + "Z";
      },
      begin() { flush(); },
      line(x, y, a, b) { path += "M" + n(x) + " " + n(y) + "L" + n(a) + " " + n(b); },
      end(pen) {
        if (path) out.push('<path fill="none" stroke="' + s[PEN[pen][1]] + '" stroke-width="' + PEN[pen][0] +
          '" stroke-opacity="' + penOpacity(pen, 1) + '" stroke-linecap="round" d="' + path + '"/>');
        path = "";
      },
      text({ text, x, y, sheet }) {
        if (sheet) out.push('<rect x="' + n(x - 9) + '" y="' + n(y - 6) +
          '" width="201" height="22" fill="' + s.bg + '" stroke="' + s.accent + '" stroke-width=".8"/>');
        out.push('<text x="' + n(x) + '" y="' + n(y + 9) + '" font-family="' + FONTS +
          '" font-size="11" font-weight="600" fill="' + s.accent + '" paint-order="stroke" stroke="' + s.bg +
          '" stroke-width="2.8" stroke-linejoin="round">' + text + "</text>");
      }
    });
    out.push("</svg>");
    return out.join("\n") + "\n";
  }

  function Stage(canvas) {
    this.canvas = canvas;
    this.focus = canvas.hasAttribute("data-bp-focus");
    this.reduce = root.matchMedia("(prefers-reduced-motion: reduce)");
    this.legacy = canvas.getAttribute("data-bp-scene") === "home";
    this.visible = false;
    this.raf = 0;
    this.elapsed = 0;
    this.renderedAt = 0;
    this.ticket = "";
    this.onFrame = this.frame.bind(this);
    // The line shader antialiases edges without a multisampled back buffer.
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: true });
    if (gl) {
      this.renderer = new WebGLRenderer(gl);
      canvas.setAttribute("data-bp-renderer", "webgl");
      canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        this.renderer = null;
        canvas.removeAttribute("data-bp-ready");
      });
      canvas.addEventListener("webglcontextrestored", () => {
        this.renderer = new WebGLRenderer(gl);
        this.kick();
      });
    } else {
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;
      this.renderer = new CanvasRenderer(ctx);
      canvas.setAttribute("data-bp-renderer", "2d");
    }
    this.scope = this.legacy && (canvas.closest("[data-bp-scope]") || canvas.closest("section, header") || document.body);
    new MutationObserver(() => this.kick()).observe(canvas, {
      attributes: true, attributeFilter: ["data-bp-step", "data-bp-scene", "data-bp-cx", "data-bp-model", "data-bp-style"]
    });
    if ("ResizeObserver" in root) new ResizeObserver(() => this.kick()).observe(canvas);
    else root.addEventListener("resize", () => this.kick(), { passive: true });
    if ("IntersectionObserver" in root) {
      new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.renderedAt = 0;
        if (this.visible) this.kick();
        else {
          root.cancelAnimationFrame(this.raf);
          this.raf = 0;
        }
      }).observe(canvas);
    } else {
      this.visible = true;
      this.kick();
    }
    if (this.legacy) root.addEventListener("scroll", () => this.kick(), { passive: true });
    if (this.reduce.addEventListener) this.reduce.addEventListener("change", () => this.kick());
  }
  Stage.prototype.selected = function () {
    const canvas = this.canvas, scene = canvas.getAttribute("data-bp-scene") || "home";
    let step = canvas.getAttribute("data-bp-step");
    if (scene === "home" && !canvas.hasAttribute("data-bp-step") && this.scope) {
      let distance = Infinity;
      for (const element of this.scope.querySelectorAll("[data-bp-step]:not(canvas)")) {
        const r = element.getBoundingClientRect();
        if (r.bottom < 0 || r.top > root.innerHeight) continue;
        const d = Math.abs((r.top + r.bottom - root.innerHeight) * .5);
        if (d < distance) {
          distance = d;
          step = element.getAttribute("data-bp-step");
        }
      }
    }
    return sceneStep(scene, step);
  };
  Stage.prototype.frame = function (now) {
    this.raf = 0;
    if (!this.visible || !this.renderer) return;
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    const reduced = this.reduce.matches, dt = this.renderedAt ? Math.min(48, now - this.renderedAt) : 0;
    this.elapsed += dt;
    this.renderedAt = now;
    this.reveal = reduced || this.focus ? 1 : Math.max(this.reveal || 0, clamp(this.elapsed / 1660));
    const [scene, step] = this.selected();
    const requested = c.getAttribute("data-bp-model");
    const name = Object.hasOwn(MODELS, requested) ? requested : "longhouse";
    const style = c.getAttribute("data-bp-style");
    const forced = c.getAttribute("data-bp-look");
    const look = style === "sketch" ? "sketch" : style === "paint" ? (scene === "build" ? "paintDark" : "paintLight") :
      Object.hasOwn(PAL, forced) ? forced : scene;
    const ticket = name + "/" + look + "/" + scene + "/" + step;
    if (ticket !== this.ticket) {
      this.previous = this.geometry?.v.name === name ? this.geometry : null;
      this.started = now;
      this.from = this.previous ? this.current : null;
      this.to = viewFor(scene, step, name, look);
      this.ticket = ticket;
    }
    const t = reduced || !this.from ? 1 : clamp((now - this.started) / (this.focus ? 520 : 900));
    this.current = t < 1 ? blendView(this.from, this.to, ease(t)) : this.to;
    this.geometry = this.previous && t < .30 ? this.previous : { v: this.to, look };
    const cx = clamp(parseFloat(c.getAttribute("data-bp-cx") ||
      root.getComputedStyle(c).getPropertyValue("--bp-cx")) || .5);
    const cam = camera(this.current, w, h, cx, reduced || this.focus ? 0 : Math.sin(this.elapsed / 4350) * .023);
    const dpr = Math.min(root.devicePixelRatio || 1, 2), bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (c.width !== bw) c.width = bw;
    if (c.height !== bh) c.height = bh;
    const weight = Math.min(1.5, Math.max(.3, parseFloat(c.getAttribute("data-bp-weight")) || 1));
    let shown = this.geometry;
    if (c.getAttribute("data-bp-notes") === "off") shown = { ...shown, v: { ...shown.v, notes: null, notesId: "none", sheet: false } };
    this.renderer.draw({ w, h, bw, bh, cam, reveal: this.reveal, weight, ...shown });
    if (this.focus) {
      if (!c.hasAttribute("data-bp-ready")) c.setAttribute("data-bp-ready", "");
      if (t < 1) this.kick();
    } else if (!reduced) this.kick();
  };
  Stage.prototype.kick = function () {
    if (this.visible && this.renderer && !this.raf) this.raf = root.requestAnimationFrame(this.onFrame);
  };
  function init() {
    for (const canvas of document.querySelectorAll("canvas.bp3d")) {
      const stage = new Stage(canvas);
      if (stage.renderer) document.documentElement.classList.add("bp3d-on");
    }
  }
  const api = { buildModel, STEPS, renderSVG };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else {
    root.HutsolBlueprint = api;
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : globalThis);

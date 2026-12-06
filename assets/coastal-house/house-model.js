"use strict";

// Coordinates are metres. Positive z faces the garden. Floor level is y = 0.
const halfLength = 6.3;
const halfDepth = 3.6;
const wall = .28;
const eave = 2.67;
const roofPitch = Math.tan(Math.PI / 6);
const cut = .65;
const roofY = z => eave + roofPitch * (halfDepth - Math.abs(z));
const ground = -.23;
const front = [
  [-5.30, -4.18, .83, 2.23],
  [-2.84, -.36, .02, 2.26],
  [1.32, 2.70, .83, 2.23],
  [3.76, 4.76, .02, 2.27]
];
const rear = [[-4.9, -3.76, .83, 2.23], [2.28, 4.66, .52, 2.23]];
const gable = [[-1.42, 1.42, .02, 2.28]];
const partitionX = -3.45;
const partitionDoor = [-1.23, -.28];
const foundation = [[-.14, -.02, "slab"], [-.37, -.14, "batt"], [-.45, -.37, "screed"], [-.76, -.45, "slab"]];

function build(g) {
  const { use, box, line, poly, face, hatch, prism, yRect, xRect } = g;
  const frontAt = (x, y, d) => [x, y, halfDepth - d];
  const rearAt = (x, y, d) => [x, y, -halfDepth + d];
  const gableAt = (z, y, d) => [halfLength - d, y, z];
  const endAt = (z, y, d) => [-halfLength + d, y, z];

  function panel(at, a, b, low, high, depth = 0) {
    return [at(a, low, depth), at(b, low, depth), at(b, high, depth), at(a, high, depth)];
  }
  function frame(at, opening) {
    const [a, b, low, high] = opening;
    const inset = .105, rail = .063;
    const outer = panel(at, a, b, low, high);
    const inner = panel(at, a, b, low, high, inset);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face([outer[i], outer[j], inner[j], inner[i]], "reveal");
      line(outer[i], outer[j], "frame");
    }
    const innerFrame = panel(at, a + rail, b - rail, low + rail, high - rail, inset - .005);
    face(inner, "frame");
    face(innerFrame, "glass", "fine");
    const width = b - a;
    if (width > 1.21) {
      const middle = (a + b) / 2;
      face(panel(at, middle - .03, middle + .03, low, high, inset - .01), "frame", "fine");
    }
    if (low < .05 && width < 1.2) {
      line(at(b - .18, 1.02, inset - .012), at(b - .31, 1.02, inset - .012), "frame");
    }
    line(at(a + .14, high - .40, inset - .014), at(a + .34, high - .19, inset - .014), "glass");
    line(at(a + .22, high - .43, inset - .014), at(a + .38, high - .26, inset - .014), "glass");
  }

  function wallFace(at, a, b, windows, gableWall = false) {
    const innerEnd = eave - .025;
    const openings = windows.filter(([first, last]) => first >= a && last <= b);
    const strips = [a, ...openings.flatMap(([first, last]) => [first, last]), b];
    for (let i = 1; i < strips.length; i++) {
      const first = strips[i - 1], last = strips[i];
      const opening = openings.find(([start]) => start === first);
      const vertical = opening ? [[0, opening[2]], [opening[3], innerEnd]] : [[0, innerEnd]];
      for (const [low, high] of vertical) {
        face(panel(at, first, last, low, high), "paper");
        face(panel(at, first, last, low, high, wall), "paper");
        for (let u = -halfLength + .11; u < last; u += .17) {
          if (u > first + .009) line(at(u, low, -.001), at(u, high, -.001), "grain");
        }
      }
      if (opening) frame(at, opening);
    }
    poly(panel(at, a, b, 0, innerEnd), "edge");
    if (gableWall) {
      for (const depth of [0, wall]) {
        face([at(a, innerEnd, depth), at(b, innerEnd, depth), at(0, roofY(0), depth)], "paper");
      }
      for (let u = a + .09; u < b; u += .17) {
        line(at(u, innerEnd, -.001), at(u, roofY(u), -.001), "grain");
      }
      poly([at(a, innerEnd, 0), at(0, roofY(0), 0), at(b, innerEnd, 0)], "edge", false);
    } else {
      face(panel(at, a, b, innerEnd, eave, wall), "paper");
    }
  }

  function roof(a, b, section) {
    const edge = halfDepth + .23;
    const tile = .087;
    for (const [from, to] of [[-edge, 0], [0, edge]]) {
      const cross = (x, lift) => [[x, roofY(from) + lift, from], [x, roofY(to) + lift, to]];
      const [a0, a1] = cross(a, tile), [b0, b1] = cross(b, tile);
      const [aBottom0, aBottom1] = cross(a, -.081), [bBottom0, bBottom1] = cross(b, -.081);
      face([a0, b0, b1, a1], "roof", "edge");
      face([aBottom0, bBottom0, bBottom1, aBottom1], "paper");
      face([a0, a1, aBottom1, aBottom0], "frame", "fine");
      face([b0, b1, bBottom1, bBottom0], section ? "slab" : "frame", section ? "cut" : "fine");
      for (let x = -halfLength; x < b; x += .39) {
        if (x > a) line(...cross(x, tile + .008), "seam");
      }
      if (section) {
        for (let x = -halfLength + .30; x < b - .10; x += .60) {
          const [i, j] = cross(x, -.103);
          line(i, j, "frame");
        }
      }
    }
    for (const z of [-edge, edge]) {
      const y = roofY(z) - .01, direction = Math.sign(z);
      box(a, y - .11, Math.min(z, z + direction * .085),
        b, y, Math.max(z, z + direction * .085), "metal", "fine");
    }
    const drainZ = halfDepth + .24;
    line([a + .41, 2.53, drainZ], [a + .41, .02, drainZ], "frame");
  }

  function site(a, rightEdge) {
    face(yRect(a - .82, -4.22, rightEdge, 5.52, ground), "soil", "site");
    const pitch = .58;
    for (let x = a - .64; x <= rightEdge; x += pitch) {
      line([x, ground + .005, -4.22], [x, ground + .005, 5.52], "datum");
    }
    for (let z = -4.14; z < 5.52; z += pitch) {
      line([a - .82, ground + .005, z], [rightEdge, ground + .005, z], "datum");
    }
  }

  function decking(a, b, near, far) {
    box(a, ground + .035, near, b, ground + .15, far, "deck", "frame");
    if (b <= a) return;
    for (let z = near + .13; z < far; z += .13) {
      line([a, ground + .151, z], [b, ground + .151, z], "grain");
    }
  }

  function partition(b, height) {
    if (partitionX >= b) return;
    const inner = halfDepth - wall;
    const [a, doorEnd] = partitionDoor;
    box(partitionX - .07, 0, -inner, partitionX + .07, height, a, "paper", "fine");
    box(partitionX - .07, 0, doorEnd, partitionX + .07, height, inner, "paper", "fine");
    if (height > 2.09) box(partitionX - .07, 2.09, a, partitionX + .07, height, doorEnd, "paper", "frame");
  }

  function furniture() {
    box(-2.87, 0, -3.19, -.19, .89, -2.52, "reveal", "fine");
    box(-2.91, .89, -3.23, -.15, .95, -2.48, "metal", "fine");
    for (const x of [-2.46, -2, -1.55, -1.10, -.65]) {
      line([x, .10, -2.51], [x, .89, -2.51], "fine");
    }
    box(-2.58, .72, -.82, -.87, .78, .12, "deck", "frame");
    for (const x of [-2.49, -.96]) for (const z of [-.73, .03]) {
      box(x - .026, 0, z - .026, x + .026, .72, z + .026, "frame", "fine");
    }
  }

  use("outside");
  site(-halfLength, halfLength + .53);
  box(-halfLength, ground, -halfDepth, halfLength, 0, halfDepth, "slab", "frame");
  wallFace(frontAt, -halfLength, halfLength, front);
  wallFace(rearAt, -halfLength, halfLength, rear);
  wallFace(endAt, -halfDepth, halfDepth, [], true);
  wallFace(gableAt, -halfDepth, halfDepth, gable, true);
  roof(-halfLength - .20, halfLength + .20, false);
  decking(-3.30, .67, halfDepth, 5.14);
  decking(3.43, 5.09, halfDepth, 4.35);
  decking(halfLength, halfLength + .48, -1.69, 1.69);

  use("section");
  site(-halfLength, cut);
  const inner = halfDepth - wall;
  box(-halfLength, ground, -halfDepth, cut, 0, halfDepth, "slab", "frame");
  wallFace(rearAt, -halfLength, cut, rear);
  wallFace(endAt, -halfDepth, halfDepth, [], true);
  partition(cut, 2.42);

  use("section-front");
  wallFace(frontAt, -halfLength, cut, front);
  decking(-3.30, cut, halfDepth, 5.14);

  use("section-room");
  furniture();
  const finish = yRect(-halfLength + wall, -inner, cut, inner, .003);
  face(finish, "floor");
  for (let z = -inner + .18; z < inner; z += .18) {
    line([-halfLength + wall, .006, z], [cut, .006, z], "grain");
  }

  // The cut opens on one plane. All cut faces use the same x coordinate.
  for (const [bottom, top, material] of foundation.slice(0, 3)) {
    const slab = xRect(-inner, bottom, inner, top, cut);
    face(slab, material, "cut");
    if (material === "batt") hatch(slab, .20);
  }
  for (const z of [-halfDepth, halfDepth - wall]) {
    use(z < 0 ? "section-room" : "section-front");
    const wallCut = xRect(z, -.45, z + wall, eave, cut);
    face(wallCut, "slab", "cut");
    hatch(wallCut, .23);
    face(xRect(z - .08, foundation[3][0], z + wall + .08, -.45, cut), "slab", "cut");
  }
  use("section-roof");
  roof(-halfLength - .20, cut, true);
  box(-halfLength + wall, 2.42, -inner, cut, 2.48, inner, "gypsum", "fine");
  box(-halfLength + wall, 2.48, -inner, cut, 2.69, inner, "batt", "fine");
  const insulation = xRect(-inner, 2.48, inner, 2.69, cut + .003);
  hatch(insulation, .14);
  poly(insulation, "cut");

  use("entry-focus");
  poly(panel(frontAt, 3.70, 4.82, .01, 2.32, -.013), "technical");

  use("room-focus");
  const kitchenWall = panel(rearAt, partitionX + .071, cut - .04, .018, 2.42, wall + .003);
  face(kitchenWall, "glass", "technical");

  use("floor-focus");
  const highlightedFloor = yRect(-3.28, .38, cut - .06, 3.08, .012);
  face(highlightedFloor, "glass", "technical");
  for (let z = .56; z < 3.08; z += .18) {
    line([-3.27, .014, z], [cut - .065, .014, z], "technical");
  }

  use("attic-focus");
  face(xRect(-inner, 2.48, inner, 2.69, cut + .008), "glass", "technical");

  use("fence-focus");
  const fenceZ = 5.29, fenceTop = ground + 1.16;
  for (const x of [1.50, 3.64, 4.88, 6.32]) {
    box(x - .06, ground, fenceZ - .07, x + .06, fenceTop + .08, fenceZ + .07, "timber", "frame");
  }
  for (const [a, b, gate] of [[1.56, 3.58, false], [3.71, 4.81, true], [4.94, 6.26, false]]) {
    const gap = gate ? .14 : .09;
    for (const height of [.25, .92]) {
      box(a, ground + height, fenceZ - .06, b, ground + height + .075, fenceZ, "timber", "fine");
    }
    for (let x = a + .04; x < b - .035; x += gap) {
      box(x, ground + .105, fenceZ, x + .048, fenceTop, fenceZ + .033, "paper", gate ? "technical" : "fine");
    }
  }

  use("plan");
  face(yRect(-halfLength, -halfDepth, halfLength, halfDepth, -.014), "floor");
  function footprint(at, lo, hi, windows) {
    let edge = lo;
    function segment(a, b, material) {
      face([at(a, .04, 0), at(b, .04, 0), at(b, .04, wall), at(a, .04, wall)], material, "frame");
    }
    for (const [a, b] of windows) {
      segment(edge, a, "slab");
      segment(a, b, "glass");
      edge = b;
    }
    segment(edge, hi, "slab");
  }
  footprint(frontAt, -halfLength, halfLength, front);
  footprint(rearAt, -halfLength, halfLength, rear);
  footprint(gableAt, -inner, inner, gable);
  footprint(endAt, -inner, inner, []);
  partition(halfLength, .07);
  furniture();
  decking(-3.30, .67, halfDepth, 5.14);
  decking(3.43, 5.09, halfDepth, 4.35);
  const cutLineY = 1.02;
  for (let z = -4.03; z < 4.18; z += .46) {
    line([cut, cutLineY, z], [cut, cutLineY, z + .25], "technical");
  }
  g.label("service-cleaning", "A", [cut, cutLineY, -4.33]);
  g.label("service-cleaning", "A", [cut, cutLineY, 4.62]);
  g.dimX("service-cleaning", -halfLength, halfLength, -5.05, -halfDepth, "12,60 m");
  g.label("service-cleaning", "VÆRELSE", [-4.78, .08, .68]);
  g.label("service-cleaning", "KØKKEN / ALRUM", [3.11, .08, .36]);
  g.label("service-cleaning", "TERRASSE", [-1.4, .08, 4.46]);
  return g;
}

function views(view) {
  const facade = view([.06, 1.88, .66], .53, .42, 17.9, 10.4, ["outside"]);
  const openRoom = ["section", "section-room"];
  const section = [...openRoom, "section-front", "section-roof"];
  const plan = view([0, .05, -.13], 0, Math.PI / 2, 15.8, 12.35, ["plan"], "plan");
  return {
    service: { overview: facade, cleaning: plan },
    build: {
      overview: facade,
      maintenance: view([3.68, 1.33, 3.55], .20, .13, 9.5, 5.6, ["outside", "entry-focus"]),
      "move-out": view([-1.65, 1.00, -1.02], .75, .32, 9.8, 6.7, [...openRoom, "room-focus"]),
      floor: view([-1.66, .22, 1.46], .86, .65, 8.3, 5.7, [...openRoom, "floor-focus"]),
      fence: view([4.04, .69, 4.94], .27, .23, 8.2, 4.9, ["outside", "fence-focus"]),
      attic: view([-0.78, 3.14, -.3], 1.13, .08, 10.8, 6.0, [...section, "attic-focus"])
    }
  };
}

const coastalHouse = { build, views, dimensions: { halfLength, halfDepth, eave, roofY, wall, cut, front, rear, gable, partitionDoor, ground } };
if (typeof module !== "undefined" && module.exports) module.exports = coastalHouse;
else window.HutsolCoastalHouse = coastalHouse;

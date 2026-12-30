const $ = (s) => document.querySelector(s),
  world = $("#world"),
  ctx = world.getContext("2d");
let c = ctx,
  seed = 72;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  rand = (n) => Math.floor(random() * n);
function r(x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function oval(x, y, a, b, col) {
  for (let j = -b; j <= b; j++) {
    let w = Math.round(a * Math.sqrt(1 - (j * j) / b / b));
    r(x - w, y + j, 2 * w + 1, 1, col);
  }
}
function glow(x, y, size, col) {
  let g = c.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + "00");
  r(x - size, y - size, size * 2, size * 2, g);
}
const ink = "#101b37",
  white = "#f3ffff",
  ice = "#a5d6f4",
  gold = "#ffd565";
function sprite(rows, pal, x = 0, y = 0, z = 1) {
  rows.forEach((s, j) =>
    [...s].forEach((a, i) => {
      if (pal[a]) r(x + i * z, y + j * z, z, z, pal[a]);
    }),
  );
}
function coin(x, y, z) {
  sprite(
    [
      "..ooo..",
      ".oyyyo.",
      "oywwygo",
      "oywyago",
      "oyyyago",
      ".oggao.",
      "..ooo..",
    ],
    { o: "#673619", y: "#ffda39", w: "#ffffac", a: "#c67917", g: "#ffa317" },
    x,
    y,
    z,
  );
}
function icon(name) {
  if (name === "coin") coin(1, 1, 2);
  if (name === "heart")
    sprite(
      [
        ".rr..rr.",
        "rwwrrrrd",
        "rwrrrrrd",
        "rrrrrrdd",
        ".rrrrdd.",
        "..rrdd..",
        "...dd...",
      ],
      { r: "#ff4c53", d: "#c22c49", w: "#ffc8ae" },
      0,
      1,
      2,
    );
  if (name === "skull")
    sprite(
      [
        "..aaaa..",
        ".awwwwa.",
        "awwwwwwa",
        "awwwwwwa",
        "a..ww..a",
        "a..aa..a",
        "..waaw..",
        "..a..a..",
      ],
      { a: "#b6c6d6", w: white },
      0,
      0,
      2,
    );
  if (name === "peak") {
    for (let [x, y, h] of [
      [11, 10, 16],
      [29, 8, 18],
      [20, 3, 26],
    ])
      for (let i = 0; i < h; i++) {
        let a = Math.floor(i * 0.63);
        r(x - a, y + i, a * 2 + 1, 1, ink);
        r(
          x - a + 2,
          y + i,
          a,
          1,
          i < h * 0.47 || (i % 4 === 0 && i < h * 0.62) ? white : "#80c9f8",
        );
        r(x + 1, y + i, a - 1, 1, i < h * 0.4 ? ice : "#426eac");
      }
    for (let i = 0; i < 5; i++)
      r(3 + i * 3, 29 + i, 34 - 6 * i, 1, i < 2 ? white : "#60afe3");
  }
}
function pine(x, y, h, shade = 0) {
  let dark = ["#162f51", "#102440", "#0a1831"][shade],
    blue = ["#5486b2", "#31577e", "#193357"][shade],
    light = ["#badff3", "#628bb0", "#28456c"][shade];
  r(x - 2, y - 9, 5, 10, dark);
  for (let j = 3; j >= 0; j--) {
    let top = y - h + j * h * 0.175,
      hh = h * (0.34 + j * 0.035);
    for (let k = 0; k < hh; k++) {
      let w = Math.floor(k * 0.55 + random() * 1.7);
      r(x - w, top + k, 2 * w + 1, 2, dark);
      if (k < hh * 0.74) {
        r(x - w, top + k, w * 2, 2, blue);
        r(x - w, top + k, w + rand(3), 2, light);
      }
      if (k < hh * 0.45 && !shade) r(x - w, top + k, w + 1, 2, white);
      if (k > hh * 0.35 && k % 3 === 0) {
        for (let side of [-1, 1]) {
          let xx = x + side * w;
          r(xx - 2, top + k, 5, 3, dark);
          r(xx - 2, top + k - 1, 4, 2, side < 0 ? light : blue);
        }
      }
    }
    for (let n = 0; n < 6; n++)
      r(x + rand(hh) - hh / 2, top + hh - 4, 2, rand(6), dark);
  }
}
function lantern(x, y) {
  r(x - 2, y - 16, 4, 16, ink);
  r(x - 4, y - 15, 8, 8, ink);
  r(x - 3, y - 14, 6, 6, "#ed7733");
  r(x - 2, y - 14, 4, 5, "#fff789");
  r(x - 4, y - 17, 8, 2, white);
  glow(x, y - 11, 23, "#ffb32da0");
}
function scenery() {
  seed = 351;
  let sky = c.createLinearGradient(0, -20, 0, 135);
  sky.addColorStop(0, "#0d1b3c");
  sky.addColorStop(0.7, "#40669a");
  sky.addColorStop(1, "#7cadd4");
  r(-800, -800, 2320, 1800, sky);
  for (let i = 0; i < 480; i++) r(rand(1200) - 240, rand(240) - 140, 1, 1, ice);
  for (let i = -300; i < 1050; i += 42) {
    let h = 50 + rand(52);
    for (let k = 0; k < h; k++) {
      let w = k * 1.05 + rand(3);
      r(i - w, 128 - h + k, w * 2, 2, "#263f68");
      r(
        i - w,
        128 - h + k,
        w + Math.sin(k / 5) * 4,
        2,
        k < h * 0.31 + rand(6) ? "#759ac0" : "#3e5e89",
      );
    }
  }
  for (let y = 116; y < 520; y += 28) {
    r(-320, y, 1400, 32, "#213d64");
    for (let x = -320; x < 1050; x += 10 + rand(15)) {
      if (y > 130 && y < 350 && x > 114 && x < 605) continue;
      pine(x, y + rand(13), 26 + rand(42), y < 126 ? 1 : y > 380 ? 2 : rand(3));
    }
  }
  for (let i = 0; i < 540; i++) {
    let x = 90 + i,
      y = 335 + rand(9);
    r(x, y, 1, 18 + rand(8), "#102442");
    r(x, y, 1, 12 + rand(6), ["#315984", "#4977a1", "#264a74"][rand(3)]);
    if (rand(5) === 0) r(x, y, 2, 12 + rand(11), ice);
  }
  for (let i = 0; i < 170; i++) {
    let x = 93 + rand(534),
      y = rand(2) ? 88 : 337;
    oval(x, y, 7 + rand(9), rand(7) + 3, "#c7e6fb");
  }
  for (let x of [100, 620])
    for (let i = 0; i < 80; i++)
      oval(x, 92 + rand(243), rand(8) + 4, 9, "#c7e6fb");
  for (let i = 0; i < 135; i++) {
    let [x, y] = xy(i);
    r(x - 17, y - 14, 34, 28, "#a8cce8");
    r(
      x - 16,
      y - 13,
      33,
      27,
      ["#d5eafa", "#d9eefc", "#d1e8fa", "#dff2ff"][rand(4)],
    );
    r(x - 16, y - 13, 33, 1, "#effcff");
    for (let k = 0; k < 8; k++)
      r(
        x - 15 + rand(29),
        y - 11 + rand(24),
        1 + rand(4),
        1,
        rand(2) ? white : "#badbf2",
      );
  }
  for (let x = 105; x < 620; x += 25 + rand(30))
    pine(x, 89 + rand(5), 25 + rand(33));
  for (let x of [88, 632])
    for (let y of [125, 160, 301, 341]) pine(x, y, 37 + rand(31));
  for (let x of [115, 605, 196, 524]) {
    lantern(x, 89);
    lantern(x, 349);
  }
  for (let x = 90; x < 650; x += 15 + rand(20))
    pine(x, 405 + rand(18), 39 + rand(39), rand(2));
}
function routeIndicator(way, time) {
  const points = way.map(xy);
  // Paint each border along the entire route before laying the cobbles.
  for (const [w, color] of [
    [13, "#94b6d2"],
    [12, "#f8fdff"],
    [10, "#b3acaa"],
  ]) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i];
      r(
        Math.min(x, u) - w,
        Math.min(y, v) - w,
        Math.abs(x - u) + 2 * w,
        Math.abs(y - v) + 2 * w,
        color,
      );
    }
  }

  seed = 427;
  const stones = ["#d4c6b4", "#c7b9ac", "#cbbfb6", "#decfba"];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i];
    const dx = Math.sign(u - x),
      dy = Math.sign(v - y);
    for (let a = 0; a < (dx ? 34 : 28); a += 7) {
      for (let b = -9; b <= 6; b += 5) {
        const z = x + dx * a + dy * b,
          t = y + dy * a + dx * b;
        r(
          z - (dx ? 3 : 2),
          t - (dy ? 3 : 2),
          dx ? 6 : 4,
          dy ? 6 : 4,
          stones[rand(4)],
        );
      }
    }
  }

  // Carry the spacing across turns so arrows move at a constant pixel speed.
  let distance = (time * 26) % 54;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i];
    const length = Math.hypot(u - x, v - y);
    const dx = (u - x) / length,
      dy = (v - y) / length;
    while (distance < length) {
      for (let a = -4; a <= 4; a++) {
        const d = distance + 2 - Math.abs(a);
        const px = x + dx * d + dy * a,
          py = y + dy * d + dx * a;
        r(px - 1, py, 3, 3, "#9b795a");
        r(px - 1, py - 1, 2, 2, "#fff6d0");
      }
      distance += 54;
    }
    distance -= length;
  }
}

const digits = [
  ["010", "110", "010", "010", "111"],
  ["111", "001", "111", "100", "111"],
  ["111", "001", "111", "001", "111"],
  ["101", "101", "111", "001", "001"],
];

function waypoint(x, y, number) {
  oval(x, y, 5, 2, "#987c61");
  r(x - 1, y - 23, 2, 24, ink);
  r(x - 2, y - 24, 4, 3, gold);
  r(x + 1, y - 21, 14, 15, "#98223e");
  r(x + 1, y - 21, 13, 13, "#dc3044");
  r(x + 1, y - 21, 13, 1, "#ff8877");
  sprite(digits[number - 1], { 1: white }, x + 5, y - 19, 2);
}

function roof(x, y, w, col, light) {
  for (let i = 0; i <= w; i++) {
    let a = Math.floor(i * 0.94);
    r(x - a - 1, y + i, a * 2 + 3, 2, ink);
    r(x - a, y + i, a * 2, 1, col);
    r(x - a, y + i, a, 1, light);
    if (i % 5 === 0) r(x - a, y + i, a * 2, 1, ink);
  }
  r(x - w, y + w, 2 * w + 1, 2, ice);
  r(x - w, y + w, Math.floor(w * 1.4), 1, white);
}
function stone(x, y, w, h) {
  r(x - w - 1, y - h - 1, 2 * w + 2, h + 2, ink);
  for (let j = 0; j < h; j += 5)
    for (let k = -w; k < w; ) {
      let l = Math.min(w - k, k === -w && j % 2 ? 4 : 8);
      r(x + k, y - h + j, l - 1, 4, k < 0 ? "#889db7" : "#4a6388");
      r(x + k, y - h + j, l - 1, 1, k < 0 ? "#c4d5e2" : "#758fb2");
      k += l;
    }
}
function flag(x, y) {
  r(x, y - 20, 2, 21, ink);
  r(x, y - 20, 2, 2, gold);
  for (let i = 0; i < 13; i++)
    r(
      x + 2 + i,
      y - 18 + (i > 6 ? 1 : 0),
      1,
      9 - Math.max(0, Math.min(i - 7, 12 - i) * 2),
      i < 6 ? "#eb4049" : "#a62240",
    );
  r(x + 4, y - 16, 3, 3, gold);
}
function castle() {
  let x = 635,
    y = 225;
  oval(x, y, 36, 12, "#7195bb");
  stone(x, y, 21, 35);
  flag(x, y - 48);
  roof(x, y - 60, 18, "#274caa", "#418aea");
  for (let d of [-19, 19]) {
    stone(x + d, y + 5, 9, 40);
    roof(x + d, y - 50, 13, "#233e88", "#376ad5");
    r(x + d - 2, y - 28, 4, 9, ink);
    r(x + d - 1, y - 27, 2, 6, gold);
    glow(x + d, y - 23, 13, "#ffab3677");
  }
  oval(x, y - 11, 9, 10, ink);
  r(x - 9, y - 12, 19, 15, ink);
  for (let i = -6; i <= 6; i += 4) r(x + i, y - 17, 2, 20, "#724235");
  r(x - 10, y - 4, 21, 2, "#b07545");
  lantern(x - 11, y + 4);
  lantern(x + 12, y + 4);
}
function portal(t) {
  oval(80, 225, 25, 9, "#627ca6");
  oval(80, 209, 18, 24, ink);
  for (let i = 0; i < 13; i++) {
    let a = i * 0.483;
    stone(
      Math.round(80 + Math.sin(a) * 17),
      Math.round(214 + Math.cos(a) * 21),
      4,
      10,
    );
  }
  for (let i = 13; i >= 0; i--)
    oval(
      80,
      209,
      i,
      Math.floor(i * 1.45),
      ["#261246", "#401d76", "#6d28b5", "#ad48ff", "#fad6ff"][
        Math.floor((i * i) / 42)
      ],
    );
  glow(80, 209, 45, "#af41ff80");
  for (let i = 0; i < 20; i++) {
    let a = t * 2 + i * 4;
    r(80 + Math.sin(a) * i * 0.6, 209 + Math.cos(a) * i * 0.9, 2, 2, "#efacff");
  }
}
const colors = ["#92eb66", "#44deff", "#ff752c", "#d787ff"];
function tower(x, y, k, l = 1, t = 0, branch) {
  oval(x, y, 14, 5, "#5781a6");
  stone(x, y, 10, 5);
  stone(x, y - 4, 8, 15);
  r(x - 2, y - 14, 4, 8, ink);
  r(x - 1, y - 13, 2, 5, colors[k]);
  r(x - 11, y - 21, 22, 5, ink);
  r(x - 10, y - 20, 20, 2, l > 1 ? gold : "#a1b7ce");
  if (!k) {
    for (let i of [-8, -2, 5]) r(x + i, y - 27, 3, 7, "#6e3c2b");
    roof(x, y - 36, 12, "#185648", "#3ba74e");
    r(x - 10, y - 21, 20, 2, "#dc914b");
  } else {
    for (let i of [-11, 7]) {
      r(x + i, y - 24, 4, 6, ink);
      r(x + i, y - 24, 4, 2, white);
    }
    glow(x, y - 28, 19, colors[k] + "99");
    if (k === 2) {
      for (let j = -6; j <= 6; j += 3) {
        let h = Math.round(9 + Math.cos(j * 0.8 + t * 7) * 3 + 5 - Math.abs(j));
        r(x + j - 1, y - 21 - h, 3, h, "#b82f21");
        r(x + j - 1, y - 18 - h, 3, h - 3, "#ff7b14");
        r(x + j, y - 17 - h, 2, h - 4, "#ffdc38");
      }
      oval(x, y - 24, 3, 3, "#ffffb0");
    } else {
      let b = y - 29 + Math.round(Math.sin(t * 3));
      for (let j = -9; j <= 8; j++) {
        let w = Math.floor((10 - Math.abs(j)) * 0.68);
        r(x - w - 1, b + j, w * 2 + 3, 1, k === 1 ? "#1a5db7" : "#6d24a8");
        r(x - w, b + j, w, 1, white);
        r(x, b + j, w + 1, 1, colors[k]);
      }
      if (k === 3)
        for (let d of [-1, 1]) {
          r(x + d * 9, b - 3, 2, 6, "#8133cc");
          r(x + d * 9, b - 3, 2, 3, "#f3bbff");
        }
    }
  }
  if (branch) {
    const single = ["sniper", "freeze", "magma", "breaker"].includes(branch);
    const accent = single ? gold : "#a4fff8";
    if (single) {
      for (const d of [-1, 1]) {
        r(x + d * 10 - 1, y - 31, 3, 13, ink);
        r(x + d * 10, y - 33, 1, 13, accent);
        r(x + d * 10 - 1, y - 31, 3, 3, accent);
      }
    } else {
      for (const d of [-1, 1]) {
        oval(x + d * 11, y - 26, 4, 4, ink);
        oval(x + d * 11, y - 26, 3, 3, colors[k]);
        r(x + d * 11 - 1, y - 28, 2, 2, white);
      }
    }
    sprite(
      single
        ? ["..a..", ".aaa.", "aaaaa", "..a..", "..a.."]
        : ["a.a.a", "a.a.a", ".aaa.", "..a..", "..a.."],
      { a: accent },
      x - 2,
      y - 14,
    );
  }
  for (let i = 0; i < l; i++) r(x + i * 4 - l * 2 + 1, y - 3, 3, 2, gold);
}
function powerIcon(x, y, name) {
  oval(x, y, 5, 5, ink);
  if (name === "Sprint") {
    sprite(
      ["..yyy.", ".yyy..", "yyy...", "yyyyyy", "..yyy.", ".yyy..", ".yy..."],
      { y: gold },
      x - 3,
      y - 3,
    );
  } else {
    sprite(
      [
        "wwwwwww",
        "wbbbbbw",
        "wbbbbbw",
        "wbbbbbw",
        ".wbbbw.",
        "..wbw..",
        "...w...",
      ],
      { w: white, b: "#49c6ff" },
      x - 3,
      y - 3,
    );
  }
}
// Each creature is anchored at the centre of its shadow.
function stride(phase, spread, width, color) {
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.round(2 * side * Math.sin(phase)));
    const x = side * spread - Math.floor(width / 2);
    r(x, -4 - lift, width, 5, ink);
    r(x + 1, -3 - lift, width - 2, 2, color);
  }
}

function forestImp(phase, color) {
  const bounce = Math.round(Math.abs(Math.sin(phase)) * 2);
  stride(phase, 3, 4, "#824635");
  sprite(
    [
      ".........oooo....",
      "......oooallo....",
      ".....olllado.....",
      "....ollllaao.....",
      "...ollllaaaao....",
      "..olllaaaaaddo...",
      "ooaaggggggggaaooo",
      "oladdoooooooddalo",
      ".oadooyoooyoodao.",
      "..odooyoooyoodo..",
      "...oddoooooodo...",
      "...oaaaagaaaao...",
      "..olodoogoodolo..",
      "..odoabbbbaodo...",
      "...ooaaadddoo....",
      ".....ooooooo.....",
    ],
    {
      o: "#162836",
      a: color,
      l: "#b7ea57",
      d: "#30552c",
      g: "#d48a30",
      b: "#754629",
      y: "#ffef75",
    },
    -8,
    -17 - bounce,
  );
}

const wingFrames = [
  [
    "oo........",
    "owo.......",
    "owwoo.....",
    ".opwwoo...",
    "ooppppro..",
    ".owprrrro.",
    "..ooorrrro",
    "....opprro",
    ".....ooooo",
  ],
  [
    "..........",
    "..........",
    "..........",
    "ooooooooo.",
    ".owwwpppro",
    "..oopprrro",
    ".owpprrroo",
    "..ooopoo..",
    "....oo....",
  ],
  [
    "..........",
    "..........",
    "..........",
    ".......oo.",
    ".....oorro",
    "....opprro",
    "..oopprroo",
    ".owpprro..",
    "owpwooo...",
    "oooo......",
  ],
];
function windRunner(phase, color) {
  const pal = {
    o: "#431738",
    r: color,
    p: "#ff8895",
    w: "#fff8dc",
    g: "#ffb332",
    d: "#841835",
  };
  const flap = Math.sin(phase);
  c.save();
  c.translate(0, Math.round(1.5 * Math.cos(phase)));
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    sprite(wingFrames[flap > 0.35 ? 0 : flap < -0.35 ? 2 : 1], pal, -13, -20);
    c.restore();
  }
  sprite(
    [
      "oo.....oo",
      ".orooooro",
      ".orppprro",
      "orrrrrrro",
      "oowrorwoo",
      ".oogggoo.",
      ".odwgwdo.",
      "..owwwo..",
      "..ordro..",
      ".oroooro.",
      ".oo...oo.",
    ],
    pal,
    -4,
    -17,
  );
  c.restore();
}

function armoredOrc(phase, color) {
  stride(phase, 4, 6, "#546780");
  const pal = {
    o: ink,
    s: color,
    w: "#ebfaff",
    a: "#afc8df",
    g: "#eead41",
    d: "#384466",
    b: "#73a74c",
    y: "#ff6434",
    r: "#8c2f31",
  };
  const bob = Math.round(Math.abs(Math.sin(phase)));
  sprite(
    [
      "........ooo..........",
      "......ooogooo........",
      ".....owasgsaso.......",
      "....owassgsssdo......",
      "....ogggggggggo......",
      ".oo.ooyyoooyyoo.oo...",
      "owaoobbooboobboowao..",
      "oassowbbbbbbbwoassso.",
      "ogggobwwbbbwwboggggo.",
      "odddoobbbbbbbooddddo.",
      ".oooodooooooodooooo..",
      ".obboaassgsssdoobbo..",
      ".obboodddgdddoorbbo..",
      "..ooorrrgggrrroooo...",
      "....odsssssssdo......",
      "....ooooooooooo......",
    ],
    pal,
    -9,
    -18 - bob,
  );
  sprite(
    [
      ".ooooooo.",
      "ogwwaaago",
      "oarrgrrao",
      "oargggrao",
      "oarrgrrao",
      ".osrrrso.",
      "..ogago..",
      "...ooo...",
    ],
    pal,
    2,
    -10 + bob,
  );
}

function iceGiant(phase, color) {
  c.save();
  c.scale(2, 2);
  const pal = {
    o: "#181737",
    d: "#363568",
    p: color,
    b: "#3389cf",
    a: "#7edfff",
    w: white,
    l: "#cd9bfa",
  };
  r(-6, -6, 12, 3, ink);
  stride(phase, 4, 6, pal.b);
  const bob = Math.round(Math.abs(Math.sin(phase)));
  sprite(
    [
      ".........o.........",
      ".....o..owo..o.....",
      "....owo.wao.owo....",
      "....oawoaabowao....",
      "....oabawwaabao....",
      ".o...obbbbbbao...o.",
      "owo..odddddddo..owo",
      "oawo.owwdddwwo.owao",
      "oaaaooppppppooaaaao",
      "owabowawwwwwawobawo",
      "oabdoawawawawaodbao",
      ".oooobaaawaabooooo.",
      "..oodobababaobodoo.",
      "..opdodblblbdodpo..",
      "..ooooplwlpoooooo..",
      ".....odplpdooo.....",
      ".....ooooooo.......",
    ],
    pal,
    -9,
    -20 - bob,
  );
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    sprite(
      [".oooo.", "oawabo", "oabbao", "owaaao", "obbbbo", ".oooo."],
      pal,
      5,
      -11 + Math.round(1.5 * side * Math.sin(phase)),
    );
    c.restore();
  }
  glow(0, -6 - bob, 6, "#cb78ff99");
  c.restore();
}

function emberSpirit(phase, color) {
  const pal = {
    o: "#672139",
    r: "#d6321b",
    a: color,
    y: "#ffdf3d",
    w: "#fffeb1",
  };
  const bob = Math.round(Math.sin(phase) * 1.5);
  glow(0, -10, 17, "#ff862598");
  for (let i = -1; i <= 1; i++) {
    const height =
      4 + Math.round(2 * Math.sin(phase * 2 + i * 3)) - Math.abs(i);
    const x = i * 4;
    r(x - 1, -14 - height + bob, 3, height + 4, pal.r);
    r(x, -13 - height + bob, 1, height + 2, pal.y);
    r(x + 1, -16 - height + bob, 1, 1, pal.a);
  }
  sprite(
    [
      "......rar......",
      "...r.raaar.r...",
      "..raraayaaar...",
      "..raaayyyaaar..",
      ".raayyyyyyyaar.",
      ".rayoooooooyar.",
      "rayowwooowwoyar",
      "rayoyyoooyyoyar",
      ".rayoooooooyar.",
      ".rrayywwwyyaar.",
      "..rraayyyaarr..",
      "....rraaarr....",
      "......rrr......",
    ],
    pal,
    -7,
    -16 + bob,
  );
}

const drawEnemy = [forestImp, windRunner, armoredOrc, iceGiant, emberSpirit];
// Offset tightly packed squads only for rendering. Targeting stays on the route.
function spritePosition(m) {
  const offset = m.stagger ? (m.id % 2 ? 4 : -4) : 0;
  return [m.x + offset, m.y + offset];
}
function monster(m, t) {
  const boss = m.type === 3;
  const phase = t * [8, 17, 5, 3.8, 7][m.type] + m.id;
  const width = [8, 7, 10, 17, 6][m.type];
  const barY = [-23, -25, -23, -45, -29][m.type];
  c.save();
  const [x, y] = spritePosition(m);
  c.translate(Math.round(x), Math.round(y));
  oval(0, 0, width, boss ? 5 : 3, "#50648099");
  if (m.boost === "Sprint") glow(0, -7, 16, "#ffbf35e0");
  if (m.charging) {
    const i = Math.floor(m.progress);
    const [a, b] = xy(path[i]),
      [u, v] = xy(path[i + 1]);
    const dx = Math.sign(u - a),
      dy = Math.sign(v - b);
    for (let j = -1; j <= 1; j++) {
      const len = 9 + Math.round(Math.sin(t * 22 + j) * 3);
      for (let d = 5; d < len + 5; d++) {
        r(
          -dx * d + dy * j * 4,
          -8 - dy * d + dx * j * 4,
          2,
          1,
          m.type === 2 ? "#ff592f" : "#ff8dac",
        );
      }
    }
  }
  drawEnemy[m.type](phase, enemies[m.type].color);
  if (m.boost === "Schild") {
    c.beginPath();
    c.arc(0, -10, 13, 0, Math.PI * 2);
    c.fillStyle = "#49c6ff44";
    c.fill();
    c.strokeStyle = "#1880ee";
    c.stroke();
  }

  if (m.pending || m.boost) powerIcon(0, barY - 6, m.pending || m.boost);
  if (m.slow > 0 || m.deepFreeze > 0) oval(0, 0, width, 1, "#37cdff");
  const w = boss ? 17 : 8;
  r(-w, barY, 2 * w, boss ? 4 : 2, ink);
  r(-w, barY, Math.ceil((2 * w * m.hp) / m.max), boss ? 2 : 1, "#84f95c");
  c.restore();
}

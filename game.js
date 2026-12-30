const xy = (i) => [122 + (i % 15) * 34, 102 + Math.floor(i / 15) * 28];
let stops = [],
  startDistance;
const kinds = [
  [
    "Bogenturm",
    50,
    10,
    2.95,
    0.49,
    "Durchschuss · zweites Ziel in gerader Linie 65 %",
  ],
  [
    "Eisturm",
    75,
    18,
    2.7,
    0.8,
    "Frostnova · 30 % Umgebungsschaden und Gruppenbremse",
  ],
  ["Feuerturm", 100, 37, 2.45, 1.42, "Explosion · 100 % im Kern, 50 % am Rand"],
  [
    "Blitzturm",
    125,
    26,
    3.15,
    0.98,
    "Kettenblitz · 4 Ziele mit 100 / 85 / 65 / 45 %",
  ],
];
const attacks = ["Pfeile", "Eis", "Feuer", "Blitz"];
const enemies = [
  {
    name: "Waldwicht",
    pace: "normal",
    speed: 1.6,
    hp: 1,
    weak: 2,
    resist: 1,
    color: "#739441",
  },
  {
    name: "Windläufer",
    pace: "sehr schnell",
    speed: 2.5,
    hp: 0.68,
    weak: 0,
    resist: 3,
    color: "#dc4263",
  },
  {
    name: "Panzerork",
    pace: "langsam",
    speed: 1.2,
    hp: 1.32,
    weak: 3,
    resist: 0,
    color: "#6276a0",
  },
  {
    name: "Eisriese",
    pace: "sehr langsam",
    speed: 1,
    hp: 3.8,
    weak: 2,
    resist: 1,
    color: "#963caa",
  },
  {
    name: "Glutgeist",
    pace: "schnell",
    speed: 2,
    hp: 0.75,
    weak: 1,
    resist: 2,
    color: "#f48823",
  },
];
const waveType = (n) => [0, 2, 1, 4][(n - 1) % 4];
const bossWave = (n) => n % 5 === 0;
// Alternate the rhythm independently of the four species and five-wave bosses.
// Count and bounty balance each other so swarms don't inflate the economy.
const formations = [
  { name: "Kolonne", size: 1, hp: 1, bounty: 4, group: 1, gap: 1, pause: 1 },
  {
    name: "Schwarm",
    size: 1.75,
    hp: 0.68,
    bounty: 2,
    group: 8,
    gap: 0.43,
    pause: 1.12,
  },
  {
    name: "Vierertrupps",
    size: 1.24,
    hp: 0.89,
    bounty: 3,
    group: 4,
    gap: 0.46,
    pause: 2.05,
  },
  {
    name: "Elite",
    size: 0.55,
    hp: 1.83,
    bounty: 7,
    group: 1,
    gap: 2,
    pause: 2,
  },
  {
    name: "Paare",
    size: 1,
    hp: 1.08,
    bounty: 4,
    group: 2,
    gap: 0.38,
    pause: 1.57,
  },
];
function wavePlan(n) {
  const pattern = (n - 1 + Math.floor((n - 1) / 5)) % formations.length;
  const formation = formations[pattern];
  const base = Math.min(40, n + 8);
  const count = Math.round(base * formation.size);
  const interval = Math.max(0.39, 0.81 - 0.017 * n);
  return { ...formation, count, interval };
}
let legacyWave = false;
function activePlan() {
  // Pre-update saves retain their old spawn count and pacing until the next wave.
  const plan = wavePlan(wave);
  if (legacyWave || spawned + left !== plan.count)
    return {
      ...formations[0],
      count: spawned + left,
      interval: Math.max(0.35, 0.81 - wave * 0.017),
    };
  return plan;
}

const separation = (a, b) => Math.hypot((a.x - b.x) / 34, (a.y - b.y) / 28);
const frostRadius = 1.2,
  fireRadius = 1.85,
  boltRange = 2.15;
function attack(x, y, kind, damage, first, b = { l: 1 }) {
  const { branch, l } = b;
  const radius =
    branch === "blast"
      ? l === 3
        ? 2.6
        : 2.3
      : branch === "winter"
        ? l === 3
          ? 2.3
          : 1.9
        : kind === 1
          ? frostRadius
          : fireRadius;
  function strike(m, scale = 1) {
    let hit = hitDamage(damage, kind, m.type) * scale;
    if (branch === "breaker") hit = Math.max(hit, damage * scale);
    if (branch === "sniper" && m.type === 3) hit *= l === 3 ? 1.35 : 1.2;
    if (branch === "magma" && priority(m, branch, l)) hit *= 2;
    m.hp -= Math.max(
      1,
      Math.round(
        hit * (m.boost === "Schild" && branch !== "breaker" ? 0.5 : 1),
      ),
    );
    if (m.hp <= 0) money += m.type === 3 ? 30 : (m.bounty ?? 4);
  }
  function shot(from, to) {
    const [x, y] = spritePosition(from);
    const [u, v] = spritePosition(to);
    shots.push({
      x,
      y: y - 9,
      u,
      v: v - 9,
      k: kind,
      radius: branch === "magma" || branch === "freeze" ? 0 : radius,
      life: 0.22,
    });
  }
  const origin = { x, y: y - 16 };
  strike(first);
  if (branch === "sniper" || branch === "magma" || branch === "freeze") {
    if (branch === "freeze") {
      first.deepFreeze = Math.max(first.deepFreeze || 0, 2);
      first.frostStrength = Math.max(
        first.frostStrength || 0,
        l === 3 ? 0.75 : 0.65,
      );
    }
    shot(origin, first);
  } else if (branch === "volley") {
    shot(origin, first);
    let remaining = l === 3 ? 3 : 2;
    const { range } = stats(b);
    for (const m of mobs) {
      if (m === first || m.hp <= 0 || separation({ x, y }, m) > range) continue;
      strike(m);
      shot(origin, m);
      if (!--remaining) break;
    }
  } else if (kind === 0) {
    // Project in board coordinates. One enemy directly behind the target can be pierced.
    const dx = (first.x - x) / 34,
      dy = (first.y - y) / 28;
    const length = Math.hypot(dx, dy);
    let next = null,
      nearest = 2.5;
    for (const m of mobs) {
      if (m === first || m.hp <= 0) continue;
      const a = (m.x - first.x) / 34,
        b = (m.y - first.y) / 28;
      const along = (a * dx + b * dy) / length;
      if (
        along > 0 &&
        along < nearest &&
        Math.abs(a * dy - b * dx) < 0.28 * length
      ) {
        next = m;
        nearest = along;
      }
    }
    if (next) strike(next, 0.65);
    shot(origin, next || first);
  } else if (kind === 3) {
    const visited = new Set([first]);
    let last = first;
    shot(origin, first);
    const jumps =
      branch === "breaker"
        ? [l === 3 ? 0.9 : 0.65]
        : branch === "arc"
          ? [0.9, 0.8, 0.7, 0.6, 0.5, 0.4].slice(0, l === 3 ? 6 : 5)
          : [0.85, 0.65, 0.45];
    for (const scale of jumps) {
      let next = null,
        nearest = branch === "arc" ? 3 : boltRange;
      for (const m of mobs) {
        if (m.hp <= 0 || visited.has(m)) continue;
        const d = separation(last, m);
        if (d <= nearest) {
          nearest = d;
          next = m;
        }
      }
      if (!next) break;
      shot(last, next);
      strike(next, scale);
      visited.add(next);
      last = next;
    }
  } else {
    shot(origin, first);
    const winter = branch === "winter";
    if (kind === 1) first.slow = Math.max(first.slow, winter ? 1.4 : 1.65);
    for (const m of mobs) {
      if (m === first || m.hp <= 0) continue;
      const d = separation(first, m);
      if (kind === 1 && d <= radius) {
        strike(m, winter ? 0.4 : 0.3);
        m.slow = Math.max(m.slow, winter ? 1.4 : 0.85);
      } else if (kind === 2 && d <= radius) {
        strike(m, d <= 0.8 ? 1 : branch === "blast" ? 0.65 : 0.5);
      }
    }
  }
}

const recordKey = "frostwacht.bestWave";
let endless = false,
  best = 0;
function syncRecord(cleared = 0) {
  best = Math.max(best, cleared);
  profile.record = best;
}
function recordLabel() {
  return (storageWarning ? "Sitzungsrekord" : "Rekord") + " · " + best;
}
function hitDamage(base, attack, type) {
  const { weak, resist } = enemies[type];
  return Math.round(
    base * (attack === weak ? 1.6 : attack === resist ? 0.45 : 1),
  );
}
const cards = $("#cards"),
  go = $("#go"),
  modal = $("dialog"),
  tip = $("#tip"),
  inspect = $("#inspect");
let towers,
  path,
  mobs,
  shots,
  life,
  money,
  wave,
  left,
  delay,
  running,
  selected,
  focus,
  hover = -1,
  preview,
  speed = 1,
  time = 0,
  ox,
  oy,
  scale,
  bg,
  serial = 0,
  audio,
  on = true,
  timer;
function resize() {
  scale = Math.min(innerWidth / 720, innerHeight / 432);
  world.width = Math.ceil(innerWidth / scale);
  world.height = Math.ceil(innerHeight / scale);
  ox = Math.round((world.width - 720) / 2);
  oy = Math.round((world.height - 432) / 2);
  document.documentElement.style.setProperty("--s", scale);
  bg = document.createElement("canvas");
  bg.width = world.width;
  bg.height = world.height;
  c = bg.getContext("2d");
  c.translate(ox, oy);
  scenery();
  c = ctx;
  c.translate(ox, oy);
}
function beep(f, d = 0.08, type = "sine") {
  if (!on || !window.AudioContext) return;
  audio ??= new AudioContext();
  let a = audio.createOscillator(),
    g = audio.createGain();
  a.type = type;
  a.frequency.value = f;
  g.gain.value = 0.042;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d);
  a.connect(g).connect(audio.destination);
  a.start();
  a.stop(audio.currentTime + d);
}
function toast(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  $("#toast").style.display = "block";
  timer = setTimeout(() => ($("#toast").style.display = "none"), 1900);
}
// Find the shortest open path to each flag in order. A failed segment cancels the build.
function route(block, checkpoints = stops, board = towers) {
  let all = [60];
  for (let end of checkpoints.slice(1)) {
    let start = all.at(-1),
      q = [start],
      prev = new Map([[start, null]]);
    for (let i of q) {
      if (i === end) break;
      let h = end % 15 > i % 15 ? 1 : -1,
        v = end > i ? 15 : -15;
      for (let d of i % 15 === end % 15 ? [v, h, -h, -v] : [h, v, -v, -h]) {
        let n = i + d;
        if (
          n < 0 ||
          n >= 135 ||
          Math.abs((i % 15) - (n % 15)) > 1 ||
          prev.has(n) ||
          board.has(n) ||
          n === block
        )
          continue;
        prev.set(n, i);
        q.push(n);
      }
    }
    if (!prev.has(end)) return null;
    let segment = [];
    for (let j = end; j !== start; j = prev.get(j)) segment.push(j);
    all.push(...segment.reverse());
  }
  return all;
}
function make(k) {
  return { k, l: 1, spent: kinds[k][1], cd: 0 };
}
let mapSeed;
function randomStops(code) {
  // Map generation must not depend on rendering, frame count or previous games.
  let state = Number(code) + 1;
  function next() {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  }
  const dist = (a, b) =>
    Math.abs((a % 15) - (b % 15)) +
    Math.abs(Math.floor(a / 15) - Math.floor(b / 15));
  const available = Array.from({ length: 135 }, (_, i) => i).filter(
    (i) => i >= 15 && i < 120 && i % 15 > 0 && i % 15 < 14 && !towers.has(i),
  );
  // Keep the first route readable and the starting difficulty comparable.
  for (let attempt = 0; attempt < 500; attempt++) {
    const candidate = [60];
    for (let i = 0; i < 4; i++) {
      const options = available.filter(
        (n) =>
          candidate.every((s) => dist(s, n) >= 3) &&
          dist(n, 74) >= 3 &&
          dist(candidate.at(-1), n) <= 9,
      );
      if (!options.length) break;
      candidate.push(options[Math.floor(next() * options.length)]);
    }
    if (candidate.length !== 5) continue;
    candidate.push(74);
    const length = candidate
      .slice(1)
      .reduce((sum, n, i) => sum + dist(n, candidate[i]), 0);
    if (length < 24 || length > 32) continue;
    const trial = route(null, candidate);
    if (!trial || trial.length > 33 || new Set(trial).size !== trial.length)
      continue;
    if ([...towers.keys()].some((t) => !trial.some((n) => dist(t, n) <= 3)))
      continue;
    // A first build should be able to force a measurable detour.
    if (
      trial.some(
        (n) =>
          !candidate.includes(n) && route(n, candidate)?.length > trial.length,
      )
    )
      return candidate;
  }
  // Bounded fallback if rejection sampling fails.
  return next() < 0.5 ? [60, 108, 111, 21, 26, 74] : [60, 18, 22, 112, 116, 74];
}

function reset({ sameMap = false, code = null, backdrop = false } = {}) {
  saveRun();
  activeSlot = backdrop ? null : slotPrefix + Date.now() + "." + Math.random();
  speed = profile.settings.speed;
  $("#speed").textContent = speed + "×";
  serial = delay = spawned = triggerStep = time = 0;
  endless = false;
  syncRecord();
  towers = new Map([
    [32, make(0)],
    [69, make(1)],
    [100, make(2)],
  ]);
  if (!sameMap) {
    const previous = stops;
    do {
      mapSeed =
        code ?? String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
      stops = randomStops(mapSeed);
    } while (code === null && stops.every((n, i) => n === previous[i]));
  }
  $("#mapCode").textContent = mapSeed;
  clearTimeout(timer);
  $("#toast").style.display = "none";
  path = route();
  startDistance = path.length - 1;
  hover = -1;
  mobs = [];
  shots = [];
  money = 175;
  wave = left = 0;
  life = 20;
  running = false;
  choose(-1);
  if (!backdrop) {
    saveRun();
    showBuildHintOnce();
  }
}
// Specializations use the same upgrade prices. Each has a distinct targeting
// or area rule, with an additional benefit at its final level.
const branches = [
  [
    {
      id: "sniper",
      name: "Scharfschütze",
      role: "Elite & Bosse",
      power: 2.1,
      reach: 1.05,
      period: 1.42,
      effect: (l) =>
        "Ein Schuss auf den Gegner mit den meisten Lebenspunkten. Kein Durchschuss. " +
        (l === 3 ? "+35 %" : "+20 %") +
        " gegen Bosse.",
    },
    {
      id: "volley",
      name: "Pfeilhagel",
      role: "Verteilte Gruppen",
      power: 0.68,
      reach: -0.2,
      period: 1.1,
      effect: (l) =>
        "Trifft bis zu " +
        (l === 3 ? 4 : 3) +
        " verschiedene Ziele in Reichweite. Die Pfeile müssen nicht in einer Linie liegen.",
    },
  ],
  [
    {
      id: "freeze",
      name: "Tiefkälte",
      role: "Schnelle Einzelziele",
      power: 1.24,
      reach: 0.45,
      period: 1.15,
      effect: (l) =>
        "Bremst ein Ziel für 2 s um " +
        (l === 3 ? 75 : 65) +
        " %. Priorisiert Gegner im Sprint. Keine Frostnova.",
    },
    {
      id: "winter",
      name: "Schneesturm",
      role: "Gruppen bremsen",
      power: 0.76,
      reach: 0,
      period: 1.15,
      effect: (l) =>
        "Bremst alle im Umkreis von " +
        (l === 3 ? "2,3" : "1,9") +
        " Feldern für 1,4 s um 45 %. Nebenziele erleiden 40 % Schaden.",
    },
  ],
  [
    {
      id: "magma",
      name: "Magmakern",
      role: "Verwundete Gegner",
      power: 1.32,
      reach: 0.3,
      period: 0.85,
      effect: (l) =>
        "Doppelter Schaden unter " +
        (l === 3 ? 45 : 35) +
        " % Leben. Trifft nur ein Ziel und bevorzugt verwundete Gegner.",
    },
    {
      id: "blast",
      name: "Feuersturm",
      role: "Dichte Schwärme",
      power: 0.82,
      reach: 0,
      period: 1.08,
      effect: (l) =>
        "Explosion über " +
        (l === 3 ? "2,6" : "2,3") +
        " Felder Radius. Voller Schaden im Kern, 65 % am Rand.",
    },
  ],
  [
    {
      id: "breaker",
      name: "Schildbrecher",
      role: "Schilde & Resistenzen",
      power: 1.4,
      reach: 0.25,
      period: 1,
      effect: (l) =>
        "Bevorzugt Schilde, ignoriert Schildschutz und Blitzresistenz. Ein Sprung mit " +
        (l === 3 ? 90 : 65) +
        " % Schaden.",
    },
    {
      id: "arc",
      name: "Gewitter",
      role: "Lücken überbrücken",
      power: 0.84,
      reach: -0.15,
      period: 1.05,
      effect: (l) =>
        "Springt bis zu 3 Felder weit. Trifft bis zu " +
        (l === 3 ? 7 : 6) +
        " Gegner mit abnehmendem Schaden.",
    },
  ],
];
function specialization(b) {
  return b.branch && branches[b.k].find((option) => option.id === b.branch);
}
function stats(b) {
  const [name, cost, damage, range, cd] = kinds[b.k];
  const option = specialization(b);
  return {
    name: option?.name ?? name,
    damage: Math.round(damage * 1.95 ** (b.l - 1) * (option?.power ?? 1)),
    range: range + 0.22 * (b.l - 1) + (option?.reach ?? 0),
    cd: cd * (option?.period ?? 1),
    price: Math.ceil(cost * b.l * 0.85),
    refund: Math.floor(b.spent * 0.75),
  };
}
function priority(m, branch, level) {
  switch (branch) {
    case "sniper":
      return m.hp;
    case "freeze":
      return Number(m.boost === "Sprint" || m.charging === true);
    case "magma":
      return Number(m.hp < m.max * (level === 3 ? 0.45 : 0.35));
    case "breaker":
      return Number(m.boost === "Schild");
    default:
      return 0;
  }
}
function targetFor(x, y, b, range) {
  let first = null,
    score = -1;
  for (const m of mobs) {
    if (m.hp <= 0 || separation({ x, y }, m) > range) continue;
    const value = priority(m, b.branch, b.l);
    if (value > score) {
      first = m;
      score = value;
    }
  }
  return first;
}
function upgradeDialog(b) {
  const legacy = b.l > 1 && !b.branch;
  const price = legacy ? 0 : stats(b).price;
  const level = legacy ? b.l : b.l + 1;
  const options = b.branch ? [specialization(b)] : branches[b.k];
  const fmt = (n) => Number(n.toFixed(2)).toLocaleString("de-DE");
  const values = ({ damage, range, cd }) =>
    damage + " Schaden · alle " + fmt(cd) + " s · " + fmt(range) + " Felder";
  modal.oncancel = null;
  modal.innerHTML = `<section id="upgrade">
    <div class="row"><h2>${stats(b).name} · Stufe ${b.l}</h2><span class="gold">${money} Gold</span></div>
    <p>Aktuell · ${values(stats(b))}</p>
    <p>${legacy ? "Wähle für diesen älteren Turm einmalig kostenlos einen Pfad." : b.branch ? "Letzter Ausbau für diesen Turm." : "Wähle einen Pfad. Er bleibt bis zum Verkauf erhalten."}</p>
    <div id="options"></div>
    <button id="cancelUpgrade">Zurück</button></section>`;
  for (const option of options) {
    const upgraded = { ...b, l: level, branch: option.id };
    const btn = document.createElement("button");
    btn.dataset.branch = option.id;
    btn.disabled = money < price;
    btn.innerHTML = `<span class="row"><canvas width="38" height="46"></canvas>
      <span><strong>${option.name}</strong><br>${option.role}</span></span>
      <span class="details">${option.effect(level)}</span>
      <span class="numbers">${values(stats(upgraded))}</span>
      <span class="gold">${legacy ? "Pfad wählen · kostenlos" : "Stufe " + level + " · " + price + " Gold"}${btn.disabled ? " · " + (price - money) + " fehlen" : ""}</span>`;
    $("#options").append(btn);
    const prev = c;
    c = btn.querySelector("canvas").getContext("2d");
    tower(19, 41, b.k, level, 0, option.id);
    c = prev;
    btn.onclick = () => {
      if (money < price || running || towers.get(focus) !== b) return;
      money -= price;
      b.spent += price;
      b.branch = option.id;
      b.l = level;
      modal.close();
      saveRun();
      beep(745, 0.25);
      update();
    };
  }
  $("#cancelUpgrade").onclick = () => modal.close();
  modal.showModal();
}
let power, triggerStep, spawned;
function update() {
  $("#life").textContent = life;
  $("#gold").textContent = money;
  const n =
    running || !life ? wave : endless ? wave + 1 : Math.min(15, wave + 1);
  const foe = enemies[waveType(n)];
  power =
    n < 6
      ? null
      : {
          flag: [2, 3, 1, 4][(n - 6) % 4],
          name: n % 2 === Math.floor((n - 6) / 4) % 2 ? "Sprint" : "Schild",
        };
  $("#power").hidden = !power;
  $("#power").textContent = power
    ? "Fahne " + power.flag + " · " + power.name
    : "";
  $("#wave").textContent = endless ? "Endlos · " + n : "Welle " + n + " / 15";
  const plan = running ? activePlan() : wavePlan(n);
  $("#enemy").textContent =
    plan.count - Number(bossWave(n)) + "× " + foe.name + " · " + foe.pace;
  $("#formation").textContent = plan.name;
  $("#boss").hidden = !bossWave(n);
  $("#boss").textContent = "Eisriese · +60 % Feuer · −55 % Eis";
  $("#weak").textContent = "+60 % " + attacks[foe.weak];
  $("#resist").textContent = "−55 % " + attacks[foe.resist];
  $("#record").textContent = recordLabel();
  go.innerHTML = running
    ? "Noch " + (left + mobs.length) + " Gegner"
    : "<span>▶</span> Welle starten";
  go.disabled = running;
  go.title = !running && bossWave(n) ? "Bosswelle mit Eisriesen" : "";
  Array.from(cards.children).forEach((el, k) => {
    el.classList.toggle("sel", selected === k);
    el.disabled = running || money < kinds[k][1];
  });
  let b = towers.get(focus);
  inspect.style.display = b ? "flex" : "none";
  if (!b) return;
  const { name, damage, price, refund } = stats(b);
  const option = specialization(b);
  const action = !option ? "Pfad wählen" : b.l < 3 ? "Ausbau " + price : "";
  inspect.innerHTML = `<span>${name} · Stufe ${b.l} · ${damage} Schaden</span>
    ${action ? '<button id="up" class="gold">' + action + "</button>" : "MAX"}
    <button id="sell">Verkaufen +${refund}</button><button id="close">×</button>`;
  if (option) {
    const detail = document.createElement("small");
    detail.textContent = option.effect(b.l);
    inspect.firstElementChild.append(detail);
  }
  if (action) $("#up").onclick = () => upgradeDialog(b);
  $("#sell").onclick = () => {
    money += refund;
    towers.delete(focus);
    path = route();
    saveRun();
    choose(-1);
    beep(332);
  };
  $("#close").onclick = () => choose(-1);
}
function choose(k) {
  selected = k;
  focus = -1;
  tip.style.display = "none";
  refreshPreview();
  update();
  world.style.cursor = k >= 0 ? "crosshair" : "default";
}
function selectCard(k) {
  if (running || money < kinds[k][1]) return;
  choose(k === selected ? -1 : k);
  beep(490);
}
kinds.forEach(([name, cost, dmg, range, cd, info], k) => {
  let el = document.createElement("button");
  el.className = "card";
  el.innerHTML =
    '<canvas width="36" height="44"></canvas><div>' +
    name +
    '<div class="cost gold"><canvas width="7" height="7" style="width:10px;height:10px"></canvas>' +
    cost +
    "</div></div><kbd>" +
    (k + 1) +
    "</kbd>";
  cards.append(el);
  c = el.querySelector("canvas").getContext("2d");
  tower(18, 39, k);
  c = el.querySelector(".cost canvas").getContext("2d");
  coin(0, 0, 1);
  c = ctx;
  el.onclick = () => selectCard(k);
  el.onmouseenter = () => {
    if (focus < 0) {
      tip.innerText =
        info +
        " · " +
        dmg +
        " Schaden alle " +
        String(cd).replace(".", ",") +
        " s";
      tip.style.display = "block";
    }
  };
  el.onmouseleave = () => (tip.style.display = "none");
});
for (let el of document.querySelectorAll("[data-art]")) {
  c = el.getContext("2d");
  icon(el.dataset.art);
  c = ctx;
}
function speaker() {
  c = $("#sound canvas").getContext("2d");
  c.clearRect(0, 0, 18, 18);
  sprite(
    [
      "...w.....",
      "..ww..w..",
      "wwww.w.w.",
      "wwww.w.w.",
      "wwww.w.w.",
      "..ww..w..",
      "...w.....",
    ],
    { w: white },
    1,
    2,
    2,
  );
  if (!on) for (let i = 1; i < 16; i++) r(i, 16 - i, 2, 2, "#ff6166");
  c = ctx;
}
$("#sound").onclick = () => {
  on = !on;
  settingsChanged();
  speaker();
  beep(520);
};
$("#speed").onclick = () => {
  $("#speed").innerText = (speed = speed === 1 ? 2 : 1) + "×";
  settingsChanged();
};
function dialog(title, content, end = false, offerEndless = false) {
  modal.innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    content +
    '<button class="green">' +
    (end ? "Neue Karte" : "Weiter") +
    "</button>";
  modal.oncancel = (e) => {
    if (end) e.preventDefault();
  };
  modal.querySelector("button").onclick = () => {
    modal.close();
    if (end) reset();
  };
  if (end) {
    modal
      .querySelector("button")
      .insertAdjacentHTML(
        "beforebegin",
        '<p class="seedText">Seed ' + mapSeed + "</p>",
      );
    const restart = modal.querySelector("button");
    restart.className = "";
    const more = document.createElement("button");
    more.className = "green";
    more.textContent = offerEndless
      ? "Endlos weiterspielen · Welle 16"
      : "Gleiche Karte nochmal spielen";
    more.onclick = () => {
      modal.close();
      if (offerEndless) {
        endless = true;
        saveRun();
        update();
      } else {
        reset({ sameMap: true });
      }
    };
    restart.before(more);
    menuLink();
  }
  modal.showModal();
}
$("#seedButton").onclick = () => seedDialog(false);
function seedDialog(fromMenu) {
  modal.innerHTML = `<h2>Karte per Seed spielen</h2>
    <p>Der Seed bestimmt die Fahnenpositionen. Kopiere ihn oder gib einen anderen ein.</p>
    <form id="seedForm">
      <label for="seedInput">Karten-Seed</label>
      <input id="seedInput" inputmode="numeric" autocomplete="off" value="${fromMenu ? "" : mapSeed}" required>
      <p class="gold">Du beginnst bei Welle 1. Vorhandene Partien bleiben erhalten.</p>
      <div class="row"><button type="button" id="cancelSeed">Zurück</button>
      <button type="submit" class="green">Karte starten</button></div>
    </form>`;
  modal.oncancel = fromMenu
    ? (e) => {
        e.preventDefault();
        openMenu();
      }
    : null;
  const input = $("#seedInput");
  $("#cancelSeed").onclick = fromMenu ? openMenu : () => modal.close();
  input.oninput = () => input.setCustomValidity("");
  $("#seedForm").onsubmit = (e) => {
    e.preventDefault();
    const code = input.value.trim();
    if (!/^[0-9]{1,8}$/.test(code)) {
      input.setCustomValidity("Bitte gib 1 bis 8 Ziffern ein.");
      input.reportValidity();
      return;
    }
    modal.close();
    reset({ code: code.padStart(8, "0") });
  };
  modal.showModal();
  input.focus();
  input.select();
}
$("#help").onclick = () =>
  dialog(
    "Die Frostwacht",
    `<p>Verteidige die Burg 15 Wellen lang, danach kannst du endlos weiterspielen. Ein Durchbruch kostet ein Herz, ein Boss fünf. Der Rekord zählt abgeschlossene Wellen.</p>
    <p>Baue auch auf dem Weg (1–4). Gegner müssen die Fahnen der Reihe nach erreichen. Klicke einen Turm an, um einen von zwei festen Ausbaupfaden zu wählen oder ihn für 75 % zu verkaufen.</p>
    <p>Grün zeigt Schwächen, Rot Resistenzen. Eisresistente werden nur um 15 % gebremst. Jede fünfte Welle bringt einen Eisriesen.</p>
    <p>Ab Welle 6 erhält jeder dritte normale Gegner an der markierten Fahne für 3 Sekunden Sprint (+60 % Tempo) oder einen Schild (halber Schaden).</p>
    <p>Schwärme kommen dicht gedrängt, Elitegegner einzeln mit mehr Leben. Windläufer sprinten in Schüben. Panzerorks stürmen unter 35 % Leben los.</p>
    Leertaste startet · P pausiert · Esc beendet den Bau`,
  );
$("#pause").onclick = () => {
  saveRun();
  dialog("Pause", "<p>Die Wache ruht.</p>");
  menuLink();
};
window.onkeydown = (e) => {
  if (e.repeat) return;
  if (modal.open) {
    if (
      e.code === "KeyP" &&
      modal.querySelector("button").innerText === "Weiter"
    )
      modal.close();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    go.click();
  }
  if (e.key === "Escape") choose(-1);
  if (e.code === "KeyP") $("#pause").click();
  if (/^[1-4]$/.test(e.key)) selectCard(+e.key - 1);
};
function point(e) {
  let x = Math.floor(((e.clientX / innerWidth) * world.width - ox - 105) / 34),
    y = Math.floor(((e.clientY / innerHeight) * world.height - oy - 88) / 28);
  const tile = x >= 0 && x < 15 && y >= 0 && y < 9 ? y * 15 + x : -1;
  if (tile === hover) return;
  hover = tile;
  refreshPreview();
}
function refreshPreview() {
  const planning = selected >= 0 && hover >= 0;
  preview =
    planning && !towers.has(hover) && !stops.includes(hover)
      ? route(hover)
      : null;
  // Count movement steps, including repeat visits, without counting the spawn tile.
  const current = path.length - 1;
  const distance = preview ? preview.length - 1 : current;
  const delta = distance - current;
  const percent = Math.round((100 * (current - startDistance)) / startDistance);
  $("#distance").textContent = current + " Felder";
  $("#growth").textContent =
    (percent > 0 ? "+" : "") + percent + " % zum Start";
  $("#projected").hidden = !planning;
  $("#projected").textContent = preview
    ? "Neu " + distance + " (" + (delta > 0 ? "+" : "") + delta + ")"
    : "Gesperrt";
  $("#projected").style.color = preview ? "#aff59a" : "#ffb4a3";
}
world.onpointermove = point;
world.onpointerleave = () => {
  hover = -1;
  refreshPreview();
};
world.oncontextmenu = (e) => {
  e.preventDefault();
  choose(-1);
};
world.onclick = (e) => {
  point(e);
  if (running) return;
  if (selected < 0) {
    focus = hover;
    // A tower extends above its tile. Its roof should also be clickable.
    for (let i of towers.keys()) {
      let [x, y] = xy(i),
        dx = (e.clientX / innerWidth) * world.width - ox - x,
        dy = (e.clientY / innerHeight) * world.height - oy - y;
      if (Math.abs(dx) <= 11 && dy >= -36 && dy <= 4) focus = i;
    }
    update();
    return;
  }
  if (hover < 0) return choose(-1);
  if (!preview) return toast("Feld belegt oder Weg versperrt");
  money -= kinds[selected][1];
  towers.set(hover, make(selected));
  path = preview;
  saveRun();
  beep(260, 0.16, "triangle");
  choose(-1);
};
go.onclick = () => {
  if (running) return;
  buildHint.style.display = "none";
  running = true;
  wave++;
  legacyWave = false;
  left = wavePlan(wave).count;
  spawned = 0;
  delay = 0;
  choose(-1);
  triggerStep = 0;
  // A detour can cross a later flag early. Count only ordered visits.
  if (power)
    for (let i = 1; i <= power.flag; i++)
      triggerStep = path.indexOf(stops[i], triggerStep + 1);
  saveRun();
  beep(370, 0.4);
  if (bossWave(wave)) toast("Bosswelle · Der Eisriese kommt!");
};
function spawn() {
  const plan = activePlan();
  const type = left === 1 && bossWave(wave) ? 3 : waveType(wave);
  const foe = enemies[type];
  const hp = Math.round(
    (35 + wave * 8) *
      1.108 ** (Math.min(wave, 15) - 1) *
      1.065 ** Math.max(0, wave - 15) *
      foe.hp *
      (type === 3 ? 1 : plan.hp),
  );
  spawned++;
  mobs.push({
    id: ++serial,
    type,
    hp,
    max: hp,
    bounty: plan.bounty,
    stagger: type !== 3 && plan.group > 1,
    x: 122,
    y: 214,
    progress: 0,
    pending: power && type !== 3 && spawned % 3 === 0 ? power.name : null,
    boost: null,
    remaining: 0,
    slow: 0,
    speed: foe.speed + Math.min(1, wave * 0.035),
  });
  left--;
  const beforeBoss = left === 1 && bossWave(wave);
  delay += beforeBoss
    ? 1.35
    : Math.max(
        0.19,
        plan.interval * (spawned % plan.group === 0 ? plan.pause : plan.gap),
      );
  update();
}
function tick(dt) {
  time += dt;
  shots = shots.filter((s) => (s.life -= dt) > 0);
  if (!running) return;
  if (left && (delay -= dt) <= 0) spawn();
  for (let m of mobs) {
    m.slow -= dt;
    if (m.deepFreeze > 0 && (m.deepFreeze -= dt) <= 0) m.frostStrength = 0;
    const chill = m.deepFreeze > 0 ? m.frostStrength : m.slow > 0 ? 0.45 : 0;
    const slow = enemies[m.type].resist === 1 ? Math.min(0.15, chill) : chill;
    if (m.boost && (m.remaining -= dt) <= 0) m.boost = null;
    // Wind runners alternate a dash and a glide. Armoured orcs charge at low health.
    const pace =
      m.type === 1
        ? m.progress % 4 < 1.6
          ? 1.4
          : 0.84
        : m.type === 2 && m.hp < m.max * 0.35
          ? 1.35
          : 1;
    m.charging = pace > 1;
    m.progress +=
      dt * pace * m.speed * (1 - slow) * (m.boost === "Sprint" ? 1.6 : 1);
    if (m.pending && m.progress >= triggerStep) {
      m.boost = m.pending;
      m.pending = null;
      m.remaining = 3;
    }
    let i = Math.floor(m.progress);
    if (i >= path.length - 1) {
      life = Math.max(0, life - (m.type === 3 ? 5 : 1));
      m.hp = 0;
      beep(100, 0.27, "triangle");
      continue;
    }
    let [x, y] = xy(path[i]),
      [u, v] = xy(path[i + 1]);
    m.x = x + (u - x) * (m.progress - i);
    m.y = y + (v - y) * (m.progress - i);
  }
  mobs.sort((a, b) => b.progress - a.progress);
  for (let [i, b] of towers) {
    if ((b.cd -= dt) > 0) continue;
    let [x, y] = xy(i),
      { damage, range, cd } = stats(b);
    const first = targetFor(x, y, b, range);
    if (!first) continue;
    b.cd = cd;
    beep([620, 910, 155, 400][b.k], 0.07, "triangle");
    attack(x, y, b.k, damage, first, b);
  }
  if (mobs.some((m) => m.hp <= 0)) {
    mobs = mobs.filter((m) => m.hp > 0);
    update();
  }
  if (!life) {
    running = false;
    saveRun();
    dialog(
      "Die Burg ist gefallen",
      `<p>${endless ? "Endlosmodus" : "Frostwacht"} · In Welle ${wave} gefallen.</p>
      <p>Geschafft · ${wave - 1} Wellen</p><p class="gold">${recordLabel()}</p>`,
      true,
    );
  } else if (!left && !mobs.length) {
    running = false;
    syncRecord(wave);
    money += 45 + wave * 4;
    saveRun();
    beep(820, 0.38);
    update();
    if (wave === 15)
      dialog(
        "Sieg!",
        `<p>Alle 15 Wellen geschafft! Du hast noch ${life} ${life === 1 ? "Herz" : "Herzen"} und ${money} Gold.</p>
        <p>Im Endlosmodus behältst du deine Türme, Herzen und dein Gold. Die Gegner werden immer stärker. Alle fünf Wellen kommt ein Eisriese.</p>
        <p class="gold">${recordLabel()}</p>`,
        true,
        true,
      );
    else toast("Welle " + wave + " geschafft · +" + (45 + wave * 4) + " Gold");
  }
}
function draw() {
  c.drawImage(bg, -ox, -oy);
  let building = selected >= 0 && hover >= 0,
    way = (building && preview) || path;
  routeIndicator(way, time);
  portal(time);
  castle();
  if (building || towers.has(focus)) {
    let [x, y] = xy(building ? hover : focus),
      a = building ? kinds[selected][3] : stats(towers.get(focus)).range;
    c.beginPath();
    c.ellipse(x, y, 34 * a, 28 * a, 0, 0, Math.PI * 2);
    c.fillStyle = "#248def25";
    c.fill();
    c.strokeStyle = "#236bb6";
    c.stroke();
    if (building) {
      r(x - 16, y - 13, 33, 27, preview ? "#44d37b99" : "#e3344599");
      c.globalAlpha = 0.7;
      tower(x, y, selected);
      c.globalAlpha = 1;
    }
  } else if (hover >= 0 && !running) {
    let [x, y] = xy(hover);
    r(x - 16, y - 13, 33, 27, "#ffffff77");
  }
  for (let [i, b] of towers) tower(...xy(i), b.k, b.l, time, b.branch);
  for (let i = 1; i < stops.length - 1; i++) waypoint(...xy(stops[i]), i);
  if (power) {
    const [x, y] = xy(stops[power.flag]);
    powerIcon(x - 7, y - 15, power.name);
  }
  for (const m of [...mobs].sort(
    (a, b) => spritePosition(a)[1] - spritePosition(b)[1],
  ))
    monster(m, time);
  for (let s of shots) {
    const f = Math.min(1, (1 - s.life / 0.22) * 1.8);
    c.globalAlpha = Math.min(1, s.life * 11);
    for (
      let j = s.k === 3 ? 0 : Math.max(0, f - 0.28);
      j < (s.k === 3 ? 1 : f);
      j += 0.008
    ) {
      const zig = s.k === 3 ? Math.sin(j * Math.PI * 7) * 2 : 0;
      const x = s.x + (s.u - s.x) * j + zig,
        y = s.y + (s.v - s.y) * j - zig;
      r(x, y, 2, 2, s.k ? colors[s.k] : "#864f26");
      if (s.k === 3) r(x, y, 1, 1, white);
    }
    if ((s.k === 1 || s.k === 2) && s.radius !== 0 && f > 0.6) {
      const radius =
        (s.radius ?? (s.k === 1 ? frostRadius : fireRadius)) *
        (1 - s.life / 0.15);
      const center = s.v + 7;
      glow(s.u, center, 30 * radius, colors[s.k] + "aa");
      c.beginPath();
      c.ellipse(s.u, center, 34 * radius, 28 * radius, 0, 0, Math.PI * 2);
      c.strokeStyle = s.k === 1 ? "#208fdf" : "#ef6120";
      c.stroke();
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7;
        r(
          s.u + Math.cos(a) * 34 * radius,
          center + Math.sin(a) * 28 * radius,
          2,
          2,
          s.k === 1 ? white : gold,
        );
      }
    }
    c.globalAlpha = 1;
  }
  for (let i = 1; i < 200; i++) {
    let x = ((i * 173 + Math.sin(time + i) * 4 + time * 5) % world.width) - ox,
      y = ((i * 79 + time * (7 + (i % 13))) % world.height) - oy;
    r(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, "#ffffffad");
  }
}
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.1, (now - last) / 1000) * speed;
  last = now;
  while (!modal.open && dt > 0) {
    tick(Math.min(dt, 0.033));
    dt -= 0.033;
  }
  draw();
  requestAnimationFrame(frame);
}
const buildHint = $("#buildHint");
function showBuildHintOnce() {
  const key = "frostwacht.buildHintSeen." + profile.id;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // Local files can run without persistent browser storage.
  }
  buildHint.style.display = "flex";
  const dismiss = () => (buildHint.style.display = "none");
  buildHint.onclick = dismiss;
  setTimeout(
    () => document.addEventListener("click", dismiss, { once: true }),
    0,
  );
  setTimeout(dismiss, 10000);
}

window.onresize = resize;
resize();
initializeProfiles().then(() => {
  reset({ backdrop: true });
  openMenu();
  requestAnimationFrame(frame);
});

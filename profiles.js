// Local profiles share the browser's storage, not a login or server.
const profiles = new Map();
let profile, db;
const activeProfileKey = "frostwacht.activeProfile";
const uid = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
function preferences(p) {
  try {
    localStorage.setItem(activeProfileKey, p.id);
    localStorage.setItem(
      "frostwacht.settings." + p.id,
      JSON.stringify(p.settings),
    );
  } catch {
    /* IndexedDB also keeps a copy of these preferences. */
  }
}
function settingsChanged() {
  profile.settings = { on, speed };
  preferences(profile);
  writeProfile(profile);
}
function profileData(p) {
  const { id, name, record, settings } = p;
  return { id, name, record, settings };
}
function writeProfile(p, entries = []) {
  if (!db) return;
  try {
    const tx = db.transaction(["profiles", "games"], "readwrite");
    const finished = new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => {
        warnStorage();
        resolve(false);
      };
    });
    tx.objectStore("profiles").put(profileData(p));
    for (const [key, run] of entries)
      tx.objectStore("games").put({ owner: p.id, key, run });
    tx.commit?.();
    return finished;
  } catch {
    warnStorage();
  }
}
function readDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("frostwacht", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("profiles", { keyPath: "id" });
      req.result.createObjectStore("games", { keyPath: ["owner", "key"] });
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      db = req.result;
      const tx = db.transaction(["profiles", "games"]);
      const people = tx.objectStore("profiles").getAll();
      const games = tx.objectStore("games").getAll();
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        for (const p of people.result)
          profiles.set(p.id, { ...p, runs: new Map() });
        for (const { owner, key, run } of games.result)
          profiles.get(owner)?.runs.set(key, run);
        resolve();
      };
    };
  });
}
async function createProfile(
  name,
  record = 0,
  settings = { on: true, speed: 1 },
  runs = new Map(),
  id = uid(),
) {
  const p = { id, name, record, settings, runs };
  await writeProfile(p, runs);
  profiles.set(id, p);
  return p;
}
function activate(p) {
  profile = p;
  sessions = p.runs;
  best = p.record;
  ({ on, speed } = p.settings);
  $("#speed").textContent = speed + "×";
  speaker();
  preferences(p);
}
async function initializeProfiles() {
  try {
    await readDatabase();
  } catch {
    warnStorage();
  }
  if (!profiles.size) {
    // Leave the previous localStorage keys intact as a rollback copy.
    loadSessions();
    let record = 0;
    try {
      record = Number(localStorage.getItem(recordKey)) || 0;
    } catch {}
    await createProfile("Spieler 1", record, undefined, sessions, "default");
  }
  let p;
  try {
    p = profiles.get(localStorage.getItem(activeProfileKey));
  } catch {}
  activate(p || profiles.values().next().value);
}
function exportProfile() {
  const data = {
    format: "frostwacht-1",
    ...profileData(profile),
    games: [...sessions.values()],
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  link.download =
    "Frostwacht-" + profile.name.replace(/[^\p{L}\d_-]/gu, "_") + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
const integer = (n, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
function validRun(r) {
  if (
    !r ||
    !integer(r.saved, 8640000000000000) ||
    typeof r.mapSeed !== "string" ||
    !/^\d{8}$/.test(r.mapSeed) ||
    !Array.isArray(r.stops) ||
    r.stops.length !== 6 ||
    r.stops[0] !== 60 ||
    r.stops[5] !== 74 ||
    new Set(r.stops).size !== 6 ||
    !r.stops.every((n) => integer(n, 134)) ||
    ![r.wave, r.left, r.money, r.serial, r.spawned, r.triggerStep].every((n) =>
      integer(n),
    ) ||
    !integer(r.life, 20) ||
    !integer(r.startDistance, 670) ||
    !r.startDistance ||
    ![1, 2].includes(r.speed) ||
    ![r.time, r.delay].every(Number.isFinite) ||
    typeof r.running !== "boolean" ||
    typeof r.endless !== "boolean" ||
    !Array.isArray(r.towers) ||
    r.towers.length > 129 ||
    !Array.isArray(r.mobs) ||
    r.mobs.length > 70 ||
    !Array.isArray(r.shots)
  )
    return false;
  const board = new Map();
  for (const [i, b] of r.towers) {
    if (
      !integer(i, 134) ||
      r.stops.includes(i) ||
      board.has(i) ||
      !integer(b.k, 3) ||
      (b.branch !== undefined && (b.l === 1 || !specialization(b))) ||
      ![1, 2, 3].includes(b.l) ||
      !integer(b.spent) ||
      !Number.isFinite(b.cd)
    )
      return false;
    board.set(i, b);
  }
  const track = route(null, r.stops, board);
  return (
    track &&
    r.mobs.every(
      (m) =>
        integer(m.type, 4) &&
        (m.deepFreeze === undefined ||
          (Number.isFinite(m.deepFreeze) &&
            [0, 0.65, 0.75].includes(m.frostStrength))) &&
        (m.bounty === undefined || integer(m.bounty, 7)) &&
        [
          m.id,
          m.x,
          m.y,
          m.hp,
          m.max,
          m.progress,
          m.remaining,
          m.slow,
          m.speed,
        ].every(Number.isFinite) &&
        m.progress >= 0 &&
        m.progress < track.length - 1 &&
        m.max > 0 &&
        m.speed > 0,
    ) &&
    r.shots.every(
      (s) =>
        integer(s.k, 3) &&
        (s.radius === undefined ||
          (Number.isFinite(s.radius) && s.radius >= 0 && s.radius <= 3)) &&
        [s.x, s.y, s.u, s.v, s.life].every(Number.isFinite),
    )
  );
}
function importProfile(text) {
  const data = JSON.parse(text);
  if (
    data?.format !== "frostwacht-1" ||
    typeof data.name !== "string" ||
    !data.name.trim() ||
    data.name.length > 24 ||
    !integer(data.record) ||
    typeof data.settings?.on !== "boolean" ||
    ![1, 2].includes(data.settings.speed) ||
    !Array.isArray(data.games) ||
    !data.games.every(validRun)
  )
    throw Error("Invalid backup");
  const runs = new Map(data.games.map((run) => [uid(), run]));
  let name = data.name,
    i = 2;
  while ([...profiles.values()].some((p) => p.name === name))
    name = data.name.slice(0, 17) + " (" + i++ + ")";
  return createProfile(name, data.record, data.settings, runs);
}
function profileMenu() {
  modal.innerHTML = `<section id="home"><h2>Spielerprofile</h2>
  <div id="players"></div>
  <form class="row" id="create"><input id="playerName" aria-label="Neuer Profilname" placeholder="Neuer Profilname" maxlength="24" required><button class="green">Erstellen</button></form>
  <p>Ein Import erstellt ein eigenes Profil. Bestehende Partien bleiben erhalten.</p>
  <div class="row" id="backups"><button id="backup">Profil exportieren</button><button id="restore">Importieren</button>
  <input hidden type="file" id="backupFile" accept=".json,application/json"><button id="back">Zurück</button></div>
  <div id="profileError" role="alert" class="gold"></div></section>`;
  modal.oncancel = (e) => {
    e.preventDefault();
    openMenu();
  };
  for (const p of profiles.values()) {
    const item = document.createElement("button");
    item.className = "player" + (p === profile ? " sel" : "");
    const games = [...p.runs.values()];
    const wins = games.filter(
      (g) => g.endless || (g.wave === 15 && g.life && !g.running),
    ).length;
    const label = document.createElement("span");
    label.textContent = (p === profile ? "✓ " : "") + p.name;
    const stats = document.createElement("small");
    stats.textContent =
      games.length +
      (games.length === 1 ? " Partie" : " Partien") +
      " · " +
      wins +
      (wins === 1 ? " Sieg" : " Siege") +
      " · Rekord " +
      p.record;
    item.append(label, stats);
    item.onclick = () => {
      activate(p);
      openMenu();
    };
    $("#players").append(item);
  }
  $("#create").onsubmit = async (e) => {
    e.preventDefault();
    const name = $("#playerName").value.trim();
    if (
      !name ||
      [...profiles.values()].some(
        (p) => p.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      $("#profileError").textContent =
        "Bitte wähle einen neuen, eindeutigen Namen.";
      return;
    }
    $("#create button").disabled = true;
    activate(await createProfile(name));
    openMenu();
  };
  $("#backup").onclick = exportProfile;
  $("#back").onclick = openMenu;
  $("#restore").onclick = () => $("#backupFile").click();
  $("#backupFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!e.target.isConnected) return;
      activate(await importProfile(text));
      openMenu();
    } catch {
      $("#profileError").textContent =
        "Ungültiges Frostwacht-Backup. Keine Partie wurde ersetzt.";
      e.target.value = "";
    }
  };
}

// Each run owns one slot, so a replay never overwrites the original.
const slotPrefix = "frostwacht.run.v1.";
let sessions = new Map();
let activeSlot = null,
  storageWarning = false;
function warnStorage() {
  if (!storageWarning) toast("Speichern nur für diese Sitzung möglich");
  storageWarning = true;
  if ($("#saveInfo"))
    $("#saveInfo").textContent =
      "Speichern nur für diese Sitzung möglich. Bitte Profil exportieren.";
}
function loadSessions() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(slotPrefix)) continue;
      try {
        const run = JSON.parse(localStorage.getItem(key));
        if (
          /^\d{8}$/.test(run.mapSeed) &&
          Array.isArray(run.towers) &&
          run.stops?.length === 6
        )
          sessions.set(key, run);
      } catch {
        /* An unreadable slot should not hide the other games. */
      }
    }
  } catch {
    warnStorage();
  }
}
function saveRun() {
  if (!activeSlot) return;
  const data = JSON.stringify({
    saved: Date.now(),
    legacyWave,
    mapSeed,
    stops,
    startDistance,
    towers: [...towers],
    mobs,
    shots,
    life,
    money,
    wave,
    left,
    delay,
    running,
    endless,
    speed,
    time,
    serial,
    triggerStep,
    spawned,
  });
  sessions.set(activeSlot, JSON.parse(data));
  writeProfile(profile, [[activeSlot, sessions.get(activeSlot)]]);
}
function resumeRun(key) {
  const run = structuredClone(sessions.get(key));
  activeSlot = key;
  legacyWave = run.running && (run.legacyWave ?? true);
  ({
    mapSeed,
    stops,
    startDistance,
    mobs,
    shots,
    life,
    money,
    wave,
    left,
    delay,
    running,
    endless,
    speed,
    time,
    serial,
    triggerStep,
    spawned,
  } = run);
  if (wave === 15 && !running) endless = true;
  towers = new Map(run.towers);
  path = route();
  hover = -1;
  $("#mapCode").textContent = mapSeed;
  $("#speed").textContent = speed + "×";
  choose(-1);
  modal.close();
  saveRun();
}
function menuLink() {
  const link = document.createElement("button");
  link.textContent = "Zum Startmenü";
  link.onclick = openMenu;
  modal.append(link);
}
function openMenu() {
  saveRun();
  activeSlot = null;
  if (modal.open) modal.close();
  buildHint.style.display = "none";
  $("#toast").style.display = "none";
  modal.oncancel = (e) => e.preventDefault();
  modal.innerHTML = `<section id="home">
    <div class="row logo"><canvas width="40" height="34"></canvas>FROSTWACHT</div>
    <div class="row" id="account"><button id="manage">Profile & Backups</button><span id="currentPlayer"></span><span id="homeRecord" class="gold"></span></div>
    <div class="row" id="startActions">
      <button class="green" id="newGame">▶ Neues Spiel</button>
      <button id="fromSeed">Seed eingeben</button>
    </div>
    <div class="sectionTitle">Deine Partien</div>
    <div id="runs"></div>
    <div id="saveInfo"></div>
    <div class="row" id="release"></div>
  </section>`;
  c = $("#home canvas").getContext("2d");
  icon("peak");
  c = ctx;
  $("#manage").onclick = profileMenu;
  $("#currentPlayer").textContent = profile.name;
  $("#homeRecord").textContent = recordLabel();
  $("#newGame").onclick = () => {
    modal.close();
    reset();
  };
  $("#fromSeed").onclick = () => {
    modal.close();
    seedDialog(true);
  };
  const list = $("#runs");
  if (!sessions.size)
    list.innerHTML =
      "<p>Hier kannst du später deine Partien fortsetzen oder auf derselben Karte neu beginnen.</p>";
  const date = new Intl.DateTimeFormat("de-DE", {
    dateStyle: "short",
    timeStyle: "short",
  });
  for (const [key, run] of [...sessions].sort(
    (a, b) => b[1].saved - a[1].saved,
  )) {
    const row = document.createElement("div");
    row.className = "saveRow";
    const won = !run.endless && run.wave === 15 && !run.running && run.life > 0;
    const label = !run.life
      ? "Gefallen in Welle " + run.wave
      : won
        ? "Sieg · 15 Wellen"
        : (run.endless ? "Endlos · " : "Welle ") +
          (run.wave + Number(!run.running)) +
          " · " +
          run.life +
          " ♥ · " +
          run.money +
          " Gold";
    row.innerHTML = '<div><div class="status"></div><small></small></div>';
    row.querySelector(".status").textContent = label;
    row.querySelector("small").textContent =
      "Seed " + run.mapSeed + " · " + date.format(run.saved);
    if (run.life) {
      const play = document.createElement("button");
      play.className = "green";
      play.textContent = won ? "Endlos" : "Fortsetzen";
      play.onclick = () => resumeRun(key);
      row.append(play);
    }
    const replay = document.createElement("button");
    replay.textContent = "Neu starten";
    replay.title =
      "Gleiche Karte ab Welle 1 spielen. Die alte Partie bleibt erhalten.";
    replay.onclick = () => {
      modal.close();
      reset({ code: run.mapSeed });
    };
    row.append(replay);
    list.append(row);
  }
  $("#saveInfo").textContent = storageWarning
    ? "Speichern nur für diese Sitzung möglich."
    : "Automatisch in diesem Browser gespeichert.";
  modal.showModal();
  showRelease();
}
function showRelease() {
  const current = document.querySelector(
    'meta[name="frostwacht-version"]',
  )?.content;
  if (!current || location.protocol === "file:") return;
  const panel = $("#release");
  const button = document.createElement("button");
  panel.append("Version " + current, button);
  async function check(manual) {
    button.disabled = true;
    button.textContent = manual ? "Suche …" : "Updates prüfen";
    try {
      const response = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw Error();
      const { version } = await response.json();
      if (version !== current && /^[a-f0-9]{7}$/.test(version)) {
        button.textContent = "Neue Version laden";
        button.className = "green";
        button.onclick = () => location.replace("./spielen.html?v=" + version);
      } else if (manual) button.textContent = "Version aktuell";
    } catch {
      button.textContent = "Offline · erneut prüfen";
    } finally {
      button.disabled = false;
    }
  }
  button.onclick = () => check(true);
  check(false);
}
window.addEventListener("pagehide", saveRun);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveRun();
});
setInterval(() => {
  if (running && !modal.open) saveRun();
}, 1000);

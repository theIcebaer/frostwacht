// Package a self-contained offline copy with the typeface and its license.
import { readFileSync, writeFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const font = "jersey-10-latin-400-normal.woff2";
const data = readFileSync(new URL(font, import.meta.url)).toString("base64");
const html = read("index.html")
  .replace(font, "data:font/woff2;base64," + data)
  .replace(
    /<script src="(art|profiles|saves|game)\.js"><\/script>/g,
    (_, name) => "<script>\n" + read(name + ".js") + "</script>",
  )
  .replace(
    "</html>",
    () => "<!--\n" + read("Jersey-LICENSE.txt") + "\n-->\n</html>",
  );

writeFileSync(new URL("Frostwacht.html", import.meta.url), html);

import { mkdirSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
const dist = new URL("./dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
const app = html
  .replace(
    "<title>",
    `<meta name="frostwacht-version" content="BUILD_ID">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./icon-192.png">
<meta name="theme-color" content="#101b36">
<title>`,
  )
  .replace(
    "</html>",
    `<script>
if("serviceWorker" in navigator && location.protocol!=="file:"){
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>console.warn("Offline-Cache nicht verfügbar"));
}
</script></html>`,
  );

const digest = createHash("sha256").update(app).update(read("sw.js"));
for (const name of ["manifest.webmanifest", "icon-192.png", "icon-512.png"]) {
  const source = new URL(name, import.meta.url);
  digest.update(readFileSync(source));
  copyFileSync(source, new URL(name, dist));
}
const version =
  process.env.GITHUB_SHA?.slice(0, 7) || digest.digest("hex").slice(0, 7);
for (const name of ["index.html", "spielen.html"]) {
  writeFileSync(new URL(name, dist), app.replace("BUILD_ID", version));
}
writeFileSync(new URL("version.json", dist), JSON.stringify({ version }));
writeFileSync(
  new URL("sw.js", dist),
  read("sw.js").replace("BUILD_ID", version),
);

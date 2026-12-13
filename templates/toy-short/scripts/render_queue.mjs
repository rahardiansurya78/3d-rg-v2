// Night render queue (toy-3d-story-short, "Cara 2"): runs unattended from Windows Task Scheduler at 23:00.
// Reads queue/<YYYY-MM-DD>.json (the date the night starts; or a path given as argv[2]) written during the day:
//   { "jobs": [
//       { "kind": "render", "comp": "WK-V01-E02-P1", "out": "out/V01/WK-V01-E02-P1.mp4",
//         "audio": "audio/V01/E02-P1-mix.wav", "qa": true },          // audio optional: muxed over Remotion's silent track
//       { "kind": "render", "comp": "WK-V01-E02-W", "out": "out/V01/WK-V01-E02-W.mp4", "audio": "...", "qa": false },
//       { "kind": "episode", "spec": "out/V01/WK-V01-E02.episode.json", "out": "out/V01/WK-V01-E02.mp4" },  // scripts/merge_episode.py
//       { "kind": "concat", "inputs": ["out/V01/WK-V01-E01-W.mp4", "..."], "out": "out/V01/WK-V01.mp4" },
//       { "kind": "volume", "spec": "out/V01/WK-V01.volume.json", "out": "out/V01/WK-V01.mp4" } ] }  // merge_volume.py:
//       the volume with TAMAT cards, bumpers, chapters and description (use this instead of a plain concat)
// Each job runs in order; a failed job is logged and the queue moves on. A job whose output already exists and is
// marked done in the status file is skipped, so re-running the same queue in the morning only redoes failures.
// Writes out/queue/<name>.log and out/queue/<name>.status.json. Keeps Windows awake while it runs.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TMP = process.env.REMOTION_TMP || "D:/remotion-tmp";
const QA = process.env.QA_SCRIPT || "scripts/short_qa.py";
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const qfile = process.argv[2] || `queue/${today()}.json`;
const name = path.basename(qfile, ".json");
fs.mkdirSync("out/queue", { recursive: true });
fs.mkdirSync(TMP, { recursive: true });
const logPath = `out/queue/${name}.log`, statPath = `out/queue/${name}.status.json`;
const log = (m) => { const l = `[${new Date().toLocaleString("id-ID")}] ${m}`; console.log(l); fs.appendFileSync(logPath, l + "\n"); };

if (!fs.existsSync(qfile)) { log(`tidak ada antrean: ${qfile} — selesai tanpa render`); process.exit(0); }
const { jobs } = JSON.parse(fs.readFileSync(qfile, "utf8"));
const status = fs.existsSync(statPath) ? JSON.parse(fs.readFileSync(statPath, "utf8")) : {};
const save = () => fs.writeFileSync(statPath, JSON.stringify(status, null, 1));

// keep the PC awake (ES_CONTINUOUS | ES_SYSTEM_REQUIRED) for as long as this child lives
const awake = spawn("powershell", ["-NoProfile", "-Command",
  "$s=Add-Type -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);' -Name P -PassThru; $s::SetThreadExecutionState(0x80000001) | Out-Null; while($true){Start-Sleep 60}"],
  { stdio: "ignore", windowsHide: true });

const run = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: false, env: { ...process.env, TEMP: TMP, TMP, ...env }, maxBuffer: 64 << 20, windowsHide: true });
  const tail = ((r.stdout || "") + (r.stderr || "")).trim().split("\n").slice(-4).join(" | ").replace(/\[[0-9;]*m/g, "");
  return { ok: r.status === 0, tail };
};
// call the Remotion CLI through node directly: Windows refuses to spawn npx.cmd without a shell
const REMOTION = ["node_modules/@remotion/cli/remotion-cli.js"];

const t0 = Date.now();
log(`mulai antrean ${qfile}: ${jobs.length} job`);
for (const [i, j] of jobs.entries()) {
  const key = j.out;
  if (status[key]?.ok && fs.existsSync(j.out)) { log(`(${i + 1}) lewati, sudah jadi: ${j.out}`); continue; }
  fs.mkdirSync(path.dirname(j.out), { recursive: true });
  const s = Date.now();
  let res;
  if (j.kind === "render") {
    const silent = j.audio ? j.out.replace(/\.mp4$/, ".silent.mp4") : j.out;
    res = run(process.execPath, [...REMOTION, "render", "src/index.ts", j.comp, silent, "--codec", "h264", "--crf", "18",
      "--browser-executable", CHROME, "--gl", "angle", "--timeout", "180000", "--concurrency", "2"], { REMOTION_TMP: TMP });
    if (res.ok && j.audio) {
      res = run("ffmpeg", ["-v", "error", "-y", "-i", silent, "-i", j.audio, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", j.out]);
      if (res.ok) fs.rmSync(silent);
    }
    if (res.ok && j.qa) {
      const q = run("python", [QA, j.out, j.out.replace(/\.mp4$/, "_qa")]);
      log(`(${i + 1}) QA ${q.ok ? "jalan" : "GAGAL"}: ${q.tail}`);
    }
  } else if (j.kind === "episode") { // { "kind": "episode", "spec": "out/V01/KK-V01-E02.episode.json", "out": "out/V01/KK-V01-E02.mp4" }
    res = run("python", ["scripts/merge_episode.py", j.spec]);
  } else if (j.kind === "volume") {
    res = run("python", ["scripts/merge_volume.py", j.spec]);
  } else if (j.kind === "concat") {
    const list = j.out.replace(/\.mp4$/, ".concat.txt");
    fs.writeFileSync(list, j.inputs.map((p) => `file '${path.resolve(p).replace(/\\/g, "/")}'`).join("\n"));
    res = run("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", j.out]);
  } else res = { ok: false, tail: `kind tidak dikenal: ${j.kind}` };
  const min = ((Date.now() - s) / 60000).toFixed(1);
  status[key] = { ok: res.ok, min: Number(min), at: new Date().toISOString(), tail: res.ok ? "" : res.tail };
  save();
  log(`(${i + 1}) ${res.ok ? "OK" : "GAGAL"} ${j.kind} ${j.comp ?? ""} -> ${j.out} (${min} menit)${res.ok ? "" : " :: " + res.tail}`);
}
const failed = Object.entries(status).filter(([, v]) => !v.ok).map(([k]) => k);
log(`selesai dalam ${((Date.now() - t0) / 3600000).toFixed(2)} jam; gagal: ${failed.length ? failed.join(", ") : "tidak ada"}`);
awake.kill();
process.exit(failed.length ? 1 : 0);

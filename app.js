import { FilesetResolver, FaceLandmarker, PoseLandmarker, ObjectDetector } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/vision_bundle.mjs";

// To enable Google sign-in, paste your OAuth client ID here (see README)
const GOOGLE_CLIENT_ID = "";
const CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const MODELS = "https://storage.googleapis.com/mediapipe-models/";
const AVATARS = ["🦊", "🐼", "🦁", "🐧", "🐙", "🦉", "🚀", "⚽"];
const $ = (id) => document.getElementById(id);
const users = JSON.parse(localStorage.getItem("ff-users") || "{}");
const store = () => localStorage.setItem("ff-users", JSON.stringify(users));
let me = null;

["📚", "✏️", "🧠", "⚛️", "📐", "💡", "🏋️", "☕", "🎓", "🔬", "💻", "🌍"].forEach((icon, i) => {
  const s = document.createElement("span");
  s.textContent = icon;
  s.style.cssText = `left:${i * 8.5}%;font-size:${24 + (i % 4) * 10}px;animation-duration:${18 + (i % 5) * 6}s;animation-delay:-${i * 3}s`;
  $("bg").append(s);
});

// ---------- accounts ----------
async function hash(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function enter(email) {
  me = email;
  localStorage.setItem("ff-me", email);
  $("auth").hidden = true; $("app").hidden = false;
  paint();
}
const create = (email, name, extra) => { users[email] = { name, avatar: AVATARS[0], color: "#7c5cff", goal: "", sessions: [], ...extra }; store(); };
async function account(isNew) {
  const email = $("email").value.trim().toLowerCase(), pass = $("pass").value;
  if (!email.includes("@") || pass.length < 6) return ($("msg").textContent = "Enter an email and a 6+ character password.");
  const u = users[email];
  if (isNew) {
    if (u) return ($("msg").textContent = "That account already exists.");
    const salt = crypto.randomUUID();
    create(email, $("name").value.trim() || email.split("@")[0], { salt, pass: await hash(salt + pass) });
  } else if (!u || u.pass !== await hash(u.salt + pass)) return ($("msg").textContent = "Wrong email or password.");
  $("pass").value = "";
  enter(email);
}
$("login").onclick = () => account(false);
$("signup").onclick = () => account(true);
$("logout").onclick = () => { stop(); localStorage.removeItem("ff-me"); location.reload(); };
window.addEventListener("load", () => {
  if (!GOOGLE_CLIENT_ID || !window.google) return;
  google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: ({ credential }) => {
    const part = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), (c) => c.charCodeAt(0))));
    const key = "google:" + p.email;
    if (!users[key]) create(key, p.name, {});
    enter(key);
  } });
  google.accounts.id.renderButton($("google"), { theme: "filled_blue", width: 320 });
});

// ---------- profile and history ----------
function paint() {
  const u = users[me];
  document.documentElement.style.setProperty("--a", u.color);
  $("hello").textContent = `${u.avatar} ${u.name}${u.goal ? " · " + u.goal : ""}`;
  $("history").replaceChildren(...u.sessions.slice(0, 6).map((s) => {
    const p = document.createElement("p"); p.textContent = s; return p;
  }));
  if (!u.sessions.length) $("history").textContent = "No sessions yet.";
  progress();
}
let picked;
$("profileBtn").onclick = () => {
  const u = users[me];
  $("pname").value = u.name; $("goal").value = u.goal; $("color").value = u.color; picked = u.avatar;
  $("avatars").replaceChildren(...AVATARS.map((a) => {
    const b = document.createElement("button");
    b.textContent = a; b.className = a === picked ? "on" : "";
    b.onclick = () => { picked = a; [...$("avatars").children].forEach((x) => x.classList.toggle("on", x === b)); };
    return b;
  }));
  $("profile").showModal();
};
$("save").onclick = () => { Object.assign(users[me], { name: $("pname").value || users[me].name, goal: $("goal").value, color: $("color").value, avatar: picked }); store(); paint(); $("profile").close(); };
$("remove").onclick = () => {
  if ($("remove").textContent !== "Click again to delete") return ($("remove").textContent = "Click again to delete");
  stop(); delete users[me]; store(); $("logout").onclick();
};

// ---------- progress, badges, sharing ----------
const totals = (u) => (u.totals ??= { mins: 0, breaks: 0, squats: 0, pushups: 0, sessions: 0, days: [] });
function streak(days) {
  let n = 0; const d = new Date();
  if (!days.includes(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.includes(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const BADGES = [["🌱", "First session", (t) => t.sessions >= 1], ["🔥", "3-day streak", (t) => streak(t.days) >= 3], ["👀", "10 eye breaks", (t) => t.breaks >= 10], ["⏱️", "5 hours studied", (t) => t.mins >= 300], ["🏋️", "100 squats", (t) => t.squats >= 100], ["💪", "50 push-ups", (t) => t.pushups >= 50]];
const summary = () => { const t = totals(users[me]); return `${streak(t.days)}-day streak · ${t.mins} min studied · ${t.breaks} breaks · ${t.squats} squats · ${t.pushups} push-ups`; };
function progress() {
  const t = totals(users[me]);
  $("summary").textContent = summary() + (t.best ? ` · best focus ${t.best}%` : "");
  $("badges").replaceChildren(...BADGES.map(([icon, label, earned]) => {
    const s = document.createElement("span"); s.textContent = `${icon} ${label}`; s.className = earned(t) ? "badge on" : "badge"; return s;
  }));
}
async function card() {
  const c = document.createElement("canvas"), x = c.getContext("2d"), u = users[me], t = totals(u);
  c.width = c.height = 1080;
  const g = x.createLinearGradient(0, 0, 1080, 1080);
  g.addColorStop(0, u.color); g.addColorStop(1, "#ff5fa2"); x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = "#fff"; x.textAlign = "center";
  const line = (text, size, y) => { x.font = `bold ${size}px sans-serif`; x.fillText(text, 540, y, 1000); };
  line(u.avatar, 180, 240); line(u.name, 70, 350); line(`🔥 ${streak(t.days)}-day streak`, 90, 490);
  [`${t.mins} minutes studied`, `${t.breaks} eye breaks`, `${t.squats} squats · ${t.pushups} push-ups`].forEach((s, i) => line(s, 52, 600 + i * 80));
  line(BADGES.filter((b) => b[2](t)).map((b) => b[0]).join(" "), 80, 900); line("FocusFit", 48, 1020);
  return new File([await new Promise((done) => c.toBlob(done))], "focusfit-progress.png", { type: "image/png" });
}
function download(file) { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); }
$("share").onclick = async () => {
  const file = await card();
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: "My FocusFit progress" }).catch(() => {});
  else download(file);
};
$("download").onclick = async () => download(await card());
$("whatsapp").onclick = () => open("https://wa.me/?text=" + encodeURIComponent("My FocusFit progress: " + summary()), "_blank");
window.addEventListener("pagehide", () => stop());

// ---------- camera and detection ----------
const video = $("video"), canvas = $("dots"), ctx = canvas.getContext("2d");
let mode = "study", running = false, loading = false, face, pose, stream, started, S, finder;
const fresh = (breakAfter = 1200) => ({ off: null, offFrom: null, shutFrom: null, phoneAt: -9, phoneFrom: null, frown: null, gone: null, bad: false, badEnd: -9, distractions: 0, time: 0, lost: 0, tick: null, looked: 0, open: null, eyes: 0, breaks: 0, blinks: [], total: 0, closedAt: null, yawnAt: null, yawned: false, yawns: [], sleepyUntil: 0, work: 0, breakAfter, breakAt: null, last: null, seen: null, away: null, slouch: null, base: null, now: null,
  reps: { squat: { good: 0, bad: 0, low: null }, push: { good: 0, bad: 0, low: null, sag: false } }, tip: "", alert: "" });
S = fresh();

function beep() {
  const a = new AudioContext(), o = a.createOscillator();
  o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.25); o.onended = () => a.close();
}
const since = (key, on, now) => { S[key] = on ? S[key] ?? now : null; return on ? now - S[key] : 0; };

function study(result, now) {
  const points = result.faceLandmarks[0];
  if (!points) { S.closedAt = S.seen = null; S.blinks = []; S.off = "No face"; return since("gone", true, now) > 5 ? "You left your desk" : "No face found"; }
  S.gone = null;
  const b = Object.fromEntries(result.faceBlendshapes[0].categories.map((c) => [c.categoryName, c.score]));
  const shut = (b.eyeBlinkLeft + b.eyeBlinkRight) / 2;
  S.eyes = shut; S.open ??= Math.min(shut, 0.4);
  S.seen ??= now;
  if (S.last) { const gap = now - S.last; if (gap >= 20) { if (S.work > 60) S.breaks++; S.work = 0; } else if (gap < 1) S.work += gap; }
  S.last = now;
  // a blink is a quick rise above the usual open level; looking down stays up longer, so it is ignored
  if (S.closedAt === null) { if (shut > S.open + 0.18) S.closedAt = now; else S.open += (shut - S.open) * 0.05; }
  else if (shut < S.open + 0.1) { if (now - S.closedAt <= 0.5) { S.total++; S.blinks.push(now); } S.closedAt = null; }
  else if (now - S.closedAt >= 1.5) { if (shut > 0.65) S.sleepyUntil = now + 30; else { S.open = shut; S.closedAt = null; } }
  if (since("yawnAt", b.jawOpen > 0.6, now) >= 2) { if (!S.yawned) S.yawns.push(now); S.yawned = true; } else if (b.jawOpen <= 0.6) S.yawned = false;
  S.yawns = S.yawns.filter((t) => now - t < 300);
  if (S.yawns.length >= 2) { S.sleepyUntil = now + 30; S.yawns = []; }
  S.blinks = S.blinks.filter((t) => now - t < 60);
  const left = points[234], right = points[454], nose = points[1];
  S.now = { y: nose.y, w: Math.abs(right.x - left.x), tilt: (nose.y - points[10].y) / (points[152].y - points[10].y) };
  const turn = (nose.x - left.x) / (right.x - left.x);
  // what is wrong right now (used by the focus score straight away)
  const turned = turn < 0.35 || turn > 0.65;
  const tilted = !!S.base && Math.abs(S.now.tilt - S.base.tilt) > 0.1;
  const gaze = Math.max(b.eyeLookOutLeft, b.eyeLookInLeft, b.eyeLookUpLeft) > 0.65;
  const eyesShut = since("shutFrom", shut > 0.65, now) > 1;
  S.off = now - S.phoneAt < 1.5 ? "Phone" : eyesShut ? "Eyes closed" : turned ? "Head turned" : tilted ? "Head up or down" : gaze ? "Looking away" : null;
  const away = since("away", turned || tilted || gaze, now) > 3;
  const slouch = since("slouch", !!S.base && (S.now.y - S.base.y > 0.08 || S.now.w > S.base.w * 1.2), now) > 10;
  if (S.work >= S.breakAfter && S.breakAt === null) S.breakAt = now;
  if (S.breakAt !== null) {
    const rest = 20 - (now - S.breakAt);
    if (rest > 0) return `Eye break: look far away (${Math.ceil(rest)}s)`;
    S.breakAt = null; S.work = 0; S.breaks++;
  }
  if (since("phoneFrom", now - S.phoneAt < 1.5, now) > 1) return "Put your phone away";
  const frown = since("frown", (b.browDownLeft + b.browDownRight) / 2 > 0.45, now) > 5;
  if (now < S.sleepyUntil) return "You seem sleepy. Stand up and try 10 squats";
  if (frown) return "You look tense. Calm down and take a slow breath";
  if (slouch) return "Sit up straight";
  if (away) return "Eyes back on your work";
  if (now - S.seen > 60 && S.blinks.length < 8) return "Blink slowly a few times";
  return "Looking good";
}

function angle(a, b, c) {
  const d = Math.abs(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)) * 180 / Math.PI;
  return d > 180 ? 360 - d : d;
}
function rep(r, joint, startAt, deep, done, sag) {
  if (r.low === null) { if (joint < startAt) { r.low = joint; r.sag = sag; } return; }
  r.low = Math.min(r.low, joint); r.sag ||= sag;
  if (joint > done) {
    const ok = r.low <= deep && !r.sag;
    ok ? r.good++ : r.bad++;
    S.tip = ok ? "Good rep" : r.sag ? "Keep your back straight" : "Go lower";
    r.low = null;
  }
}
function exercise(result) {
  const raw = result.landmarks[0];
  if (!raw) return "Step into view";
  const p = raw.map((q) => ({ x: q.x * video.videoWidth, y: q.y * video.videoHeight, v: q.visibility }));
  const side = [0, 1].sort((i, j) => p[23 + j].v - p[23 + i].v)[0];
  const [sh, el, wr, hip, knee, ankle] = [11, 13, 15, 23, 25, 27].map((i) => p[i + side]);
  const seen = (...list) => list.every((q) => q.v > 0.6);
  if (!seen(sh, hip, ankle)) return "Show your whole body, side-on";
  const flat = Math.abs(sh.y - ankle.y) < Math.abs(sh.x - ankle.x);
  if (flat && seen(el, wr)) rep(S.reps.push, angle(sh, el, wr), 140, 100, 155, angle(sh, hip, ankle) < 160);
  else if (!flat && seen(knee)) rep(S.reps.squat, angle(hip, knee, ankle), 140, 100, 160, false);
  return S.tip || "Ready for squats or push-ups";
}

const focus = () => (S.time ? Math.round(100 * (1 - S.lost / S.time)) : 100);

function frame() {
  if (!running) return;
  const ms = performance.now(), now = ms / 1000;
  const result = (mode === "study" ? face : pose).detectForVideo(video, ms);
  if (mode === "study" && now - S.looked > 0.5) {   // phone check twice a second
    S.looked = now;
    if (finder.detectForVideo(video, ms).detections.length) S.phoneAt = now;
  }
  const text = mode === "study" ? study(result, now) : exercise(result);
  if (mode === "study" && S.breakAt !== null) S.off = null;   // a break is not a distraction
  const off = mode === "study" && since("offFrom", !!S.off, now) > 0.7;
  const bad = mode === "study" && since("offFrom", !!S.off, now) > 3;
  if (mode === "study" && S.tick && now - S.tick < 1) { S.time += now - S.tick; if (off) S.lost += now - S.tick; }
  S.tick = now;
  if (bad && !S.bad) { if (now - S.badEnd > 3) S.distractions++; }
  if (!bad && S.bad) S.badEnd = now;
  S.bad = bad;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (mode === "exercise") { ctx.fillStyle = "#7ef0c4"; for (const q of result.landmarks[0] || []) if (q.visibility > 0.6) ctx.fillRect(q.x * canvas.width - 3, q.y * canvas.height - 3, 6, 6); }
  const alert = /sleepy|break|Sit up|phone|tense|left your/.test(text) ? text.slice(0, 8) : "";
  if (alert && alert !== S.alert) beep();
  S.alert = alert;
  $("banner").textContent = text;
  const r = S.reps;
  const rows = mode === "study"
    ? { "Blinks": S.total, "Eyes closed now": Math.round(S.eyes * 100) + "%", "Breaks taken": S.breaks, "Distractions": S.distractions, "Right now": S.off ? "Not focused: " + S.off : "Focused", "Session focus": focus() + "%", "Blinks, last minute": S.blinks.length, "Break in": Math.max(0, Math.ceil((S.breakAfter - S.work) / 60)) + " min", "Posture": S.base ? "Calibrated" : "Not calibrated" }
    : { "Good squats": r.squat.good, "Squats to fix": r.squat.bad, "Good push-ups": r.push.good, "Push-ups to fix": r.push.bad };
  $("stats").innerHTML = Object.entries(rows).map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join("");
  requestAnimationFrame(frame);
}

async function start() {
  if (loading) return;
  loading = true; $("banner").textContent = "Loading camera and models...";
  try {
    const files = await FilesetResolver.forVisionTasks(CDN);
    face ??= await FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODELS + "face_landmarker/face_landmarker/float16/latest/face_landmarker.task" }, runningMode: "VIDEO", outputFaceBlendshapes: true });
    pose ??= await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODELS + "pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task" }, runningMode: "VIDEO" });
    finder ??= await ObjectDetector.createFromOptions(files, { baseOptions: { modelAssetPath: MODELS + "object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite" }, runningMode: "VIDEO", scoreThreshold: 0.4, categoryAllowlist: ["cell phone"] });
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    video.srcObject = stream; await video.play();
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    S = fresh($("test").textContent === "Normal breaks" ? 20 : 1200); running = true; started = Date.now(); $("start").textContent = "Stop and save";
    frame();
  } catch (e) { $("banner").textContent = "Could not start: " + e.message; }
  loading = false;
}
function stop() {
  if (!running) return;
  running = false; stream.getTracks().forEach((t) => t.stop());
  const r = S.reps, mins = Math.round((Date.now() - started) / 60000);
  users[me].sessions.unshift(`${new Date().toLocaleDateString()} · ${$("subject").value || "Session"}${$("topic").value ? " – " + $("topic").value : ""} · ${mins} min · ${S.total} blinks · ${S.breaks} breaks · ${S.distractions} distractions · ${focus()}% focus · ${r.squat.good} squats · ${r.push.good} push-ups`);
  const t = totals(users[me]);
  if (S.time >= 60) t.best = Math.max(t.best || 0, focus());
  t.mins += mins; t.breaks += S.breaks; t.squats += r.squat.good; t.pushups += r.push.good; t.sessions++;
  const day = new Date().toDateString(); if (!t.days.includes(day)) t.days.push(day);
  store(); paint();
  $("start").textContent = "Start"; $("banner").textContent = "Saved. Press Start for a new session";
}
$("start").onclick = () => (running ? stop() : start());
$("calib").onclick = () => { if (!running || !S.now) return ($("banner").textContent = "Start study mode first"); S.base = { ...S.now }; };
$("test").onclick = () => { S.work = 0; S.breakAfter = S.breakAfter === 20 ? 1200 : 20; $("test").textContent = S.breakAfter === 20 ? "Normal breaks" : "Test break (20s)"; };
document.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => {
  mode = b.dataset.mode; S.tip = "";
  document.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("main", x === b));
}));

$("notice").showModal();
$("notice").oncancel = (e) => e.preventDefault();

if (users[localStorage.getItem("ff-me")]) enter(localStorage.getItem("ff-me"));

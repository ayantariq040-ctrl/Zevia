// ZEVIA backend — Vercel Edge Function (catch-all: handles every /api/* route)
// Env vars needed (Vercel → Project → Settings → Environment Variables):
//   OPENROUTER_API_KEY (required), CLIENT_TOKEN (optional auth), GITHUB_TOKEN + GITHUB_REPO (+GITHUB_BRANCH)
//   for the Code Agent, GROQ_API_KEY / CEREBRAS_API_KEY (optional direct fallback), UPSTREAM_BASE_URL/UPSTREAM_TOKEN (optional)
// Routes: /api/health /api/self-audit /api/skills /api/chat /api/image /api/video(/:id)
//         /api/research /api/sandbox /api/fetch /api/memory /api/code /api/code/info /api/code/rewind
// NOTE: no KV on Vercel Edge — cooldown + checkpoints are in-memory (per instance) and memory notes are disabled (501).

export const config = { runtime: "edge" };

const OR_BASE = "https://openrouter.ai/api/v1";
const GH_BASE = "https://api.github.com";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Zevia-Client, Authorization, X-Zevia-Web",
  "Access-Control-Max-Age": "86400",
};

const CHAT_FALLBACKS = [
  "qwen/qwen3.6-plus:free",
  "minimax/minimax-m2.5:free",
  "google/gemma-4-31b-it:free",
  "openrouter/free",
];
const IMAGE_MODELS = [
  "recraft/recraft-v4.1-flash-v2:free",
  "google/gemini-2.5-flash-image-preview",
];
const VIDEO_MODEL_DEFAULT = "google/veo-3.1";
const COOLDOWN_SECONDS = 300;
const memCooldown = new Map();
const memCkpt = new Map();
const SENSITIVE = new Set(["write_file", "delete_file", "run_workflow"]);

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS, ...extra },
  });
}

function checkAuth(req, env) {
  if (!env.CLIENT_TOKEN) return true;
  const x = (req.headers.get("X-Zevia-Client") || "").trim();
  const a = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  return x === env.CLIENT_TOKEN || a === env.CLIENT_TOKEN;
}

function orHeaders(env) {
  return {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + (env.OPENROUTER_API_KEY || ""),
    "HTTP-Referer": "https://zevia.local",
    "X-Title": "ZEVIA",
  };
}

async function isCooling(env, m) {
  const k = "cd:" + m;
  return Date.now() < (memCooldown.get(k) || 0);
}

async function setCool(env, m) {
  const k = "cd:" + m;
  memCooldown.set(k, Date.now() + COOLDOWN_SECONDS * 1000);
}

function buildChain(req) {
  const c = [];
  const r = (req || "").trim();
  if (r && r !== "auto") c.push(r);
  for (const m of CHAT_FALLBACKS) if (!c.includes(m)) c.push(m);
  return c;
}

async function orFetch(env, path, method, body) {
  if (!env.OPENROUTER_API_KEY) {
    return { ok: false, status: 500, data: { error: "OPENROUTER_API_KEY missing" } };
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const res = await fetch(OR_BASE + path, {
      method,
      headers: orHeaders(env),
      body: method === "GET" ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
    const txt = await res.text();
    let data;
    try { data = JSON.parse(txt); } catch { data = { raw: txt }; }
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 504, data: { error: String(e) } };
  } finally {
    clearTimeout(t);
  }
}

async function directGroq(env, p) {
  if (!env.GROQ_API_KEY) return null;
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + env.GROQ_API_KEY },
      body: JSON.stringify({ model: "llama-3.3-70b-versatile", ...p }),
    });
    return r.ok ? { ok: true, data: await r.json() } : null;
  } catch { return null; }
}

async function directCerebras(env, p) {
  if (!env.CEREBRAS_API_KEY) return null;
  try {
    const r = await fetch("https://api.cerebras.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + env.CEREBRAS_API_KEY },
      body: JSON.stringify({ model: "llama3.3-70b", ...p }),
    });
    return r.ok ? { ok: true, data: await r.json() } : null;
  } catch { return null; }
}

async function upstreamCall(env, path, p) {
  if (!env.UPSTREAM_BASE_URL) return null;
  try {
    const r = await fetch(env.UPSTREAM_BASE_URL.replace(/\/$/, "") + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + (env.UPSTREAM_TOKEN || "") },
      body: JSON.stringify(p),
    });
    return r.ok ? { ok: true, data: await r.json() } : null;
  } catch { return null; }
}

/* ---------- CHAT ---------- */
async function handleChat(req, env, body) {
  const msgs = Array.isArray(body.messages) ? [...body.messages] : [];
  const web = Boolean(body.web || body.search || (body.plugins && body.plugins.some(p => p.id === "web")));

  if (env.UPSTREAM_BASE_URL) {
    const up = await upstreamCall(env, "/v1/chat/completions", {
      model: body.model || "auto",
      messages: msgs,
      temperature: body.temperature || 0.65,
      stream: false,
    });
    if (up && up.ok) return json(up.data, 200, { "X-Zevia-Model": "upstream" });
  }

  const chain = buildChain(body.model);
  let last = null;
  for (const model of chain) {
    if (await isCooling(env, model)) continue;
    const p = {
      model,
      messages: msgs,
      temperature: typeof body.temperature === "number" ? body.temperature : 0.65,
      max_tokens: body.max_tokens || 2048,
      stream: false,
    };
    if (web) p.plugins = [{ id: "web" }];

    const r = await orFetch(env, "/chat/completions", "POST", p);
    if (r.ok) {
      r.data._zevia_model = model;
      return json(r.data, 200, { "X-Zevia-Model": model });
    }
    last = { status: r.status, data: r.data, model };
    if ([429, 402, 500, 503].includes(r.status)) await setCool(env, model);
    if (r.status === 401 || r.status === 403) break;
  }

  for (const fn of [directGroq, directCerebras]) {
    const d = await fn(env, {
      messages: msgs,
      temperature: body.temperature || 0.65,
      max_tokens: body.max_tokens || 2048,
    });
    if (d && d.ok) {
      d.data._zevia_model = "direct";
      return json(d.data, 200, { "X-Zevia-Model": "direct" });
    }
  }

  return json({ error: "All models failed", last }, last && last.status >= 400 ? last.status : 502);
}

/* ---------- IMAGE / VIDEO ---------- */
async function handleImage(req, env, body) {
  const prompt = body.prompt || body.input || "";
  const chain = body.model ? [body.model, ...IMAGE_MODELS] : IMAGE_MODELS;
  let last = null;
  for (const model of chain) {
    if (await isCooling(env, model)) continue;
    const r = await orFetch(env, "/chat/completions", "POST", {
      model,
      messages: [{ role: "user", content: prompt }],
      modalities: ["image", "text"],
    });
    if (r.ok) {
      const m = r.data?.choices?.[0]?.message || {};
      const imgs = (m.images || []).map(i => i.image_url?.url || i.url).filter(Boolean);
      return json({ model, text: m.content || "Image ready.", images: imgs });
    }
    last = { status: r.status, data: r.data, model };
    if ([429, 402, 500, 503].includes(r.status)) await setCool(env, model);
  }
  return json({ error: "Image failed", last }, last?.status || 502);
}

async function handleVideo(req, env, body, id) {
  if (id) {
    const r = await orFetch(env, "/videos/" + id, "GET", null);
    return json(r.data, r.status);
  }
  const model = body.model || VIDEO_MODEL_DEFAULT;
  const r = await orFetch(env, "/videos", "POST", {
    model,
    prompt: body.prompt || "",
    duration: body.duration || 6,
    resolution: body.resolution || "720p",
    aspect_ratio: body.aspect_ratio || "16:9",
  });
  return json(r.data, r.status);
}

async function handleHealth(env) {
  const cooled = [];
  for (const m of CHAT_FALLBACKS) if (await isCooling(env, m)) cooled.push(m);
  return json({
    ok: true,
    service: "zevia-vercel-edge",
    version: 8,
    models: CHAT_FALLBACKS,
    imageModels: IMAGE_MODELS,
    videoModels: [VIDEO_MODEL_DEFAULT],
    hasOpenRouterKey: !!env.OPENROUTER_API_KEY,
    hasClientToken: !!env.CLIENT_TOKEN,
    hasGithubToken: !!env.GITHUB_TOKEN,
    githubRepo: env.GITHUB_REPO || "",
    githubBranch: env.GITHUB_BRANCH || "main",
    upstreamConfigured: !!env.UPSTREAM_BASE_URL,
    directProviders: { groq: !!env.GROQ_API_KEY, cerebras: !!env.CEREBRAS_API_KEY },
    kvBound: false,
    coolingDownModels: cooled,
  });
}

async function handleSelfAudit(env) {
  const checks = [
    { name: "OPENROUTER_API_KEY", pass: !!env.OPENROUTER_API_KEY, detail: env.OPENROUTER_API_KEY ? "present" : "missing" },
    { name: "CLIENT_TOKEN", pass: !!env.CLIENT_TOKEN, detail: env.CLIENT_TOKEN ? "set" : "open" },
    { name: "GITHUB_TOKEN", pass: !!env.GITHUB_TOKEN, detail: env.GITHUB_TOKEN ? "present" : "missing" },
    { name: "GITHUB_REPO", pass: !!env.GITHUB_REPO, detail: env.GITHUB_REPO || "missing" },
    { name: "CORS", pass: true, detail: "Allow-Origin *" },
  ];
  return json({ ok: checks.every(c => c.pass), checks, timestamp: Date.now() });
}

function handleSkillsList() {
  return json({
    version: 8,
    skills: [
      { id: "research", name: "Deep Research", endpoint: "/api/research" },
      { id: "sandbox", name: "Code Sandbox", endpoint: "/api/sandbox" },
      { id: "fetch", name: "Web Fetch", endpoint: "/api/fetch" },
      { id: "memory", name: "Memory", endpoint: "/api/memory" },
      { id: "code", name: "GitHub Code Agent", endpoint: "/api/code" },
      { id: "chat", name: "Chat", endpoint: "/api/chat" },
      { id: "image", name: "Image Gen", endpoint: "/api/image" },
      { id: "video", name: "Video Gen", endpoint: "/api/video" },
    ],
  });
}

/* ---------- RESEARCH ---------- */
async function handleResearch(env, body) {
  const q = String(body.query || "").trim();
  if (!q) return json({ error: "query required" }, 400);
  const depth = Math.max(1, Math.min(2, Number(body.depth) || 1));
  const lang = String(body.lang || "").trim();
  const sys = "You are ZEVIA Research. Do web research and answer in user's language (Roman Urdu/Hindi/English). Format: 1) Short answer 2) Bullets 3) Sources (real URLs). Never fabricate URLs.";
  let queries = [q];

  if (depth >= 2) {
    const gq = await orFetch(env, "/chat/completions", "POST", {
      model: "openrouter/free",
      messages: [
        { role: "system", content: "Return ONLY JSON array of 3 short English search queries." },
        { role: "user", content: q },
      ],
      temperature: 0.3,
      max_tokens: 200,
    });
    try {
      const t = gq.data?.choices?.[0]?.message?.content || "";
      const m = t.match(/\[[\s\S]*\]/);
      if (m) {
        const a = JSON.parse(m[0]);
        if (Array.isArray(a) && a.length) queries = a.slice(0, 3).map(String);
      }
    } catch {}
  }

  const results = [];
  for (const qq of queries) {
    const r = await orFetch(env, "/chat/completions", "POST", {
      model: "openrouter/free",
      messages: [
        { role: "system", content: sys + (lang ? " Lang: " + lang : "") },
        { role: "user", content: qq },
      ],
      plugins: [{ id: "web" }],
      temperature: 0.2,
      max_tokens: 1000,
    });
    if (r.ok) {
      const t = r.data?.choices?.[0]?.message?.content || "";
      if (t.trim()) results.push({ query: qq, text: t });
    }
  }

  if (!results.length) return json({ error: "Research failed" }, 502);

  let summary = results.length === 1 ? results[0].text : "";
  if (results.length > 1) {
    const merged = results.map((r, i) => "### Q" + (i + 1) + ": " + r.query + "\n" + r.text).join("\n\n");
    const s = await orFetch(env, "/chat/completions", "POST", {
      model: "openrouter/free",
      messages: [
        { role: "system", content: "Synthesize into ONE clean answer with bullets + Sources URLs. Reply in user's language." },
        { role: "user", content: merged.slice(0, 14000) },
      ],
      temperature: 0.2,
      max_tokens: 1200,
    });
    summary = s.ok ? (s.data?.choices?.[0]?.message?.content || merged) : merged;
  }

  const urls = Array.from(new Set((summary.match(/https?:\/\/[^\s)"'<>]+/g) || []))).slice(0, 12);
  return json({ ok: true, query: q, depth, queries, summary, sources: urls });
}

/* ---------- SANDBOX ---------- */
const PISTON_BASE = "https://emkc.org/api/v2/piston";
const memRuntimes = { data: null, ts: 0 };

async function getPistonRuntimes() {
  if (memRuntimes.data && Date.now() - memRuntimes.ts < 3600e3) return memRuntimes.data;
  try {
    const r = await fetch(PISTON_BASE + "/runtimes", { headers: { "User-Agent": "zevia-edge" } });
    if (r.ok) {
      const d = await r.json();
      memRuntimes.data = d;
      memRuntimes.ts = Date.now();
      return d;
    }
  } catch {}
  return null;
}

async function handleSandbox(env, body) {
  const code = String(body.code || "");
  if (!code.trim()) return json({ error: "code required" }, 400);
  let lang = String(body.language || "python").toLowerCase().trim();
  if (lang === "py") lang = "python";
  if (["js", "node", "nodejs"].includes(lang)) lang = "javascript";
  if (["sh", "shell"].includes(lang)) lang = "bash";

  const rts = await getPistonRuntimes();
  let version = "";
  if (Array.isArray(rts)) {
    const rt = rts.find(r => r.language === lang || (r.aliases || []).includes(lang));
    if (rt) version = rt.version;
  }
  if (!version) {
    const fb = { python: "3.10.0", javascript: "18.15.0", bash: "5.2.0", typescript: "5.0.3" };
    version = fb[lang] || "";
  }
  if (!version) return json({ error: "unsupported language: " + lang }, 400);

  const ex = await fetch(PISTON_BASE + "/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "zevia-edge" },
    body: JSON.stringify({
      language: lang,
      version,
      files: [{ content: code }],
      stdin: String(body.stdin || ""),
      compile_timeout: 10000,
      run_timeout: 8000,
    }),
  });
  const txt = await ex.text();
  let data;
  try { data = JSON.parse(txt); } catch { data = { raw: txt }; }
  if (!ex.ok) return json({ error: "Piston " + ex.status, detail: data }, ex.status);
  const run = data.run || {};
  return json({
    ok: true,
    language: lang,
    version,
    stdout: run.stdout || "",
    stderr: run.stderr || "",
    output: run.output || "",
    code: run.code,
    signal: run.signal,
  });
}

/* ---------- FETCH / MEMORY ---------- */
async function handleFetchUrl(env, body) {
  const url = String(body.url || "").trim();
  if (!/^https?:\/\//i.test(url)) return json({ error: "http(s) URL required" }, 400);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; ZEVIA/1.0)" }, signal: ctrl.signal });
    const ct = r.headers.get("content-type") || "";
    const buf = await r.arrayBuffer();
    const bytes = new Uint8Array(buf).slice(0, 300000);
    let text = new TextDecoder().decode(bytes);
    if (/html/i.test(ct)) {
      text = text.replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    } else {
      text = text.trim();
    }
    return json({ ok: true, url, status: r.status, contentType: ct, length: text.length, text: text.slice(0, 20000) });
  } catch (e) {
    return json({ error: "fetch failed: " + String(e) }, 502);
  } finally {
    clearTimeout(t);
  }
}

async function handleMemory(env, body) {
  return json({ error: "Vercel Edge par server-side KV nahi hai — ZEVIA client-side memory use karega." }, 501);
}

/* ---------- GITHUB CODE AGENT ---------- */
const CODE_TOOLS = [
  { type: "function", function: { name: "list_tree", description: "List repo files.", parameters: { type: "object", properties: { prefix: { type: "string" } }, required: [] } } },
  { type: "function", function: { name: "read_file", description: "Read file content.", parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } } },
  { type: "function", function: { name: "grep", description: "Search code in repo.", parameters: { type: "object", properties: { query: { type: "string" }, prefix: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "write_file", description: "Create/update file. Requires approval.", parameters: { type: "object", properties: { path: { type: "string" }, content: { type: "string" }, message: { type: "string" } }, required: ["path", "content"] } } },
  { type: "function", function: { name: "delete_file", description: "Delete file. Requires approval.", parameters: { type: "object", properties: { path: { type: "string" }, message: { type: "string" } }, required: ["path"] } } },
  { type: "function", function: { name: "list_workflows", description: "List GitHub Actions workflows.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "run_workflow", description: "Trigger a workflow. Requires approval.", parameters: { type: "object", properties: { workflow: { type: "string" }, ref: { type: "string" }, inputs: { type: "object" } }, required: ["workflow"] } } },
  { type: "function", function: { name: "web_search", description: "Search the web.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "propose_plan", description: "Propose numbered plan, wait for approval.", parameters: { type: "object", properties: { summary: { type: "string" }, steps: { type: "array", items: { type: "string" } } }, required: ["steps"] } } },
  { type: "function", function: { name: "ask_user", description: "Ask user a clarifying question.", parameters: { type: "object", properties: { question: { type: "string" } }, required: ["question"] } } },
  { type: "function", function: { name: "spawn_subtask", description: "Run read-only research subtask in isolated context.", parameters: { type: "object", properties: { task: { type: "string" } }, required: ["task"] } } },
];

function djb2(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return (h >>> 0).toString(16);
}

function safeParse(s, fb) {
  try { return JSON.parse(s); } catch { return fb; }
}

function b64e(str) {
  const b = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return btoa(bin);
}

function b64d(b64) {
  const bin = atob(String(b64 || "").replace(/\n/g, ""));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(b);
}

function encPath(p) {
  return String(p || "").split("/").filter(Boolean).map(encodeURIComponent).join("/");
}

async function gh(env, path, method = "GET", body) {
  if (!env.GITHUB_TOKEN) return { ok: false, status: 500, data: { error: "GITHUB_TOKEN missing" } };
  const res = await fetch(GH_BASE + path, {
    method,
    headers: {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + env.GITHUB_TOKEN,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "zevia-edge",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const txt = await res.text();
  let data;
  try { data = JSON.parse(txt); } catch { data = { raw: txt }; }
  return { ok: res.ok, status: res.status, data };
}

async function getCkpt(env, id) {
  return memCkpt.get(id) || null;
}

async function putCkpt(env, id, obj) {
  memCkpt.set(id, obj);
}

async function toolListTree(env, repo, br, args) {
  const r = await gh(env, "/repos/" + repo + "/git/trees/" + encodeURIComponent(br) + "?recursive=1");
  if (!r.ok) return { ok: false, summary: "list failed " + r.status, result: { error: r.data } };
  const all = (r.data.tree || []).filter(t => t.type === "blob");
  const pref = args.prefix || "";
  const files = all.filter(t => t.path.startsWith(pref)).slice(0, 400).map(t => ({ path: t.path, size: t.size }));
  return { ok: true, summary: files.length + " files", result: { branch: br, total: all.length, files } };
}

async function toolReadFile(env, repo, br, args) {
  const r = await gh(env, "/repos/" + repo + "/contents/" + encPath(args.path) + "?ref=" + encodeURIComponent(br));
  if (!r.ok) return { ok: false, summary: "read failed " + r.status, result: { error: r.data } };
  if (Array.isArray(r.data)) return { ok: false, summary: "is dir", result: { error: "is dir" } };
  const content = b64d(r.data.content || "");
  const out = content.length > 60000 ? content.slice(0, 60000) + "\n...[truncated]" : content;
  return { ok: true, summary: "Read " + args.path + " (" + content.length + "c)", result: { path: args.path, sha: r.data.sha, size: r.data.size, content: out } };
}

async function toolGrep(env, repo, br, args) {
  const q = String(args.query || "").trim();
  if (!q) return { ok: false, summary: "empty", result: { error: "query required" } };
  const sr = await gh(env, "/search/code?q=" + encodeURIComponent(q + " repo:" + repo) + "&per_page=20");
  if (sr.ok && sr.data?.items?.length) {
    return { ok: true, summary: sr.data.items.length + " matches", result: { matches: sr.data.items.slice(0, 20).map(it => ({ path: it.path })) } };
  }
  const tr = await gh(env, "/repos/" + repo + "/git/trees/" + encodeURIComponent(br) + "?recursive=1");
  if (!tr.ok) return { ok: false, summary: "grep failed", result: { error: tr.data } };
  const exts = /\.(js|jsx|ts|tsx|py|html|css|json|md|java|gradle|yml|yaml|txt|sh|xml)$/i;
  const pref = String(args.prefix || "").replace(/^\/+/, "");
  const files = (tr.data.tree || []).filter(t => t.type === "blob" && exts.test(t.path) && t.path.startsWith(pref) && (t.size || 0) < 80000).slice(0, 12);
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const matches = [];
  for (const f of files) {
    const cr = await gh(env, "/repos/" + repo + "/contents/" + encPath(f.path) + "?ref=" + encodeURIComponent(br));
    if (!cr.ok || Array.isArray(cr.data)) continue;
    b64d(cr.data.content || "").split("\n").forEach((line, i) => {
      if (re.test(line) && matches.length < 40) matches.push({ path: f.path, line: i + 1, text: line.slice(0, 160) });
    });
  }
  return { ok: true, summary: matches.length + " matches (scan)", result: { matches } };
}

async function toolWriteFile(env, repo, br, args) {
  const path = String(args.path || "").replace(/^\/+/, "");
  if (!path || typeof args.content !== "string") return { ok: false, summary: "invalid", result: { error: "path+content required" } };
  const ex = await gh(env, "/repos/" + repo + "/contents/" + encPath(path) + "?ref=" + encodeURIComponent(br));
  let sha = null, before = null;
  if (ex.ok && !Array.isArray(ex.data)) {
    sha = ex.data.sha;
    before = b64d(ex.data.content || "");
  }
  const put = await gh(env, "/repos/" + repo + "/contents/" + encPath(path), "PUT", {
    message: args.message || ("ZEVIA: update " + path),
    content: b64e(args.content),
    branch: br,
    ...(sha ? { sha } : {}),
  });
  if (!put.ok) return { ok: false, summary: "write failed " + put.status, result: { error: put.data } };
  const ck = {
    id: "ck_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    ts: Date.now(),
    repo,
    branch: br,
    files: [{ path, before }],
  };
  await putCkpt(env, ck.id, ck);
  return {
    ok: true,
    summary: "Wrote " + path + " (" + args.content.length + "c)",
    result: { path, commit: put.data.commit?.sha, checkpoint: ck.id },
    before: before ? before.slice(0, 6000) : null,
  };
}

async function toolDeleteFile(env, repo, br, args) {
  const path = String(args.path || "").replace(/^\/+/, "");
  const ex = await gh(env, "/repos/" + repo + "/contents/" + encPath(path) + "?ref=" + encodeURIComponent(br));
  if (!ex.ok || Array.isArray(ex.data)) return { ok: false, summary: "not found", result: { error: ex.data } };
  const before = b64d(ex.data.content || "");
  const del = await gh(env, "/repos/" + repo + "/contents/" + encPath(path), "DELETE", {
    message: args.message || ("ZEVIA: delete " + path),
    sha: ex.data.sha,
    branch: br,
  });
  if (!del.ok) return { ok: false, summary: "delete failed " + del.status, result: { error: del.data } };
  const ck = {
    id: "ck_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    ts: Date.now(),
    repo,
    branch: br,
    files: [{ path, before }],
  };
  await putCkpt(env, ck.id, ck);
  return { ok: true, summary: "Deleted " + path, result: { path, checkpoint: ck.id }, before: before.slice(0, 6000) };
}

async function toolListWorkflows(env, repo) {
  const r = await gh(env, "/repos/" + repo + "/actions/workflows");
  if (!r.ok) return { ok: false, summary: "failed", result: { error: r.data } };
  const list = (r.data.workflows || []).map(w => ({ id: w.id, name: w.name, path: w.path, state: w.state }));
  return { ok: true, summary: list.length + " workflows", result: { workflows: list } };
}

async function toolRunWorkflow(env, repo, br, args) {
  const wf = String(args.workflow || "").trim();
  if (!wf) return { ok: false, summary: "workflow required", result: { error: "workflow required" } };
  const ref = args.ref || br;
  const r = await gh(env, "/repos/" + repo + "/actions/workflows/" + encodeURIComponent(wf) + "/dispatches", "POST", { ref, inputs: args.inputs || {} });
  if (r.ok || r.status === 204) return { ok: true, summary: "Triggered " + wf + " on " + ref, result: { ok: true, ref, workflow: wf } };
  return { ok: false, summary: "dispatch failed " + r.status, result: { error: r.data } };
}

async function toolWebSearch(env, args) {
  const q = String(args.query || "").trim();
  if (!q) return { ok: false, summary: "empty", result: { error: "query required" } };
  const r = await orFetch(env, "/chat/completions", "POST", {
    model: "openrouter/free",
    messages: [
      { role: "system", content: "Web search assistant. Concise factual results with URLs." },
      { role: "user", content: q },
    ],
    plugins: [{ id: "web" }],
    temperature: 0.2,
    max_tokens: 600,
  });
  if (!r.ok) return { ok: false, summary: "search failed", result: { error: r.data } };
  return { ok: true, summary: "web search done", result: { answer: r.data?.choices?.[0]?.message?.content || "" } };
}

async function runSubAgent(env, repo, br, task) {
  const msgs = [
    { role: "system", content: "Read-only research subagent. Use list_tree, read_file, grep, web_search only. Return concise findings." },
    { role: "user", content: task },
  ];
  const tools = CODE_TOOLS.filter(t => ["list_tree", "read_file", "grep", "web_search"].includes(t.function.name));
  for (let i = 0; i < 4; i++) {
    const out = await callORTools(env, msgs, "auto", tools);
    if (!out.ok) return "Subagent error";
    const msg = out.data?.choices?.[0]?.message || {};
    if (Array.isArray(msg.tool_calls) && msg.tool_calls.length) {
      msgs.push({ role: "assistant", content: msg.content || "", tool_calls: msg.tool_calls });
      for (const tc of msg.tool_calls) {
        const a = safeParse(tc.function.arguments, {});
        const r = await executeCodeTool(env, repo, br, tc.function.name, a);
        msgs.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(r.result ?? r).slice(0, 12000) });
      }
    } else {
      return msg.content || "";
    }
  }
  return "Step limit reached.";
}

async function executeCodeTool(env, repo, br, name, args) {
  try {
    if (name === "list_tree") return await toolListTree(env, repo, br, args);
    if (name === "read_file") return await toolReadFile(env, repo, br, args);
    if (name === "grep") return await toolGrep(env, repo, br, args);
    if (name === "write_file") return await toolWriteFile(env, repo, br, args);
    if (name === "delete_file") return await toolDeleteFile(env, repo, br, args);
    if (name === "list_workflows") return await toolListWorkflows(env, repo);
    if (name === "run_workflow") return await toolRunWorkflow(env, repo, br, args);
    if (name === "web_search") return await toolWebSearch(env, args);
    if (name === "propose_plan") return { ok: true, summary: "Plan proposed", result: { status: "plan_pending", steps: args.steps || [] } };
    if (name === "ask_user") return { ok: true, summary: "Question sent", result: { status: "awaiting_user", question: args.question || "" } };
    if (name === "spawn_subtask") {
      const f = await runSubAgent(env, repo, br, args.task || "");
      return { ok: true, summary: "Subtask done", result: { findings: f } };
    }
    return { ok: false, summary: "unknown tool", result: { error: name } };
  } catch (e) {
    return { ok: false, summary: "tool error", result: { error: String(e) } };
  }
}

async function callORTools(env, msgs, model, tools) {
  const chain = buildChain(model);
  let last = null;
  for (const m of chain) {
    if (await isCooling(env, m)) continue;
    const r = await orFetch(env, "/chat/completions", "POST", {
      model: m,
      messages: msgs,
      tools,
      tool_choice: "auto",
      temperature: 0.25,
      max_tokens: 3000,
      stream: false,
    });
    if (r.ok) return { ok: true, data: r.data, model: m };
    last = { status: r.status, data: r.data };
    if ([429, 402, 500, 503, 404].includes(r.status)) await setCool(env, m);
    if (r.status === 401 || r.status === 403) break;
  }
  return { ok: false, status: last?.status || 502, data: last?.data || { error: "all models failed" } };
}

function codeSysPrompt(env, repo, br, planMode) {
  return (
    "You are ZEVIA Code, an agentic coding assistant working on GitHub repo " + (repo || "(not set)") +
    " (branch: " + br + ").\n" +
    "Use tools to read/search/edit files and trigger GitHub Actions builds.\n" +
    "Rules: inspect before editing (list_tree/read_file/grep); minimal correct changes; preserve style; explain changes briefly then call tools.\n" +
    "write_file/delete_file/run_workflow require user approval (system pauses for it).\n" +
    "No shell tool; builds/tests run via run_workflow.\n" +
    "If ambiguous use ask_user. For multi-step or risky work, call propose_plan first and wait for approval." +
    (planMode ? " PLAN MODE ON: you MUST call propose_plan first, no other tool until approved." : "") +
    "\nNever access other repos. Never print secrets. Never force-push. Use web_search for up-to-date info.\n" +
    "Final answer: concise summary in user's language (Roman Urdu/Hindi/English)."
  );
}

function sseResponse(handler) {
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  let closed = false;
  const emit = (ev, data) => {
    if (closed) return;
    writer.write(enc.encode("event: " + ev + "\ndata: " + JSON.stringify(data) + "\n\n")).catch(() => {});
  };
  const hb = setInterval(() => {
    if (!closed) writer.write(enc.encode(": ping\n\n")).catch(() => {});
  }, 15000);
  (async () => {
    try { await handler(emit); }
    catch (e) { emit("error", { error: String(e) }); }
    finally {
      closed = true;
      clearInterval(hb);
      try { await writer.close(); } catch {}
    }
  })();
  return new Response(readable, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", ...CORS },
  });
}

function sanitizeMsgs(msgs) {
  if (!Array.isArray(msgs)) return [];
  const resultIds = new Set();
  msgs.forEach(m => { if (m && m.role === "tool" && m.tool_call_id) resultIds.add(m.tool_call_id); });
  const out = [];
  let pendingIds = new Set();
  for (const m of msgs) {
    if (!m || typeof m !== "object") continue;
    if (m.role === "assistant" && Array.isArray(m.tool_calls) && m.tool_calls.length) {
      if (!m.tool_calls.every(t => resultIds.has(t.id))) continue;
      pendingIds = new Set(m.tool_calls.map(t => t.id));
      out.push({ role: "assistant", content: String(m.content || "").slice(0, 20000), tool_calls: m.tool_calls });
    } else if (m.role === "tool") {
      if (!pendingIds.has(m.tool_call_id)) continue;
      pendingIds.delete(m.tool_call_id);
      out.push({ role: "tool", tool_call_id: m.tool_call_id, content: String(m.content || "").slice(0, 120000) });
    } else if (m.role === "assistant") {
      out.push({ role: "assistant", content: String(m.content || "").slice(0, 20000) });
    } else if (m.role === "user" || m.role === "system") {
      out.push({ role: m.role, content: m.content });
    }
  }
  return out.slice(-40);
}

async function runCodeAgent(env, body, emit) {
  const repo = (body.repo || env.GITHUB_REPO || "").trim();
  const br = (body.branch || env.GITHUB_BRANCH || "main").trim();
  if (!repo) { emit("error", { error: "GITHUB_REPO not configured" }); return; }
  if (!env.GITHUB_TOKEN) { emit("error", { error: "GITHUB_TOKEN not configured" }); return; }

  let msgs = sanitizeMsgs(body.messages || []);
  if (!msgs.length || msgs[0].role !== "system") {
    msgs.unshift({ role: "system", content: codeSysPrompt(env, repo, br, !!body.planMode) });
  } else {
    msgs[0] = { role: "system", content: codeSysPrompt(env, repo, br, !!body.planMode) };
  }

  const auto = !!body.autoApprove;
  const approved = new Set(body.approved || []);

  if (body.resume && body.resume.assistant && Array.isArray(body.resume.assistant.tool_calls)) {
    const am = body.resume.assistant;
    msgs.push({ role: "assistant", content: am.content || "", tool_calls: am.tool_calls });
    for (const tc of am.tool_calls) {
      const name = tc.function.name;
      const args = safeParse(tc.function.arguments, {});
      const hash = djb2(name + JSON.stringify(args));
      emit("tool_call", { id: tc.id, name, args });
      let r;
      if (SENSITIVE.has(name) && !auto && !approved.has(hash)) {
        r = { ok: false, summary: "Denied by user", result: { status: "denied" } };
      } else {
        r = await executeCodeTool(env, repo, br, name, args);
      }
      emit("tool_result", { id: tc.id, name, ok: r.ok !== false, summary: r.summary || "", result: r.result ?? r, before: r.before ?? null });
      msgs.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(r.result ?? r).slice(0, 20000) });
    }
  } else if (body.message) {
    msgs.push({ role: "user", content: String(body.message) });
  }

  const maxSteps = Math.min(10, Number(body.maxSteps) || 6);
  let steps = 0;
  let stopped = false;
  let finalText = "";

  while (steps < maxSteps && !stopped) {
    steps++;
    emit("thinking", { step: steps });
    const out = await callORTools(env, msgs, body.model || "auto", CODE_TOOLS);
    if (!out.ok) {
      emit("error", { error: "OpenRouter: " + (out.data?.error?.message || out.data?.error || out.status) });
      emit("done", { text: "", messages: msgs });
      return;
    }
    const msg = out.data?.choices?.[0]?.message || {};
    const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    if (msg.content) {
      finalText += (finalText ? "\n" : "") + msg.content;
      emit("delta", { text: msg.content });
    }
    if (!toolCalls.length) {
      msgs.push({ role: "assistant", content: msg.content || "" });
      break;
    }

    const pendingList = [];
    for (const tc of toolCalls) {
      const name = tc.function.name;
      const args = safeParse(tc.function.arguments, {});
      const hash = djb2(name + JSON.stringify(args));
      if (SENSITIVE.has(name) && !auto && !approved.has(hash)) {
        pendingList.push({ id: tc.id, name, args, hash });
      }
    }
    if (pendingList.length) {
      for (const tc of toolCalls) {
        emit("tool_call", { id: tc.id, name: tc.function.name, args: safeParse(tc.function.arguments, {}) });
      }
      emit("pending", { pending: pendingList, assistant: msg, messages: msgs });
      return;
    }

    msgs.push({ role: "assistant", content: msg.content || "", tool_calls: toolCalls });
    for (const tc of toolCalls) {
      const name = tc.function.name;
      const args = safeParse(tc.function.arguments, {});
      emit("tool_call", { id: tc.id, name, args });
      const r = await executeCodeTool(env, repo, br, name, args);
      emit("tool_result", { id: tc.id, name, ok: r.ok !== false, summary: r.summary || "", result: r.result ?? r, before: r.before ?? null });
      msgs.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(r.result ?? r).slice(0, 20000) });
      if (name === "propose_plan") { emit("plan", { steps: args.steps || [], summary: args.summary || "" }); stopped = true; }
      if (name === "ask_user") { emit("ask", { question: args.question || "" }); stopped = true; }
    }
  }

  emit("done", { text: finalText, messages: msgs });
}

async function handleRewind(env, body) {
  const ck = await getCkpt(env, body.checkpoint);
  if (!ck) return json({ error: "checkpoint not found" }, 404);
  const results = [];
  for (const f of ck.files) {
    const ex = await gh(env, "/repos/" + ck.repo + "/contents/" + encPath(f.path) + "?ref=" + encodeURIComponent(ck.branch));
    let sha = null;
    if (ex.ok && !Array.isArray(ex.data)) sha = ex.data.sha;
    if (f.before === null) {
      if (sha) {
        await gh(env, "/repos/" + ck.repo + "/contents/" + encPath(f.path), "DELETE", { message: "ZEVIA: rewind delete " + f.path, sha, branch: ck.branch });
        results.push({ path: f.path, action: "deleted" });
      } else {
        results.push({ path: f.path, action: "already absent" });
      }
    } else {
      const put = await gh(env, "/repos/" + ck.repo + "/contents/" + encPath(f.path), "PUT", {
        message: "ZEVIA: rewind restore " + f.path,
        content: b64e(f.before),
        branch: ck.branch,
        ...(sha ? { sha } : {}),
      });
      results.push({ path: f.path, action: put.ok ? "restored" : "failed" });
    }
  }
  return json({ ok: true, results });
}

async function route(request, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (path === "/api/health") return handleHealth(env);
  if (path === "/api/self-audit") return handleSelfAudit(env);
  if (path === "/api/skills") return handleSkillsList();
  if (!checkAuth(request, env)) return json({ error: "Unauthorized" }, 401);

  const parseBody = async () => { try { return await request.json(); } catch { return null; } };

  if (path === "/api/code/info" && request.method === "GET") {
    return json({ repo: env.GITHUB_REPO || "", branch: env.GITHUB_BRANCH || "main", hasGithubToken: !!env.GITHUB_TOKEN, hasKV: false });
  }
  if (path === "/api/code" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return sseResponse((emit) => runCodeAgent(env, b, emit));
  }
  if (path === "/api/code/rewind" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleRewind(env, b);
  }
  if (path === "/api/research" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleResearch(env, b);
  }
  if (path === "/api/sandbox" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleSandbox(env, b);
  }
  if (path === "/api/fetch" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleFetchUrl(env, b);
  }
  if (path === "/api/memory" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleMemory(env, b);
  }
  if (path === "/api/chat" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleChat(request, env, b);
  }
  if (path === "/api/image" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleImage(request, env, b);
  }
  if (path === "/api/video" && request.method === "POST") {
    const b = await parseBody();
    if (!b) return json({ error: "Invalid JSON" }, 400);
    return handleVideo(request, env, b, null);
  }
  if (path.startsWith("/api/video/") && request.method === "GET") {
    const id = path.split("/").pop();
    return handleVideo(request, env, {}, id);
  }

  return json({ error: "Not found", path }, 404);
}

// Vercel Edge entrypoint — this file's name "[...path].js" makes Vercel route
// EVERY /api/* request here automatically (no vercel.json needed).
export default async function handler(request) {
  const env = {
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    CLIENT_TOKEN: process.env.CLIENT_TOKEN,
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
    GITHUB_REPO: process.env.GITHUB_REPO,
    GITHUB_BRANCH: process.env.GITHUB_BRANCH,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    CEREBRAS_API_KEY: process.env.CEREBRAS_API_KEY,
    UPSTREAM_BASE_URL: process.env.UPSTREAM_BASE_URL,
    UPSTREAM_TOKEN: process.env.UPSTREAM_TOKEN,
  };
  return route(request, env);
}

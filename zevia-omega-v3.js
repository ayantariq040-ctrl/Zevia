/* ZEVIA Omega v3 — Tree of Thoughts + Red-Team + Calibration + Premise + Pre-Mortem + Analogical + Counterfactual + Personas + Trio + Multi-Query + Adaptive + Enhanced */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || "").replace(/[&<>"']/g, function(c) { return ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]); }); }
  function now() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  function pj(s, fb) { try { var m = String(s || "").match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : fb; } catch (e) { return fb; } }

  /* 1. TREE OF THOUGHTS */
  async function treeOfThoughts(task, opts) {
    opts = opts || {};
    var a = APP();
    var branches = opts.branches || 3;
    var attempts = [];
    for (var i = 1; i <= branches; i++) {
      attempts.push(a.callChat([
        { role: "system", content: "Approach #" + i + ". Solve using a UNIQUE reasoning path. Bold, distinct angle. Full reasoning + final answer." },
        { role: "user", content: task }
      ], { max_tokens: 900, temperature: 0.9, web: opts.web }).then(function (r) { return { branch: i, text: r.text || "" }; }).catch(function () { return { branch: i, text: "" }; }));
    }
    var raw = await Promise.all(attempts);
    var scored = await Promise.all(raw.map(function (b) {
      return a.callChat([
        { role: "system", content: "Score 0-10. JSON: {\"score\":N,\"strength\":\"\",\"weakness\":\"\",\"correctness\":0,\"clarity\":0,\"depth\":0}" },
        { role: "user", content: "Task: " + task + "\n\nAnswer: " + b.text.slice(0, 3000) }
      ], { max_tokens: 250, temperature: 0.1 }).then(function (r) {
        var p = pj(r.text, { score: 5 });
        return { branch: b.branch, text: b.text, score: p.score || 5, strength: p.strength || "", weakness: p.weakness || "" };
      }).catch(function () { return { branch: b.branch, text: b.text, score: 5, strength: "", weakness: "" }; });
    }));
    scored.sort(function (a, b) { return b.score - a.score; });
    var winner = scored[0], losers = scored.slice(1);
    var refine = await a.callChat([
      { role: "system", content: "Refine WINNING answer using other approaches' strengths/weaknesses. Final improved answer only." },
      { role: "user", content: "Task: " + task + "\n\nWINNER:\n" + winner.text + "\n\nWEAKNESSES to fix:\n" + losers.map(function (l, i) { return (i + 1) + ". Score " + l.score + ": " + (l.weakness || "n/a"); }).join("\n") }
    ], { max_tokens: 1500, temperature: 0.4 });
    return { answer: refine.text || winner.text, branches: scored, winnerScore: winner.score, confidence: Math.min(0.95, 0.6 + (winner.score / 10) * 0.35) };
  }

  /* 2. RED-TEAM */
  async function redTeam(task, answer, opts) {
    opts = opts || {};
    var a = APP();
    var rounds = opts.rounds || 2;
    var current = answer;
    var log = [];
    for (var r = 0; r < rounds; r++) {
      var atk = await a.callChat([
        { role: "system", content: "Ruthless red-team critic. Attack this answer. Find errors, hallucinations, logical flaws, edge cases. JSON: {\"attacks\":[\"\"],\"severity\":\"low|medium|high|critical\"}" },
        { role: "user", content: "Task: " + task + "\n\nAnswer:\n" + current.slice(0, 4000) }
      ], { max_tokens: 500, temperature: 0.6, web: true });
      var p = pj(atk.text, { attacks: [], severity: "low" });
      if (!p.attacks || !p.attacks.length || p.severity === "low") {
        log.push({ round: r + 1, severity: p.severity, attacks: p.attacks || [], verdict: "PASS" });
        break;
      }
      log.push({ round: r + 1, severity: p.severity, attacks: p.attacks, verdict: "ATTACKED" });
      var patch = await a.callChat([
        { role: "system", content: "Fix all attacks. Keep what works. Remove what's wrong. FINAL patched answer only." },
        { role: "user", content: "Task: " + task + "\n\nAnswer:\n" + current.slice(0, 4000) + "\n\nAttacks:\n" + p.attacks.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") }
      ], { max_tokens: 1500, temperature: 0.3, web: true });
      current = patch.text || current;
    }
    return { answer: current, attackLog: log, rounds: rounds };
  }

  /* 3. CONFIDENCE CALIBRATION */
  function calHistory() { try { return JSON.parse(localStorage.getItem("zevia_calibration") || "{}") || {}; } catch (e) { return {}; } }
  function calSave(h) { try { localStorage.setItem("zevia_calibration", JSON.stringify(h)); } catch (e) {} }
  function calibrateConfidence(domain, rawConf) {
    var hist = calHistory()[domain] || [];
    if (hist.length < 3) return { raw: rawConf, calibrated: rawConf, samples: hist.length, note: "learning" };
    var similar = hist.filter(function (h) { return Math.abs(h.raw - rawConf) <= 0.1; });
    if (similar.length < 2) similar = hist.slice(-10);
    var actual = similar.reduce(function (s, h) { return s + (h.correct ? 1 : 0); }, 0) / similar.length;
    return { raw: rawConf, calibrated: actual, samples: similar.length, note: similar.length < 5 ? "low-cal" : "calibrated" };
  }
  function recordCalibration(domain, rawConf, wasCorrect) {
    var h = calHistory();
    if (!h[domain]) h[domain] = [];
    h[domain].push({ raw: rawConf, correct: !!wasCorrect, ts: Date.now() });
    if (h[domain].length > 100) h[domain] = h[domain].slice(-100);
    calSave(h);
  }

  /* 4. PREMISE EXTRACTION + VERIFICATION */
  async function analyzePremises(task) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Extract ASSUMPTIONS the question is built on. JSON: {\"premises\":[{\"claim\":\"\",\"type\":\"fact|assumption|opinion\",\"verifiable\":true}]}" },
      { role: "user", content: task }
    ], { max_tokens: 400, temperature: 0.2 });
    var p = pj(r.text, { premises: [] });
    var premises = p.premises || [];
    var verified = await Promise.all(premises.map(function (pr) {
      if (!pr.verifiable) return Object.assign({}, pr, { verdict: "unverifiable" });
      return a.callChat([
        { role: "system", content: "Verify. JSON: {\"verdict\":\"true|false|uncertain\",\"reason\":\"<20 words>\",\"source\":\"<url>\"}" },
        { role: "user", content: pr.claim }
      ], { max_tokens: 150, temperature: 0.1, web: true }).then(function (rr) {
        var v = pj(rr.text, { verdict: "uncertain", reason: "" });
        return Object.assign({}, pr, v);
      }).catch(function () { return Object.assign({}, pr, { verdict: "uncertain" }); });
    }));
    var flaws = verified.filter(function (v) { return v.verdict === "false"; });
    return { premises: verified, flaws: flaws, hasFlaws: flaws.length > 0 };
  }

  /* 5. ANALOGICAL MEMORY */
  function loadAnalog() { try { return JSON.parse(localStorage.getItem("zevia_analogical") || "[]") || []; } catch (e) { return []; } }
  function saveAnalog(l) { try { localStorage.setItem("zevia_analogical", JSON.stringify(l.slice(-100))); } catch (e) {} }
  function embedSimple(s) {
    var v = new Float32Array(32);
    var words = String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) { var h = 5381; for (var j = 0; j < words[i].length; j++) h = ((h << 5) + h) ^ words[i].charCodeAt(j); v[(h >>> 0) % 32] += 1; }
    var n = 0; for (var k = 0; k < 32; k++) n += v[k] * v[k];
    if (n > 0) { var inv = 1 / Math.sqrt(n); for (var l = 0; l < 32; l++) v[l] *= inv; }
    return v;
  }
  function cosine(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
  function findAnalogies(task, k) {
    k = k || 3;
    var q = embedSimple(task), list = loadAnalog();
    var scored = list.map(function (m) { return { item: m, score: cosine(q, embedSimple(m.task)) }; });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.filter(function (x) { return x.score > 0.2; }).slice(0, k);
  }
  function saveSolution(task, answer, domain) {
    var list = loadAnalog();
    list.push({ id: "an_" + Date.now().toString(36), task: String(task).slice(0, 500), answer: String(answer).slice(0, 2000), domain: domain || "general", ts: Date.now() });
    saveAnalog(list);
  }
  async function solveWithAnalogy(task, opts) {
    var analogies = findAnalogies(task, 2);
    if (!analogies.length) return null;
    var a = APP();
    var txt = analogies.map(function (x, i) { return "PAST " + (i + 1) + ":\nTask: " + x.item.task + "\nSolution: " + x.item.answer.slice(0, 800) + "\nMatch: " + Math.round(x.score * 100) + "%"; }).join("\n\n");
    var r = await a.callChat([
      { role: "system", content: "Use SIMILAR PAST PROBLEMS as analogies. Adapt, don't copy. Note which analogy helped." },
      { role: "user", content: "CURRENT: " + task + "\n\n" + txt + "\n\nNew solution:" }
    ], { max_tokens: 1500, temperature: 0.4, web: opts && opts.web });
    return { answer: r.text, usedAnalogies: analogies.map(function (x) { return { task: x.item.task.slice(0, 60), score: Math.round(x.score * 100) }; }) };
  }

  /* 6. PRE-MORTEM */
  async function preMortem(task, plan, opts) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Pre-mortem: 6 months later, this FAILED. List 5-7 reasons. JSON: {\"failure_reasons\":[{\"reason\":\"\",\"probability\":\"low|medium|high\",\"impact\":\"low|medium|high\",\"mitigation\":\"\"}],\"severity_score\":0}" },
      { role: "user", content: "Task: " + task + (plan ? "\n\nPlan: " + plan : "") }
    ], { max_tokens: 800, temperature: 0.6, web: opts && opts.web });
    var p = pj(r.text, { failure_reasons: [], severity_score: 0 });
    return { failure_reasons: p.failure_reasons || [], severity: parseInt(p.severity_score, 10) || 0 };
  }

  /* 7. COUNTERFACTUAL */
  async function counterfactual(task, opts) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "4 counterfactual what-if scenarios. JSON: {\"scenarios\":[{\"change\":\"\",\"outcome\":\"\",\"likelihood\":\"low|medium|high\",\"implication\":\"\"}]}" },
      { role: "user", content: task }
    ], { max_tokens: 500, temperature: 0.7 });
    var p = pj(r.text, { scenarios: [] });
    return { scenarios: p.scenarios || [] };
  }

  /* 8. FAMOUS PERSONAS */
  var FAMOUS = {
    elon: "Elon Musk — first principles, bold, physics-based",
    pg: "Paul Graham — essays, startup wisdom, contrarian",
    naval: "Naval Ravikant — leverage, wealth, long-term",
    feynman: "Richard Feynman — explain simply, doubt everything",
    jobs: "Steve Jobs — taste, simplicity, user-first",
    munger: "Charlie Munger — mental models, inversion",
    bezos: "Jeff Bezos — customer obsession, long-term",
    sun: "Sun Tzu — strategy, positioning, timing"
  };
  async function famousPersona(question, keys) {
    var a = APP();
    keys = keys || ["elon", "pg", "naval", "feynman"];
    var results = await Promise.all(keys.map(function (k) {
      return a.callChat([
        { role: "system", content: "You are " + (FAMOUS[k] || k) + ". Answer in their voice (max 3-4 sentences). User's language." },
        { role: "user", content: question }
      ], { max_tokens: 250, temperature: 0.6, web: true }).then(function (r) { return { persona: k, answer: r.text || "" }; }).catch(function () { return { persona: k, answer: "" }; });
    }));
    var synth = await a.callChat([
      { role: "system", content: "Synthesize patterns + disagreements. JSON: {\"common\":[],\"disagreements\":[],\"final\":\"\"}" },
      { role: "user", content: "Q: " + question + "\n\n" + results.map(function (r) { return r.persona + ": " + r.answer; }).join("\n\n") }
    ], { max_tokens: 500, temperature: 0.4 });
    var p = pj(synth.text, { common: [], disagreements: [], final: "" });
    return { personas: results, common: p.common || [], disagreements: p.disagreements || [], final: p.final || "" };
  }

  /* 9. EXPLANATION TRIO */
  async function explanationTrio(topic) {
    var a = APP();
    var rs = await Promise.all([
      a.callChat([{ role: "system", content: "Explain to a 5-year-old. Simple analogies. Max 3 sentences." }, { role: "user", content: topic }], { max_tokens: 200, temperature: 0.5 }),
      a.callChat([{ role: "system", content: "Explain to a smart adult (peer). Balanced depth." }, { role: "user", content: topic }], { max_tokens: 400, temperature: 0.4 }),
      a.callChat([{ role: "system", content: "Explain to a domain expert. Deep technical terminology, edge cases." }, { role: "user", content: topic }], { max_tokens: 600, temperature: 0.3 })
    ]);
    return { eli5: rs[0].text || "", intermediate: rs[1].text || "", expert: rs[2].text || "" };
  }

  /* 10. MULTI-QUERY RESEARCH */
  async function multiQueryResearch(task, opts) {
    var a = APP();
    var qgen = await a.callChat([
      { role: "system", content: "4 diverse web search queries for this topic. JSON: {\"queries\":[\"\",\"\",\"\",\"\"]}" },
      { role: "user", content: task }
    ], { max_tokens: 300, temperature: 0.5 });
    var p = pj(qgen.text, { queries: [task] });
    var queries = (p.queries || [task]).slice(0, 4);
    var results = await Promise.all(queries.map(function (q) {
      return a.callChat([
        { role: "system", content: "Deep research. Bullet facts + source URLs. Concise, factual." },
        { role: "user", content: q }
      ], { max_tokens: 900, temperature: 0.2, web: true }).then(function (r) { return { query: q, result: r.text || "" }; }).catch(function () { return { query: q, result: "" }; });
    }));
    var synth = await a.callChat([
      { role: "system", content: "Synthesize into ONE comprehensive answer. Summary, Key Points, Sources. Cite URLs." },
      { role: "user", content: "Main Q: " + task + "\n\n" + results.map(function (r, i) { return "### Query " + (i + 1) + ": " + r.query + "\n" + r.result; }).join("\n\n") }
    ], { max_tokens: 2000, temperature: 0.3 });
    return { answer: synth.text || "", queries: queries, subResults: results };
  }

  /* 11. ADAPTIVE STRATEGY */
  function loadAdapt() { try { return JSON.parse(localStorage.getItem("zevia_adaptive") || "{}") || {}; } catch (e) { return {}; } }
  function saveAdapt(d) { try { localStorage.setItem("zevia_adaptive", JSON.stringify(d)); } catch (e) {} }
  function recordStrategySuccess(strategy, domain, confidence) {
    var a = loadAdapt();
    if (!a[domain]) a[domain] = {};
    if (!a[domain][strategy]) a[domain][strategy] = { wins: 0, total: 0, avgConf: 0 };
    a[domain][strategy].total++;
    if (confidence >= 0.75) a[domain][strategy].wins++;
    a[domain][strategy].avgConf = (a[domain][strategy].avgConf * (a[domain][strategy].total - 1) + confidence) / a[domain][strategy].total;
    saveAdapt(a);
  }
  function pickBestStrategy(domain) {
    var a = loadAdapt(), bd = a[domain] || {};
    var strats = Object.keys(bd).filter(function (s) { return bd[s].total >= 3; });
    if (!strats.length) return null;
    strats.sort(function (x, y) { return (bd[y].wins / bd[y].total) - (bd[x].wins / bd[x].total); });
    return strats[0];
  }

  /* 12. ENHANCED SOLVE */
  async function solveEnhanced(task, opts) {
    opts = opts || {};
    var a = APP();
    var start = Date.now();
    var premiseCheck = null;
    if (opts.verifyPremises !== false) {
      try { premiseCheck = await analyzePremises(task); } catch (e) {}
    }
    var analogy = null;
    if (opts.useAnalogies !== false) {
      try { analogy = await solveWithAnalogy(task, opts); } catch (e) {}
    }
    if (analogy && analogy.usedAnalogies && analogy.usedAnalogies.length) {
      var rt = await redTeam(task, analogy.answer, { rounds: 1 });
      return { answer: rt.answer, strategy: "analogy+redteam", usedAnalogies: analogy.usedAnalogies, premiseCheck: premiseCheck, confidence: 0.82, time: Date.now() - start };
    }
    // Fallback to basic pipeline
    var complexity = { score: 5, domain: "general" };
    var result = { answer: "", confidence: 0.7 };
    try {
      var r = await a.callChat([
        { role: "system", content: "Solve thoroughly. Explain reasoning. Cite sources if needed. User's language." },
        { role: "user", content: task }
      ], { max_tokens: 2000, temperature: 0.5, web: opts.web });
      result = { answer: r.text || "", confidence: 0.75 };
    } catch (e) { throw e; }
    if (opts.redTeam !== false && result.answer) {
      try { var rtr = await redTeam(task, result.answer, { rounds: 1 }); result.answer = rtr.answer; result.redTeam = rtr.attackLog; } catch (e) {}
    }
    var cal = calibrateConfidence(complexity.domain, result.confidence || 0.75);
    recordStrategySuccess("enhanced", complexity.domain, cal.calibrated);
    try { saveSolution(task, result.answer, complexity.domain); } catch (e) {}
    return {
      answer: result.answer, strategy: "enhanced", complexity: complexity,
      confidence: result.confidence || 0.75, calibratedConfidence: cal.calibrated,
      calibrationNote: cal.note, premiseCheck: premiseCheck, redTeam: result.redTeam,
      time: Date.now() - start
    };
  }

  /* DETECT */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase(), m;
    if ((m = low.match(/^\/tot\s+([\s\S]+)$/))) return { kind: "tot", task: m[1].trim() };
    if ((m = low.match(/^\/redteam\s+([\s\S]+)$/))) return { kind: "redteam", task: m[1].trim() };
    if ((m = low.match(/^\/premortem\s+([\s\S]+)$/))) return { kind: "premortem", task: m[1].trim() };
    if ((m = low.match(/^\/premises\s+([\s\S]+)$/))) return { kind: "premises", task: m[1].trim() };
    if ((m = low.match(/^\/counterfactual\s+([\s\S]+)$/))) return { kind: "cf", task: m[1].trim() };
    if ((m = low.match(/^\/personas?\s+([\s\S]+)$/))) return { kind: "personas", task: m[1].trim() };
    if ((m = low.match(/^\/trio\s+([\s\S]+)$/))) return { kind: "trio", task: m[1].trim() };
    if ((m = low.match(/^\/research-deep\s+([\s\S]+)$/))) return { kind: "research", task: m[1].trim() };
    if ((m = low.match(/^\/omega3?\s+([\s\S]+)$/))) return { kind: "solve", task: m[1].trim() };
    if ((m = low.match(/^\/solve-enhanced\s+([\s\S]+)$/))) return { kind: "solve", task: m[1].trim() };
    if (/^calibration\s+stats$/.test(low)) return { kind: "calstats" };
    if (/^adaptive\s+stats$/.test(low)) return { kind: "adaptstats" };
    if (/^omega\s+v?3\s+help$/.test(low)) return { kind: "help" };
    return null;
  }

  async function handle(d, fullText) {
    var a = APP(), s = st();
    if (!a || !s || s.busy) return;
    a.addMsg("user", esc(fullText));
    var bub = a.addMsg("bot", '<span class="typing-dots"><span></span><span></span><span></span></span>');
    s.busy = true;
    try {
      if (d.kind === "help") {
        bub.innerHTML = "🧠 <b>OMEGA v3 — Advanced</b><br><br>" +
          "• <code>/tot &lt;task&gt;</code> — Tree of Thoughts<br>" +
          "• <code>/redteam &lt;answer&gt;</code> — Self-attack<br>" +
          "• <code>/premortem &lt;plan&gt;</code> — Failure sim<br>" +
          "• <code>/premises &lt;claim&gt;</code> — Verify assumptions<br>" +
          "• <code>/counterfactual &lt;decision&gt;</code> — What-if<br>" +
          "• <code>/personas &lt;q&gt;</code> — Musk/PG/Naval/Feynman<br>" +
          "• <code>/trio &lt;topic&gt;</code> — ELI5+Peer+Expert<br>" +
          "• <code>/research-deep &lt;t&gt;</code> — 4-query research<br>" +
          "• <code>/omega3 &lt;task&gt;</code> — Full pipeline<br>" +
          "• <code>calibration stats</code><br>" +
          "• <code>adaptive stats</code>" + ts();
        return;
      }
      if (d.kind === "calstats") {
        var cal = calHistory();
        var html = "📊 <b>Calibration Stats</b><br><br>";
        Object.keys(cal).forEach(function (dom) {
          var hist = cal[dom], wins = hist.filter(function (h) { return h.correct; }).length;
          var acc = hist.length ? Math.round(wins / hist.length * 100) : 0;
          html += "<b>" + esc(dom) + "</b>: " + hist.length + " samples, " + acc + "% accurate<br>";
        });
        if (!Object.keys(cal).length) html = "No data yet.";
        bub.innerHTML = html + ts();
        return;
      }
      if (d.kind === "adaptstats") {
        var adapt = loadAdapt();
        var html2 = "📊 <b>Adaptive Stats</b><br><br>";
        Object.keys(adapt).forEach(function (dom) {
          html2 += "<b>" + esc(dom) + "</b><br>";
          Object.keys(adapt[dom]).forEach(function (s) {
            var x = adapt[dom][s], wr = x.total ? Math.round(x.wins / x.total * 100) : 0;
            html2 += "• " + esc(s) + ": " + x.total + " runs, " + wr + "% win<br>";
          });
        });
        if (!Object.keys(adapt).length) html2 = "No data yet.";
        bub.innerHTML = html2 + ts();
        return;
      }
      if (d.kind === "tot") {
        bub.innerHTML = "🌳 Tree of Thoughts — 3 branches..." + ts();
        var r = await treeOfThoughts(d.task, { branches: 3, web: true });
        bub.innerHTML = "🌳 <b>Tree of Thoughts</b><br><br><b>Branches:</b><br>" +
          r.branches.map(function (b, i) { return "  " + (i + 1) + ". Branch " + b.branch + " — <b>" + b.score + "/10</b> " + (i === 0 ? "🏆" : ""); }).join("<br>") +
          "<br><br><b>Winner:</b><br>" + esc(r.answer) +
          "<br><br>Confidence: <b>" + Math.round(r.confidence * 100) + "%</b>" + ts();
      }
      else if (d.kind === "redteam") {
        var rt = await redTeam(d.task, d.task, { rounds: 2 });
        var h = "🔴 <b>Red-Team</b><br>";
        rt.attackLog.forEach(function (lg) {
          h += "<br><b>Round " + lg.round + " — " + lg.verdict + "</b> (" + lg.severity + ")<br>";
          if (lg.attacks && lg.attacks.length) h += lg.attacks.map(function (x, j) { return "  " + (j + 1) + ". " + esc(x); }).join("<br>");
        });
        h += "<br><br><b>Final:</b><br>" + esc(rt.answer);
        bub.innerHTML = h + ts();
      }
      else if (d.kind === "premortem") {
        var pm = await preMortem(d.task, null, { web: true });
        var h = "💀 <b>Pre-Mortem</b> — Severity <b>" + pm.severity + "/10</b><br><br>";
        pm.failure_reasons.forEach(function (fr, i) {
          h += "<b>" + (i + 1) + ". " + esc(fr.reason || "") + "</b><br>P: " + esc(fr.probability || "?") + " · I: " + esc(fr.impact || "?") + "<br>Fix: " + esc(fr.mitigation || "") + "<br><br>";
        });
        bub.innerHTML = h + ts();
      }
      else if (d.kind === "premises") {
        var pr = await analyzePremises(d.task);
        var h = "🔍 <b>Premise Analysis</b><br><br>";
        pr.premises.forEach(function (p) {
          var icon = p.verdict === "true" ? "✅" : (p.verdict === "false" ? "❌" : "❓");
          h += icon + " <b>" + esc(p.claim) + "</b><br>" + esc(p.verdict) + (p.reason ? " — " + esc(p.reason) : "") + "<br><br>";
        });
        if (pr.hasFlaws) h += "⚠️ <b>Flawed premises — answer may be invalid</b>";
        bub.innerHTML = h + ts();
      }
      else if (d.kind === "cf") {
        var cf = await counterfactual(d.task, { web: true });
        var h = "🔄 <b>Counterfactual</b><br><br>";
        cf.scenarios.forEach(function (s, i) {
          h += "<b>" + (i + 1) + ".</b> " + esc(s.change || "") + "<br>→ " + esc(s.outcome || "") + " (" + esc(s.likelihood || "?") + ")<br>" + esc(s.implication || "") + "<br><br>";
        });
        bub.innerHTML = h + ts();
      }
      else if (d.kind === "personas") {
        var fp = await famousPersona(d.task, null);
        var h = "🎭 <b>Famous Personas</b><br><br>";
        fp.personas.forEach(function (p) { h += "<b>" + esc(p.persona.toUpperCase()) + ":</b> " + esc(p.answer) + "<br><br>"; });
        if (fp.common && fp.common.length) h += "<b>Common:</b><br>" + fp.common.map(function (c) { return "• " + esc(c); }).join("<br>") + "<br><br>";
        if (fp.disagreements && fp.disagreements.length) h += "<b>Disagreements:</b><br>" + fp.disagreements.map(function (c) { return "• " + esc(c); }).join("<br>") + "<br><br>";
        if (fp.final) h += "<b>Final:</b><br>" + esc(fp.final);
        bub.innerHTML = h + ts();
      }
      else if (d.kind === "trio") {
        var tr = await explanationTrio(d.task);
        bub.innerHTML = "📚 <b>Explanation Trio</b><br><br><b>🧒 ELI5:</b><br>" + esc(tr.eli5) + "<br><br><b>👤 Peer:</b><br>" + esc(tr.intermediate) + "<br><br><b>🧠 Expert:</b><br>" + esc(tr.expert) + ts();
      }
      else if (d.kind === "research") {
        bub.innerHTML = "🔎 Deep research — 4 queries..." + ts();
        var rr = await multiQueryResearch(d.task, { web: true });
        bub.innerHTML = "🔎 <b>Deep Research: " + esc(d.task) + "</b><br><span style='font-size:11px;color:#9a9a9e'>" + rr.queries.length + " queries</span><br><br>" + esc(rr.answer) + ts();
      }
      else if (d.kind === "solve") {
        bub.innerHTML = "🧠 Omega v3 solving..." + ts();
        var res = await solveEnhanced(d.task, { web: true });
        bub.innerHTML = "🧠 <b>OMEGA v3</b> <span style='font-size:11px;color:#9a9a9e'>(" + esc(res.strategy) + " · " + (res.time / 1000).toFixed(1) + "s)</span><br><br>" +
          esc(res.answer) + "<br><br><span style='font-size:11px;color:#9a9a9e'>Confidence: <b>" + Math.round((res.confidence || 0) * 100) + "%</b>" +
          (res.calibratedConfidence !== res.confidence ? " → calibrated " + Math.round((res.calibratedConfidence || 0) * 100) + "%" : "") +
          (res.premiseCheck ? " · Premises: " + res.premiseCheck.premises.length : "") +
          (res.redTeam ? " · Red-team: " + res.redTeam.length + " rounds" : "") + "</span>" + ts();
      }
    } catch (e) {
      bub.innerHTML = "✗ Omega v3 error: " + esc(e.message || String(e)) + ts();
    } finally { s.busy = false; }
  }

  function tryRoute(text) {
    var s = st(), a = APP();
    if (!s || !a) return false;
    var d = detect(text);
    if (!d) return false;
    handle(d, text);
    return true;
  }

  window.ZEVIA_OMEGA_V3 = {
    tryRoute: tryRoute,
    treeOfThoughts: treeOfThoughts,
    redTeam: redTeam,
    calibrateConfidence: calibrateConfidence,
    recordCalibration: recordCalibration,
    analyzePremises: analyzePremises,
    solveWithAnalogy: solveWithAnalogy,
    preMortem: preMortem,
    counterfactual: counterfactual,
    famousPersona: famousPersona,
    explanationTrio: explanationTrio,
    multiQueryResearch: multiQueryResearch,
    solveEnhanced: solveEnhanced
  };
  console.log("[ZEVIA] Omega v3 loaded — 12 features active");
})();

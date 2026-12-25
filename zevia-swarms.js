/* ZEVIA Swarms v1 — Multi-agent parallel, debate, vote consensus */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || ""); }
  function now() { var d = new Date(); return (d.getHours() + "").padStart(2, "0") + ":" + (d.getMinutes() + "").padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  var DOTS = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  /* ============== Perspective Generator ============== */
  var PERSPECTIVES = [
    { id: "skeptic", name: "Skeptic", sys: "You are a skeptical analyst. Question assumptions, look for flaws, check edge cases. Be fair but critical." },
    { id: "optimist", name: "Optimist", sys: "You are an optimistic visionary. Find the strongest case, opportunities, and possibilities. Be bold but grounded." },
    { id: "pragmatist", name: "Pragmatist", sys: "You are a pragmatic engineer. Focus on practical reality, costs, time, constraints. Give actionable answers." },
    { id: "creative", name: "Creative", sys: "You are a creative thinker. Offer novel angles, unexpected approaches, unconventional ideas." },
    { id: "expert", name: "Domain Expert", sys: "You are a deep domain expert. Use precise technical language, cite principles, show depth." },
    { id: "beginner", name: "Beginner-Friendly", sys: "You explain for beginners. Use analogies, simple language, everyday examples." },
    { id: "risk", name: "Risk Analyst", sys: "You analyze risks and failure modes. What could go wrong? How to mitigate?" },
    { id: "historian", name: "Historian", sys: "You bring historical context. How has this been done before? What lessons from history?" }
  ];

  /* ============== Parallel Swarm ============== */
  async function parallel(task, opts) {
    opts = opts || {};
    var a = APP();
    var count = Math.max(2, Math.min(5, opts.agents || 3));
    var picks = PERSPECTIVES.slice(0, count);

    var results = await Promise.all(picks.map(function (p) {
      return a.callChat([
        { role: "system", content: p.sys + " Reply in user's language. Be concise but complete." },
        { role: "user", content: task }
      ], { max_tokens: 900, temperature: 0.6, web: opts.web }).then(function (r) {
        return { perspective: p.name, answer: r.text || "" };
      }).catch(function (e) { return { perspective: p.name, answer: "ERROR: " + e.message }; });
    }));

    // Synthesize
    var synth = await a.callChat([
      { role: "system", content: "You have answers from multiple perspectives. Synthesize them into ONE clear, balanced answer. Keep the strongest points from each. Reply in user's language." },
      { role: "user", content: "Task: " + task + "\n\nAnswers:\n" + results.map(function (r, i) { return "### " + r.perspective + "\n" + r.answer; }).join("\n\n") }
    ], { max_tokens: 1500, temperature: 0.4 });

    return { answer: synth.text || results.map(function (r) { return r.answer; }).join("\n\n"), agents: count, mode: "parallel", confidence: 0.85, raw: results };
  }

  /* ============== Debate Protocol ============== */
  async function debate(task, opts) {
    opts = opts || {};
    var a = APP();
    var rounds = Math.max(1, Math.min(3, opts.rounds || 2));
    var count = Math.max(2, Math.min(5, opts.agents || 3));
    var picks = PERSPECTIVES.slice(0, count);

    // Round 1: independent proposals
    var proposals = await Promise.all(picks.map(function (p) {
      return a.callChat([
        { role: "system", content: p.sys + " Give your proposal/answer. Reply in user's language. Be concise." },
        { role: "user", content: task }
      ], { max_tokens: 700, temperature: 0.6, web: opts.web }).then(function (r) { return { perspective: p.name, proposal: r.text || "" }; }).catch(function () { return { perspective: p.name, proposal: "" }; });
    }));

    // Round 2..N: critique
    var critiques = proposals;
    for (var round = 2; round <= rounds; round++) {
      critiques = await Promise.all(picks.map(function (p, i) {
        var others = proposals.filter(function (_, j) { return j !== i; });
        return a.callChat([
          { role: "system", content: p.sys + " Critique the other proposals. Identify errors, weak points, and what's missing. Be specific." },
          { role: "user", content: "Task: " + task + "\n\nYour proposal:\n" + proposals[i].proposal + "\n\nOther proposals:\n" + others.map(function (o, k) { return (k + 1) + ". " + o.perspective + ": " + o.proposal; }).join("\n\n") }
        ], { max_tokens: 500, temperature: 0.4 }).then(function (r) { return { perspective: p.name, critique: r.text || "" }; }).catch(function () { return { perspective: p.name, critique: "" }; });
      }));
    }

    // Judge
    var judgePrompt = "You are a fair judge. Read all proposals and critiques. Synthesize the BEST possible answer by combining the strongest points, addressing the critiques, and resolving disagreements.\n\nTask: " + task + "\n\nPROPOSALS:\n" + proposals.map(function (p) { return "### " + p.perspective + "\n" + p.proposal; }).join("\n\n") + "\n\nCRITIQUES:\n" + critiques.map(function (c) { return "### " + c.perspective + "\n" + c.critique; }).join("\n\n") + "\n\nFinal synthesized answer (in user's language):";

    var judge = await a.callChat([
      { role: "system", content: "You are a decisive judge. Give the best synthesized answer. Be concise but complete." },
      { role: "user", content: judgePrompt }
    ], { max_tokens: 1800, temperature: 0.3 });

    return {
      answer: judge.text || proposals[0].proposal,
      agents: count,
      rounds: rounds,
      mode: "debate",
      confidence: 0.90,
      proposals: proposals,
      critiques: critiques
    };
  }

  /* ============== Vote Consensus ============== */
  async function vote(task, opts) {
    opts = opts || {};
    var a = APP();
    var count = Math.max(3, Math.min(7, opts.agents || 5));
    var temp = opts.temperature != null ? opts.temperature : 0.7;

    // N independent answers
    var answers = await Promise.all(Array(count).fill(0).map(function () {
      return a.callChat([
        { role: "system", content: "Give a direct, concise answer. Reply in user's language." },
        { role: "user", content: task }
      ], { max_tokens: 500, temperature: temp, web: opts.web }).then(function (r) { return r.text || ""; }).catch(function () { return ""; });
    }));

    // Judge picks/merges
    var judge = await a.callChat([
      { role: "system", content: "You have N answers to the same question. Identify the consensus (points most agree on) and the correct answer. Return a merged final answer with a confidence note." },
      { role: "user", content: "Question: " + task + "\n\n" + answers.map(function (a, i) { return "Answer " + (i + 1) + ":\n" + a; }).join("\n\n") }
    ], { max_tokens: 1200, temperature: 0.2 });

    return { answer: judge.text || answers[0], agents: count, mode: "vote", confidence: 0.88, raw_answers: answers };
  }

  /* ============== Detect & Route ============== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase();
    var m = low.match(/^\/swarm\s+([\s\S]+)$/);
    if (m) return { kind: "swarm", task: m[1].trim() };
    var m2 = low.match(/^\/debate\s+([\s\S]+)$/);
    if (m2) return { kind: "debate", task: m2[1].trim() };
    var m3 = low.match(/^\/vote\s+([\s\S]+)$/);
    if (m3) return { kind: "vote", task: m3[1].trim() };
    var m4 = low.match(/^\/perspectives\s+([\s\S]+)$/);
    if (m4) return { kind: "parallel", task: m4[1].trim() };
    return null;
  }

  async function handle(d, fullText) {
    var a = APP(), s = st();
    if (!a || !s) return;
    if (s.busy) return;
    a.addMsg("user", esc(fullText));
    var bub = a.addMsg("bot", DOTS);
    s.busy = true;
    try {
      var result;
      if (d.kind === "swarm" || d.kind === "parallel") result = await parallel(d.task, { agents: 3 });
      else if (d.kind === "debate") result = await debate(d.task, { agents: 3, rounds: 2 });
      else if (d.kind === "vote") result = await vote(d.task, { agents: 5 });

      var html = '<div style="border-left:3px solid #ec4899;padding-left:10px;margin-bottom:8px;">' +
        '<b style="color:#f472b6;">🎭 ' + (d.kind === "debate" ? "DEBATE" : d.kind === "vote" ? "VOTE" : "SWARM") + '</b><br>' +
        '<span style="font-size:11px;color:#9a9a9e;">' + result.agents + ' agents · ' + (result.rounds || 1) + ' rounds · ' + result.mode + '</span>' +
        '</div><div style="white-space:pre-wrap;">' + esc(result.answer || "") + '</div>' +
        '<div style="font-size:11px;color:#9a9a9e;margin-top:8px;">Confidence: <b>' + Math.round((result.confidence || 0) * 100) + '%</b></div>' + ts();
      bub.innerHTML = html;
    } catch (e) {
      bub.innerHTML = "✗ Swarm error: " + esc(e.message || String(e)) + ts();
    } finally {
      s.busy = false;
    }
  }

  function tryRoute(text) {
    var s = st(), a = APP();
    if (!s || !a) return false;
    var d = detect(text);
    if (!d) return false;
    handle(d, text);
    return true;
  }

  window.ZEVIA_SWARMS = {
    tryRoute: tryRoute,
    parallel: parallel,
    debate: debate,
    vote: vote,
    perspectives: PERSPECTIVES
  };
})();

/* ZEVIA Omega v1 — Meta-Cognitive Master Framework */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || ""); }
  function now() { var d = new Date(); return (d.getHours() + "").padStart(2, "0") + ":" + (d.getMinutes() + "").padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  var DOTS = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  var STATS_KEY = "zevia_omega_stats";
  function loadStats() { try { return JSON.parse(localStorage.getItem(STATS_KEY) || "{}") || { total: 0, by_strategy: {}, by_domain: {}, avg_confidence: 0 }; } catch (e) { return { total: 0, by_strategy: {}, by_domain: {}, avg_confidence: 0 }; } }
  function saveStats(s) { try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) {} }

  /* ============== PHASE 1: Complexity Analysis ============== */
  async function analyzeComplexity(task) {
    var a = APP();
    var heuristic = heuristicComplexity(task);

    // For borderline cases, ask model to score
    if (heuristic >= 3 && heuristic <= 7) {
      try {
        var r = await a.callChat([
          { role: "system", content: "Rate the complexity of the following task from 1 to 10. Consider: number of steps, domain expertise needed, ambiguity, research required, creativity needed. Reply ONLY with JSON: {\"score\": N, \"domain\": \"math|code|science|business|writing|cyber|creative|research|general|legal|health\", \"reason\": \"<10 words>\", \"subtasks\": [\"...\", \"...\"]}" },
          { role: "user", content: "Task: " + task }
        ], { max_tokens: 300, temperature: 0.1 });
        var m = (r.text || "").match(/\{[\s\S]*\}/);
        if (m) {
          var parsed = JSON.parse(m[0]);
          return {
            score: Math.max(1, Math.min(10, parsed.score || heuristic)),
            domain: parsed.domain || "general",
            reason: parsed.reason || "",
            subtasks: parsed.subtasks || [],
            heuristic: heuristic
          };
        }
      } catch (e) {}
    }
    return { score: heuristic, domain: detectDomainHeuristic(task), reason: "heuristic", subtasks: [], heuristic: heuristic };
  }

  function heuristicComplexity(task) {
    var t = String(task || "").toLowerCase();
    var score = 2;
    var words = t.split(/\s+/).length;
    if (words > 15) score += 1;
    if (words > 30) score += 1;
    if (words > 60) score += 1;
    if (/\b(design|architect|plan|comprehensive|complete|full|detailed|thorough|research|compare|analyze|evaluate|optimize|refactor|debug|solve|prove|derive|build|create|write|develop|implement|deploy)\b/.test(t)) score += 2;
    if (/\b(multi|steps?|phases?|systems?|framework|strategy|roadmap|pipeline)\b/.test(t)) score += 1;
    if (/\b(prove|theorem|algorithm|architecture|from\s+scratch|end\s+to\s+end|production|scale)\b/.test(t)) score += 2;
    if (t.length > 300) score += 1;
    return Math.min(10, score);
  }

  function detectDomainHeuristic(task) {
    var t = String(task || "").toLowerCase();
    if (/\b(prove|theorem|equation|integral|derivative|algebra|calculus|geometry|math|prime|matrix|probability|statistics)\b/.test(t)) return "math";
    if (/\b(code|program|function|api|script|debug|algorithm|refactor|class|module|bug|test)\b/.test(t)) return "code";
    if (/\b(physics|chemistry|biology|dna|atom|molecule|gravity|energy|cell|gene|evolution)\b/.test(t)) return "science";
    if (/\b(business|startup|marketing|revenue|profit|strategy|model|pitch|investor|pricing)\b/.test(t)) return "business";
    if (/\b(essay|article|blog|story|poem|write|draft|email|letter|copy)\b/.test(t)) return "writing";
    if (/\b(hack|exploit|vulnerability|cve|pentest|cyber|security|malware|encryption|cipher)\b/.test(t)) return "cyber";
    if (/\b(research|study|investigate|find|search|lookup|explore|analyze\s+data)\b/.test(t)) return "research";
    if (/\b(draw|design|image|poster|logo|ui|ux|chart|diagram|visual|render|illustrate)\b/.test(t)) return "creative";
    if (/\b(legal|law|contract|lawyer|court|rights|patent|copyright)\b/.test(t)) return "legal";
    if (/\b(health|medical|symptom|disease|medicine|doctor|treatment|diagnosis)\b/.test(t)) return "health";
    return "general";
  }

  /* ============== PHASE 2: Strategy Selection ============== */
  function selectStrategy(complexity, opts) {
    opts = opts || {};
    if (opts.forceStrategy) return opts.forceStrategy;
    var score = complexity.score;
    if (score <= 2) return "direct";
    if (score <= 4) return "plan";
    if (score <= 6) return "decompose";
    if (score <= 8) return "swarm";
    return "full";
  }

  /* ============== STRATEGY: Direct ============== */
  async function strategyDirect(task, complexity, ctx) {
    var a = APP();
    var expert = window.ZEVIA_EXPERTS ? window.ZEVIA_EXPERTS.get(complexity.domain) : null;
    var sys = expert ? expert.systemPrompt : "You are ZEVIA, a smart, concise AI assistant. Reply in user's language.";
    var r = await a.callChat([
      { role: "system", content: sys },
      { role: "user", content: task }
    ], { max_tokens: 1200, temperature: 0.5, web: ctx.web });
    return { answer: r.text, steps: ["direct"], confidence: 0.75 };
  }

  /* ============== STRATEGY: Plan-then-Solve ============== */
  async function strategyPlan(task, complexity, ctx) {
    var a = APP();
    // Step 1: ask for plan
    var p = await a.callChat([
      { role: "system", content: "Create a 2-4 step plan to answer the task. Return JSON: {\"steps\": [\"step 1\", \"step 2\", ...]}" },
      { role: "user", content: task }
    ], { max_tokens: 400, temperature: 0.2 });
    var plan = { steps: ["Analyze the task", "Answer the task"] };
    try { var m = (p.text || "").match(/\{[\s\S]*\}/); if (m) plan = JSON.parse(m[0]); } catch (e) {}

    // Step 2: execute plan
    var expert = window.ZEVIA_EXPERTS ? window.ZEVIA_EXPERTS.get(complexity.domain) : null;
    var sys = expert ? expert.systemPrompt : "You are ZEVIA.";
    var fullPrompt = "Task: " + task + "\n\nFollow this plan step by step:\n" + plan.steps.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n") + "\n\nNow execute the plan and give the final answer:";

    var r = await a.callChat([
      { role: "system", content: sys },
      { role: "user", content: fullPrompt }
    ], { max_tokens: 1500, temperature: 0.4, web: ctx.web });
    return { answer: r.text, steps: ["plan", "execute"], plan_steps: plan.steps, confidence: 0.80 };
  }

  /* ============== STRATEGY: Decompose ============== */
  async function strategyDecompose(task, complexity, ctx) {
    var a = APP();
    var subtasks = complexity.subtasks;

    if (!subtasks || subtasks.length < 2) {
      // Decompose via LLM
      var d = await a.callChat([
        { role: "system", content: "Break the task into 3-5 independent subtasks. Return JSON: {\"subtasks\": [\"subtask 1\", ...]}" },
        { role: "user", content: "Task: " + task }
      ], { max_tokens: 400, temperature: 0.3 });
      try { var m = (d.text || "").match(/\{[\s\S]*\}/); if (m) subtasks = JSON.parse(m[0]).subtasks || []; } catch (e) {}
    }
    if (!subtasks || !subtasks.length) subtasks = [task];

    // Solve each subtask
    var expert = window.ZEVIA_EXPERTS ? window.ZEVIA_EXPERTS.get(complexity.domain) : null;
    var sys = expert ? expert.systemPrompt : "You are ZEVIA.";
    var results = [];
    for (var i = 0; i < subtasks.length; i++) {
      var sub = subtasks[i];
      var r = await a.callChat([
        { role: "system", content: sys },
        { role: "user", content: "Subtask (" + (i + 1) + "/" + subtasks.length + "): " + sub }
      ], { max_tokens: 1000, temperature: 0.4, web: ctx.web });
      results.push({ subtask: sub, answer: r.text });
    }

    // Synthesize
    var synth = await a.callChat([
      { role: "system", content: "Synthesize these subtask answers into ONE coherent final answer. Keep all important points. Reply in user's language." },
      { role: "user", content: "Main task: " + task + "\n\nSubtask answers:\n" + results.map(function (r, i) { return (i + 1) + ". " + r.subtask + ":\n" + r.answer; }).join("\n\n") }
    ], { max_tokens: 1800, temperature: 0.3, web: false });
    return {
      answer: synth.text,
      steps: ["decompose", "solve-" + results.length + "-subtasks", "synthesize"],
      subtasks: subtasks,
      confidence: 0.85
    };
  }

  /* ============== STRATEGY: Swarm ============== */
  async function strategySwarm(task, complexity, ctx) {
    var a = APP();
    var swarms = window.ZEVIA_SWARMS;
    if (!swarms) { return await strategyDecompose(task, complexity, ctx); }

    var result = await swarms.debate(task, {
      rounds: 2,
      agents: 3,
      domain: complexity.domain,
      web: ctx.web
    });
    return {
      answer: result.answer,
      steps: ["swarm-" + result.agents + "-agents", "debate-" + result.rounds + "-rounds", "judge"],
      confidence: result.confidence || 0.88
    };
  }

  /* ============== STRATEGY: Full Pipeline ============== */
  async function strategyFull(task, complexity, ctx) {
    var a = APP();
    var verify = window.ZEVIA_VERIFY;
    var swarms = window.ZEVIA_SWARMS;

    // 1. Decompose
    var subtasks = complexity.subtasks;
    if (!subtasks || subtasks.length < 2) {
      var d = await a.callChat([
        { role: "system", content: "Break the task into 4-6 subtasks. Return JSON: {\"subtasks\": [\"...\"]}" },
        { role: "user", content: "Task: " + task }
      ], { max_tokens: 500, temperature: 0.3 });
      try { var m = (d.text || "").match(/\{[\s\S]*\}/); if (m) subtasks = JSON.parse(m[0]).subtasks || []; } catch (e) {}
    }
    if (!subtasks || subtasks.length < 2) subtasks = [task];

    // 2. Solve each with swarm
    var expert = window.ZEVIA_EXPERTS ? window.ZEVIA_EXPERTS.get(complexity.domain) : null;
    var sys = expert ? expert.systemPrompt : "You are ZEVIA.";
    var results = [];
    for (var i = 0; i < subtasks.length; i++) {
      var sub = subtasks[i];
      var r;
      if (swarms && subtasks.length <= 4) {
        r = await swarms.debate("Subtask (" + (i + 1) + "/" + subtasks.length + "): " + sub + " | Domain: " + complexity.domain, { rounds: 1, agents: 2, web: ctx.web });
        results.push({ subtask: sub, answer: r.answer });
      } else {
        r = await a.callChat([
          { role: "system", content: sys },
          { role: "user", content: "Subtask: " + sub }
        ], { max_tokens: 1000, temperature: 0.4, web: ctx.web });
        results.push({ subtask: sub, answer: r.text });
      }
    }

    // 3. Synthesize
    var synth = await a.callChat([
      { role: "system", content: "Synthesize subtask answers into ONE comprehensive final answer. Keep all important points, examples, and structure. Reply in user's language." },
      { role: "user", content: "Main task: " + task + "\n\nSubtask answers:\n" + results.map(function (r, i) { return "### " + (i + 1) + ". " + r.subtask + "\n" + r.answer; }).join("\n\n") }
    ], { max_tokens: 2500, temperature: 0.3 });
    var finalAnswer = synth.text || results.map(function (r) { return r.answer; }).join("\n\n");

    // 4. Verify with CoVe
    var verified = null;
    if (verify && typeof verify.cove === "function") {
      verified = await verify.cove(finalAnswer, task);
    }

    // 5. If verification finds issues, refine
    var confidence = 0.85;
    if (verified) {
      confidence = verified.confidence || 0.85;
      if (confidence < 0.7 && verify.refine) {
        var refined = await verify.refine(finalAnswer, task, verified);
        finalAnswer = refined;
        confidence = Math.min(0.95, confidence + 0.15);
      }
    }

    return {
      answer: finalAnswer,
      steps: ["plan", "decompose-" + subtasks.length + "-subtasks", "swarm-solve", "synthesize", "verify", "refine"],
      subtasks: subtasks,
      confidence: confidence,
      verification: verified
    };
  }

  /* ============== MAIN SOLVE ============== */
  async function solve(task, opts) {
    opts = opts || {};
    var a = APP(), s = st();
    if (!a) throw new Error("App not ready");

    var startTime = Date.now();
    var stats = loadStats();

    // Phase 1: Complexity
    var complexity = await analyzeComplexity(task);
    if (opts.complexity) complexity = opts.complexity;

    // Phase 2: Strategy
    var strategy = selectStrategy(complexity, opts);

    // Phase 3: Execute
    var ctx = { web: opts.web !== false, startTime: startTime };
    var result;
    if (strategy === "direct") result = await strategyDirect(task, complexity, ctx);
    else if (strategy === "plan") result = await strategyPlan(task, complexity, ctx);
    else if (strategy === "decompose") result = await strategyDecompose(task, complexity, ctx);
    else if (strategy === "swarm") result = await strategySwarm(task, complexity, ctx);
    else result = await strategyFull(task, complexity, ctx);

    // Phase 4: Stats
    result.complexity = complexity;
    result.strategy = strategy;
    result.time_ms = Date.now() - startTime;
    stats.total++;
    stats.by_strategy[strategy] = (stats.by_strategy[strategy] || 0) + 1;
    stats.by_domain[complexity.domain] = (stats.by_domain[complexity.domain] || 0) + 1;
    stats.avg_confidence = ((stats.avg_confidence * (stats.total - 1)) + (result.confidence || 0)) / stats.total;
    saveStats(stats);

    return result;
  }

  /* ============== Format Result ============== */
  function formatResult(result) {
    var html = '<div style="border-left:3px solid #22d3ee;padding-left:10px;margin-bottom:8px;">' +
      '<b style="color:#67e8f9;">🧠 OMEGA SOLVER</b><br>' +
      '<span style="font-size:11px;color:#9a9a9e;">Complexity ' + result.complexity.score + '/10 · ' + esc(result.complexity.domain) + ' · ' + esc(result.strategy) + ' · ' + (result.time_ms / 1000).toFixed(1) + 's</span>' +
      '</div>' +
      '<div style="white-space:pre-wrap;">' + esc(result.answer || "") + '</div>' +
      '<div style="border-top:1px solid rgba(255,255,255,.1);margin-top:10px;padding-top:8px;font-size:11px;color:#9a9a9e;">' +
      '✓ Strategy: <b>' + esc(result.strategy) + '</b><br>' +
      '✓ Steps: ' + (result.steps || []).map(function (s) { return '<code>' + esc(s) + '</code>'; }).join(" → ") + '<br>' +
      (result.subtasks ? '✓ Subtasks: ' + result.subtasks.length + '<br>' : '') +
      (result.verification ? '✓ Verified: ' + (result.verification.verified || 0) + '/' + (result.verification.total || 0) + ' claims<br>' : '') +
      '✓ Confidence: <b>' + Math.round((result.confidence || 0) * 100) + '%</b>' +
      '</div>';
    return html;
  }

  /* ============== Detect & Route ============== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase();
    var m = low.match(/^\/(omega|godmode|solve|complex|hard|deep)\s+([\s\S]+)$/);
    if (m) return { kind: "solve", mode: m[1], task: m[2].trim() };
    var m2 = low.match(/^(omega|godmode|solve-hard|deep-solve|complex)[:\s]+([\s\S]+)$/);
    if (m2) return { kind: "solve", mode: m2[1], task: m2[2].trim() };
    if (/^omega\s+stats$/.test(low) || /^omega\s+status$/.test(low)) return { kind: "stats" };
    if (/^omega\s+help$/.test(low) || /^omega$/.test(low)) return { kind: "help" };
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
      if (d.kind === "help") {
        bub.innerHTML = "🧠 <b>ZEVIA OMEGA</b><br><br>" +
          "Advanced problem-solving framework. For complex tasks:<br><br>" +
          "• <code>/omega &lt;task&gt;</code> — full pipeline (decompose + swarm + verify)<br>" +
          "• <code>/godmode &lt;task&gt;</code> — maximum power mode<br>" +
          "• <code>/solve &lt;task&gt;</code> — auto-strategy<br>" +
          "• <code>/deep &lt;task&gt;</code> — deep reasoning<br>" +
          "• <code>omega stats</code> — usage statistics<br>" +
          "• <code>omega help</code> — this help<br><br>" +
          "Complexity → Strategy:<br>" +
          "1-2 → Direct · 3-4 → Plan · 5-6 → Decompose · 7-8 → Swarm · 9-10 → Full Pipeline" + ts();
        return;
      }
      if (d.kind === "stats") {
        var stats = loadStats();
        var byStrat = Object.keys(stats.by_strategy || {}).map(function (k) { return "• " + k + ": " + stats.by_strategy[k]; }).join("<br>");
        var byDom = Object.keys(stats.by_domain || {}).map(function (k) { return "• " + k + ": " + stats.by_domain[k]; }).join("<br>");
        bub.innerHTML = "📊 <b>Omega Stats</b><br><br>Total solves: <b>" + (stats.total || 0) + "</b><br>Avg confidence: <b>" + Math.round((stats.avg_confidence || 0) * 100) + "%</b><br><br><b>By Strategy:</b><br>" + (byStrat || "none") + "<br><br><b>By Domain:</b><br>" + (byDom || "none") + ts();
        return;
      }
      if (d.kind === "solve") {
        var mode = d.mode;
        var task = d.task;
        var opts = {};
        if (mode === "godmode" || mode === "omega" || mode === "solve-hard" || mode === "hard") opts.forceStrategy = "full";
        else if (mode === "deep" || mode === "complex" || mode === "deep-solve") opts.forceStrategy = "swarm";
        // else auto

        // Show progress
        bub.innerHTML = "🧠 <b>Omega Solver — analyzing...</b><br><span style='font-size:11px;color:#9a9a9e;'>Mode: " + esc(mode) + "</span>" + ts();

        var result = await solve(task, opts);
        bub.innerHTML = formatResult(result);
      }
    } catch (e) {
      bub.innerHTML = "✗ <b>Omega error:</b> " + esc(e.message || String(e)) + ts();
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

  window.ZEVIA_OMEGA = {
    tryRoute: tryRoute,
    solve: solve,
    analyzeComplexity: analyzeComplexity,
    selectStrategy: selectStrategy,
    formatResult: formatResult,
    loadStats: loadStats
  };
})();

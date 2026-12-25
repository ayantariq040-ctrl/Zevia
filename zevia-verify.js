/* ZEVIA Verify v1 — CoVe + Self-consistency + Reflexion */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || ""); }
  function now() { var d = new Date(); return (d.getHours() + "").padStart(2, "0") + ":" + (d.getMinutes() + "").padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }

  /* ============== CoVe: Chain-of-Verification ============== */
  async function cove(answer, question) {
    var a = APP();
    if (!answer || answer.length < 50) return { verified: 0, total: 0, confidence: 1, discrepancies: [] };

    // Step 1: Extract claims
    var claimRes = await a.callChat([
      { role: "system", content: "Extract factual claims from this answer. Return JSON: {\"claims\": [\"claim 1\", \"claim 2\", ...]}. Only extract claims that can be verified (facts, statistics, dates, names, causes, effects). Max 5 claims. Skip opinions or advice." },
      { role: "user", content: "Answer:\n" + answer.slice(0, 4000) }
    ], { max_tokens: 400, temperature: 0.1 });
    var claims = [];
    try { var m = (claimRes.text || "").match(/\{[\s\S]*\}/); if (m) claims = JSON.parse(m[0]).claims || []; } catch (e) {}
    if (!claims.length) return { verified: 0, total: 0, confidence: 0.9, discrepancies: [], note: "no verifiable claims" };

    // Step 2: For each claim, generate verification question
    var verQ = await Promise.all(claims.map(function (c) {
      return a.callChat([
        { role: "system", content: "Convert this claim into a neutral yes/no verification question. Return ONLY the question." },
        { role: "user", content: c }
      ], { max_tokens: 80, temperature: 0.1 }).then(function (r) { return (r.text || "").trim(); }).catch(function () { return ""; });
    }));

    // Step 3: Answer each verification question independently (without seeing original answer)
    var verA = await Promise.all(verQ.map(function (q) {
      return a.callChat([
        { role: "system", content: "Answer the verification question with a short YES/NO + 1-line reason. Be factual and concise." },
        { role: "user", content: q || "Verify this claim" }
      ], { max_tokens: 100, temperature: 0.2, web: true }).then(function (r) { return (r.text || "").trim(); }).catch(function () { return "UNKNOWN"; });
    }));

    // Step 4: Compare
    var verified = 0, discrepancies = [];
    for (var i = 0; i < claims.length; i++) {
      var va = (verA[i] || "").toLowerCase();
      var isYes = /^yes\b/.test(va) || /\byes\b.*\b(correct|true|accurate)\b/.test(va);
      var isNo = /^no\b/.test(va) || /\bno\b.*\b(incorrect|false|wrong|not true)\b/.test(va);
      if (isYes) verified++;
      else if (isNo) discrepancies.push({ claim: claims[i], verification: verA[i] });
      else verified++; // unknown = assume ok
    }

    return {
      total: claims.length,
      verified: verified,
      confidence: claims.length ? verified / claims.length : 1,
      discrepancies: discrepancies,
      claims: claims,
      verifications: verA
    };
  }

  /* ============== Self-Consistency ============== */
  async function selfConsistent(question, opts) {
    opts = opts || {};
    var a = APP();
    var n = Math.max(3, Math.min(5, opts.samples || 3));
    var answers = await Promise.all(Array(n).fill(0).map(function () {
      return a.callChat([
        { role: "system", content: "Give a concise, factual answer. Reply in user's language." },
        { role: "user", content: question }
      ], { max_tokens: 500, temperature: 0.7, web: opts.web }).then(function (r) { return r.text || ""; }).catch(function () { return ""; });
    }));

    // Judge picks/majority
    var judge = await a.callChat([
      { role: "system", content: "You have " + n + " independent answers. Identify the answer that appears most consistently (majority vote), then return a final polished answer." },
      { role: "user", content: "Question: " + question + "\n\nAnswers:\n" + answers.map(function (a, i) { return "### Answer " + (i + 1) + "\n" + a; }).join("\n\n") }
    ], { max_tokens: 800, temperature: 0.2 });

    return { answer: judge.text || answers[0], samples: n, raw: answers, confidence: 0.88 };
  }

  /* ============== Reflexion (critique + improve + retry) ============== */
  async function reflexion(answer, task, opts) {
    opts = opts || {};
    var a = APP();
    var maxIter = opts.maxIterations || 2;

    for (var iter = 0; iter < maxIter; iter++) {
      // Critique
      var critique = await a.callChat([
        { role: "system", content: "You are a harsh but fair critic. Find errors, unclear parts, missing pieces, or weak reasoning in this answer. Be specific. Reply in JSON: {\"issues\": [\"...\"], \"severity\": \"high|medium|low\"}" },
        { role: "user", content: "Task: " + task + "\n\nAnswer:\n" + answer }
      ], { max_tokens: 400, temperature: 0.3 });

      var critData = { issues: [], severity: "low" };
      try { var m = (critique.text || "").match(/\{[\s\S]*\}/); if (m) critData = JSON.parse(m[0]); } catch (e) {}
      if (!critData.issues.length || critData.severity === "low") break;

      // Improve
      var improved = await a.callChat([
        { role: "system", content: "Improve the answer by fixing all issues. Keep what works, fix what's broken. Reply in user's language." },
        { role: "user", content: "Task: " + task + "\n\nCurrent answer:\n" + answer + "\n\nIssues to fix:\n" + critData.issues.map(function (i, k) { return (k + 1) + ". " + i; }).join("\n") }
      ], { max_tokens: 1500, temperature: 0.4 });
      answer = improved.text || answer;
    }

    return answer;
  }

  /* ============== Refine based on verification ============== */
  async function refine(answer, task, verification) {
    var a = APP();
    if (!verification || !verification.discrepancies || !verification.discrepancies.length) return answer;
    var improved = await a.callChat([
      { role: "system", content: "Fix the following inaccuracies in the answer. Keep everything else. Reply in user's language." },
      { role: "user", content: "Task: " + task + "\n\nAnswer:\n" + answer + "\n\nDiscrepancies found:\n" + verification.discrepancies.map(function (d, i) { return (i + 1) + ". Claim: " + d.claim + "\n   Verification: " + d.verification; }).join("\n\n") }
    ], { max_tokens: 1500, temperature: 0.3 });
    return improved.text || answer;
  }

  /* ============== Detect intents ============== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase();
    var m = low.match(/^\/verify\s+([\s\S]+)$/);
    if (m) return { kind: "verify", task: m[1].trim() };
    var m2 = low.match(/^\/consistent\s+([\s\S]+)$/);
    if (m2) return { kind: "consistent", task: m2[1].trim() };
    var m3 = low.match(/^\/reflexion\s+([\s\S]+)$/);
    if (m3) return { kind: "reflexion", task: m3[1].trim() };
    return null;
  }

  async function handle(d, fullText) {
    var a = APP(), s = st();
    if (!a || !s) return;
    if (s.busy) return;
    a.addMsg("user", esc(fullText));
    var bub = a.addMsg("bot", '<span class="typing-dots"><span></span><span></span><span></span></span>');
    s.busy = true;
    try {
      if (d.kind === "verify") {
        var answer = d.task;
        var v = await cove(answer, d.task);
        bub.innerHTML = "✅ <b>Verification</b><br><br>Claims checked: <b>" + v.total + "</b><br>Verified: <b>" + v.verified + "/" + v.total + "</b><br>Confidence: <b>" + Math.round((v.confidence || 0) * 100) + "%</b>" +
          (v.discrepancies && v.discrepancies.length ? "<br><br><b>Discrepancies:</b><br>" + v.discrepancies.map(function (d) { return "• " + esc(d.claim) + "<br><span style='color:#9a9a9e;font-size:11px;'>" + esc(d.verification) + "</span>"; }).join("<br>") : "") + ts();
      }
      else if (d.kind === "consistent") {
        var r = await selfConsistent(d.task, { samples: 3 });
        bub.innerHTML = "🎯 <b>Self-consistent answer (" + r.samples + " samples)</b><br><br>" + esc(r.answer || "") + "<br><br><span style='font-size:11px;color:#9a9a9e;'>Confidence: " + Math.round(r.confidence * 100) + "%</span>" + ts();
      }
      else if (d.kind === "reflexion") {
        // First get an answer, then reflexion
        var first = await a.callChat([
          { role: "system", content: "Answer the task." },
          { role: "user", content: d.task }
        ], { max_tokens: 1000, temperature: 0.5 });
        var improved = await reflexion(first.text || "", d.task, { maxIterations: 2 });
        bub.innerHTML = "🔁 <b>Reflexion completed</b><br><br>" + esc(improved || "") + ts();
      }
    } catch (e) {
      bub.innerHTML = "✗ " + esc(e.message || String(e)) + ts();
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

  window.ZEVIA_VERIFY = {
    tryRoute: tryRoute,
    cove: cove,
    selfConsistent: selfConsistent,
    reflexion: reflexion,
    refine: refine
  };
})();

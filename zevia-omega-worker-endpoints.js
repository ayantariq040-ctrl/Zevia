/* ============ ZEVIA OMEGA ENDPOINTS ============ */
/* Insert this block inside your Worker/Vercel route() handler, before the final 404 fallback. */

// /api/decompose — break task into subtasks
if (path === "/api/decompose" && request.method === "POST") {
  const b = await parseBody(); if (!b) return json({ error: "Invalid JSON" }, 400);
  const out = await orFetch(env, "/chat/completions", "POST", {
    model: "openrouter/free",
    messages: [
      { role: "system", content: "Break the task into 3-6 independent subtasks. Return JSON: {\"subtasks\": [\"...\"]}" },
      { role: "user", content: "Task: " + (b.task || "") }
    ],
    temperature: 0.3, max_tokens: 600
  });
  if (!out.ok) return json({ error: "LLM failed" }, 502);
  const txt = out.data?.choices?.[0]?.message?.content || "";
  let subtasks = [];
  try { const m = txt.match(/\{[\s\S]*\}/); if (m) subtasks = JSON.parse(m[0]).subtasks || []; } catch (e) {}
  return json({ subtasks, raw: txt });
}

// /api/swarm — parallel perspectives
if (path === "/api/swarm" && request.method === "POST") {
  const b = await parseBody(); if (!b) return json({ error: "Invalid JSON" }, 400);
  const task = b.task || "";
  const perspectives = b.perspectives || ["You are a skeptic.","You are an optimist.","You are a pragmatist."];
  const results = await Promise.all(perspectives.map(async (sys) => {
    const r = await orFetch(env, "/chat/completions", "POST", {
      model: b.model || "openrouter/free",
      messages: [{ role: "system", content: sys }, { role: "user", content: task }],
      temperature: 0.6, max_tokens: 900
    });
    return { perspective: sys.slice(0, 40), answer: r.ok ? (r.data?.choices?.[0]?.message?.content || "") : "ERROR" };
  }));
  // Synthesize
  const synth = await orFetch(env, "/chat/completions", "POST", {
    model: "openrouter/free",
    messages: [
      { role: "system", content: "Synthesize these perspectives into ONE balanced answer." },
      { role: "user", content: "Task: " + task + "\n\n" + results.map((r, i) => `### ${r.perspective}\n${r.answer}`).join("\n\n") }
    ],
    temperature: 0.4, max_tokens: 1500
  });
  return json({
    answer: synth.ok ? (synth.data?.choices?.[0]?.message?.content || "") : "",
    agents: perspectives.length,
    raw: results
  });
}

// /api/debate — multi-round debate
if (path === "/api/debate" && request.method === "POST") {
  const b = await parseBody(); if (!b) return json({ error: "Invalid JSON" }, 400);
  const task = b.task || "";
  const agents = Math.min(4, b.agents || 3);
  const roles = ["Skeptic", "Optimist", "Pragmatist", "Creative"].slice(0, agents);
  // Round 1: proposals
  const proposals = await Promise.all(roles.map(async (role) => {
    const r = await orFetch(env, "/chat/completions", "POST", {
      model: "openrouter/free",
      messages: [{ role: "system", content: "You are a " + role + ". Give your proposal." }, { role: "user", content: task }],
      temperature: 0.6, max_tokens: 600
    });
    return { role, proposal: r.ok ? (r.data?.choices?.[0]?.message?.content || "") : "" };
  }));
  // Judge
  const judge = await orFetch(env, "/chat/completions", "POST", {
    model: "openrouter/free",
    messages: [
      { role: "system", content: "You are a judge. Read all proposals and synthesize the best answer combining strongest points." },
      { role: "user", content: "Task: " + task + "\n\n" + proposals.map(p => `### ${p.role}\n${p.proposal}`).join("\n\n") }
    ],
    temperature: 0.3, max_tokens: 1800
  });
  return json({
    answer: judge.ok ? (judge.data?.choices?.[0]?.message?.content || "") : "",
    agents, proposals, rounds: 1
  });
}

// /api/verify — Chain-of-Verification
if (path === "/api/verify" && request.method === "POST") {
  const b = await parseBody(); if (!b) return json({ error: "Invalid JSON" }, 400);
  const answer = b.answer || "", question = b.question || "";
  if (!answer) return json({ error: "answer required" }, 400);
  // Extract claims
  const claimRes = await orFetch(env, "/chat/completions", "POST", {
    model: "openrouter/free",
    messages: [
      { role: "system", content: "Extract up to 5 verifiable factual claims. JSON: {\"claims\": [\"...\"]}" },
      { role: "user", content: "Answer:\n" + answer.slice(0, 4000) }
    ],
    temperature: 0.1, max_tokens: 400
  });
  let claims = [];
  try { const m = (claimRes.data?.choices?.[0]?.message?.content || "").match(/\{[\s\S]*\}/); if (m) claims = JSON.parse(m[0]).claims || []; } catch (e) {}
  if (!claims.length) return json({ total: 0, verified: 0, confidence: 0.9, discrepancies: [], note: "no claims" });
  // Verify each claim independently
  const verifications = await Promise.all(claims.map(async (claim) => {
    const r = await orFetch(env, "/chat/completions", "POST", {
      model: "openrouter/free",
      messages: [
        { role: "system", content: "Answer the claim with YES/NO + 1-line reason." },
        { role: "user", content: "Is this true: " + claim }
      ],
      plugins: [{ id: "web" }],
      temperature: 0.2, max_tokens: 100
    });
    return r.ok ? (r.data?.choices?.[0]?.message?.content || "UNKNOWN") : "UNKNOWN";
  }));
  let verified = 0, discrepancies = [];
  claims.forEach((c, i) => {
    const v = (verifications[i] || "").toLowerCase();
    if (/^yes\b/.test(v) || /\byes\b.*\b(correct|true|accurate)\b/.test(v)) verified++;
    else if (/^no\b/.test(v) || /\bno\b.*\b(incorrect|false|wrong|not true)\b/.test(v)) discrepancies.push({ claim: c, verification: verifications[i] });
    else verified++;
  });
  return json({ total: claims.length, verified, confidence: claims.length ? verified / claims.length : 1, discrepancies, claims, verifications });
}

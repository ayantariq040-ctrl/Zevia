/* ZEVIA Toolsmith v1 — Self-creating capabilities when tools don't exist */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || ""); }
  function now() { var d = new Date(); return (d.getHours() + "").padStart(2, "0") + ":" + (d.getMinutes() + "").padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  var DOTS = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  var STORE_KEY = "zevia_custom_tools";
  function loadTools() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || "[]") || []; } catch (e) { return []; } }
  function saveTools(list) { try { localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(-30))); } catch (e) {} }

  /* ============== Create new tool ============== */
  async function createTool(description) {
    var a = APP();
    // 1. Ask LLM to write a self-contained JS function
    var gen = await a.callChat([
      { role: "system", content: "You are a JavaScript tool writer. Write a self-contained, ES5-compatible function that solves the given need. The function must be sync and pure (no external calls unless specified). Return ONLY valid JavaScript: `function tool(input) { ... return result; }`. No markdown, no explanation, no imports." },
      { role: "user", content: "Need: " + description }
    ], { max_tokens: 800, temperature: 0.2 });

    var code = (gen.text || "").trim();
    code = code.replace(/^```(?:javascript|js)?\s*/i, "").replace(/```\s*$/, "").trim();

    if (!code || !/^function\s+tool\b/.test(code)) {
      // Try to extract
      var m = code.match(/function\s+tool\s*\([\s\S]*\}/);
      if (m) code = m[0]; else throw new Error("Generated code is not a valid tool function");
    }

    // 2. Test in sandbox via Worker (or direct eval in a try/catch)
    var testInput = extractTestInput(description);
    var test;
    try {
      // Use worker sandbox
      if (a.useWorker && a.useWorker()) {
        var testRes = await fetch(a.state.workerUrl.replace(/\/$/, "") + "/api/sandbox", {
          method: "POST",
          headers: a.workerHeaders(),
          body: JSON.stringify({ language: "javascript", code: code + "\nconsole.log(JSON.stringify(tool(" + JSON.stringify(testInput) + ")));" })
        });
        var d = await testRes.json();
        test = { ok: d.ok && !d.stderr, output: d.stdout || "", error: d.stderr || "" };
      } else {
        // Fallback: eval in isolated function
        var fn = new Function(code + "; return tool;");
        var tool = fn();
        var out = tool(testInput);
        test = { ok: true, output: JSON.stringify(out), error: "" };
      }
    } catch (e) {
      test = { ok: false, output: "", error: e.message };
    }

    if (!test.ok) throw new Error("Tool test failed: " + test.error);

    // 3. Save
    var tool = {
      id: "tool_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      name: description.slice(0, 40),
      description: description,
      code: code,
      testInput: testInput,
      testOutput: test.output,
      ts: Date.now()
    };
    var list = loadTools(); list.push(tool); saveTools(list);

    return { tool: tool, test: test };
  }

  function extractTestInput(description) {
    // Very simple heuristic - just pass a number or string
    if (/number|count|sum|average/i.test(description)) return 42;
    if (/text|string|word|character/i.test(description)) return "hello world";
    if (/list|array|items/i.test(description)) return [1, 2, 3, 4, 5];
    return 42;
  }

  /* ============== Use an existing custom tool ============== */
  async function useTool(toolId, input) {
    var list = loadTools();
    var tool = list.filter(function (t) { return t.id === toolId || t.name === toolId; })[0];
    if (!tool) throw new Error("Tool not found: " + toolId);

    // Use worker sandbox to run it
    var a = APP();
    if (a.useWorker && a.useWorker()) {
      var testRes = await fetch(a.state.workerUrl.replace(/\/$/, "") + "/api/sandbox", {
        method: "POST",
        headers: a.workerHeaders(),
        body: JSON.stringify({ language: "javascript", code: tool.code + "\nconsole.log(JSON.stringify(tool(" + JSON.stringify(input) + ")));" })
      });
      var d = await testRes.json();
      if (!d.ok) throw new Error("Tool execution failed: " + (d.stderr || d.error));
      try { return JSON.parse((d.stdout || "").trim()); } catch (e) { return d.stdout; }
    }
    // Fallback: eval locally
    var fn = new Function(tool.code + "; return tool;");
    var tfn = fn();
    return tfn(input);
  }

  /* ============== Detect & Route ============== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase();
    if (/^(?:tools?|custom\s+tools?|my\s+tools?)$/.test(low)) return { kind: "list" };
    var mCreate = low.match(/^(?:create\s+tool|make\s+tool|build\s+tool|new\s+tool)[:\s]+(.+)$/);
    if (mCreate) return { kind: "create", desc: mCreate[1].trim() };
    var mUse = low.match(/^(?:use\s+tool|run\s+tool)[:\s]+([^\s]+)\s+([\s\S]+)$/);
    if (mUse) return { kind: "use", id: mUse[1], input: mUse[2].trim() };
    var mDel = low.match(/^(?:delete\s+tool)[:\s]+(.+)$/);
    if (mDel) return { kind: "delete", id: mDel[1].trim() };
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
      if (d.kind === "list") {
        var tools = loadTools();
        if (!tools.length) { bub.innerHTML = "🔧 Koi custom tool nahi. <code>create tool: name - description</code> se bana sakte hain." + ts(); return; }
        bub.innerHTML = "🔧 <b>Custom Tools (" + tools.length + ")</b><br>" + tools.map(function (t) {
          return "• <b>" + esc(t.name) + "</b> (<code>" + esc(t.id.slice(0, 8)) + "</code>)<br><span style='font-size:11px;color:#9a9a9e;'>" + esc(t.description) + "</span>";
        }).join("<br>") + "<br><br><span style='font-size:11px;color:#9a9a9e;'>Use: <code>use tool &lt;id&gt; &lt;input&gt;</code></span>" + ts();
      }
      else if (d.kind === "create") {
        bub.innerHTML = "🔧 <b>Creating tool...</b><br>" + esc(d.desc) + ts();
        var res = await createTool(d.desc);
        bub.innerHTML = "✅ <b>Tool created:</b> " + esc(res.tool.name) + "<br><span style='font-size:11px;color:#9a9a9e;'>ID: " + esc(res.tool.id) + "</span><br><br><b>Test:</b> " + esc(res.test.output.slice(0, 200)) + "<br><br><b>Code:</b><br><code style='font-size:11px;background:rgba(255,255,255,.08);padding:6px 8px;border-radius:8px;display:block;white-space:pre-wrap;max-height:120px;overflow:auto;'>" + esc(res.tool.code) + "</code>" + ts();
      }
      else if (d.kind === "use") {
        var result = await useTool(d.id, d.input);
        bub.innerHTML = "🔧 <b>Tool result:</b><br>" + esc(typeof result === "string" ? result : JSON.stringify(result, null, 2)) + ts();
      }
      else if (d.kind === "delete") {
        var list2 = loadTools().filter(function (t) { return t.id !== d.id && t.name !== d.id; });
        saveTools(list2);
        bub.innerHTML = "🗑 Tool deleted." + ts();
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

  window.ZEVIA_TOOLSMITH = {
    tryRoute: tryRoute,
    createTool: createTool,
    useTool: useTool,
    listTools: loadTools
  };
})();

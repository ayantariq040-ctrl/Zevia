/* ZEVIA Studio v1 — 3D + Documents + Games + Data + ML */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || "").replace(/[&<>"']/g, function(c) { return ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]); }); }
  function now() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  var DOTS = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  function wrapHTML(body, scripts, style) {
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<style>*{box-sizing:border-box}body{margin:0;background:#0a0c12;color:#eef;font-family:-apple-system,sans-serif;padding:14px}' +
      (style || '') + '</style>' + (scripts || '') + '</head><body>' + body + '</body></html>';
  }

  function extractCode(text, lang) {
    var re = new RegExp("```" + lang + "\\s*\\n([\\s\\S]*?)```", "i");
    var m = text.match(re);
    if (m) return m[1].trim();
    var i = text.search(/<!DOCTYPE|<html|<\?xml/i);
    return i >= 0 ? text.slice(i).trim() : text.trim();
  }

  /* 1. THREE.JS 3D SCENE */
  async function build3DScene(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE HTML with Three.js interactive 3D scene.\n- Three.js CDN: https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js\n- OrbitControls: https://cdn.jsdelivr.net/npm/three@0.160.0/examples/js/controls/OrbitControls.js\n- Dark bg #0a0c12 + RGB neon\n- Drag rotate, wheel zoom, touch\n- Responsive, lighting, glow\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "3D: " + prompt }
    ], { max_tokens: 3500, temperature: 0.6 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("3D scene generation failed");
    a.pushArtifact("html", html, "3D — " + prompt.slice(0, 32), "3D Scene");
    return html;
  }

  /* 2. OPENSCAD CAD */
  async function buildOpenSCAD(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate OpenSCAD code. Parameters at top. Reusable modules. Comments. Watertight printable. Return ONLY SCAD in ```openscad block" },
      { role: "user", content: "CAD: " + prompt }
    ], { max_tokens: 1500, temperature: 0.5 });
    var scad = extractCode(r.text, "openscad") || r.text.trim();
    var safeScad = scad.replace(/<\/script>/g, '<\\/script>');
    var html = wrapHTML(
      '<div style="display:flex;flex-direction:column;height:100vh;padding:0"><div style="flex:1;overflow:auto;padding:14px"><pre style="background:#000;color:#7ee787;padding:12px;border-radius:10px;font-size:12px;white-space:pre-wrap">' + esc(scad) + '</pre></div><div style="padding:10px;border-top:1px solid #222;display:flex;gap:8px"><button id="dl" style="flex:1;padding:10px;background:#22d3ee;color:#03121a;border:none;border-radius:10px;font-weight:700">⬇ Download .scad</button><button id="cp" style="flex:1;padding:10px;background:#232326;color:#fff;border:1px solid #444;border-radius:10px;font-weight:700">📋 Copy</button></div></div>',
      '<script>document.getElementById("dl").onclick=function(){var b=new Blob([' + JSON.stringify(safeScad) + '],{type:"text/plain"});var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="design.scad";a.click()};document.getElementById("cp").onclick=function(){navigator.clipboard.writeText(' + JSON.stringify(safeScad) + ');this.textContent="✓ Copied"};<\/script>'
    );
    a.pushArtifact("html", html, "OpenSCAD — " + prompt.slice(0, 30), "CAD");
    return scad;
  }

  /* 3. STL EXPORT */
  async function buildSTL(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "COMPLETE HTML creating 3D object + STL export.\n- Three.js: https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js\n- STLExporter: https://cdn.jsdelivr.net/npm/three@0.160.0/examples/js/exporters/STLExporter.js\n- Preview + download .stl button\n- Return ONLY HTML in ```html" },
      { role: "user", content: "STL: " + prompt }
    ], { max_tokens: 3000, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("STL generation failed");
    a.pushArtifact("html", html, "STL — " + prompt.slice(0, 32), "3D Print");
    return html;
  }

  /* 4. PDF */
  async function buildPDF(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "COMPLETE HTML creating PDF via jsPDF.\n- jsPDF: https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js\n- Beautiful design (margins, headings, tables)\n- Download button\n- Return ONLY HTML in ```html" },
      { role: "user", content: "PDF: " + prompt }
    ], { max_tokens: 3000, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("PDF generation failed");
    a.pushArtifact("html", html, "PDF — " + prompt.slice(0, 32), "Document");
    return html;
  }

  /* 5. DOCX */
  async function buildDOCX(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "COMPLETE HTML creating .docx via docx.js.\n- docx: https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js\n- Packer.toBlob + download button\n- Return ONLY HTML in ```html" },
      { role: "user", content: "Word doc: " + prompt }
    ], { max_tokens: 3000, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("DOCX failed");
    a.pushArtifact("html", html, "DOCX — " + prompt.slice(0, 32), "Document");
    return html;
  }

  /* 6. XLSX */
  async function buildXLSX(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "COMPLETE HTML creating .xlsx via SheetJS.\n- SheetJS: https://cdn.sheetjs.com/xlsx-0.20.2/package/dist/xlsx.full.min.js\n- XLSX.utils.aoa_to_sheet\n- Download button\n- Return ONLY HTML in ```html" },
      { role: "user", content: "Excel: " + prompt }
    ], { max_tokens: 3000, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("XLSX failed");
    a.pushArtifact("html", html, "XLSX — " + prompt.slice(0, 32), "Document");
    return html;
  }

  /* 7. PPTX */
  async function buildPPTX(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "COMPLETE HTML creating .pptx via PptxGenJS.\n- PptxGenJS: https://cdn.jsdelivr.net/gh/gitbrent/PptxGenJS@3.12.0/dist/pptxgen.bundle.js\n- Multiple slides, beautiful design\n- Download button\n- Return ONLY HTML in ```html" },
      { role: "user", content: "Presentation: " + prompt }
    ], { max_tokens: 3500, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("PPTX failed");
    a.pushArtifact("html", html, "PPTX — " + prompt.slice(0, 32), "Presentation");
    return html;
  }

  /* 8. CSV ANALYZER */
  async function analyzeCSV(csvText, prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "COMPLETE HTML data dashboard.\n- PapaParse: https://cdn.jsdelivr.net/npm/papaparse@5.4.1/papaparse.min.js\n- Chart.js: https://cdn.jsdelivr.net/npm/chart.js\n- Parse CSV, table view, charts, stats\n- Dark RGB theme\n- Return ONLY HTML in ```html. Embed CSV data." },
      { role: "user", content: "CSV:\n" + csvText.slice(0, 4000) + "\n\nAnalysis: " + (prompt || "analyze") }
    ], { max_tokens: 4000, temperature: 0.4 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("Analysis failed");
    a.pushArtifact("html", html, "Data Dashboard", "Analytics");
    return html;
  }

  /* 9. 2D GAME (Phaser) */
  async function build2DGame(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE playable 2D game with Phaser 3.\n- Phaser CDN: https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js\n- Game loop: score, levels, restart\n- Keyboard + touch controls\n- Graphics via Phaser.Graphics/shapes/emojis (no external images)\n- Dark RGB neon aesthetic\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "2D game: " + prompt }
    ], { max_tokens: 3500, temperature: 0.6 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("2D game generation failed");
    a.pushArtifact("html", html, "2D Game — " + prompt.slice(0, 30), "Game");
    return html;
  }

  /* 10. 3D GAME (Three.js + physics) */
  async function build3DGame(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE playable 3D game.\n- Three.js: https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js\n- cannon-es: https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.min.js\n- FPS or third-person controls (WASD + mouse/touch)\n- Physics (gravity, collision)\n- Score/win/lose conditions\n- Neon RGB aesthetic\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "3D game: " + prompt }
    ], { max_tokens: 4500, temperature: 0.6 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("3D game generation failed");
    a.pushArtifact("html", html, "3D Game — " + prompt.slice(0, 30), "Game");
    return html;
  }

  /* 11. WebXR AR/VR */
  async function buildWebXR(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE WebXR experience.\n- Three.js + WebXR API\n- Detect AR/VR support (navigator.xr)\n- 'Enter VR'/'Enter AR' buttons with fallback\n- 3D scene fitting VR/AR\n- Fallback 3D preview\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "WebXR: " + prompt }
    ], { max_tokens: 3000, temperature: 0.6 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("WebXR generation failed");
    a.pushArtifact("html", html, "WebXR — " + prompt.slice(0, 30), "AR/VR");
    return html;
  }

  /* 12. MERMAID DIAGRAM */
  async function buildMermaid(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE HTML with Mermaid diagram.\n- Mermaid CDN: https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js\n- Dark theme\n- Diagram based on prompt\n- Download SVG + PNG buttons\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "Diagram: " + prompt }
    ], { max_tokens: 2000, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("Diagram generation failed");
    a.pushArtifact("html", html, "Diagram — " + prompt.slice(0, 30), "Diagram");
    return html;
  }

  /* 13. ML TRAINING SCRIPT */
  async function buildMLScript(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE ready-to-run ML training script. Include:\n- Imports\n- Dataset loading (HuggingFace or synthetic)\n- Model definition\n- Training loop with progress\n- Evaluation metrics\n- Save/load model\n- Colab-ready Python\n- Comments\n- Return ONLY Python code in ```python code block" },
      { role: "user", content: "ML task: " + prompt }
    ], { max_tokens: 3000, temperature: 0.5 });
    var code = extractCode(r.text, "python") || r.text.trim();
    var safeCode = code.replace(/<\/script>/g, '<\\/script>');
    var html = wrapHTML(
      '<div style="display:flex;flex-direction:column;height:100vh;padding:0"><div style="flex:1;overflow:auto;padding:14px"><pre style="background:#000;color:#7ee787;padding:12px;border-radius:10px;font-size:11.5px;white-space:pre-wrap">' + esc(code) + '</pre></div><div style="padding:10px;border-top:1px solid #222;display:flex;gap:8px"><button id="dl" style="flex:1;padding:10px;background:#22d3ee;color:#03121a;border:none;border-radius:10px;font-weight:700">⬇ Download .py</button><button id="cp" style="flex:1;padding:10px;background:#232326;color:#fff;border:1px solid #444;border-radius:10px;font-weight:700">📋 Copy</button></div></div>',
      '<script>document.getElementById("dl").onclick=function(){var b=new Blob([' + JSON.stringify(safeCode) + '],{type:"text/plain"});var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="train.py";a.click()};document.getElementById("cp").onclick=function(){navigator.clipboard.writeText(' + JSON.stringify(safeCode) + ');this.textContent="✓ Copied"};<\/script>'
    );
    a.pushArtifact("html", html, "ML Script — " + prompt.slice(0, 30), "ML");
    return code;
  }

  /* 14. CHORDS / MUSIC */
  async function buildChords(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE HTML interactive chord progression player.\n- Web Audio API for chord tones\n- 4-8 chord progression\n- Play each chord individually\n- Play all sequence\n- Show note names\n- Simple piano-like UI\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "Chord progression: " + prompt }
    ], { max_tokens: 2500, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("Chords generation failed");
    a.pushArtifact("html", html, "Chords — " + prompt.slice(0, 30), "Music");
    return html;
  }

  /* 15. RESUME / INVOICE / LETTER TEMPLATES */
  async function buildTemplate(kind, prompt) {
    var a = APP();
    var descriptions = {
      resume: "Beautiful modern resume with Name/Contact, Summary, Experience, Education, Skills, Projects. PDF downloadable via jsPDF.",
      invoice: "Professional invoice: business info, client info, line items table, totals, tax, payment details. PDF via jsPDF.",
      letter: "Formal letter with proper formatting. PDF via jsPDF."
    };
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE HTML that creates a " + kind + " PDF using jsPDF. " + (descriptions[kind] || "") + "\n- jsPDF CDN: https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js\n- Beautiful design, proper typography\n- Download button\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: kind + " details: " + prompt }
    ], { max_tokens: 3000, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error(kind + " generation failed");
    a.pushArtifact("html", html, kind.toUpperCase() + " — " + prompt.slice(0, 30), "Document");
    return html;
  }

  /* 16. CHART BUILDER (data) */
  async function buildChart(prompt) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "Generate COMPLETE HTML with Chart.js visualization.\n- Chart.js: https://cdn.jsdelivr.net/npm/chart.js\n- Create chart based on prompt\n- Beautiful dark RGB theme\n- Responsive\n- Include data table below\n- Return ONLY HTML in ```html code block" },
      { role: "user", content: "Chart: " + prompt }
    ], { max_tokens: 2500, temperature: 0.5 });
    var html = extractCode(r.text, "html");
    if (!html) throw new Error("Chart generation failed");
    a.pushArtifact("html", html, "Chart — " + prompt.slice(0, 30), "Chart");
    return html;
  }

  /* ========== DETECT & ROUTE ========== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase(), m;
    if ((m = low.match(/^3d\s+game\s+([\s\S]+)$/))) return { kind: "game3d", task: m[1].trim() };
    if ((m = low.match(/^2d\s+game\s+([\s\S]+)$/))) return { kind: "game2d", task: m[1].trim() };
    if ((m = low.match(/^3d\s+([\s\S]+)$/))) return { kind: "scene3d", task: m[1].trim() };
    if ((m = low.match(/^stl\s+([\s\S]+)$/))) return { kind: "stl", task: m[1].trim() };
    if ((m = low.match(/^(?:cad|openscad)\s+([\s\S]+)$/))) return { kind: "cad", task: m[1].trim() };
    if ((m = low.match(/^pdf\s+([\s\S]+)$/))) return { kind: "pdf", task: m[1].trim() };
    if ((m = low.match(/^(?:docx|word\s+doc(?:ument)?)\s+([\s\S]+)$/))) return { kind: "docx", task: m[1].trim() };
    if ((m = low.match(/^(?:xlsx|excel)\s+([\s\S]+)$/))) return { kind: "xlsx", task: m[1].trim() };
    if ((m = low.match(/^(?:pptx|slides?|presentation)\s+([\s\S]+)$/))) return { kind: "pptx", task: m[1].trim() };
    if ((m = low.match(/^analyze\s+csv[:\s]+([\s\S]+)$/))) return { kind: "csv", task: m[1].trim() };
    if ((m = low.match(/^(?:webxr|ar|vr)\s+([\s\S]+)$/))) return { kind: "webxr", task: m[1].trim() };
    if ((m = low.match(/^diagram\s+([\s\S]+)$/))) return { kind: "diagram", task: m[1].trim() };
    if ((m = low.match(/^(?:ml|train)\s+([\s\S]+)$/))) return { kind: "ml", task: m[1].trim() };
    if ((m = low.match(/^(?:chords?|music)\s+([\s\S]+)$/))) return { kind: "chords", task: m[1].trim() };
    if ((m = low.match(/^resume\s+([\s\S]+)$/))) return { kind: "resume", task: m[1].trim() };
    if ((m = low.match(/^invoice\s+([\s\S]+)$/))) return { kind: "invoice", task: m[1].trim() };
    if ((m = low.match(/^letter\s+([\s\S]+)$/))) return { kind: "letter", task: m[1].trim() };
    if ((m = low.match(/^chart\s+([\s\S]+)$/))) return { kind: "chart", task: m[1].trim() };
    return null;
  }

  async function handle(d, fullText) {
    var a = APP(), s = st();
    if (!a || !s || s.busy) return;
    a.addMsg("user", esc(fullText));
    var bub = a.addMsg("bot", DOTS);
    s.busy = true;
    try {
      var labels = {
        scene3d: "🌐 <b>3D Scene ready!</b><br>Artifacts mein preview (drag rotate, wheel zoom)",
        stl: "🖨 <b>STL ready!</b><br>Artifacts mein 3D preview + download",
        cad: "📐 <b>OpenSCAD ready!</b><br>Artifacts mein code + download",
        pdf: "📄 <b>PDF ready!</b><br>Artifacts mein preview + download",
        docx: "📝 <b>Word doc ready!</b><br>Artifacts mein download",
        xlsx: "📊 <b>Excel ready!</b><br>Artifacts mein download",
        pptx: "🎬 <b>Presentation ready!</b><br>Artifacts mein download",
        csv: "📊 <b>Dashboard ready!</b><br>Artifacts mein charts + table",
        game2d: "🎮 <b>2D Game ready!</b><br>Artifacts mein play",
        game3d: "🎮 <b>3D Game ready!</b><br>Artifacts mein play",
        webxr: "🥽 <b>WebXR ready!</b><br>Artifacts mein preview",
        diagram: "📐 <b>Diagram ready!</b><br>Artifacts mein preview",
        ml: "🧠 <b>ML Script ready!</b><br>Artifacts mein code + download",
        chords: "🎵 <b>Chords ready!</b><br>Artifacts mein play",
        resume: "📄 <b>Resume ready!</b><br>Artifacts mein PDF download",
        invoice: "🧾 <b>Invoice ready!</b><br>Artifacts mein PDF",
        letter: "✉️ <b>Letter ready!</b><br>Artifacts mein PDF",
        chart: "📊 <b>Chart ready!</b><br>Artifacts mein preview"
      };

      if (d.kind === "scene3d") await build3DScene(d.task);
      else if (d.kind === "stl") await buildSTL(d.task);
      else if (d.kind === "cad") await buildOpenSCAD(d.task);
      else if (d.kind === "pdf") await buildPDF(d.task);
      else if (d.kind === "docx") await buildDOCX(d.task);
      else if (d.kind === "xlsx") await buildXLSX(d.task);
      else if (d.kind === "pptx") await buildPPTX(d.task);
      else if (d.kind === "csv") await analyzeCSV(d.task, "");
      else if (d.kind === "game2d") await build2DGame(d.task);
      else if (d.kind === "game3d") await build3DGame(d.task);
      else if (d.kind === "webxr") await buildWebXR(d.task);
      else if (d.kind === "diagram") await buildMermaid(d.task);
      else if (d.kind === "ml") await buildMLScript(d.task);
      else if (d.kind === "chords") await buildChords(d.task);
      else if (d.kind === "resume" || d.kind === "invoice" || d.kind === "letter") await buildTemplate(d.kind, d.task);
      else if (d.kind === "chart") await buildChart(d.task);

      bub.innerHTML = (labels[d.kind] || "✅ Ready") + ts();
      var btn = document.createElement("button");
      btn.textContent = "📂 Artifacts kholo";
      btn.style.cssText = "margin-top:8px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(34,211,238,.18);color:#cffafe;font-size:12px;font-weight:700;cursor:pointer";
      btn.onclick = function () { var nav = document.querySelector('.nav-item[data-tab="artifacts"]'); if (nav) nav.click(); };
      bub.appendChild(btn);
    } catch (e) {
      bub.innerHTML = "✗ " + esc(e.message || String(e)) + ts();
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

  window.ZEVIA_STUDIO = {
    tryRoute: tryRoute,
    build3DScene: build3DScene,
    buildSTL: buildSTL,
    buildOpenSCAD: buildOpenSCAD,
    buildPDF: buildPDF,
    buildDOCX: buildDOCX,
    buildXLSX: buildXLSX,
    buildPPTX: buildPPTX,
    analyzeCSV: analyzeCSV,
    build2DGame: build2DGame,
    build3DGame: build3DGame,
    buildWebXR: buildWebXR,
    buildMermaid: buildMermaid,
    buildMLScript: buildMLScript,
    buildChords: buildChords,
    buildTemplate: buildTemplate,
    buildChart: buildChart
  };
  console.log("[ZEVIA] Studio v1 loaded — 16 features active");
})();

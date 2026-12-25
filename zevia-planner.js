/* ZEVIA Planner v1 — Long-horizon projects with progress tracking */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || ""); }
  function now() { var d = new Date(); return (d.getHours() + "").padStart(2, "0") + ":" + (d.getMinutes() + "").padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  var DOTS = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  var PLAN_KEY = "zevia_plans";
  function loadPlans() { try { return JSON.parse(localStorage.getItem(PLAN_KEY) || "[]") || []; } catch (e) { return []; } }
  function savePlans(p) { try { localStorage.setItem(PLAN_KEY, JSON.stringify(p.slice(-20))); } catch (e) {} }

  async function createPlan(goal, days) {
    var a = APP();
    var r = await a.callChat([
      { role: "system", content: "You are a master planner. Create a realistic day-by-day plan. Return JSON: {\"title\": \"...\", \"weeks\": [{\"week\": 1, \"theme\": \"...\", \"days\": [{\"day\": 1, \"date_offset\": 1, \"tasks\": [{\"task\": \"...\", \"duration_min\": 30, \"done\": false}], \"milestone\": \"\"}]}], \"milestones\": [{\"day\": 7, \"name\": \"...\", \"criteria\": \"...\"}]}. Be specific, achievable, progressive difficulty." },
      { role: "user", content: "Goal: " + goal + "\nDays: " + days }
    ], { max_tokens: 2500, temperature: 0.4 });
    var plan = null;
    try { var m = (r.text || "").match(/\{[\s\S]*\}/); if (m) plan = JSON.parse(m[0]); } catch (e) {}
    if (!plan) throw new Error("Could not generate valid plan");
    plan.id = "plan_" + Date.now().toString(36);
    plan.goal = goal;
    plan.days = days;
    plan.created = Date.now();
    plan.startDate = new Date().toISOString().slice(0, 10);
    return plan;
  }

  function progressPercent(plan) {
    var total = 0, done = 0;
    (plan.weeks || []).forEach(function (w) {
      (w.days || []).forEach(function (d) {
        (d.tasks || []).forEach(function (t) { total++; if (t.done) done++; });
      });
    });
    return total ? Math.round(done / total * 100) : 0;
  }

  function todayTasks(plan) {
    var start = new Date(plan.startDate || plan.created);
    var today = Math.floor((Date.now() - start.getTime()) / 86400000) + 1;
    var out = [];
    (plan.weeks || []).forEach(function (w) {
      (w.days || []).forEach(function (d) {
        if ((d.day || 0) === today) out.push({ week: w.week, day: d });
      });
    });
    return { dayNumber: today, tasks: out };
  }

  function toggleTask(planId, weekNum, dayNum, taskIdx) {
    var plans = loadPlans();
    var plan = plans.find(function (p) { return p.id === planId; });
    if (!plan) return null;
    (plan.weeks || []).forEach(function (w) {
      if (w.week === weekNum) {
        (w.days || []).forEach(function (d) {
          if (d.day === dayNum && d.tasks && d.tasks[taskIdx] != null) {
            d.tasks[taskIdx].done = !d.tasks[taskIdx].done;
            d.tasks[taskIdx].doneAt = d.tasks[taskIdx].done ? Date.now() : null;
          }
        });
      }
    });
    savePlans(plans);
    return plan;
  }

  /* ============== Detect & Route ============== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase();
    if (/^(?:plans?|my\s+plans?)$/.test(low)) return { kind: "list" };
    var m = low.match(/^plan\s+(\d+)\s*days?\s+(?:for|to)\s+([\s\S]+)$/);
    if (m) return { kind: "create", days: parseInt(m[1], 10), goal: m[2].trim() };
    var m2 = low.match(/^plan\s+([\s\S]+)$/);
    if (m2) {
      var dm = m2[1].match(/(\d+)\s*days?/i);
      if (dm) return { kind: "create", days: parseInt(dm[1], 10), goal: m2[1].replace(/\d+\s*days?/i, "").replace(/^for\s+/i, "").trim() };
    }
    if (/^(?:today|today\s+tasks|what\s+to\s+do\s+today)$/.test(low)) return { kind: "today" };
    var m3 = low.match(/^plan\s+show\s+([^\s]+)$/);
    if (m3) return { kind: "show", id: m3[1] };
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
        var plans = loadPlans();
        if (!plans.length) { bub.innerHTML = "📅 Koi plan nahi. <code>plan 30 days for learn Python</code> se banao." + ts(); return; }
        bub.innerHTML = "📅 <b>Your Plans (" + plans.length + ")</b><br>" + plans.map(function (p) {
          var pct = progressPercent(p);
          return "• <b>" + esc(p.goal.slice(0, 40)) + "</b> — " + p.days + " days · " + pct + "% done<br><span style='font-size:11px;color:#9a9a9e;'>ID: " + esc(p.id) + "</span>";
        }).join("<br>") + ts();
      }
      else if (d.kind === "create") {
        bub.innerHTML = "📅 <b>Creating " + d.days + "-day plan...</b><br>" + esc(d.goal) + ts();
        var plan = await createPlan(d.goal, d.days);
        var plans = loadPlans(); plans.push(plan); savePlans(plans);
        var totalTasks = 0;
        (plan.weeks || []).forEach(function (w) { (w.days || []).forEach(function (dd) { totalTasks += (dd.tasks || []).length; }); });
        bub.innerHTML = "✅ <b>" + esc(plan.title || plan.goal) + "</b><br>" + plan.days + " days · " + (plan.weeks || []).length + " weeks · " + totalTasks + " tasks<br><br><b>First week:</b><br>" +
          ((plan.weeks && plan.weeks[0] && plan.weeks[0].days) || []).slice(0, 3).map(function (dd) {
            return "<b>Day " + dd.day + ":</b> " + (dd.tasks || []).map(function (t) { return "☐ " + esc(t.task); }).join(" · ");
          }).join("<br>") +
          "<br><br><span style='font-size:11px;color:#9a9a9e;'>ID: " + esc(plan.id) + " · <code>today</code> se aaj ke tasks dekhein</span>" + ts();
      }
      else if (d.kind === "today") {
        var plans2 = loadPlans();
        if (!plans2.length) { bub.innerHTML = "Koi plan nahi." + ts(); return; }
        var plan = plans2[plans2.length - 1];
        var today = todayTasks(plan);
        var html = "📅 <b>Today's Tasks — Day " + today.dayNumber + "</b> (" + esc(plan.goal.slice(0, 30)) + ")<br><br>";
        if (!today.tasks.length) html += "<i>No tasks scheduled for today.</i>";
        else {
          today.tasks.forEach(function (td) {
            (td.day.tasks || []).forEach(function (task, i) {
              var id = "task_" + today.dayNumber + "_" + i;
              html += '<div style="display:flex;gap:6px;align-items:flex-start;padding:4px 0;"><span data-task="' + id + '" style="cursor:pointer;font-size:16px;">' + (task.done ? "☑" : "☐") + '</span><span data-task="' + id + '" style="flex:1;cursor:pointer;font-size:13px;' + (task.done ? "text-decoration:line-through;opacity:.5;" : "") + '">' + esc(task.task) + " (" + (task.duration_min || 15) + "m)</span></div>";
            });
          });
        }
        bub.innerHTML = html + ts();
        bub.querySelectorAll("[data-task]").forEach(function (el) {
          el.onclick = function () {
            var id = el.dataset.task.split("_");
            var dayN = parseInt(id[1], 10);
            var taskI = parseInt(id[2], 10);
            var weekN = 1;
            (plan.weeks || []).forEach(function (w) { (w.days || []).forEach(function (dd) { if (dd.day === dayN) weekN = w.week; }); });
            toggleTask(plan.id, weekN, dayN, taskI);
            handle({ kind: "today" }, fullText);
          };
        });
      }
      else if (d.kind === "show") {
        var plan3 = loadPlans().find(function (p) { return p.id === d.id; });
        if (!plan3) throw new Error("Plan not found: " + d.id);
        var pct = progressPercent(plan3);
        bub.innerHTML = "📅 <b>" + esc(plan3.title || plan3.goal) + "</b><br>Progress: <b>" + pct + "%</b><br>" + (plan3.weeks || []).map(function (w) {
          return "<br><b>Week " + w.week + ":</b> " + esc(w.theme || "") + "<br>" + (w.days || []).slice(0, 2).map(function (dd) {
            return "Day " + dd.day + ": " + (dd.tasks || []).slice(0, 3).map(function (t) { return (t.done ? "☑" : "☐") + " " + esc(t.task); }).join(", ");
          }).join("<br>");
        }).join("<br>") + ts();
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

  window.ZEVIA_PLANNER = {
    tryRoute: tryRoute,
    createPlan: createPlan,
    loadPlans: loadPlans,
    progressPercent: progressPercent,
    todayTasks: todayTasks
  };
})();

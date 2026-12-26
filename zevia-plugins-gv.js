/* ZEVIA Plugins — GitHub + Vercel (full featured) */
(function () {
  "use strict";
  function APP() { return window.ZEVIA_APP || null; }
  function st() { var a = APP(); return a && a.state ? a.state : null; }
  function esc(s) { var a = APP(); return a && a.escapeHtml ? a.escapeHtml(s) : String(s || "").replace(/[&<>"']/g, function(c) { return ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]); }); }
  function now() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function ts() { return '<span class="msg-time">' + now() + "</span>"; }
  function getKey(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  var DOTS = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  async function getJson(url, headers) {
    var a = APP();
    try {
      var r = await fetch(url, { headers: headers || { Accept: "application/json" } });
      if (!r.ok) {
        var errTxt = await r.text();
        var errMsg = "HTTP " + r.status;
        try { var ed = JSON.parse(errTxt); errMsg += " — " + (ed.message || ed.error || errTxt.slice(0, 100)); } catch (e) { errMsg += " — " + errTxt.slice(0, 100); }
        throw new Error(errMsg);
      }
      return await r.json();
    } catch (e) {
      if (a && a.useWorker && a.useWorker()) {
        try {
          var res = await fetch(a.state.workerUrl.replace(/\/$/, "") + "/api/fetch", { method: "POST", headers: a.workerHeaders(), body: JSON.stringify({ url: url }) });
          var d = await res.json();
          if (d && d.text) return JSON.parse(d.text);
        } catch (e2) {}
      }
      throw e;
    }
  }

  /* ========== GITHUB ========== */
  async function githubCommand(args) {
    var tok = getKey("zevia_githubToken");
    var headers = { Accept: "application/vnd.github+json" };
    if (tok) headers["Authorization"] = "Bearer " + tok;

    if (args.kind === "help") {
      return "🐙 <b>GitHub Plugin</b><br><br>" +
        "<b>Commands:</b><br>" +
        "• <code>github repo owner/name</code> — repo info<br>" +
        "• <code>github user username</code> — profile<br>" +
        "• <code>github search keywords</code> — find repos<br>" +
        "• <code>github issues owner/repo</code> — open issues<br>" +
        "• <code>github releases owner/repo</code> — releases<br>" +
        "• <code>github commits owner/repo</code> — recent commits<br>" +
        "• <code>github prs owner/repo</code> — open PRs<br>" +
        "• <code>github code owner/repo filename</code> — search in repo<br>" +
        "• <code>github set-token ghp_...</code> — save token<br>" +
        "• <code>github clear-token</code> — remove token<br><br>" +
        "<b>Token status:</b> " + (tok ? "✅ Set" : "❌ Not set (public only, 60/hr)") + "<br>" +
        "<b>Without token:</b> Public repos. 60/hr<br>" +
        "<b>With token:</b> Private repos + 5000/hr" + ts();
    }

    if (args.kind === "set-token") {
      if (!args.token) return "Token missing. Format: <code>github set-token ghp_xxx</code>" + ts();
      try { localStorage.setItem("zevia_githubToken", args.token); } catch (e) {}
      return "🔑 GitHub token saved. Test: <code>github user yourusername</code>" + ts();
    }
    if (args.kind === "clear-token") {
      try { localStorage.removeItem("zevia_githubToken"); } catch (e) {}
      return "🗑 GitHub token removed." + ts();
    }

    if (args.kind === "repo") {
      var d = await getJson("https://api.github.com/repos/" + args.owner + "/" + args.repo, headers);
      return "🐙 <b>" + esc(d.full_name) + "</b>" + (d.private ? " 🔒" : "") + "<br>" +
        esc(d.description || "_No description_") + "<br><br>" +
        "⭐ <b>" + d.stargazers_count.toLocaleString() + "</b> stars · 🍴 " + d.forks_count.toLocaleString() + " forks<br>" +
        "👁 " + d.subscribers_count + " watchers · 🐛 " + d.open_issues_count + " open issues<br>" +
        "🔤 <b>" + esc(d.language || "-") + "</b> · 📜 " + esc((d.license && d.license.spdx_id) || "no license") + "<br>" +
        "🏷 " + esc(d.default_branch || "main") + " · 📅 updated " + esc((d.updated_at || "").slice(0, 10)) + "<br>" +
        (d.homepage ? "🌐 <a href='" + d.homepage + "' style='color:#67e8f9'>" + esc(d.homepage) + "</a><br>" : "") +
        "<br><a href='" + d.html_url + "' target='_blank' style='color:#67e8f9'>View on GitHub →</a><br>" +
        "<span style='font-size:11px;color:#9a9a9e'>Clone: <code>" + esc(d.clone_url) + "</code></span>" + ts();
    }

    if (args.kind === "user") {
      var u = await getJson("https://api.github.com/users/" + args.user, headers);
      var topLangs = "";
      try {
        var repos = await getJson("https://api.github.com/users/" + args.user + "/repos?per_page=100&sort=updated", headers);
        var langCount = {};
        repos.forEach(function (r) { if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1; });
        var sorted = Object.keys(langCount).sort(function (a, b) { return langCount[b] - langCount[a]; }).slice(0, 3);
        topLangs = sorted.map(function (l) { return l + " (" + langCount[l] + ")"; }).join(", ");
      } catch (e) {}
      return "🐙 <b>" + esc(u.name || u.login) + "</b> (@" + esc(u.login) + ")<br>" +
        (u.bio ? esc(u.bio) + "<br>" : "") + "<br>" +
        "📦 <b>" + u.public_repos + "</b> public repos · 👥 <b>" + u.followers.toLocaleString() + "</b> followers · " + u.following + " following<br>" +
        (u.location ? "📍 " + esc(u.location) + "<br>" : "") +
        (u.company ? "🏢 " + esc(u.company) + "<br>" : "") +
        (u.blog ? "🌐 <a href='" + esc(u.blog) + "' style='color:#67e8f9'>" + esc(u.blog) + "</a><br>" : "") +
        (topLangs ? "<b>Top languages:</b> " + esc(topLangs) + "<br>" : "") +
        "📅 Joined " + esc((u.created_at || "").slice(0, 10)) + "<br><br>" +
        "<a href='" + u.html_url + "' target='_blank' style='color:#67e8f9'>View profile →</a>" + ts();
    }

    if (args.kind === "search") {
      var s = await getJson("https://api.github.com/search/repositories?q=" + encodeURIComponent(args.query) + "&per_page=8&sort=stars", headers);
      if (!s.items || !s.items.length) return "🔍 Koi repo nahi mila: " + esc(args.query) + ts();
      var html = "🔍 <b>Search: " + esc(args.query) + "</b> (" + s.total_count.toLocaleString() + " results)<br><br>";
      s.items.forEach(function (r, i) {
        html += "<b>" + (i + 1) + ".</b> <a href='" + r.html_url + "' target='_blank' style='color:#67e8f9'>" + esc(r.full_name) + "</a>" + (r.private ? " 🔒" : "") + "<br>" +
          "⭐ " + r.stargazers_count.toLocaleString() + " · 🔤 " + esc(r.language || "-") + " · 📅 " + esc((r.updated_at || "").slice(0, 10)) + "<br>" +
          "<span style='font-size:12px;color:#9a9a9e'>" + esc((r.description || "").slice(0, 140)) + "</span><br><br>";
      });
      return html + ts();
    }

    if (args.kind === "issues") {
      var iss = await getJson("https://api.github.com/repos/" + args.owner + "/" + args.repo + "/issues?state=open&per_page=8&sort=updated", headers);
      if (!iss.length) return "✅ Koi open issues nahi." + ts();
      var html2 = "🐛 <b>Open Issues — " + esc(args.owner + "/" + args.repo) + "</b><br><br>";
      iss.forEach(function (x) {
        var labels = (x.labels || []).map(function (l) { return l.name; }).slice(0, 2).join(", ");
        html2 += "<b>#" + x.number + "</b> <a href='" + x.html_url + "' target='_blank' style='color:#67e8f9'>" + esc(x.title.slice(0, 80)) + "</a><br>" +
          "<span style='font-size:11px;color:#9a9a9e'>" + (x.user ? esc(x.user.login) : "?") + " · " + esc((x.created_at || "").slice(0, 10)) + (labels ? " · " + esc(labels) : "") + "</span><br><br>";
      });
      return html2 + ts();
    }

    if (args.kind === "releases") {
      var rel = await getJson("https://api.github.com/repos/" + args.owner + "/" + args.repo + "/releases?per_page=5", headers);
      if (!rel.length) return "Koi releases nahi." + ts();
      var html3 = "🚀 <b>Releases — " + esc(args.owner + "/" + args.repo) + "</b><br><br>";
      rel.forEach(function (r) {
        html3 += "<b>" + esc(r.tag_name || r.name || "?") + "</b>" + (r.prerelease ? " (pre)" : "") + "<br>" +
          "📅 " + esc((r.published_at || "").slice(0, 10)) + " · ⬇ " + (r.assets ? r.assets.length : 0) + " assets<br>" +
          (r.body ? "<span style='font-size:12px;color:#9a9a9e'>" + esc(r.body.slice(0, 200)) + "</span><br>" : "") +
          "<a href='" + r.html_url + "' target='_blank' style='color:#67e8f9'>Release →</a><br><br>";
      });
      return html3 + ts();
    }

    if (args.kind === "commits") {
      var cm = await getJson("https://api.github.com/repos/" + args.owner + "/" + args.repo + "/commits?per_page=8", headers);
      if (!cm.length) return "Koi commits nahi." + ts();
      var html4 = "💾 <b>Recent Commits — " + esc(args.owner + "/" + args.repo) + "</b><br><br>";
      cm.forEach(function (c) {
        var msg = (c.commit && c.commit.message || "").split("\n")[0].slice(0, 70);
        var author = c.commit && c.commit.author ? c.commit.author.name : "?";
        var date = c.commit && c.commit.author ? c.commit.author.date.slice(0, 10) : "?";
        html4 += "<code>" + esc(c.sha.slice(0, 7)) + "</code> " + esc(msg) + "<br>" +
          "<span style='font-size:11px;color:#9a9a9e'>" + esc(author) + " · " + esc(date) + "</span><br><br>";
      });
      return html4 + ts();
    }

    if (args.kind === "prs") {
      var prs = await getJson("https://api.github.com/repos/" + args.owner + "/" + args.repo + "/pulls?state=open&per_page=8", headers);
      if (!prs.length) return "Koi open PRs nahi." + ts();
      var html5 = "🔀 <b>Open PRs — " + esc(args.owner + "/" + args.repo) + "</b><br><br>";
      prs.forEach(function (p) {
        html5 += "<b>#" + p.number + "</b> <a href='" + p.html_url + "' target='_blank' style='color:#67e8f9'>" + esc(p.title.slice(0, 80)) + "</a><br>" +
          "<span style='font-size:11px;color:#9a9a9e'>" + esc(p.user ? p.user.login : "?") + " · " + esc((p.created_at || "").slice(0, 10)) + " · " + esc(p.head ? p.head.ref : "?") + " → " + esc(p.base ? p.base.ref : "?") + "</span><br><br>";
      });
      return html5 + ts();
    }

    if (args.kind === "code") {
      var cs = await getJson("https://api.github.com/search/code?q=" + encodeURIComponent(args.query + " repo:" + args.owner + "/" + args.repo) + "&per_page=8", headers);
      if (!cs.items || !cs.items.length) return "🔍 Koi match nahi mila." + ts();
      var html6 = "🔎 <b>Code search: " + esc(args.query) + "</b><br><br>";
      cs.items.forEach(function (it) { html6 += "📄 <a href='" + it.html_url + "' target='_blank' style='color:#67e8f9'>" + esc(it.path) + "</a><br>"; });
      return html6 + ts();
    }

    return "Unknown github command. Try: <code>github help</code>" + ts();
  }

  /* ========== VERCEL ========== */
  async function vercelCommand(args) {
    var tok = getKey("zevia_vercelToken");
    if (args.kind === "help") {
      return "▲ <b>Vercel Plugin</b><br><br>" +
        "<b>Commands:</b><br>" +
        "• <code>vercel whoami</code><br>" +
        "• <code>vercel projects</code><br>" +
        "• <code>vercel project name</code><br>" +
        "• <code>vercel deployments</code><br>" +
        "• <code>vercel deployments name</code><br>" +
        "• <code>vercel domains</code><br>" +
        "• <code>vercel teams</code><br>" +
        "• <code>vercel set-token xxxxx</code><br>" +
        "• <code>vercel clear-token</code><br><br>" +
        "<b>Token:</b> " + (tok ? "✅ Set" : "❌ Not set") + "<br><br>" +
        "<b>Get token:</b> vercel.com → Account Settings → Tokens → Create → Copy" + ts();
    }

    if (args.kind === "set-token") {
      if (!args.token) return "Token missing. Format: <code>vercel set-token xxxxx</code>" + ts();
      try { localStorage.setItem("zevia_vercelToken", args.token); } catch (e) {}
      return "🔑 Vercel token saved. Test: <code>vercel whoami</code>" + ts();
    }
    if (args.kind === "clear-token") {
      try { localStorage.removeItem("zevia_vercelToken"); } catch (e) {}
      return "🗑 Vercel token removed." + ts();
    }
    if (!tok) return "❌ Vercel token not set.<br>Get: vercel.com → Account Settings → Tokens<br>Set: <code>vercel set-token YOUR_TOKEN</code>" + ts();

    var headers = { Accept: "application/json", Authorization: "Bearer " + tok };

    if (args.kind === "whoami") {
      var w = await getJson("https://api.vercel.com/v2/user", headers);
      var u = w.user || {};
      return "▲ <b>Vercel Account</b><br>" +
        "👤 <b>" + esc(u.username || u.name || "?") + "</b><br>" +
        (u.email ? "✉️ " + esc(u.email) + "<br>" : "") +
        (u.name && u.name !== u.username ? "🏷 " + esc(u.name) + "<br>" : "") +
        (u.createdAt ? "📅 " + new Date(u.createdAt).toLocaleDateString() + "<br>" : "") +
        (u.defaultTeamId ? "🏢 Team: <code>" + esc(u.defaultTeamId) + "</code><br>" : "") + ts();
    }

    if (args.kind === "projects") {
      var p = await getJson("https://api.vercel.com/v9/projects?limit=20", headers);
      var list = p.projects || [];
      if (!list.length) return "Koi projects nahi." + ts();
      var html = "▲ <b>Vercel Projects (" + list.length + ")</b><br><br>";
      list.forEach(function (x, i) {
        var dom = x.alias && x.alias[0] ? x.alias[0] : (x.name + ".vercel.app");
        html += "<b>" + (i + 1) + ". " + esc(x.name) + "</b><br>" +
          "🔧 " + esc(x.framework || "static") + " · 📅 " + new Date(x.updatedAt).toLocaleDateString() + "<br>" +
          "🔗 <a href='https://" + esc(dom) + "' target='_blank' style='color:#67e8f9'>https://" + esc(dom) + "</a><br><br>";
      });
      return html + ts();
    }

    if (args.kind === "project") {
      var pr = await getJson("https://api.vercel.com/v9/projects/" + encodeURIComponent(args.name), headers);
      var aliases = (pr.alias || []).map(function (a) { return "https://" + esc(a); }).join("<br>");
      return "▲ <b>" + esc(pr.name) + "</b><br>" +
        "🔧 Framework: " + esc(pr.framework || "static") + "<br>" +
        "📅 Created: " + new Date(pr.createdAt).toLocaleDateString() + "<br>" +
        "📅 Updated: " + new Date(pr.updatedAt).toLocaleDateString() + "<br>" +
        (pr.nodeVersion ? "⚙️ Node: " + esc(pr.nodeVersion) + "<br>" : "") +
        (pr.rootDirectory ? "📁 Root: " + esc(pr.rootDirectory) + "<br>" : "") +
        (pr.gitRepository ? "🐙 Repo: " + esc(pr.gitRepository.repo || "?") + "<br>" : "") +
        (aliases ? "<br><b>Domains:</b><br>" + aliases + "<br>" : "") + ts();
    }

    if (args.kind === "deployments") {
      var q = "https://api.vercel.com/v6/deployments?limit=15" + (args.project ? "&projectId=" + encodeURIComponent(args.project) : "");
      var d = await getJson(q, headers);
      var depList = d.deployments || [];
      if (!depList.length) return "Koi deployments nahi." + ts();
      var html2 = "▲ <b>Recent Deployments (" + depList.length + ")</b><br><br>";
      depList.forEach(function (x) {
        var stateIcon = x.state === "READY" ? "✅" : (x.state === "ERROR" ? "❌" : (x.state === "BUILDING" ? "🔄" : "⏳"));
        var age = Math.floor((Date.now() - x.created) / 60000);
        var ageStr = age < 60 ? age + "m ago" : (age < 1440 ? Math.floor(age / 60) + "h ago" : Math.floor(age / 1440) + "d ago");
        html2 += stateIcon + " <b>" + esc(x.name) + "</b> <span style='color:#9a9a9e;font-size:11px'>(" + esc(x.state) + " · " + ageStr + ")</span><br>" +
          "🔗 <a href='https://" + esc(x.url) + "' target='_blank' style='color:#67e8f9'>https://" + esc(x.url) + "</a><br>" +
          "<span style='font-size:11px;color:#9a9a9e'>" + esc((x.creator && x.creator.username) || "?") + " · " + esc((x.meta && x.meta.githubCommitMessage) || "").slice(0, 60) + "</span><br><br>";
      });
      return html2 + ts();
    }

    if (args.kind === "domains") {
      var dm = await getJson("https://api.vercel.com/v5/domains?limit=20", headers);
      var domains = dm.domains || [];
      if (!domains.length) return "Koi domains nahi." + ts();
      var html3 = "▲ <b>Domains (" + domains.length + ")</b><br><br>";
      domains.forEach(function (d) {
        html3 += "🌐 <b>" + esc(d.name) + "</b><br>" +
          "<span style='font-size:11px;color:#9a9a9e'>" + esc(d.intendedNameservers ? d.intendedNameservers.join(", ") : "") + "</span><br><br>";
      });
      return html3 + ts();
    }

    if (args.kind === "teams") {
      var t = await getJson("https://api.vercel.com/v2/teams", headers);
      var teams = t.teams || [];
      if (!teams.length) return "Koi teams nahi." + ts();
      var html4 = "▲ <b>Teams (" + teams.length + ")</b><br><br>";
      teams.forEach(function (tm) {
        html4 += "🏢 <b>" + esc(tm.name) + "</b> (<code>" + esc(tm.slug) + "</code>)<br>" +
          "👥 " + (tm.membersCount || 0) + " members<br><br>";
      });
      return html4 + ts();
    }

    return "Unknown vercel command. Try: <code>vercel help</code>" + ts();
  }

  /* ========== DETECT ========== */
  function detect(text) {
    var t = (text || "").trim(), low = t.toLowerCase(), m;
    if (/^github$/.test(low)) return { plugin: "github", kind: "help" };
    if ((m = t.match(/^github\s+set-token\s+(\S+)$/i))) return { plugin: "github", kind: "set-token", token: m[1].trim() };
    if (/^github\s+clear-token$/i.test(low)) return { plugin: "github", kind: "clear-token" };
    if ((m = t.match(/^github\s+repo\s+([\w-]+)\/([\w.-]+)$/i))) return { plugin: "github", kind: "repo", owner: m[1], repo: m[2] };
    if ((m = t.match(/^github\s+user\s+([\w-]+)$/i))) return { plugin: "github", kind: "user", user: m[1] };
    if ((m = t.match(/^github\s+issues\s+([\w-]+)\/([\w.-]+)$/i))) return { plugin: "github", kind: "issues", owner: m[1], repo: m[2] };
    if ((m = t.match(/^github\s+releases\s+([\w-]+)\/([\w.-]+)$/i))) return { plugin: "github", kind: "releases", owner: m[1], repo: m[2] };
    if ((m = t.match(/^github\s+commits\s+([\w-]+)\/([\w.-]+)$/i))) return { plugin: "github", kind: "commits", owner: m[1], repo: m[2] };
    if ((m = t.match(/^github\s+prs\s+([\w-]+)\/([\w.-]+)$/i))) return { plugin: "github", kind: "prs", owner: m[1], repo: m[2] };
    if ((m = t.match(/^github\s+code\s+([\w-]+)\/([\w.-]+)\s+(.+)$/i))) return { plugin: "github", kind: "code", owner: m[1], repo: m[2], query: m[3].trim() };
    if ((m = t.match(/^github\s+search\s+(.+)$/i))) return { plugin: "github", kind: "search", query: m[1].trim() };

    if (/^vercel$/.test(low)) return { plugin: "vercel", kind: "help" };
    if ((m = t.match(/^vercel\s+set-token\s+(\S+)$/i))) return { plugin: "vercel", kind: "set-token", token: m[1].trim() };
    if (/^vercel\s+clear-token$/i.test(low)) return { plugin: "vercel", kind: "clear-token" };
    if (/^vercel\s+whoami$/i.test(low)) return { plugin: "vercel", kind: "whoami" };
    if (/^vercel\s+projects$/i.test(low)) return { plugin: "vercel", kind: "projects" };
    if ((m = t.match(/^vercel\s+project\s+([\w-]+)$/i))) return { plugin: "vercel", kind: "project", name: m[1] };
    if (/^vercel\s+deployments$/i.test(low)) return { plugin: "vercel", kind: "deployments" };
    if ((m = t.match(/^vercel\s+deployments\s+([\w-]+)$/i))) return { plugin: "vercel", kind: "deployments", project: m[1] };
    if (/^vercel\s+domains$/i.test(low)) return { plugin: "vercel", kind: "domains" };
    if (/^vercel\s+teams$/i.test(low)) return { plugin: "vercel", kind: "teams" };
    return null;
  }

  async function handle(d, fullText) {
    var a = APP(), s = st();
    if (!a || !s || s.busy) return;
    a.addMsg("user", esc(fullText));
    var bub = a.addMsg("bot", DOTS);
    s.busy = true;
    try {
      var html = "";
      if (d.plugin === "github") html = await githubCommand(d);
      else if (d.plugin === "vercel") html = await vercelCommand(d);
      bub.innerHTML = html;
    } catch (e) {
      bub.innerHTML = "✗ <b>" + d.plugin.toUpperCase() + " error:</b> " + esc(e.message || String(e)) +
        "<br><br><span style='font-size:12px;color:#9a9a9e'>" +
        (d.plugin === "github" ? "Tip: <code>github set-token ghp_xxx</code>" : "Tip: <code>vercel set-token xxxx</code>") +
        "</span>" + ts();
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

  if (window.ZEVIA_PLUGINS && window.ZEVIA_PLUGINS.registry) {
    window.ZEVIA_PLUGINS.registry.github = { id: "github", name: "GitHub", icon: "🐙", description: "Repos, users, issues, releases, commits, PRs", detect: function () { return false; }, run: async function () {} };
    window.ZEVIA_PLUGINS.registry.vercel = { id: "vercel", name: "Vercel", icon: "▲", description: "Projects, deployments, domains, teams", detect: function () { return false; }, run: async function () {} };
  }

  window.ZEVIA_PLUGINS_GV = {
    tryRoute: tryRoute,
    github: githubCommand,
    vercel: vercelCommand
  };
  console.log("[ZEVIA] GitHub + Vercel plugins loaded");
})();

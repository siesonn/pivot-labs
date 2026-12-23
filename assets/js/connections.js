/* "How it all connects" board (connections/index.html, December 2026).
   Data comes from assets/js/connections-data.js, which scripts/connections/build.py makes from the pages.
   Laptops (1024 px and up) get the cork board. Phones, tablets and "Show as list" get the stacked case file,
   which is also the version for screen readers and print. Links: ?topic=time&card=eisenhower-matrix. */
(function () {
  "use strict";
  var D = window.PL_CONNECTIONS;
  if (!D) return;
  /* This script runs right after the topics (#cx-chips), while the rest of the page is still being read, so the
     topics are in place before anything under them shows. connections-start.js calls start() right after the
     cards' box for the same reason: nothing gets pushed down as the page opens. */
  var chips = document.getElementById("cx-chips"), sw = document.getElementById("cx-switch"), how = document.querySelector(".cx-how");
  var board, svg, file, legend, status;  // further down the page: found in start()
  var wideMq = window.matchMedia("(min-width: 1024px)");
  var phoneMq = window.matchMedia("(max-width: 740px)");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var NS = "http://www.w3.org/2000/svg";
  var topics = {}, order = [];
  D.topics.forEach(function (t) { topics[t.key] = t; order.push(t.key); });
  var state = { topic: order[0], pick: null, list: false };
  var hasArticles = Object.keys(D.items).some(function (k) { return D.items[k].kind === "article"; });

  if (hasArticles) {
    document.getElementById("cx-lede").textContent = "Every tool, visual guide and article on Pivot Labs is pinned up here. A string joins two that work well together.";
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function countLine(t) {
    var tools = t.items.filter(function (i) { return D.items[i].kind === "tool"; });
    var guides = tools.filter(function (i) { return D.items[i].guide; }).length;
    var arts = t.items.length - tools.length;
    var s = guides === tools.length ? plural(tools.length, "tool with its guide", "tools with guides") : plural(tools.length, "tool", "tools");
    if (arts) s += " · " + plural(arts, "article", "articles");
    return s;
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function say(msg) { status.textContent = ""; setTimeout(function () { status.textContent = msg; }, 40); }
  function names(ids) { return ids.map(function (i) { return D.items[i].name; }).join(", "); }
  function boardMode() { return wideMq.matches && !state.list; }

  function actions(it) {
    var a = el("div", "cx-actions");
    if (it.kind === "article") {
      var r = el("a", null, "Read it"); r.href = it.url; a.appendChild(r);
    } else {
      var o = el("a", null, "Open the tool"); o.href = it.url; a.appendChild(o);
      if (it.guide) { var g = el("a", null, "See the guide"); g.href = it.guide.url; a.appendChild(g); }
    }
    return a;
  }
  function body(target, it, kind, nameTag) {
    target.appendChild(el("span", "cx-kind", kind));
    target.appendChild(el(nameTag || "span", "cx-name", it.name));
    if (it.kind === "tool" && it.guide) {
      var g = el("span", "cx-guide"); g.appendChild(el("b", null, "Guide: ")); g.appendChild(document.createTextNode(it.guide.name));
      target.appendChild(g);
    } else if (it.kind === "article") {
      target.appendChild(el("span", "cx-guide", "Latest in Leadership"));
    }
  }

  /* ---------- Chips ---------- */
  D.topics.forEach(function (t) {
    var b = el("button", "cx-chip", t.name);
    b.type = "button"; b.dataset.topic = t.key;
    b.addEventListener("click", function () {
      openTopic(t.key, null, null);
      /* Phones: the topics fill most of the screen, so bring the cards up where the change shows. */
      if (phoneMq.matches) file.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
    });
    chips.appendChild(b);
  });
  function syncChips() {
    Array.prototype.forEach.call(chips.children, function (b) {
      var on = b.dataset.topic === state.topic;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  /* ---------- Board ---------- */
  var SLOTS3 = [[1, 0], [3, 2], [3, 0], [1, 2], [2, 0], [2, 2], [1, 1], [3, 1]];
  function memberSlots(rows) {
    if (rows === 3) return SLOTS3;
    var mid = (rows - 1) / 2, out = [];
    for (var r = 0; r < rows; r++) for (var c = 1; c <= 3; c++) if (!(c === 2 && r === mid)) out.push([c, r]);
    return out.sort(function (a, b) { return (Math.abs(a[0] - 2) + Math.abs(a[1] - mid)) - (Math.abs(b[0] - 2) + Math.abs(b[1] - mid)); });
  }
  function outsideFor(t) {
    var inTopic = {}; t.items.forEach(function (i) { inTopic[i] = 1; });
    if (state.pick && inTopic[state.pick]) {
      return D.items[state.pick].links.filter(function (l) { return !inTopic[l]; });
    }
    var score = {}, first = {}, n = 0;
    t.items.forEach(function (i) {
      D.items[i].links.forEach(function (l) {
        if (inTopic[l]) return;
        score[l] = (score[l] || 0) + 1;
        if (!(l in first)) first[l] = n++;
      });
    });
    return Object.keys(score).sort(function (a, b) { return score[b] - score[a] || first[a] - first[b]; });
  }

  /* The board's height depends only on its width and the topic, so it can be set before the cards are placed. */
  function boardRows() { return topics[state.topic].items.length > 8 ? 5 : 3; }
  function sizeBoard() {
    var W = board.clientWidth, H = boardRows() * (W < 1100 ? 245 : 213);  // narrower boards wrap card text more, so give rows more room
    board.style.height = H + "px";
    return [W, H];
  }
  function renderBoard(anim, focusId) {
    var t = topics[state.topic];
    var members = t.items, rows = boardRows(), mid = (rows - 1) / 2;
    var cap = rows * 2;
    var outsideAll = outsideFor(t), outside = outsideAll.slice(0, cap);
    var size = sizeBoard(), W = size[0], H = size[1];
    var edge = 13, colW = (W - 2 * edge) / 5, rowH = H / rows, cw = Math.round(Math.min(226, colW - 22));
    var keepOld = {};
    if (anim === "pick") Array.prototype.forEach.call(board.querySelectorAll(".cx-card"), function (c) { keepOld[c.dataset.id] = 1; });
    Array.prototype.forEach.call(board.querySelectorAll(".cx-card"), function (c) { c.remove(); });
    board.classList.toggle("has-pick", !!state.pick);

    var placed = [], pos = {}, i = 0;
    function make(id, cls, cell, delayIndex) {
      var it = id === "__topic" ? null : D.items[id];
      var c = el("div", "cx-card " + cls);
      c.dataset.id = id;
      c.style.width = (id === "__topic" ? Math.min(cw + 30, colW - 16) : cw) + "px";
      c.appendChild(el("i", "cx-pin"));
      var b = el("button", "cx-pick"); b.type = "button";
      if (id === "__topic") {
        body(b, { name: t.name }, "Topic");
        b.appendChild(el("span", "cx-guide", countLine(t)));
        b.addEventListener("click", function () { if (state.pick) pick(null); });
        if (!state.pick) b.setAttribute("aria-disabled", "true");
      } else if (cls.indexOf("other") > -1) {
        var tp = topics[it.topic];
        b.appendChild(el("span", "visually-hidden", "Jump to "));
        body(b, it, tp.name + (it.kind === "article" ? " · Article" : ""));
        b.addEventListener("click", function () { openTopic(it.topic, id, id); });
      } else {
        body(b, it, it.kind === "article" ? "Article" : "Tool + guide");
        b.setAttribute("aria-pressed", state.pick === id ? "true" : "false");
        b.addEventListener("click", function () { pick(state.pick === id ? null : id); });
      }
      c.appendChild(b);
      if (it && cls.indexOf("other") < 0) {
        var a = actions(it);
        if (state.pick === id && outsideAll.length > outside.length) {
          var more = el("span", "cx-more", "Also connects to ");
          outsideAll.slice(cap).forEach(function (o, k) {
            if (k) more.appendChild(document.createTextNode(", "));
            var l = el("a", null, D.items[o].name);
            l.href = "?topic=" + D.items[o].topic + "&card=" + encodeURIComponent(o);
            l.addEventListener("click", function (e) { e.preventDefault(); openTopic(D.items[o].topic, o, o); });
            more.appendChild(l);
          });
          a.appendChild(more);
        }
        c.appendChild(a);
      }
      if (state.pick === id) c.classList.add("selected");
      if (state.pick && id !== state.pick && id !== "__topic" && !(D.items[state.pick].links.indexOf(id) > -1)) c.classList.add("dim");
      var h = hash(id + state.topic);
      c.style.setProperty("--r", (((h % 9) - 4) * 0.45).toFixed(2) + "deg");
      var drop = anim === "topic" || (anim === "pick" && !keepOld[id]);
      if (drop && !calm.matches) { c.classList.add("drop"); c.style.setProperty("--d", (delayIndex * 95) + "ms"); }
      board.appendChild(c);
      placed.push({ id: id, c: c, cell: cell, h: h });
    }
    make("__topic", "topic", [2, mid], i++);
    members.forEach(function (m, k) { make(m, D.items[m].kind === "article" ? "article" : "", memberSlots(rows)[k], i++); });
    // Dashed cards (from another topic) go to the free side slot nearest the cards they're strung to.
    var side = [];
    for (var r = 0; r < rows; r++) { side.push([0, r]); side.push([4, r]); }
    var cellOf = {}; placed.forEach(function (p) { cellOf[p.id] = p.cell; });
    outside.forEach(function (o) {
      var near = D.items[o].links.filter(function (l) { return cellOf[l] && l !== "__topic"; });
      var ax = 0, ay = 0;
      near.forEach(function (l) { ax += cellOf[l][0]; ay += cellOf[l][1]; });
      if (near.length) { ax /= near.length; ay /= near.length; } else { ax = 2; ay = mid; }
      var best = 0, bd = 1e9;
      side.forEach(function (s, k) { var d = Math.pow(s[0] - ax, 2) + Math.pow(s[1] - ay, 2) * 1.4; if (d < bd) { bd = d; best = k; } });
      var cell = side.splice(best, 1)[0];
      cellOf[o] = cell;
      make(o, "other" + (D.items[o].kind === "article" ? " article" : ""), cell, i++);
    });
    // Place each card in its cell, a little off-square like real pins, always 24 px inside the board
    // and at least 14 px from the next card: the sideways nudge stays within 3 px, and cards stacked
    // in a column are moved apart if they'd sit closer than that.
    var cols = [[], [], [], [], []];
    placed.forEach(function (p) {
      var w = p.c.offsetWidth, cx = edge + (p.cell[0] + 0.5) * colW + ((p.h >> 3) % 7) - 3;
      p.tall = p.c.offsetHeight;
      p.left = Math.max(24, Math.min(W - 24 - w, cx - w / 2));
      p.top = Math.max(28, Math.min(H - 24 - p.tall, (p.cell[1] + 0.5) * rowH + ((p.h >> 5) % 25) - 12 - p.tall / 2));
      pos[p.id] = [p.left + w / 2, 0];
      cols[p.cell[0]].push(p);
    });
    cols.forEach(function (col) {
      col.sort(function (a, b) { return a.cell[1] - b.cell[1]; });
      var k;
      for (k = 1; k < col.length; k++) col[k].top = Math.max(col[k].top, col[k - 1].top + col[k - 1].tall + 14);
      for (k = col.length - 1; k >= 0; k--) {
        var low = k === col.length - 1 ? H - 24 : col[k + 1].top - 14;
        col[k].top = Math.min(col[k].top, low - col[k].tall);
      }
    });
    placed.forEach(function (p) {
      p.c.style.left = Math.round(p.left) + "px"; p.c.style.top = Math.round(p.top) + "px";
      pos[p.id][1] = p.top;
    });
    drawStrings(t, members, outside, pos, anim, i);
    if (focusId) {
      var f = board.querySelector('.cx-card[data-id="' + cssEsc(focusId) + '"] .cx-pick');
      if (f) f.focus({ preventScroll: anim !== "topic" });
    }
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/[^\w-]/g, "\\$&"); }

  function drawStrings(t, members, outside, pos, anim, cardCount) {
    while (svg.lastChild) svg.removeChild(svg.lastChild);
    var shown = {}; members.concat(outside).forEach(function (m) { shown[m] = 1; });
    var lines = [], seen = {};
    members.forEach(function (m) { lines.push(["__topic", m, "s-topic"]); });
    members.concat(outside).forEach(function (a) {
      D.items[a].links.forEach(function (b) {
        if (!shown[b]) return;
        var key = a < b ? a + "|" + b : b + "|" + a;
        if (seen[key]) return;
        seen[key] = 1;
        var aIn = members.indexOf(a) > -1, bIn = members.indexOf(b) > -1;
        if (!aIn && !bIn) return;
        lines.push([a, b, aIn && bIn ? "s-pair" : "s-out"]);
      });
    });
    var startAt = cardCount * 95 + 320, j = 0;
    lines.forEach(function (ln) {
      var p1 = pos[ln[0]], p2 = pos[ln[1]];
      if (!p1 || !p2) return;
      var mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2 + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 0.12;
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", "M" + p1[0].toFixed(1) + "," + p1[1].toFixed(1) + " Q" + mx.toFixed(1) + "," + my.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1));
      p.setAttribute("class", ln[2]);
      var on = state.pick && (ln[0] === state.pick || ln[1] === state.pick);
      if (on) p.classList.add("on");
      svg.appendChild(p);
      if (!calm.matches && (anim === "topic" || (anim === "pick" && on))) {
        var len = Math.ceil(p.getTotalLength());
        p.style.strokeDasharray = len;
        p.style.setProperty("--len", len);
        p.style.setProperty("--d", (anim === "topic" ? startAt + j * 40 : 380 + j * 70) + "ms");
        p.classList.add("draw");
        j++;
      }
    });
  }

  /* ---------- Case file (list) ---------- */
  function renderList(anim, focusId) {
    var t = topics[state.topic];
    file.textContent = "";
    var ol = el("ol");
    ol.setAttribute("aria-label", t.name + ", " + countLine(t));
    var calmNow = calm.matches, k = 0;
    function li(c) {
      var l = el("li"); l.appendChild(c);
      if (anim && !calmNow) { c.classList.add("drop"); c.style.setProperty("--d", (k * 90) + "ms"); }
      k++;
      ol.appendChild(l);
    }
    var top = el("div", "cx-card topic");
    top.appendChild(el("i", "cx-pin"));
    var tb = el("div", "cx-pick");
    tb.appendChild(el("span", "cx-kind", "Topic"));
    tb.appendChild(el("h2", "cx-name", t.name));
    tb.appendChild(el("span", "cx-guide", countLine(t)));
    top.appendChild(tb);
    li(top);
    t.items.forEach(function (id) {
      var it = D.items[id];
      var c = el("div", "cx-card" + (it.kind === "article" ? " article" : ""));
      c.dataset.id = id; c.tabIndex = -1;
      c.appendChild(el("i", "cx-pin"));
      var inner = el("div", "cx-pick");
      body(inner, it, it.kind === "article" ? "Article" : "Tool + guide", "h3");
      if (it.line) inner.appendChild(el("span", "cx-line", it.line));
      c.appendChild(inner);
      c.appendChild(actions(it));
      if (it.links.length) {
        var p = el("p", "cx-links");
        p.appendChild(el("b", null, "Connects to:"));
        it.links.forEach(function (o, n) {
          if (n) p.appendChild(document.createTextNode(", "));
          var other = D.items[o];
          var b = el("button", null, other.name); b.type = "button";
          b.addEventListener("click", function () {
            if (other.topic === state.topic) { state.pick = o; showTarget(o, true); syncUrl(); }
            else openTopic(other.topic, o, o);
          });
          p.appendChild(b);
          if (other.topic !== state.topic) p.appendChild(el("span", "cx-where", " (" + topics[other.topic].name + ")"));
        });
        c.appendChild(p);
      }
      if (state.pick === id) c.classList.add("target");
      li(c);
    });
    if (anim && !calmNow) { ol.classList.add("drop"); ol.style.setProperty("--d", "120ms"); }
    file.appendChild(ol);
    if (focusId) showTarget(focusId, false);
  }
  function showTarget(id, smooth) {
    Array.prototype.forEach.call(file.querySelectorAll(".cx-card.target"), function (c) { c.classList.remove("target"); });
    var c = file.querySelector('.cx-card[data-id="' + cssEsc(id) + '"]');
    if (!c) return;
    c.classList.add("target");
    c.focus({ preventScroll: true });
    c.scrollIntoView({ behavior: smooth && !calm.matches ? "smooth" : "auto", block: "center" });
  }

  /* ---------- State ---------- */
  function syncUrl() {
    var q = "?topic=" + state.topic + (state.pick ? "&card=" + encodeURIComponent(state.pick) : "");
    try { history.replaceState(null, "", q); } catch (e) { /* file:// previews */ }
  }
  function syncTop() {
    var b = boardMode();
    sw.hidden = !wideMq.matches;
    how.textContent = b ? "Pick a topic, then pick any card to follow its strings." : "Pick a topic. Each card lists what it connects to, so pick a name to follow that string.";
    sw.setAttribute("aria-checked", state.list ? "true" : "false");
    syncChips();
  }
  function syncAreas() { var b = boardMode(); board.hidden = !b; legend.hidden = !b; file.hidden = b; }
  function render(anim, focusId) {
    syncAreas();
    syncTop();
    if (boardMode()) renderBoard(anim, focusId); else renderList(anim, focusId);
    syncUrl();
  }
  function openTopic(key, pickId, focusId) {
    state.topic = key; state.pick = pickId || null;
    render("topic", focusId);
    var t = topics[key];
    say("Showing " + t.name + ": " + countLine(t) + "." + (pickId ? " " + D.items[pickId].name + " picked." : ""));
  }
  function pick(id) {
    state.pick = id;
    render("pick", id || "__topic");
    if (id) {
      var l = D.items[id].links;
      say(D.items[id].name + " picked. " + (l.length ? "It connects to " + names(l) + "." : "It has no strings yet."));
    } else say("Showing the whole topic again.");
  }

  var params = new URLSearchParams(location.search);
  var qt = params.get("topic"), qc = params.get("card");
  if (qt && topics[qt]) state.topic = qt;
  if (qc && D.items[qc]) { state.topic = qt && topics[qt] ? qt : D.items[qc].topic; state.pick = qc; }
  if (state.pick && D.items[state.pick].topic !== state.topic) state.topic = D.items[state.pick].topic;
  var asked = state.pick;  // the card the link asked for
  syncTop();

  function start() {
    board = document.getElementById("cx-board"); svg = document.getElementById("cx-strings");
    file = document.getElementById("cx-file"); legend = document.getElementById("cx-legend");
    status = document.getElementById("cx-status");
    if (hasArticles) document.getElementById("cx-key-article").hidden = false;
    lastMode = boardMode();
    /* The list can show now. The board waits for the fonts, because its cards are placed by their size, so only
       its space is set here. */
    if (lastMode) { syncAreas(); sizeBoard(); } else render("topic", null);
    listen();
    cardFonts().then(function () { if (boardMode() && !board.querySelector(".cx-card")) render("topic", null); }).then(whenRead).then(showAsked);
  }
  /* The two fonts on the cards. Only these: waiting for every font on the page would hold the board up longer. */
  function cardFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([document.fonts.load('600 19px "Playfair Display"'), document.fonts.load('400 15px "Source Sans 3"')]).catch(function () {});
  }
  /* The whole page has been read, so there is room to scroll. */
  function whenRead() {
    if (document.readyState !== "loading") return;
    return new Promise(function (done) {
      document.addEventListener("readystatechange", done, { once: true });
    });
  }
  /* Arriving from a tool page's "See how this tool connects to the rest" link: bring that tool's card
     into view (it can sit below the first screen, most of all on phones). Scroll only, no focus move. */
  function showAsked() {
    if (!asked || state.pick !== asked) return;
    var c = document.querySelector('.cx-card.selected[data-id="' + cssEsc(state.pick) + '"], .cx-card.target[data-id="' + cssEsc(state.pick) + '"]');
    if (c && c.offsetParent) c.scrollIntoView({ behavior: "auto", block: "center" });
  }

  var lastMode = null, rt;
  function listen() {
    sw.addEventListener("click", function () { state.list = !state.list; render("topic", null); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.pick && boardMode()) pick(null);
    });
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        var m = boardMode();
        if (m !== lastMode) { lastMode = m; render(null, null); }
        else if (m) renderBoard(null, null);
      }, 150);
    });
    window.addEventListener("beforeprint", function () { if (boardMode()) { board.hidden = true; file.hidden = false; renderList(null, null); } });
    window.addEventListener("afterprint", function () { render(null, null); });
  }
  window.PivotConnections = { start: start };
})();

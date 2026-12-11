/* Side panel logic for the Bluebook Word add-in. Also works in a plain browser (Copy only). */
(function () {
  "use strict";
  var B = window.Bluebook;
  var $ = function (id) { return document.getElementById(id); };

  // Field definitions per source type: [key, label, hint, options]
  var FIELDS = {
    "case": [
      ["party1", "First party", "e.g. Brown, or In re Smith"],
      ["party2", "Second party", "leave blank for In re / Ex parte"],
      ["abbreviate", "Abbreviate words in party names (T6)", "", { type: "checkbox", value: true }],
      ["row", [["volume", "Volume"], ["reporter", "Reporter", "", { list: "reporters" }], ["page", "First page"]]],
      ["row", [["pin", "Pin cite", "page"], ["court", "Court", "", { list: "courts" }], ["year", "Year"]]],
      ["parenthetical", "Explanatory parenthetical", "e.g. holding that …", { type: "textarea" }],
      ["history", "Subsequent history", "e.g. aff'd, 3 F.4th 4 (3d Cir. 2019)"],
      ["shortName", "Short name for later cites", "optional; defaults to first party"]
    ],
    statute: [
      ["row", [["title", "Title", "e.g. 42"], ["code", "Code", "", { list: "codes", value: "U.S.C." }]]],
      ["section", "Section(s)", "e.g. 1983, or 1981 to 1983"],
      ["row", [["publisher", "Publisher", "unofficial codes: West"], ["year", "Year", "optional"]]],
      ["parenthetical", "Parenthetical", "", { type: "textarea" }]
    ],
    regulation: [
      ["row", [["title", "Title", "e.g. 40"], ["code", "Code", "", { value: "C.F.R." }]]],
      ["row", [["section", "Section", "e.g. 60.1"], ["year", "Year"]]],
      ["parenthetical", "Parenthetical", "", { type: "textarea" }]
    ],
    constitution: [
      ["row", [["jurisdiction", "Jurisdiction", "", { list: "jurisdictions", value: "U.S." }],
        ["part", "Part", "", { type: "select", options: [["article", "Article"], ["amendment", "Amendment"], ["preamble", "Preamble"]] }]]],
      ["row", [["number", "Number", "e.g. 14"], ["section", "Section"], ["clause", "Clause"]]]
    ],
    article: [
      ["authors", "Author(s)", "separate with ;"],
      ["title", "Article title"],
      ["journal", "Journal (full name)", "e.g. Temple Law Review"],
      ["journalAbbr", "Journal abbreviation", "filled in for you; edit if needed"],
      ["row", [["volume", "Volume"], ["page", "First page"], ["pin", "Pin cite"]]],
      ["year", "Year"],
      ["parenthetical", "Parenthetical", "", { type: "textarea" }]
    ],
    book: [
      ["authors", "Author(s)", "separate with ;"],
      ["title", "Title"],
      ["row", [["pin", "Pin cite", "page"], ["edition", "Edition", "e.g. 6"], ["year", "Year"]]],
      ["editor", "Editor(s)", "optional; separate with ;"],
      ["parenthetical", "Parenthetical", "", { type: "textarea" }]
    ],
    website: [
      ["authors", "Author(s)", "optional; separate with ;"],
      ["title", "Page title"],
      ["site", "Website name", "e.g. SCOTUSblog"],
      ["url", "URL"],
      ["row", [["date", "Date posted", "", { type: "date" }], ["visited", "Last visited", "if no date", { type: "date" }]]],
      ["parenthetical", "Parenthetical", "", { type: "textarea" }]
    ]
  };

  var state = { mode: "court", target: "cursor", type: "case", data: {}, journalAbbrEdited: false };
  var store = null; // { sources: [], lastId: null }
  var inWord = false;

  // ---------- Storage: in the document when running in Word, else in the browser ----------
  function loadStore() {
    var raw = null;
    try {
      if (inWord) raw = Office.context.document.settings.get("bluebookCitations");
      else raw = JSON.parse(localStorage.getItem("bluebookCitations") || "null");
    } catch (e) { raw = null; }
    store = raw && raw.sources ? raw : { sources: [], lastId: null };
    if (inWord) {
      var m = Office.context.document.settings.get("bluebookMode");
      if (m) setMode(m, true);
    }
  }
  function saveStore() {
    if (inWord) {
      Office.context.document.settings.set("bluebookCitations", store);
      Office.context.document.settings.set("bluebookMode", state.mode);
      Office.context.document.settings.saveAsync(function () {});
    } else {
      try { localStorage.setItem("bluebookCitations", JSON.stringify(store)); } catch (e) {}
    }
    renderCited();
  }

  // ---------- Form ----------
  function fieldHtml(f) {
    var key = f[0], label = f[1], hint = f[2], o = f[3] || {};
    var id = "f_" + key;
    var val = state.data[key] != null ? state.data[key] : (o.value != null ? o.value : "");
    if (o.type === "checkbox") {
      return '<label class="check"><input type="checkbox" id="' + id + '" data-key="' + key + '"' + (val ? " checked" : "") + "> " + label + "</label>";
    }
    var head = '<label for="' + id + '">' + label + (hint ? ' <span class="hint">' + hint + "</span>" : "") + "</label>";
    if (o.type === "textarea") return head + '<textarea id="' + id + '" data-key="' + key + '" rows="2">' + escAttr(val) + "</textarea>";
    if (o.type === "select") {
      return head + '<select id="' + id + '" data-key="' + key + '">' + o.options.map(function (op) {
        return '<option value="' + op[0] + '"' + (val === op[0] ? " selected" : "") + ">" + op[1] + "</option>";
      }).join("") + "</select>";
    }
    return head + '<input id="' + id + '" data-key="' + key + '" type="' + (o.type || "text") + '"' +
      (o.list ? ' list="' + o.list + '"' : "") + ' value="' + escAttr(val) + '" autocomplete="off">';
  }
  function escAttr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }

  function renderFields() {
    var html = FIELDS[state.type].map(function (f) {
      if (f[0] === "row") {
        // In a row, hints move into placeholders to save space.
        return '<div class="row">' + f[1].map(function (c) { return "<div>" + fieldHtml([c[0], c[1], "", c[3]]).replace("autocomplete", 'placeholder="' + escAttr(c[2] || "") + '" autocomplete') + "</div>"; }).join("") + "</div>";
      }
      return fieldHtml(f);
    }).join("");
    $("fields").innerHTML = html;
    // Record defaults so the engine sees them.
    Array.prototype.forEach.call($("fields").querySelectorAll("[data-key]"), function (el) {
      state.data[el.dataset.key] = el.type === "checkbox" ? el.checked : el.value;
    });
    update();
  }

  function onInput(e) {
    var el = e.target;
    if (!el.dataset || !el.dataset.key) return;
    var key = el.dataset.key;
    state.data[key] = el.type === "checkbox" ? el.checked : el.value;
    if (key === "journalAbbr") state.journalAbbrEdited = el.value !== "";
    if (key === "journal" && !state.journalAbbrEdited) {
      var abbr = B.abbreviateJournal(el.value);
      state.data.journalAbbr = abbr;
      var out = $("f_journalAbbr"); if (out) out.value = abbr;
    }
    update();
  }

  function hasContent() {
    var d = state.data;
    switch (state.type) {
      case "case": return d.party1 && d.volume && d.reporter && d.page;
      case "statute": case "regulation": return d.section;
      case "constitution": return d.number || d.part === "preamble";
      case "article": return d.title && (d.journal || d.journalAbbr);
      case "book": return d.title;
      case "website": return d.title || d.url;
    }
    return false;
  }

  function currentSegs() {
    return B.full(state.type, state.data, state.mode, { signal: $("signal").value, lowercase: $("lowercase").checked });
  }

  function update() {
    var p = $("preview");
    if (!hasContent()) {
      p.className = "preview empty"; p.textContent = "Fill in the fields to see the citation.";
      $("insertBtn").disabled = $("copyBtn").disabled = true;
      return;
    }
    p.className = "preview";
    p.innerHTML = B.toHtml(currentSegs());
    $("insertBtn").disabled = !inWord; $("copyBtn").disabled = false;
  }

  // ---------- Insert into Word ----------
  function status(id, msg, kind) {
    var el = $(id); el.textContent = msg || ""; el.className = "status" + (kind ? " " + kind : "");
    if (msg && kind === "ok") setTimeout(function () { if (el.textContent === msg) el.textContent = ""; }, 3000);
  }

  function insertSegs(segs, statusId) {
    if (!inWord) { status(statusId, "Open this panel inside Word to insert. Use Copy instead.", "err"); return Promise.resolve(false); }
    var ooxml = B.toOoxml(segs);
    var footnote = state.target === "footnote";
    return Word.run(function (ctx) {
      var sel = ctx.document.getSelection();
      if (footnote) {
        if (!Office.context.requirements.isSetSupported("WordApi", "1.5")) {
          throw new Error("This version of Word can't add footnotes from an add-in. Switch to Insert at cursor.");
        }
        var note = sel.insertFootnote("");
        var para = note.body.paragraphs.getFirst();
        para.insertOoxml(ooxml, "End");
        return ctx.sync();
      }
      var r = sel.insertOoxml(ooxml, "Replace");
      r.select("End");
      return ctx.sync();
    }).then(function () { return true; }).catch(function (err) {
      // Fallback: HTML insert keeps italics even if OOXML is refused.
      if (footnote) throw err;
      return Word.run(function (ctx) {
        var r = ctx.document.getSelection().insertHtml(B.toHtml(segs), "Replace");
        r.select("End");
        return ctx.sync();
      }).then(function () { return true; });
    }).then(function (ok) {
      status(statusId, footnote ? "Footnote added." : "Inserted.", "ok");
      return ok;
    }).catch(function (err) {
      status(statusId, "Couldn't insert: " + (err && err.message ? err.message : err), "err");
      return false;
    });
  }

  function remember(type, data, segs) {
    var plain = B.toPlain(B.full(type, data, state.mode, {}));
    var existing = store.sources.filter(function (s) { return s.type === type && s.key === plain; })[0];
    if (!existing) {
      existing = { id: String(Date.now()), type: type, key: plain, data: JSON.parse(JSON.stringify(data)), note: "" };
      store.sources.push(existing);
    }
    store.lastId = existing.id;
    saveStore();
  }

  // ---------- Copy ----------
  function copySegs(segs, statusId) {
    var html = B.toHtml(segs), plain = B.toPlain(segs);
    var done = function () { status(statusId, "Copied with formatting.", "ok"); };
    if (navigator.clipboard && window.ClipboardItem) {
      navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" })
      })]).then(done, function () { legacyCopy(html) ? done() : status(statusId, "Couldn't copy.", "err"); });
    } else {
      legacyCopy(html) ? done() : status(statusId, "Couldn't copy.", "err");
    }
  }
  function legacyCopy(html) {
    var div = document.createElement("div");
    div.contentEditable = "true"; div.innerHTML = html;
    div.style.position = "fixed"; div.style.left = "-9999px";
    document.body.appendChild(div);
    var range = document.createRange(); range.selectNodeContents(div);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    sel.removeAllRanges(); div.remove();
    return ok;
  }

  // ---------- Already-cited list ----------
  var TYPE_NAMES = { "case": "Case", statute: "Statute", regulation: "Regulation", constitution: "Constitution", article: "Article", book: "Book", website: "Website" };

  function renderCited() {
    var list = $("citedList");
    $("citedCount").textContent = store.sources.length ? "(" + store.sources.length + ")" : "";
    if (!store.sources.length) {
      list.innerHTML = '<p class="muted">Nothing yet. Citations you insert from the New citation tab show up here.</p>';
      return;
    }
    list.innerHTML = store.sources.slice().reverse().map(function (s) {
      var isLast = s.id === store.lastId;
      var supraType = s.type === "article" || s.type === "book" || s.type === "website";
      return '<div class="card' + (isLast ? " last" : "") + '" data-id="' + s.id + '">' +
        '<span class="tag">' + TYPE_NAMES[s.type] + (isLast ? " · cited last" : "") + "</span>" +
        '<div class="cite">' + B.toHtml(B.full(s.type, s.data, state.mode, {})) + "</div>" +
        '<div class="row"><input class="pin" placeholder="' + (s.type === "statute" || s.type === "regulation" ? "Section" : "Pin cite") + '">' +
        (supraType && state.mode === "review" ? '<input class="noteNum" placeholder="Footnote #" value="' + escAttr(s.note || "") + '">' : "") +
        '<select class="sig">' + B.SIGNALS.map(function (x) { return '<option value="' + x + '">' + (x || "No signal") + "</option>"; }).join("") + "</select></div>" +
        '<div class="btns">' +
        '<button class="btn small" data-act="id"' + (isLast ? "" : ' title="Id. is only right when this was the last source cited"') + "><i>Id.</i></button>" +
        '<button class="btn small" data-act="short">Short form</button>' +
        '<button class="btn small" data-act="full">Full again</button>' +
        '<button class="btn small" data-act="copy">Copy short</button>' +
        '<button class="btn small" data-act="remove" title="Remove from this list">✕</button>' +
        "</div></div>";
    }).join("");
  }

  function onCitedClick(e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var card = btn.closest(".card");
    var src = store.sources.filter(function (s) { return s.id === card.dataset.id; })[0];
    if (!src) return;
    var pin = card.querySelector(".pin").value;
    var noteEl = card.querySelector(".noteNum");
    if (noteEl) { src.note = noteEl.value; }
    var opts = { pin: pin, note: src.note, signal: card.querySelector(".sig").value };
    var act = btn.dataset.act;
    if (act === "remove") {
      store.sources = store.sources.filter(function (s) { return s !== src; });
      if (store.lastId === src.id) store.lastId = null;
      saveStore(); return;
    }
    var segs = act === "id" ? B.id(src.type, opts)
      : act === "full" ? B.full(src.type, src.data, state.mode, opts)
      : B.short(src.type, src.data, state.mode, opts);
    if (act === "copy") { copySegs(segs, "status2"); return; }
    if (act === "id" && store.lastId !== src.id &&
      !confirm("Id. should only refer to the source cited immediately before. This wasn't the last source you inserted. Insert Id. anyway?")) return;
    insertSegs(segs, "status2").then(function (ok) {
      if (ok) { store.lastId = src.id; saveStore(); }
    });
  }

  // ---------- Header controls ----------
  function setMode(mode, silent) {
    state.mode = mode;
    Array.prototype.forEach.call($("modeSeg").children, function (b) { b.classList.toggle("on", b.dataset.mode === mode); });
    if (mode === "review") setTarget("footnote");
    if (!silent) { update(); if (store) saveStore(); }
  }
  function setTarget(t) {
    state.target = t;
    Array.prototype.forEach.call($("targetSeg").children, function (b) { b.classList.toggle("on", b.dataset.target === t); });
  }

  function init() {
    $("signal").innerHTML = B.SIGNALS.map(function (s) { return '<option value="' + s + '">' + (s || "No signal") + "</option>"; }).join("");
    $("modeSeg").addEventListener("click", function (e) { if (e.target.dataset.mode) setMode(e.target.dataset.mode); });
    $("targetSeg").addEventListener("click", function (e) { if (e.target.dataset.target) setTarget(e.target.dataset.target); });
    document.querySelector(".tabs").addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) { b.classList.toggle("on", b === t); });
      $("tab-new").hidden = t.dataset.tab !== "new";
      $("tab-cited").hidden = t.dataset.tab !== "cited";
      if (t.dataset.tab === "cited") renderCited();
    });
    $("type").addEventListener("change", function (e) { state.type = e.target.value; state.data = {}; state.journalAbbrEdited = false; renderFields(); });
    $("fields").addEventListener("input", onInput);
    $("fields").addEventListener("change", onInput);
    $("signal").addEventListener("change", update);
    $("lowercase").addEventListener("change", update);
    $("insertBtn").addEventListener("click", function () {
      var segs = currentSegs(), type = state.type, data = JSON.parse(JSON.stringify(state.data));
      insertSegs(segs, "status").then(function (ok) { if (ok) remember(type, data, segs); });
    });
    $("copyBtn").addEventListener("click", function () {
      copySegs(currentSegs(), "status");
      if (!inWord) remember(state.type, JSON.parse(JSON.stringify(state.data)));
    });
    $("clearBtn").addEventListener("click", function () { state.data = {}; state.journalAbbrEdited = false; renderFields(); status("status", ""); });
    $("citedList").addEventListener("click", onCitedClick);
    loadStore();
    renderFields();
    renderCited();
  }

  var started = false;
  function start(host) {
    if (started) return; started = true;
    inWord = !!(host && window.Office && Office.HostType && host === Office.HostType.Word);
    init();
  }
  if (window.Office && Office.onReady) {
    Office.onReady(function (info) { start(info && info.host); });
  } else {
    document.addEventListener("DOMContentLoaded", function () { start(null); });
    if (document.readyState !== "loading") start(null);
  }
})();

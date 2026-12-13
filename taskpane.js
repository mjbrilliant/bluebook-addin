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
    unreported: [
      ["party1", "First party"],
      ["party2", "Second party"],
      ["abbreviate", "Abbreviate words in party names (T6)", "", { type: "checkbox", value: true }],
      ["docket", "Docket number", "e.g. 2:18-cv-01234"],
      ["row", [["dbYear", "Year", "2019"], ["database", "Database", "", { list: "databases", value: "WL" }], ["dbNumber", "Number", "1234567"]]],
      ["row", [["pin", "Star page", "*3"], ["court", "Court", "", { list: "courts" }]]],
      ["date", "Exact date", "e.g. Jan. 5, 2019"],
      ["parenthetical", "Explanatory parenthetical", "e.g. holding that …", { type: "textarea" }],
      ["history", "Subsequent history"],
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

  var state = { mode: "court", target: "cursor", type: "case", data: {}, journalAbbrEdited: false, missing: {} };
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
    var ask = state.missing[key];
    var cls = ask ? ' class="missing"' : "";
    var after = ask ? '<div class="ask" id="ask_' + key + '">' + escAttr(ask) + "</div>" : "";
    if (o.type === "textarea") return head + '<textarea id="' + id + '" data-key="' + key + '" rows="2"' + cls + ">" + escAttr(val) + "</textarea>" + after;
    if (o.type === "select") {
      return head + '<select id="' + id + '" data-key="' + key + '">' + o.options.map(function (op) {
        return '<option value="' + op[0] + '"' + (val === op[0] ? " selected" : "") + ">" + op[1] + "</option>";
      }).join("") + "</select>";
    }
    return head + '<input id="' + id + '" data-key="' + key + '" type="' + (o.type || "text") + '"' + cls +
      (o.list ? ' list="' + o.list + '"' : "") + ' value="' + escAttr(val) + '" autocomplete="off">' + after;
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
    if (state.missing[key] && el.value) {
      delete state.missing[key];
      el.classList.remove("missing");
      var a = $("ask_" + key); if (a) a.remove();
    }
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
      case "unreported": return d.party1 && d.dbYear && d.dbNumber;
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
      p.className = "preview empty"; p.textContent = "Fill in the details to see the citation.";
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

  // Inserted OOXML carries no font, so Word would use the style's default (often Calibri).
  // Read the font of the text being replaced first, then put it back on the new text.
  function loadFont(range) { range.load("font/name,font/size"); return range; }
  function applyFont(from, to) {
    var name = from.font.name, size = from.font.size;
    if (name) to.font.name = name;
    if (size) to.font.size = size;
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
        // Put the cursor after the new footnote number so the next footnote follows it.
        note.reference.select("End");
        return ctx.sync();
      }
      loadFont(sel);
      return ctx.sync().then(function () {
        var r = sel.insertOoxml(ooxml, "Replace");
        applyFont(sel, r);
        r.select("End");
        return ctx.sync();
      });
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
  var TYPE_NAMES = { "case": "Case", unreported: "Case (Westlaw / Lexis)", statute: "Statute", regulation: "Regulation", constitution: "Constitution", article: "Article", book: "Book", website: "Website" };

  function renderCited() {
    var list = $("citedList");
    $("citedCount").textContent = store.sources.length ? store.sources.length : "";
    if (!store.sources.length) {
      list.innerHTML = '<div class="empty-state"><b>Nothing cited yet</b>Citations you insert from the New citation tab show up here, ready for <i>Id.</i> and short forms.</div>';
      return;
    }
    list.innerHTML = store.sources.slice().reverse().map(function (s) {
      var isLast = s.id === store.lastId;
      var supraType = s.type === "article" || s.type === "book" || s.type === "website";
      return '<div class="card' + (isLast ? " last" : "") + '" data-id="' + s.id + '">' +
        '<span class="tag">' + TYPE_NAMES[s.type] + (isLast ? ' <span class="pill">cited last</span>' : "") + "</span>" +
        '<div class="cite">' + B.toHtml(B.full(s.type, s.data, state.mode, {})) + "</div>" +
        '<div class="row"><input class="pin" placeholder="' + (s.type === "statute" || s.type === "regulation" ? "Section" : s.type === "unreported" ? "Star page" : "Pin cite") + '">' +
        (supraType && state.mode === "review" ? '<input class="noteNum" placeholder="Footnote #" value="' + escAttr(s.note || "") + '">' : "") +
        '<select class="sig">' + B.SIGNALS.map(function (x) { return '<option value="' + x + '">' + (x || "No signal") + "</option>"; }).join("") + "</select></div>" +
        '<div class="btns">' +
        '<button class="btn small' + (isLast ? " primary" : "") + '" style="flex:0 0 auto" data-act="id"' + (isLast ? "" : ' title="Id. is only right when this was the last source cited"') + "><i>Id.</i></button>" +
        '<button class="btn small" data-act="short">Short form</button>' +
        '<button class="btn small" data-act="full">Full again</button>' +
        '<button class="btn small" data-act="copy">Copy short</button>' +
        '<span class="spacer"></span><button class="btn small ghost" data-act="remove" title="Remove from this list" aria-label="Remove from this list">✕</button>' +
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

  // ---------- Reading a pasted citation ----------
  function readPaste() {
    var text = $("pasteBox").value;
    var out = $("readout");
    if (!text.trim()) { out.innerHTML = ""; return; }
    var r = B.parse(text);
    if (!r) {
      out.innerHTML = '<span class="warn">Couldn\'t read that as a citation.</span> It reads one full citation at a time. ' +
        "Short forms like <i>Id.</i> or <i>Smith</i>, 123 F.3d at 460 can't be read. Fill in the form below instead.";
      return;
    }
    state.type = r.type;
    $("type").value = r.type;
    state.data = r.data;
    state.missing = r.missing;
    state.journalAbbrEdited = !!r.data.journalAbbr;
    renderFields();
    var asks = Object.keys(r.missing).length;
    var html = '<span class="ok">Read as: ' + TYPE_NAMES[r.type] + ".</span>";
    if (asks) html += ' <span class="warn">' + asks + (asks === 1 ? " detail needs" : " details need") + " checking below.</span>";
    if (r.notes.length) html += "<ul>" + r.notes.map(function (n) { return "<li>" + escAttr(n) + "</li>"; }).join("") + "</ul>";
    out.innerHTML = html;
  }


  // ---------- Check document ----------
  var W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  var PKG_NS = "http://schemas.microsoft.com/office/2006/xmlPackage";
  var check = { blocks: null, issues: [], checked: 0, baseline: null, signature: null, busy: false, timer: null, showFixed: false, mode: null };

  function wAttr(el, name) { return el.getAttributeNS(W_NS, name) || el.getAttribute("w:" + name) || ""; }
  function wChild(el, name) {
    if (!el) return null;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (c.localName === name) return c;
    return null;
  }
  function onOff(el, name) {
    var f = wChild(el, name);
    if (!f) return undefined;
    var v = wAttr(f, "val");
    if (name === "u") return !!v && v !== "none";
    return !(v === "0" || v === "false" || v === "off");
  }

  function partRoot(pkgDoc, name) {
    var parts = pkgDoc.getElementsByTagNameNS(PKG_NS, "part");
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].getAttributeNS(PKG_NS, "name") === name || parts[i].getAttribute("pkg:name") === name) {
        var data = parts[i].getElementsByTagNameNS(PKG_NS, "xmlData")[0];
        return data ? data.firstElementChild : null;
      }
    }
    return null;
  }

  function styleTable(stylesRoot) {
    var map = {};
    if (stylesRoot) {
      var list = stylesRoot.getElementsByTagNameNS(W_NS, "style");
      for (var i = 0; i < list.length; i++) {
        var st = list[i], rPr = wChild(st, "rPr"), based = wChild(st, "basedOn");
        map[wAttr(st, "styleId")] = { i: onOff(rPr, "i"), u: onOff(rPr, "u"), sc: onOff(rPr, "smallCaps"), basedOn: based ? wAttr(based, "val") : "" };
      }
    }
    var get = function (id, key, depth) {
      var st = map[id];
      if (!st || depth > 10) return undefined;
      return st[key] !== undefined ? st[key] : get(st.basedOn, key, depth + 1);
    };
    return { get: get };
  }

  // Text of one paragraph with italic / small caps per character, and footnote references.
  function readParagraph(p, styles) {
    var text = "", st = [], refs = [];
    var walk = function (node, fmt) {
      for (var c = node.firstElementChild; c; c = c.nextElementSibling) {
        var n = c.localName;
        if (n === "del" || n === "moveFrom" || n === "txbxContent" || n === "p" || n === "instrText" || n === "delText" || n === "rPr" || n === "pPr") continue;
        if (n === "r") {
          var rPr = wChild(c, "rPr"), rs = wChild(rPr, "rStyle"), rsId = rs ? wAttr(rs, "val") : "";
          var pick = function (k, xml) { var v = onOff(rPr, xml); return v !== undefined ? v : !!styles.get(rsId, k, 0); };
          var f = { i: pick("i", "i") || pick("u", "u"), sc: pick("sc", "smallCaps") };
          for (var e = c.firstElementChild; e; e = e.nextElementSibling) {
            var en = e.localName, add = "";
            if (en === "t") add = e.textContent;
            else if (en === "tab") add = "\t";
            else if (en === "br" || en === "cr") add = "\n";
            else if (en === "noBreakHyphen") add = "-";
            else if (en === "footnoteReference") refs.push({ offset: text.length, id: wAttr(e, "id") });
            for (var k = 0; k < add.length; k++) { text += add[k]; st.push(f); }
          }
          continue;
        }
        walk(c, fmt);
      }
    };
    walk(p, null);
    return { text: text, styles: st, refs: refs };
  }

  function bodyParagraphs(root) {
    var out = [];
    var walk = function (node) {
      for (var c = node.firstElementChild; c; c = c.nextElementSibling) {
        if (c.localName === "p") out.push(c);
        else if (c.localName === "tbl" || c.localName === "tr" || c.localName === "tc" || c.localName === "sdt" || c.localName === "sdtContent") walk(c);
      }
    };
    walk(root);
    return out;
  }

  function inTable(el) {
    for (var n = el.parentNode; n; n = n.parentNode) if (n.localName === "tbl") return true;
    return false;
  }

  // Turns a Word package (body.getOoxml()) into blocks for Bluebook.checkDocument.
  // Footnotes missing from the package are returned in "pending" to be read separately.
  function blocksFromPackage(xml) {
    var pkg = new DOMParser().parseFromString(xml, "application/xml");
    var styles = styleTable(partRoot(pkg, "/word/styles.xml"));
    var docRoot = partRoot(pkg, "/word/document.xml");
    var body = docRoot ? docRoot.getElementsByTagNameNS(W_NS, "body")[0] : null;
    var fnRoot = partRoot(pkg, "/word/footnotes.xml");
    var fnById = {};
    if (fnRoot) {
      var fns = fnRoot.getElementsByTagNameNS(W_NS, "footnote");
      for (var i = 0; i < fns.length; i++) {
        var type = wAttr(fns[i], "type");
        if (type && type !== "normal") continue;
        fnById[wAttr(fns[i], "id")] = bodyParagraphs(fns[i]);
      }
    }
    var blocks = [], fnNumber = 0, pending = [];
    (body ? bodyParagraphs(body) : []).forEach(function (pEl, pi) {
      var r = readParagraph(pEl, styles);
      var block = { scope: "body", para: pi, text: r.text, styles: r.styles, refs: [], table: inTable(pEl) };
      r.refs.forEach(function (ref) {
        fnNumber++;
        var paras = fnById[ref.id];
        var fnBlocks = [];
        if (paras) {
          paras.forEach(function (fp, fi) {
            var fr = readParagraph(fp, styles);
            fnBlocks.push({ scope: "footnote", footnote: fnNumber, para: fi, text: fr.text, styles: fr.styles, refs: [] });
          });
        } else pending.push({ n: fnNumber, blocks: fnBlocks });
        block.refs.push({ offset: ref.offset, blocks: fnBlocks });
      });
      blocks.push(block);
    });
    return { blocks: blocks, pending: pending };
  }
  // For previewing the Check tab outside Word: runs the checker on a saved Word package.
  window.BluebookDebug = {
    blocksFromPackage: blocksFromPackage,
    preview: function (xml) {
      check.blocks = blocksFromPackage(xml).blocks;
      var res = B.checkDocument(check.blocks, state.mode);
      check.issues = res.issues; check.checked = res.checked;
      mergeBaseline(res.issues); renderCheck();
      return res;
    }
  };

  // Reads the whole document into blocks for Bluebook.checkDocument.
  function readDocument() {
    return Word.run(function (ctx) {
      var ox = ctx.document.body.getOoxml();
      var notes = ctx.document.body.footnotes;
      notes.load("items");
      return ctx.sync().then(function () {
        var parsed = blocksFromPackage(ox.value);
        var blocks = parsed.blocks, pending = parsed.pending;
        if (!pending.length) return blocks;
        // Some Word versions leave footnotes out of the document's package: read those one by one.
        var oxs = pending.map(function (pd) { return notes.items[pd.n - 1] ? notes.items[pd.n - 1].body.getOoxml() : null; });
        return ctx.sync().then(function () {
          pending.forEach(function (pd, k) {
            if (!oxs[k]) return;
            var fpkg = new DOMParser().parseFromString(oxs[k].value, "application/xml");
            var fstyles = styleTable(partRoot(fpkg, "/word/styles.xml"));
            var froot = partRoot(fpkg, "/word/document.xml");
            var fbody = froot ? froot.getElementsByTagNameNS(W_NS, "body")[0] : null;
            (fbody ? bodyParagraphs(fbody) : []).forEach(function (fp, fi) {
              var fr = readParagraph(fp, fstyles);
              pd.blocks.push({ scope: "footnote", footnote: pd.n, para: fi, text: fr.text, styles: fr.styles, refs: [] });
            });
          });
          return blocks;
        });
      });
    });
  }

  // Texts that Word search runs over for an issue: all main-text paragraphs, or one footnote's paragraphs.
  function scopeTexts(issue) {
    var out = [];
    check.blocks.forEach(function (b) {
      if (issue.scope === "body") out.push(b);
      else b.refs.forEach(function (r) { r.blocks.forEach(function (fb) { if (fb.footnote === issue.footnote) out.push(fb); }); });
    });
    return out;
  }
  function countIn(text, needle) {
    var n = 0, i = text.indexOf(needle);
    while (i >= 0) { n++; i = text.indexOf(needle, i + 1); }
    return n;
  }

  // Finds the issue's citation in Word. Returns a Range (loaded via ctx) or throws.
  function locate(ctx, issue) {
    var prefix = issue.original.slice(0, 200);
    var before = 0;
    scopeTexts(issue).forEach(function (b) {
      if (b.para < issue.para) before += countIn(b.text, prefix);
      // occurrences that start before this one in the same paragraph
      else if (b.para === issue.para) before += countIn(b.text.slice(0, issue.start + prefix.length - 1), prefix);
    });
    var getScope = function () {
      if (issue.scope === "body") return Promise.resolve(ctx.document.body);
      var notes = ctx.document.body.footnotes;
      notes.load("items");
      return ctx.sync().then(function () {
        var n = notes.items[issue.footnote - 1];
        if (!n) throw new Error("Couldn't find footnote " + issue.footnote + ". Click Check document again.");
        return n.body;
      });
    };
    return getScope().then(function (scope) {
      var found = scope.search(prefix.replace(/\^/g, "^^"), { matchCase: true });
      found.load("items");
      return ctx.sync().then(function () {
        var r = found.items[Math.max(0, before)] || found.items[0];
        if (!r) throw new Error("That citation has changed since the last check. Click Check document again.");
        if (issue.original.length <= 200) return r;
        var tail = r.expandTo(scope.getRange("End")).search(issue.original.slice(-40).replace(/\^/g, "^^"), { matchCase: true });
        tail.load("items");
        return ctx.sync().then(function () {
          if (!tail.items[0]) throw new Error("That citation has changed since the last check. Click Check document again.");
          return r.expandTo(tail.items[0]);
        });
      });
    });
  }

  function goTo(issue) {
    Word.run(function (ctx) {
      return locate(ctx, issue).then(function (r) { r.select(); return ctx.sync(); });
    }).catch(function (e) { status("status3", e.message || String(e), "err"); });
  }

  function fixIssue(issue) {
    var marked = laterFor(issue);
    // A highlighted citation is fixed, so take its highlight off first; the new text then comes in clean.
    if (marked) { unmark([marked]).then(function () { fixIssue(issue); }, function () {}); return; }
    var track = $("trackFixes").checked && Office.context.requirements.isSetSupported("WordApi", "1.4");
    Word.run(function (ctx) {
      var prev = null;
      if (track) ctx.document.load("changeTrackingMode");
      return ctx.sync().then(function () {
        if (track) { prev = ctx.document.changeTrackingMode; ctx.document.changeTrackingMode = "TrackAll"; }
        return locate(ctx, issue);
      }).then(function (r) {
        loadFont(r);
        return ctx.sync().then(function () {
          var n = r.insertOoxml(B.toOoxml(issue.suggested), "Replace");
          applyFont(r, n);
          return ctx.sync();
        });
      }).then(function () {
        if (track && prev !== null) { ctx.document.changeTrackingMode = prev; return ctx.sync(); }
      });
    }).then(function () {
      status("status3", "Fixed.", "ok");
      return runCheck();
    }).catch(function (e) { status("status3", "Couldn't fix it: " + (e.message || e), "err"); });
  }

  // ----- Come back later: highlighted citations -----
  // Each one is wrapped in an invisible content control tagged "bbc-later-…", so it can be found again after
  // edits, in the main text or a footnote, without touching highlights the writer made.
  var LATER = "bbc-later-", YELLOW = "#FFFF00";
  var later = { items: [] };   // { tag, text, footnote, old, key }

  function saveLater() {
    Office.context.document.settings.set("bluebookLater", later.items);
    Office.context.document.settings.saveAsync(function () {});
  }
  function loadLater() {
    if (!inWord) return;
    later.items = Office.context.document.settings.get("bluebookLater") || [];
  }

  // Runs work with Track Changes off, so highlighting isn't recorded as an edit, then puts the setting back.
  function untracked(ctx, work) {
    if (!Office.context.requirements.isSetSupported("WordApi", "1.4")) return work();
    ctx.document.load("changeTrackingMode");
    return ctx.sync().then(function () {
      var prev = ctx.document.changeTrackingMode;
      if (prev === "Off") return work();
      ctx.document.changeTrackingMode = "Off";
      var restore = function () { ctx.document.changeTrackingMode = prev; return ctx.sync(); };
      return work().then(function (v) { return restore().then(function () { return v; }); },
        function (e) { return restore().then(function () { throw e; }); });
    });
  }

  // Wraps a range, remembers its old highlight, and turns it yellow. Returns the new list entry.
  function markRange(ctx, range, info) {
    range.load("text,font/highlightColor");
    var parent = range.parentContentControlOrNullObject;
    parent.load("tag");
    var ox;
    return ctx.sync().then(function () {
      if (!range.text.trim()) throw new Error("Select a citation in your document first.");
      if (/[\r\n]/.test(range.text.trim())) throw new Error("Select one citation at a time, within one paragraph.");
      if (!parent.isNullObject && (parent.tag || "").indexOf(LATER) === 0) throw new Error("That citation is already highlighted.");
      if (range.font.highlightColor) return;
      ox = range.getOoxml(); // Word reports a mix of highlights as blank, so look at the text itself
      return ctx.sync();
    }).then(function () {
      if (ox && /<w:highlight\b(?![^>]*"none")/.test(ox.value)) throw new Error("Part of that text already has your own highlight, so it was left alone. Select a part without one.");
      var item = { tag: LATER + Date.now(), text: range.text.trim().slice(0, 240), footnote: info.footnote || null, old: range.font.highlightColor || null, key: info.key || null };
      return untracked(ctx, function () {
        var cc = range.insertContentControl();
        cc.tag = item.tag;
        cc.title = "Come back later";
        cc.appearance = "Hidden";
        cc.font.highlightColor = YELLOW;
        return ctx.sync();
      }).then(function () {
        later.items.push(item); saveLater(); renderCheck();
        status("status4", "Highlighted.", "ok");
        return item;
      });
    });
  }
  // Looks for a highlighted citation inside the footnotes. Gives { n, cc } or null.
  function findInNotes(ctx, tag) {
    if (!Office.context.requirements.isSetSupported("WordApi", "1.5")) return Promise.resolve(null);
    var notes = ctx.document.body.footnotes;
    notes.load("items");
    return ctx.sync().then(function () {
      var hits = notes.items.map(function (n) { var c = n.body.contentControls.getByTag(tag); c.load("items"); return c; });
      return ctx.sync().then(function () {
        for (var i = 0; i < hits.length; i++) if (hits[i].items[0]) return { n: i + 1, cc: hits[i].items[0] };
        return null;
      });
    });
  }
  function markSelection() {
    if (!inWord) { status("status4", "Open this panel inside Word to highlight citations.", "err"); return; }
    Word.run(function (ctx) { return markRange(ctx, ctx.document.getSelection(), {}); }).then(function (item) {
      // The footnote number is only a label, so a failure here doesn't matter.
      return Word.run(function (ctx) { return findInNotes(ctx, item.tag); }).then(function (hit) {
        if (hit) { item.footnote = hit.n; saveLater(); renderCheck(); }
      }).catch(function () {});
    }, function (e) { status("status4", e.message || String(e), "err"); });
  }
  function markIssue(issue) {
    if (!inWord) { status("status3", "Open this panel inside Word to highlight citations.", "err"); return; }
    Word.run(function (ctx) {
      return locate(ctx, issue).then(function (r) { return markRange(ctx, r, { footnote: issue.footnote, key: issue.key }); });
    }).catch(function (e) { status("status3", "Couldn't highlight it: " + (e.message || e), "err"); });
  }
  function findLater(ctx, tag) {
    var cc = ctx.document.contentControls.getByTag(tag);
    cc.load("items");
    return ctx.sync().then(function () {
      if (cc.items[0]) return cc.items[0];
      return findInNotes(ctx, tag).then(function (hit) { return hit && hit.cc; });
    });
  }
  function goToLater(item) {
    Word.run(function (ctx) {
      return findLater(ctx, item.tag).then(function (cc) {
        if (!cc) throw new Error("That citation is no longer in the document. Click Done to take it off the list.");
        cc.getRange("Content").select();
        return ctx.sync();
      });
    }).catch(function (e) { status("status4", e.message || String(e), "err"); });
  }
  // Puts back the old highlight and removes the wrapper, keeping the text.
  function unmark(items) {
    return Word.run(function (ctx) {
      return untracked(ctx, function () {
      var chain = Promise.resolve();
      items.forEach(function (item) {
        chain = chain.then(function () { return findLater(ctx, item.tag); }).then(function (cc) {
          if (!cc) return;
          cc.font.highlightColor = item.old;
          cc.delete(true);
          return ctx.sync();
        });
      });
      return chain;
      });
    }).then(function () {
      later.items = later.items.filter(function (x) { return items.indexOf(x) < 0; });
      saveLater(); renderCheck();
    }).catch(function (e) { status("status4", "Couldn't remove the highlight: " + (e.message || e), "err"); throw e; });
  }
  function laterFor(issue) { 
    return later.items.filter(function (x) {
      return (x.key && x.key === issue.key) || !!x.footnote && x.footnote === issue.footnote && x.text === issue.original.trim().slice(0, 240);
    })[0];
  }

  function renderLater() {
    $("laterHint").hidden = later.items.length > 0;
    $("laterClear").hidden = later.items.length < 2;
    $("laterList").innerHTML = later.items.map(function (x, i) {
      return '<div class="later-item" data-i="' + i + '"><div class="cite">' + escAttr(x.text) + '</div><div class="btns"><span class="where">' +
        (x.footnote ? "Footnote " + x.footnote : "") + '</span><button class="btn small" data-act="go">Go to</button>' +
        '<button class="btn small" data-act="done" title="Remove the highlight and take it off this list">Done</button></div></div>';
    }).join("");
  }

  // ----- progress across checks -----
  function saveCheck() {
    if (!inWord) return;
    Office.context.document.settings.set("bluebookCheck", { mode: check.mode, baseline: check.baseline, engine: B.VERSION });
    Office.context.document.settings.saveAsync(function () {});
  }
  function loadCheck() {
    if (!inWord) return;
    var saved = Office.context.document.settings.get("bluebookCheck");
    // A count saved by an older version of the checker would treat flags the new version no longer raises
    // as "fixed", so start the count over whenever the checker changes.
    if (saved && saved.baseline && saved.engine === B.VERSION) { check.baseline = saved.baseline; check.mode = saved.mode; }
  }

  function mergeBaseline(issues) {
    if (!check.baseline || check.mode !== state.mode) { check.baseline = {}; check.mode = state.mode; }
    var now = {};
    issues.forEach(function (x) {
      now[x.key] = true;
      var b = check.baseline[x.key];
      if (!b) check.baseline[x.key] = { status: "open", label: B.toPlain(x.originalSegs).slice(0, 90), kind: x.kind };
      else if (b.status === "fixed") b.status = "open"; // came back
    });
    Object.keys(check.baseline).forEach(function (k) {
      var b = check.baseline[k];
      if (b.status === "open" && !now[k]) b.status = "fixed";
    });
    saveCheck();
  }

  function runCheck() {
    if (!inWord) { status("status3", "Open this panel inside Word to check a document.", "err"); return Promise.resolve(); }
    if (check.busy) return Promise.resolve();
    check.busy = true;
    $("checkBtn").disabled = true;
    if (!check.blocks) status("status3", "Checking…");
    // Each pass reads the document fresh from Word. If two passes disagree (say, you were typing), it checks once more.
    var pass = function () {
      return readDocument().then(function (blocks) {
        var res = B.checkDocument(blocks, state.mode);
        return { blocks: blocks, res: res, print: res.checked + JSON.stringify(res.issues.map(function (x) { return [x.key, x.footnote, x.para, x.start]; })) };
      });
    };
    return pass().then(function (one) {
      return pass().then(function (two) { return one.print === two.print ? two : pass(); });
    }).then(function (last) {
      check.blocks = last.blocks;
      var res = last.res;
      check.issues = res.issues;
      check.checked = res.checked;
      mergeBaseline(res.issues);
      return signature().then(function (sig) { check.signature = sig; });
    }).then(function () {
      if ($("status3").textContent === "Checking…") status("status3", "");
      renderCheck();
      startWatching();
    }).catch(function (e) {
      status("status3", "Couldn't check the document: " + (e.message || e), "err");
    }).then(function () { check.busy = false; $("checkBtn").disabled = false; });
  }

  // Cheap fingerprint of the document's text, to notice edits and re-check automatically.
  function signature() {
    return Word.run(function (ctx) {
      var body = ctx.document.body;
      body.load("text");
      var notes = body.footnotes;
      notes.load("items/body/text");
      return ctx.sync().then(function () {
        var t = body.text + "\u0001" + notes.items.map(function (n) { return n.body.text; }).join("\u0002");
        var h = 0;
        for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
        return t.length + ":" + h;
      });
    });
  }
  function startWatching() {
    if (check.timer) return;
    check.timer = setInterval(function () {
      if ($("tab-check").hidden || check.busy || !check.baseline) return;
      signature().then(function (sig) { if (sig !== check.signature) runCheck(); }).catch(function () {});
    }, 3000);
  }

  var KIND_NAMES = { format: "Format", typeface: "Typeface", incomplete: "Missing details", order: "Citation order" };

  function renderCheck() {
    var base = check.baseline || {};
    var keys = Object.keys(base);
    var fixed = keys.filter(function (k) { return base[k].status === "fixed"; });
    var ignored = keys.filter(function (k) { return base[k].status === "ignored"; });
    var total = keys.length - ignored.length;
    var prog = $("progress");
    prog.hidden = !check.blocks;
    var pct = total ? Math.round(100 * fixed.length / total) : 100;
    $("progBar").style.width = pct + "%";
    $("progPct").textContent = total ? pct + "%" : "";
    prog.classList.toggle("done", fixed.length === total);
    $("progLabel").textContent = !total ? "No problems found" : fixed.length === total ? "All " + total + " flagged problems fixed" : fixed.length + " of " + total + " problems fixed";
    $("progSub").textContent = "Checked " + check.checked + " citation" + (check.checked === 1 ? "" : "s") + " twice" +
      (ignored.length ? " · " + ignored.length + " ignored" : "") + " · updates as you edit";

    var open = check.issues.filter(function (x) { return base[x.key] && base[x.key].status === "open"; });
    $("checkCount").textContent = check.blocks && open.length ? open.length : "";

    // Filter chips by kind of problem
    var counts = {};
    open.forEach(function (x) { counts[x.kind] = (counts[x.kind] || 0) + 1; });
    var kinds = Object.keys(KIND_NAMES).filter(function (k) { return counts[k]; });
    if (check.filter && !counts[check.filter]) check.filter = null;
    $("issueFilters").innerHTML = kinds.length > 1 ?
      '<button class="chip' + (check.filter ? "" : " on") + '" data-kind="">All ' + open.length + "</button>" +
      kinds.map(function (k) {
        return '<button class="chip' + (check.filter === k ? " on" : "") + '" data-kind="' + k + '"><span class="dot ' + k + '"></span>' + KIND_NAMES[k] + " " + counts[k] + "</button>";
      }).join("") : "";

    var shown = open.filter(function (x) { return !check.filter || x.kind === check.filter; });
    $("issueList").innerHTML = shown.map(function (x) {
      var where = x.scope === "footnote" ? "Footnote " + x.footnote : "Main text";
      return '<div class="card issue ' + x.kind + '" data-i="' + check.issues.indexOf(x) + '">' +
        '<div class="head"><span class="tag">' + KIND_NAMES[x.kind] + '</span><span class="where">' + where + "</span></div>" +
        '<div class="diff' + (x.suggested ? " was" : "") + '"><div class="lbl">In document</div><div class="cite">' + B.toHtml(x.originalSegs) + "</div></div>" +
        (x.suggested ? '<div class="diff now"><div class="lbl">Suggested</div><div class="cite">' + B.toHtml(x.suggested) + "</div></div>" : "") +
        (x.messages.length ? "<ul>" + x.messages.map(function (m) { return "<li>" + escAttr(m) + "</li>"; }).join("") + "</ul>" : "") +
        '<div class="btns">' +
        (x.suggested ? '<button class="btn small good" data-act="fix">Fix</button>' : "") +
        '<button class="btn small" data-act="goto">Go to</button>' +
        (laterFor(x) ? '<button class="btn small mark on" data-act="unmark" title="Remove the yellow highlight">Highlighted</button>' :
          '<button class="btn small mark" data-act="mark" title="Highlight it in yellow and come back later">Highlight</button>') +
        '<span class="spacer"></span><button class="btn small ghost" data-act="ignore">Ignore</button></div></div>';
    }).join("");

    renderLater();
    var fw = $("fixedWrap");
    fw.hidden = !fixed.length;
    $("fixedToggle").textContent = (check.showFixed ? "Hide" : "Show") + " fixed (" + fixed.length + ")";
    $("fixedList").hidden = !check.showFixed;
    $("fixedList").innerHTML = fixed.map(function (k) { return "<div>" + escAttr(base[k].label) + "</div>"; }).join("");
  }

  function onIssueClick(e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var issue = check.issues[+btn.closest(".issue").dataset.i];
    if (!issue) return;
    if (btn.dataset.act === "goto") goTo(issue);
    else if (btn.dataset.act === "fix") fixIssue(issue);
    else if (btn.dataset.act === "mark") markIssue(issue);
    else if (btn.dataset.act === "unmark") unmark([laterFor(issue)]).catch(function () {});
    else if (btn.dataset.act === "ignore") {
      check.baseline[issue.key].status = "ignored";
      saveCheck(); renderCheck();
    }
  }

  // ---------- Header controls ----------
  function setMode(mode, silent) {
    state.mode = mode;
    Array.prototype.forEach.call($("modeSeg").children, function (b) { b.classList.toggle("on", b.dataset.mode === mode); });
    if (mode === "review") setTarget("footnote");
    if (!silent) {
      update(); if (store) saveStore();
      if (check.blocks) { check.baseline = null; runCheck(); }
    }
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
      $("tab-check").hidden = t.dataset.tab !== "check";
      window.scrollTo(0, 0);
      if (t.dataset.tab === "cited") renderCited();
      if (t.dataset.tab === "check" && check.baseline && !check.blocks) runCheck();
    });
    $("type").addEventListener("change", function (e) { state.type = e.target.value; state.data = {}; state.missing = {}; state.journalAbbrEdited = false; renderFields(); });
    $("readBtn").addEventListener("click", readPaste);
    $("pasteBox").addEventListener("paste", function () { setTimeout(readPaste, 0); });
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
    $("clearBtn").addEventListener("click", function () {
      state.data = {}; state.missing = {}; state.journalAbbrEdited = false;
      $("pasteBox").value = ""; $("readout").innerHTML = "";
      renderFields(); status("status", "");
    });
    $("citedList").addEventListener("click", onCitedClick);
    $("checkBtn").addEventListener("click", runCheck);
    $("resetBtn").addEventListener("click", function () {
      check.baseline = null; check.blocks = null; check.issues = [];
      saveCheck(); renderCheck(); runCheck();
    });
    $("issueList").addEventListener("click", onIssueClick);
    $("issueFilters").addEventListener("click", function (e) {
      var c = e.target.closest(".chip"); if (!c) return;
      check.filter = c.dataset.kind || null; renderCheck();
    });
    $("markSelBtn").addEventListener("mousedown", function (e) { e.preventDefault(); });
    $("markSelBtn").addEventListener("click", markSelection);
    $("laterClear").addEventListener("click", function () { unmark(later.items.slice()).catch(function () {}); });
    $("laterList").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-act]"); if (!b) return;
      var item = later.items[+b.closest(".later-item").dataset.i];
      if (b.dataset.act === "go") goToLater(item); else unmark([item]).catch(function () {});
    });
    $("fixedToggle").addEventListener("click", function () { check.showFixed = !check.showFixed; renderCheck(); });
    if (!inWord) $("checkBtn").title = "Open this panel inside Word to check a document.";
    loadCheck();
    loadLater();
    renderLater();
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

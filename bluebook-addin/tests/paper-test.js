// Footnotes modeled on a seminar paper that exposed article, pin and treaty bugs.
const B = require("../bluebook.js");
function mk(src, extra) {
  let text = "", styles = [], i = false, sc = false;
  for (const c of src) { if (c === "_") { i = !i; continue; } if (c === "^") { sc = !sc; continue; } text += c; styles.push({ i, sc }); }
  return Object.assign({ scope: "body", para: 0, text, styles, refs: [] }, extra || {});
}
let pass = 0, fail = 0;
function ok(label, cond, detail) { if (cond) pass++; else { fail++; console.log("FAIL " + label + (detail ? "\n  " + detail : "")); } }
function run(fns, mode) {
  const body = mk("Text.", {});
  body.refs = fns.map((src, i) => ({ offset: 5, blocks: [mk(src, { scope: "footnote", footnote: i + 1 })] }));
  return B.checkDocument([body], mode);
}
const show = r => r.issues.map(x => "n." + x.footnote + " " + x.kind + ": " + x.original + (x.suggested ? " -> " + B.toPlain(x.suggested) : "") + " | " + x.messages.join(" ")).join("\n  ");

// 1. Article without a year, never cited in full: read as an article, title kept, year asked for.
let r = run(["Harris, _Time to Reboot?_, 47 Ariz. St. L.J. 801."], "court");
ok("no-year article keeps title", !r.issues.some(x => x.suggested && !/Time to Reboot\?/.test(B.toPlain(x.suggested))), show(r));
ok("no-year article asks for year", r.issues.some(x => x.kind === "incomplete" && /Year of publication/.test(x.messages.join(" "))), show(r));
ok("no-year article not read as a case", !r.issues.some(x => /Which court|Abbreviates words/.test(x.messages.join(" "))), show(r));

// 2. Same, but cited in full earlier: suggest the supra short form instead.
r = run(["Jane Harris, _Time to Reboot?: Rethinking Notice_, 47 ^Ariz. St. L.J.^ 801, 810 (2015).", "Harris, Time to Reboot?, 47 Ariz. St. L.J. 801."], "review");
ok("repeat article -> supra advice", r.issues.length === 1 && r.issues[0].kind === "order" && /Harris, supra note 1, at \[page\]/.test(r.issues[0].messages[0]), show(r));
r = run(["Jane Harris, _Time to Reboot?_, 47 ^Ariz. St. L.J.^ 801 (2015).", "Harris, _Time to Reboot?_, 47 Ariz. St. L.J. 801, 820."], "review");
ok("repeat article with pin -> supra fix", r.issues.length === 1 && B.toPlain(r.issues[0].suggested) === "Harris, supra note 1, at 820" && /at 820 \(Rule 16\.9\)/.test(r.issues[0].messages[0]), show(r));

// 3. Pin with a footnote reference keeps its space.
r = run(["_Sony Corp. of Am. v. Universal City Studios, Inc._, 464 U.S. 417, 442 (1984).", "_Sony_, 464 U.S. at 442 n.9."], "court");
ok("short form n.9 not flagged", r.issues.length === 0, show(r));
r = run(["_Sony Corp. of Am. v. Universal City Studios, Inc._, 464 U.S. 417, 442 n.9 (1984)."], "court");
ok("full cite n.9 not flagged", r.issues.length === 0, show(r));
r = run(["_Sony Corp. of Am. v. Universal City Studios, Inc._, 464 U.S. 417 (1984).", "Sony, 464 U.S. at 442 n.9."], "court");
ok("typeface fix keeps 442 n.9", r.issues.length === 1 && B.toPlain(r.issues[0].suggested) === "Sony, 464 U.S. at 442 n.9", show(r));

// 4. Treaty with "arts." is not split or read as a case.
r = run(["Understanding on Rules and Procedures Governing the Settlement of Disputes arts. 3, 22, Apr. 15, 1994, Marrakesh Agreement Establishing the World Trade Organization, Annex 2, 1869 U.N.T.S. 401; TRIPS art. 64(1)."], "court");
ok("treaty not flagged", r.issues.length === 0, show(r));
r = run(["Digital Millennium Copyright Act, Pub. L. No. 105-304, 112 Stat. 2860 (1998)."], "court");
ok("session law not read as a case", r.issues.length === 0, show(r));

// 5. Parser still reads ordinary articles and pastes.
const pa = B.parse("Jane Doe, Rethinking Footnotes, 95 Temple Law Review 1, 15 (2022)");
ok("paste article with year", pa && pa.type === "article" && pa.data.year === "2022" && !pa.missing.year);
const pb = B.parse("Harris, Time to Reboot?, 47 Ariz. St. L.J. 801");
ok("paste article without year", pb && pb.type === "article" && pb.data.title === "Time to Reboot?" && pb.missing.year);

// 6. Review-mode typefaces: U.S.C. and named Acts roman; Id. italic; prose with § isn't a statute.
r = run(["17 U.S.C. § 512(c)(3)(A).", "Copyright Act § 27(2).", "_Id._ § 27(3)."], "review");
ok("U.S.C. and Act roman in review", r.issues.length === 0, show(r));
r = run(["Cal. Penal Code § 187 (West 2014)."], "review");
ok("state code small caps in review", r.issues.length === 1 && r.issues[0].kind === "typeface" && /small caps/.test(r.issues[0].messages[0]), show(r));
let body = mk("The duty will not arise until an OSP receives a notice that meets the requirements of § 512(c)(3)(A). More text.");
ok("prose with section sign skipped", B.checkDocument([body], "review").issues.length === 0, show(B.checkDocument([body], "review")));

// 7. Article short form written like a case: suggest supra.
r = run(["Mark A. Lemley & R. Anthony Reese, _Reducing Digital Copyright Infringement_, 56 ^Stan. L. Rev.^ 1345 (2004).", "Lemley & Reese, 56 Stan. L. Rev. at 1350."], "review");
ok("article short form -> supra", r.issues.length === 1 && B.toPlain(r.issues[0].suggested) === "Lemley & Reese, supra note 1, at 1350", show(r));

// 8. Article with URL after the year counts as a full cite.
r = run(["Donald P. Harris, _Time to Reboot?: DMCA 2.0_, 47 ^Ariz. St. L.J.^ 801 (2015), https://example.org/harris.pdf.", "Harris, Time to Reboot?, 47 Ariz. St. L.J. 801, 805."], "review");
ok("URL article registered", r.issues.length === 1 && B.toPlain(r.issues[0].suggested) === "Harris, supra note 1, at 805", show(r));

// 9. Short form missing "at"; blank pins; judge parenthetical.
r = run(["Cox Commc'ns, Inc. v. Sony Music Ent., 607 U.S. 583 (2026).", "_Cox_, 607 U.S. 583 (Thomas, J., delivering the opinion of the Court).", "_Cox_, 607 U.S. at ##."], "review");
{ // "__" can't be typed through mk(), which reads _ as italics; swap it in afterwards.
  const body2 = mk("Text.", {});
  body2.refs = ["Cox Commc'ns, Inc. v. Sony Music Ent., 607 U.S. 583 (2026).", "_Cox_, 607 U.S. 583 (Thomas, J., delivering the opinion of the Court).", "_Cox_, 607 U.S. at ##."]
    .map((src, i) => { const f = mk(src, { scope: "footnote", footnote: i + 1 }); f.text = f.text.replace("##", "__"); return { offset: 5, blocks: [f] }; });
  r = B.checkDocument([body2], "review");
}
ok("missing at -> one incomplete", r.issues.filter(x => x.footnote === 2).length === 1 && /Cox, 607 U\.S\. at \[page\] \(Thomas, J\./.test(r.issues[0].messages[0]), show(r));
ok("blank pin -> fill in", r.issues.filter(x => x.footnote === 3).length === 1 && /Fill in the page/.test(r.issues.filter(x => x.footnote === 3)[0].messages[0]), show(r));

// 10. Id. after an unreadable footnote; statute with two subsections; history reporter short form.
r = run(["_Cox Commc'ns, Inc. v. Sony Music Ent._, 607 U.S. 583 (2026); 17 U.S.C. § 512(c).", "YouTube and Cyando, ¶ 102.", "_Id._"], "court");
ok("Id. after unknown cite not flagged", !r.issues.some(x => x.footnote === 3), show(r));
r = run(["17 U.S.C. § 512(i)(1)(A), (m)(1); Perfect 10, Inc. v. CCBill LLC, 488 F.3d 1102, 1109–11 (9th Cir. 2007).", "_CCBill_, 488 F.3d at 1113."], "review");
ok("CCBill registered after two-subsection statute", r.issues.length === 0, show(r));
r = run(["Viacom Int'l Inc. v. YouTube, Inc., 718 F. Supp. 2d 514 (S.D.N.Y. 2010), _aff'd in part, vacated in part_, 676 F.3d 19 (2d Cir. 2012).", "_Viacom_, 676 F.3d at 35."], "review");
ok("history reporter short form ok", r.issues.length === 0, show(r));

console.log(pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);

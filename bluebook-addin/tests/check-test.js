const B = require("../bluebook.js");
// Build a block from text where _x_ is italic and ^x^ is small caps.
function mk(src, extra) {
  let text = "", styles = [], i = false, sc = false;
  for (const c of src) {
    if (c === "_") { i = !i; continue; }
    if (c === "^") { sc = !sc; continue; }
    text += c; styles.push({ i, sc });
  }
  return Object.assign({ scope: "body", para: 0, text, styles, refs: [] }, extra || {});
}
let pass = 0, fail = 0;
function expectIssues(label, blocks, mode, want) {
  const r = B.checkDocument(blocks, mode);
  const got = r.issues.map(x => x.kind + ": " + B.toPlain(x.originalSegs).slice(0, 40)).sort();
  const w = want.slice().sort();
  const ok = JSON.stringify(got) === JSON.stringify(w);
  if (ok) pass++; else {
    fail++;
    console.log("FAIL " + label + "\n  got:\n    " + got.join("\n    ") + "\n  want:\n    " + w.join("\n    "));
    r.issues.forEach(x => console.log("   - " + x.kind + " | " + x.original + " -> " + (x.suggested ? B.toPlain(x.suggested) : "") + " | " + x.messages.join(" ")));
  }
  return r;
}

// 1. Main text of a brief (court document style)
const p1 = mk("The court agreed with the agency. _Smith Mfg. Co. v. Nat'l Lab. Rels. Bd._, 123 F.3d 456, 460 (3d Cir. 1997). " +
  "In _Doe v. Roe_, 1 F.3d 1 (3d Cir. 1990), the court held otherwise. " +
  "_See_ _Brown v. Board of Education_, 347 U.S. 483, 495 (1954); _see also_ _Roe v. Wade_, 410 U.S. 113 (1973). " +
  "_Id._ at 5. Smith Mfg., 123 F.3d at 461. _Jones v. Smith_, 1 F.Supp.2d 2 (E.D. Pa. Jan. 5, 1998).");
const r1 = expectIssues("brief body", [p1], "court", [
  "format: See Brown v. Board of Education, 347 U.S",
  "order: Id. at 5",
  "typeface: Smith Mfg., 123 F.3d at 461",
  "format: Jones v. Smith, 1 F.Supp.2d 2 (E.D. Pa. ",
]);
console.log("  checked", r1.checked, "citations");

// 2. Footnotes (law review style), anchored to body text
const fn1 = mk("^ ^_See_ 42 U.S.C.A. § 1983 (West 2020). The statute is broad, and courts read it that way.", { scope: "footnote", footnote: 1, para: 0 });
const fn2 = mk(" Jane Doe, _Rethinking Footnotes_, 95 ^Temp. L. Rev.^ 1, 15 (2022).", { scope: "footnote", footnote: 2, para: 0 });
const fn3 = mk(" _Id._ at 16.", { scope: "footnote", footnote: 3, para: 0 });
const fn4 = mk(" Roe v. Wade, 410 U.S. 113 (1973); Doe, _supra_ note 2, at 3.", { scope: "footnote", footnote: 4, para: 0 });
const fn5 = mk(" Roe, _supra_.", { scope: "footnote", footnote: 5, para: 0 });
const fn6 = mk(" Smith v. Jones, 1 F.3d 1, 4 (1999). Jane Roe, _Another Article_, 96 Temp. L. Rev. 2 (2023).", { scope: "footnote", footnote: 6, para: 0 });
const body = mk("Courts disagree. Others agree. More text here. And more.", { refs: [
  { offset: 16, blocks: [fn1] }, { offset: 30, blocks: [fn2] }, { offset: 46, blocks: [fn3] },
  { offset: 50, blocks: [fn4] }, { offset: 52, blocks: [fn5] }, { offset: 54, blocks: [fn6] }] });
const r2 = expectIssues("law review footnotes", [body], "review", [
  "format: See 42 U.S.C.A. § 1983 (West 2020)",
  "order: Roe, supra",
  "incomplete: Smith v. Jones, 1 F.3d 1, 4 (1999)",
  "typeface: Jane Roe, Another Article, 96 Temp. L. R",
]);
r2.issues.forEach(x => console.log("   " + x.kind + " fn" + x.footnote + ": " + x.messages.join(" ")));

// 3. Id. with nothing before it
expectIssues("orphan Id.", [mk("_Id._ at 3.")], "court", ["order: Id. at 3"]);
// 4. Signal capitalization and comma
expectIssues("signal errors", [mk("_See,_ _Roe v. Wade_, 410 U.S. 113 (1973). _Roe v. Wade_, 410 U.S. 113 (1973); _See also_ _Doe v. Roe_, 1 F.3d 1 (3d Cir. 1990).")], "court",
  ["format: See, Roe v. Wade, 410 U.S. 113 (1973)", "order: Roe v. Wade, 410 U.S. 113 (1973)", "format: See also Doe v. Roe, 1 F.3d 1 (3d Cir. 1"]);
// 5. Prose with citation-like text is ignored
expectIssues("prose ignored", [mk("The Court decided Roe v. Wade, 410 U.S. 113 (1973), in 1973. Under 42 U.S.C. § 1983, plaintiffs may sue. Section 1983 matters.")], "court", []);
// 6. A clean brief raises nothing
expectIssues("clean", [mk("_See_ _Roe v. Wade_, 410 U.S. 113, 153 (1973). _Id._ at 154. _Roe_, 410 U.S. at 155. 42 U.S.C. § 1983. _Doe v. Roe_, No. 18-1234, 2019 WL 1234567, at *3 (E.D. Pa. Jan. 5, 2019). _Doe_, 2019 WL 1234567, at *4.")], "court", []);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

const B = require("../bluebook.js");
let pass = 0, fail = 0;
const out = (r, mode) => B.toPlain(B.full(r.type, r.data, mode || "court", {}));
function check(label, paste, want, wantMissing, mode) {
  const r = B.parse(paste);
  if (!r) { fail++; console.log("FAIL " + label + ": not recognized"); return; }
  const got = out(r, mode);
  const miss = Object.keys(r.missing).sort().join(",");
  const ok = got === want && (wantMissing === undefined || miss === wantMissing);
  if (ok) pass++; else { fail++; console.log(`FAIL ${label}\n  got:  ${got}  [missing: ${miss}]\n  want: ${want}  [missing: ${wantMissing}]\n  notes: ${r.notes.join(" | ")}`); }
}

// Westlaw "Copy with Reference": quote, then citation on its own line
check("WL copy with reference",
  '"The Board exceeded its statutory authority."\n\nSmith Mfg. Co. v. Nat\'l Labor Relations Bd., 123 F.3d 456, 460 (3d Cir. 1997)',
  "Smith Mfg. Co. v. Nat’l Lab. Rels. Bd., 123 F.3d 456, 460 (3d Cir. 1997).".replace("’","'"), "");
// Westlaw parallel citations and location descriptors
check("WL Brown parallel",
  "Brown v. Bd. of Educ. of Topeka, Shawnee Cty., Kan., 347 U.S. 483, 495, 74 S. Ct. 686, 692, 98 L. Ed. 873 (1954)",
  "Brown v. Bd. of Educ. of Topeka, 347 U.S. 483, 495 (1954).", "");
// Full names, Inc., curly quotes
check("full names",
  "Smith Manufacturing Company, Inc. v. National Labor Relations Board, 123 F.3d 456 (3d Cir. 1997)",
  "Smith Mfg. Co. v. Nat'l Lab. Rels. Bd., 123 F.3d 456 (3d Cir. 1997).", "pin");
// Lexis with state after circuit and a parallel LEXIS cite
check("Lexis circuit state",
  "Smith v. Jones, 123 F.3d 456, 460, 1997 U.S. App. LEXIS 9999, *8 (3d Cir. Pa. 1997)",
  "Smith v. Jones, 123 F.3d 456, 460 (3d Cir. 1997).", "");
// Missing court and year
check("missing court",
  "Smith v. Jones, 123 F. Supp. 3d 456, 459",
  "Smith v. Jones, 123 F. Supp. 3d 456, 459.", "court,year");
// State reporter does not need a court
check("state reporter",
  "Commonwealth v. Smith, 880 A.2d 1, 5 (Pa. Super. Ct. 2005)",
  "Commonwealth v. Smith, 880 A.2d 1, 5 (Pa. Super. Ct. 2005).", "");
check("Pa reporter",
  "Commonwealth v. Jones, 640 Pa. 1, 12 (2017)",
  "Commonwealth v. Jones, 640 Pa. 1, 12 (2017).", "");
// Signal and parenthetical and history
check("signal paren history",
  "See Smith v. Jones, 123 F.3d 456, 460 (3d Cir. 1997) (holding that the statute applies), aff'd, 525 U.S. 1 (1998).",
  "Smith v. Jones, 123 F.3d 456, 460 (3d Cir. 1997) (holding that the statute applies), aff'd, 525 U.S. 1 (1998).", "");
// Reporter spacing
check("F. 3d spacing", "Smith v. Jones, 123 F. 3d 456, 460 (3d Cir. 1997)", "Smith v. Jones, 123 F.3d 456, 460 (3d Cir. 1997).", "");
// Westlaw unreported
check("WL unreported",
  "Doe v. Roe, No. 2:18-cv-01234, 2019 WL 1234567, at *3 (E.D. Pa. Jan. 5, 2019)",
  "Doe v. Roe, No. 2:18-cv-01234, 2019 WL 1234567, at *3 (E.D. Pa. Jan. 5, 2019).", "");
check("WL unreported, no docket, full month",
  "Doe v. Roe, 2019 WL 1234567, at *3 (E.D. Pa. January 5, 2019)",
  "Doe v. Roe, 2019 WL 1234567, at *3 (E.D. Pa. Jan. 5, 2019).", "docket");
// Lexis unreported
check("Lexis unreported",
  "Doe v. Roe, 2019 U.S. Dist. LEXIS 12345, *3 (E.D. Pa. Sept. 5, 2019)",
  "Doe v. Roe, 2019 U.S. Dist. LEXIS 12345, at *3 (E.D. Pa. Sept. 5, 2019).", "docket");
check("Lexis civil action",
  "Doe v. Roe, Civil Action No. 18-1234, 2019 U.S. Dist. LEXIS 12345 (E.D. Pa. 2019)",
  "Doe v. Roe, No. 18-1234, 2019 U.S. Dist. LEXIS 12345 (E.D. Pa. 2019).", "date,pin");
// Statutes
check("USCA", "42 U.S.C.A. § 1983 (West)", "42 U.S.C. § 1983.", "");
check("USCS", "42 USCS § 1983", "42 U.S.C. § 1983.", "");
check("USC hyphen section", "42 U.S.C. § 2000e-2(a)", "42 U.S.C. § 2000e-2(a).", "");
check("Pa.C.S.A.", "18 Pa.C.S.A. § 3502 (West 2023)", "18 Pa. Cons. Stat. Ann. § 3502 (West 2023).", "");
check("Pa.C.S.", "18 Pa.C.S. § 3502", "18 Pa. Cons. Stat. § 3502.", "");
check("Purdon", "43 P.S. § 951", "43 Pa. Stat. Ann. § 951 (West).", "year");
check("Cal code", "Cal. Penal Code § 187 (West 2014)", "Cal. Penal Code § 187 (West 2014).", "");
// Constitution and regulations
check("WL const", "U.S.C.A. Const. Amend. XIV, § 1", "U.S. Const. amend. XIV, § 1.", "");
check("const art", "U.S. Const. art. I, § 8, cl. 3", "U.S. Const. art. I, § 8, cl. 3.", "");
check("cfr", "40 C.F.R. § 60.1 (2023)", "40 C.F.R. § 60.1 (2023).", "");
check("cfr no year", "40 CFR § 60.1", "40 C.F.R. § 60.1.", "year");
// Articles
check("article", "Jane Doe, Rethinking Footnotes, 95 Temp. L. Rev. 1, 15 (2022)", "Jane Doe, Rethinking Footnotes, 95 Temp. L. Rev. 1, 15 (2022).", "");
check("article full journal", "Jane Doe & Richard Roe, Rethinking Footnotes, 95 Temple Law Review 1 (2022)", "Jane Doe & Richard Roe, Rethinking Footnotes, 95 Temp. L. Rev. 1 (2022).", "pin");
// Law review typeface on a pasted article
check("article review mode", "Jane Doe, Rethinking Footnotes, 95 Temp. L. Rev. 1, 15 (2022)", "Jane Doe, Rethinking Footnotes, 95 Temp. L. Rev. 1, 15 (2022).", "", "review");

check("WL unspaced parallels", "Roe v. Wade, 410 U.S. 113, 153, 93 S.Ct. 705, 35 L.Ed.2d 147 (1973)", "Roe v. Wade, 410 U.S. 113, 153 (1973).", "");
check("F.Supp.2d", "Smith v. Jones, 1 F.Supp.2d 2, 4 (E.D. Pa. 1998)", "Smith v. Jones, 1 F. Supp. 2d 2, 4 (E.D. Pa. 1998).", "");
check("In re", "In re Smith, 1 B.R. 2, 3 (Bankr. E.D. Pa. 2020)", "In re Smith, 1 B.R. 2, 3 (Bankr. E.D. Pa. 2020).", "");
check("blank page", "Loper Bright Enters. v. Raimondo, 603 U.S. ___ (2024)", "Loper Bright Enters. v. Raimondo, 603 U.S. ___ (2024).", "page,pin");
if (B.parse("Smith, 123 F.3d at 460") === null) pass++; else { fail++; console.log("FAIL short form read as full cite"); }
const junk = B.parse("hello world");
if (junk === null) pass++; else { fail++; console.log("FAIL junk recognized as", junk.type); }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

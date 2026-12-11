// Rebuilds the citations from the sample cite-check memo (court document style).
const B = require("../bluebook.js");
function mk(src, extra) {
  let text = "", styles = [], i = false;
  for (const c of src) { if (c === "_") { i = !i; continue; } text += c; styles.push({ i, sc: false }); }
  return Object.assign({ scope: "body", para: 0, text, styles, refs: [] }, extra || {});
}
const fns = {};
function fn(n, src) { fns[n] = mk(src, { scope: "footnote", footnote: n }); }
fn(1, "_See_ 21 U.S.C. § 846.");
fn(2, "U.S. Const. amend. IV.");
fn(3, "Samuel D. Warren & Louis D. Brandeis, _The Right to Privacy_, 5 Harv. L. Rev. 193 (1890).");
fn(4, "_Olmstead v. United States_, 277 U.S. 438, 478 (1928) (Brandeis J., dissenting).");
fn(5, "_Kyllo v. United States_, 533 U.S. 27, 34 (2001).");
fn(6, "_Smith v. Maryland_, 442 U.S. 735, 743–44 (1979); _United States v. Miller_, 425 U.S. 435, 442–43 (1976).");
fn(7, "_See_ Orin S. Kerr, _The Case for the Third-Party Doctrine_, 107 Mich. L. Rev. 561 (2009).");
fn(8, "_Carpenter v. United States_, 585 U.S. 296 (2018).");
fn(9, "_Id._; _see_ 18 U.S.C. § 2703(d).");
fn(10, "_Illinois v. Krull_, 480 U.S. 340 (1986).");
fn(11, "_Davis v. United States_, 564 U.S. 229, 241 (2011).");
fn(12, "U.S. Const. amend. 4.");
fn(13, "_Chimel v. California_, 395 U.S. 752, 762–63 (1969).");
fn(14, "_United States v. Robinson_, 414 U.S. 218, 235 (1973).");
fn(15, "_See Arizona v. Gant_, 556 U.S. 332 (U.S. 2009).");
fn(16, "_Riley_, 573 U.S. at 386–91; _cf. Kentucky v. King_, 563 U.S. 452, 460 (2011) (describing the exigent-circumstances exception).");
fn(17, "_Id._ at 403.");
fn(18, "_Mapp v. Ohio_, 367 U.S. 643, 655 (1961); _Wong Sun v. United States_, 371 U.S. 471, 484–88 (1963).");
fn(19, "_See Nix v. Williams_, 467 U.S. 431, 444 (1984).");

// Body paragraphs; [n] marks a footnote reference.
const paras = [
  "Probably yes, as to both. Acquiring more than four months of historical CSLI is a Fourth Amendment search that ordinarily requires a warrant, and officers may not search the digital contents of an arrestee's phone incident to arrest without one. _See Carpenter v. United States_, 585 U.S. 296 (2018); _Riley v. California_, 573 U.S. 373 (2014). Because the § 2703(d) order issued years after _Carpenter_ was decided, the government will struggle.",
  "Delgado has since been indicted for conspiracy to distribute a controlled substance.[1] The government intends to use both the CSLI and the photographed messages at trial.",
  "The Fourth Amendment guarantees \"[t]he right of the people to be secure in their persons, houses, papers, and effects, against unreasonable searches and seizures.\"[2] Its protections draw on a long tradition of privacy scholarship[3] and on the \"right to be let alone\" that Justice Brandeis championed in dissent.[4]",
  "A search occurs when the government intrudes on an expectation of privacy that society is prepared to recognize as reasonable. _Katz v. United States_, 389 U.S. 347, 361 (1967) (Harlan, J., concurring). Searches conducted without prior judicial approval \"are _per se_ unreasonable under the Fourth Amendment—subject only to a few specifically established and well-delineated exceptions.\" _Katz v. U.S._, 389 U.S. 347, 357 (1967). Independently, a search occurs when the government physically intrudes on a constitutionally protected area to obtain information. _United States v. Jones_, 565 US 400, 404 (2012). The Court has also refused to let advancing technology erode the degree of privacy that existed when the Amendment was adopted.[5]",
  "Under the third-party doctrine, a person generally has no reasonable expectation of privacy in information he voluntarily conveys to a third party.[6] The government will argue that Delgado's CSLI, like the dialed telephone numbers in _Smith_, was voluntarily shared with his carrier. _Smith_, _supra_, at 744. The doctrine retains prominent academic defenders.[7]",
  "The Supreme Court rejected that argument for CSLI in _Carpenter v. United States_, 138 S.Ct. 2206 (2018), a case involving the same 127-day period at issue here. The Court declined to extend _Smith_ and _Miller_ to the location records that carriers maintain, and held that the government generally must obtain a warrant supported by probable cause before acquiring them.[8] The Court also held that an order under 18 U.S.C. 2703(d) is not a permissible substitute, because the statute requires only \"specific and articulable facts\" rather than probable cause.[9] Lower courts have since applied _Carpenter_ to shorter collection periods. _See also United States v. Hollister_, 902 F.3d 1150, 1156 (10th Cir. 2019).",
  "Nor is the good-faith exception likely to save the CSLI. The exclusionary rule does not apply when officers act in objectively reasonable reliance on a statute later held unconstitutional[10] or on binding appellate precedent.[11] Here, agents obtained the order in 2026, roughly eight years after _Carpenter_ held that § 2703(d) orders are insufficient to obtain CSLI.",
  "The warrant requirement applies to arrestees as it does to anyone else, subject to the search-incident-to-arrest exception.[12] That exception allows officers to search an arrestee's person and the area within his immediate control to remove weapons and prevent the destruction of evidence.[13] Because those rationales are presumed, no case-by-case justification is required for a search of the arrestee's person.[14] But the same rationales also limit how far the exception reaches.[15]",
  "The Supreme Court has refused to extend the exception to the digital contents of a cell phone. _Riley v. California_, 573 U.S. 373, 386 (2016). Digital data cannot itself be used as a weapon, and the risk of remote wiping can be addressed by less intrusive means, such as disconnecting the phone from the network.[16] The Court's instruction to officers was direct: \"get a warrant.\"[17]",
  "Officer Kline's search falls squarely within _Riley_. Delgado was handcuffed in a patrol car, the phone posed no physical threat, and the report identifies no concern about remote wiping. _Riley_ at 386. Absent a showing of exigency, the photographed messages were obtained unconstitutionally and should be suppressed, along with any evidence derived from them.[18] That argument requires proof that lawful means would ultimately have led to the evidence, which the current record does not establish.[19]",
];
const blocks = paras.map((src, pi) => {
  const refs = [];
  let clean = "";
  src.split(/(\[\d+\])/).forEach(part => {
    const m = part.match(/^\[(\d+)\]$/);
    if (m) refs.push({ at: clean.replace(/_/g, "").length, n: +m[1] }); else clean += part;
  });
  const b = mk(clean, { para: pi });
  b.refs = refs.map(r => ({ offset: r.at, blocks: [fns[r.n]] }));
  return b;
});
// The answer key table, which should be ignored.
blocks.push(mk("Katz v. U.S., 389 U.S. 347, 357 (1967)", { para: 99, table: true }));
blocks.push(mk("Use the short form: Katz, 389 U.S. at 357.", { para: 100, table: true }));

const r = B.checkDocument(blocks, "court");
console.log("checked", r.checked, "citations,", r.issues.length, "issues\n");
r.issues.forEach(x => console.log((x.footnote ? "n." + x.footnote : "text") + " [" + x.kind + "] " + x.original +
  (x.suggested ? "\n     -> " + B.toPlain(x.suggested) : "") + "\n     " + x.messages.join(" | ")));
const want = [
  "n.4 format", "text format Katz v. U.S.", "text order Katz v. U.S.", "text format United States v. Jones",
  "text format Smith, supra", "n.12 format", "n.15 format", "n.17 order", "text format Riley at 386"];
const got = r.issues.map(x => (x.footnote ? "n." + x.footnote : "text") + " " + x.kind + (x.footnote ? "" : " " + x.original));
const missing = want.filter(w => !got.some(g => g.startsWith(w)));
const extra = got.filter(g => !want.some(w => g.startsWith(w)));
if (missing.length || extra.length) { console.log("\nFAIL missing:", missing, "extra:", extra); process.exit(1); }
console.log("\nmemo test passed: " + want.length + " expected issues, no extras");

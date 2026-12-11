const B = require("../bluebook.js");
let pass = 0, fail = 0;
function show(segs){ return segs.map(x => x.s==="i" ? `<i>${x.t}</i>` : x.s==="sc" ? `<sc>${x.t}</sc>` : x.t).join(""); }
function eq(label, got, want){ if(got===want){pass++;} else {fail++; console.log("FAIL "+label+"\n  got:  "+got+"\n  want: "+want);} }

// Journals
[["Temple Law Review","Temp. L. Rev."],["Yale Law Journal","Yale L.J."],["Harvard Law Review","Harv. L. Rev."],
 ["University of Pennsylvania Law Review","U. Pa. L. Rev."],["Journal of Law and Economics","J.L. & Econ."],
 ["Harvard Journal of Law & Public Policy","Harv. J.L. & Pub. Pol'y"],["New York University Law Review","N.Y.U. L. Rev."],
 ["Boston University Law Review","B.U. L. Rev."],["University of Chicago Law Review","U. Chi. L. Rev."],
 ["Ohio State Law Journal","Ohio St. L.J."],["West Virginia Law Review","W. Va. L. Rev."],
 ["Georgetown Law Journal","Geo. L.J."],["Northwestern University Law Review","Nw. U. L. Rev."],
 ["Southern California Law Review","S. Cal. L. Rev."],["William & Mary Law Review","Wm. & Mary L. Rev."],
 ["Columbia Law Review","Colum. L. Rev."],["UCLA Law Review","UCLA L. Rev."],["Penn State Law Review","Penn St. L. Rev."]
].forEach(([a,b]) => eq("journal "+a, B.abbreviateJournal(a), b));

// Party names
[["National Labor Relations Board","Nat'l Lab. Rels. Bd."],
 ["The Pennsylvania Railroad Company","Pa. R.R. Co."],
 ["Department of Health and Human Services","Dep't of Health & Hum. Servs."],
 ["International Business Machines Corporation","Int'l Bus. Machs. Corp."],
 ["Smith Brothers Company, Inc.","Smith Bros. Co."],
 ["United States of America","United States"],
 ["Pennsylvania","Pennsylvania"],
 ["Board of Education of Topeka","Bd. of Educ. of Topeka"],
 ["John Doe, et al.","John Doe"]
].forEach(([a,b]) => eq("party "+a, B.abbreviateParty(a), b));
eq("state party in own court", B.abbreviateParty("Commonwealth of Pennsylvania","Pa. Super. Ct."), "Commonwealth");
eq("state party elsewhere", B.abbreviateParty("State of New York","3d Cir."), "New York");

const c = (d,m,o)=>show(B.full("case",d,m||"court",o));
eq("scotus", c({party1:"Brown",party2:"Board of Education",volume:"347",reporter:"U.S.",page:"483",pin:"495",court:"",year:"1954"}),
   "<i>Brown v. Bd. of Educ.</i>, 347 U.S. 483, 495 (1954).");
eq("circuit", c({party1:"Smith",party2:"Jones",volume:"123",reporter:"F.3d",page:"456",pin:"460",court:"3d Cir.",year:"1997",parenthetical:"holding that the statute applies"}),
   "<i>Smith v. Jones</i>, 123 F.3d 456, 460 (3d Cir. 1997) (holding that the statute applies).");
eq("state reporter omits court", c({party1:"Commonwealth of Pennsylvania",party2:"Smith",volume:"700",reporter:"Pa.",page:"1",court:"Pa.",year:"2005"}),
   "<i>Commonwealth v. Smith</i>, 700 Pa. 1 (2005).");
eq("law review case roman", c({party1:"Roe",party2:"Wade",volume:"410",reporter:"U.S.",page:"113",year:"1973"},"review"),
   "Roe v. Wade, 410 U.S. 113 (1973).");
eq("history", c({party1:"Smith",party2:"Jones",volume:"1",reporter:"F. Supp. 3d",page:"2",court:"E.D. Pa.",year:"2018",history:"aff'd, 3 F.4th 4 (3d Cir. 2019)"}),
   "<i>Smith v. Jones</i>, 1 F. Supp. 3d 2 (E.D. Pa. 2018), <i>aff'd</i>, 3 F.4th 4 (3d Cir. 2019).");
eq("in re", c({party1:"In re Smith",volume:"1",reporter:"B.R.",page:"2",court:"Bankr. E.D. Pa.",year:"2020"}),
   "<i>In re Smith</i>, 1 B.R. 2 (Bankr. E.D. Pa. 2020).");
eq("signal", c({party1:"Roe",party2:"Wade",volume:"410",reporter:"U.S.",page:"113",year:"1973"},"court",{signal:"See, e.g.,"}),
   "<i>See, e.g.,</i> <i>Roe v. Wade</i>, 410 U.S. 113 (1973).");

eq("usc", show(B.full("statute",{code:"U.S.C.",title:"42",section:"1983"},"court")), "42 U.S.C. § 1983.");
eq("usc year", show(B.full("statute",{code:"U.S.C.",title:"42",section:"2000e-2",year:"2018"},"court")), "42 U.S.C. § 2000e-2 (2018).");
eq("usc range", show(B.full("statute",{code:"U.S.C.",title:"42",section:"1981 to 1983"},"court")), "42 U.S.C. §§ 1981–1983.");
eq("pa stat review", show(B.full("statute",{code:"Pa. Cons. Stat.",title:"18",section:"3502",year:"2023"},"review")), "18 <sc>Pa. Cons. Stat.</sc> § 3502 (2023).");
eq("cal code publisher", show(B.full("statute",{code:"Cal. Penal Code",section:"187",publisher:"West",year:"2014"},"court")), "Cal. Penal Code § 187 (West 2014).");
eq("cfr", show(B.full("regulation",{title:"40",section:"60.1",year:"2023"},"court")), "40 C.F.R. § 60.1 (2023).");

eq("const art", show(B.full("constitution",{part:"article",number:"1",section:"8",clause:"3"},"court")), "U.S. Const. art. I, § 8, cl. 3.");
eq("const amend review", show(B.full("constitution",{part:"amendment",number:"14",section:"1"},"review")), "<sc>U.S. Const.</sc> amend. XIV, § 1.");
eq("state const", show(B.full("constitution",{jurisdiction:"Pa.",part:"article",number:"1",section:"7"},"court")), "Pa. Const. art. I, § 7.");

eq("article court", show(B.full("article",{authors:"Jane Doe",title:"The Title of the Article",volume:"95",journal:"Temple Law Review",page:"1",pin:"15",year:"2022"},"court")),
   "Jane Doe, <i>The Title of the Article</i>, 95 Temp. L. Rev. 1, 15 (2022).");
eq("article review", show(B.full("article",{authors:"Jane Doe; Richard Roe",title:"Title",volume:"95",journal:"Yale Law Journal",page:"1",year:"2022"},"review")),
   "Jane Doe & Richard Roe, <i>Title</i>, 95 <sc>Yale L.J.</sc> 1 (2022).");
eq("book court", show(B.full("book",{authors:"Erwin Chemerinsky",title:"Constitutional Law: Principles and Policies",pin:"123",edition:"6",year:"2019"},"court")),
   "Erwin Chemerinsky, <i>Constitutional Law: Principles and Policies</i> 123 (6th ed. 2019).");
eq("book review", show(B.full("book",{authors:"A One; B Two; C Three",title:"Torts",edition:"2",year:"2020"},"review")),
   "<sc>A One et al.</sc>, <sc>Torts</sc> (2d ed. 2020).");
eq("book editor", show(B.full("book",{authors:"Jane Doe",title:"Handbook",editor:"Sam Lee",edition:"3",year:"2015"},"court")),
   "Jane Doe, <i>Handbook</i> (Sam Lee ed., 3d ed. 2015).");
eq("website", show(B.full("website",{authors:"Amy Howe",title:"Justices Hear Argument",site:"SCOTUSblog",date:"2024-03-04",url:"https://www.scotusblog.com/x"},"court")),
   "Amy Howe, <i>Justices Hear Argument</i>, SCOTUSblog (Mar. 4, 2024), https://www.scotusblog.com/x.");
eq("website visited", show(B.full("website",{title:"About Us",site:"Temple Law",url:"https://law.temple.edu",visited:"2026-12-11"},"court")),
   "<i>About Us</i>, Temple Law, https://law.temple.edu (last visited Dec. 11, 2026).");

// Short forms
const caseD={party1:"Smith Manufacturing Company",party2:"Jones",volume:"123",reporter:"F.3d",page:"456",court:"3d Cir.",year:"1997"};
eq("case short", show(B.short("case",caseD,"court",{pin:"461"})), "<i>Smith Mfg.</i>, 123 F.3d at 461.");
eq("case short US", show(B.short("case",{party1:"United States",party2:"Lopez",volume:"514",reporter:"U.S.",page:"549"},"review",{pin:"560"})), "<i>Lopez</i>, 514 U.S. at 560.");
eq("id", show(B.id("case",{pin:"462"})), "<i>Id.</i> at 462.");
eq("id statute", show(B.id("statute",{pin:"1984"})), "<i>Id.</i> § 1984.");
eq("see id", show(B.id("case",{pin:"5",signal:"See"})), "<i>See</i> <i>id.</i> at 5.");
eq("supra review", show(B.short("article",{authors:"Jane Doe"},"review",{pin:"15",note:"12"})), "Doe, <i>supra</i> note 12, at 15.");
eq("supra court", show(B.short("article",{authors:"Jane Doe"},"court",{pin:"15"})), "Doe, <i>supra</i>, at 15.");
eq("book supra review", show(B.short("book",{authors:"Erwin Chemerinsky"},"review",{note:"3"})), "<sc>Chemerinsky</sc>, <i>supra</i> note 3.");
eq("statute short", show(B.short("statute",{title:"42",section:"1983"},"court",{})), "§ 1983.");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail?1:0);

/*
 * Bluebook citation engine.
 * Builds citations as a list of "segments": { t: text, s: null | "i" (italic) | "sc" (small caps) }.
 * Two typeface modes:
 *   "court"  – Bluepages style for briefs, memos and court documents
 *   "review" – law review footnote style (large and small caps)
 * Checked against The Bluebook, 22nd ed. (2025). Rule and table numbers in comments refer to it.
 */
(function (root) {
  "use strict";

  // ---------- Abbreviation tables ----------

  // State and geographic names (abbreviations used in case names and periodical names).
  var STATES = {
    "Alabama": "Ala.", "Alaska": "Alaska", "Arizona": "Ariz.", "Arkansas": "Ark.",
    "California": "Cal.", "Colorado": "Colo.", "Connecticut": "Conn.", "Delaware": "Del.",
    "District of Columbia": "D.C.", "Florida": "Fla.", "Georgia": "Ga.", "Hawaii": "Haw.",
    "Idaho": "Idaho", "Illinois": "Ill.", "Indiana": "Ind.", "Iowa": "Iowa", "Kansas": "Kan.",
    "Kentucky": "Ky.", "Louisiana": "La.", "Maine": "Me.", "Maryland": "Md.",
    "Massachusetts": "Mass.", "Michigan": "Mich.", "Minnesota": "Minn.", "Mississippi": "Miss.",
    "Missouri": "Mo.", "Montana": "Mont.", "Nebraska": "Neb.", "Nevada": "Nev.",
    "New Hampshire": "N.H.", "New Jersey": "N.J.", "New Mexico": "N.M.", "New York": "N.Y.",
    "North Carolina": "N.C.", "North Dakota": "N.D.", "Ohio": "Ohio", "Oklahoma": "Okla.",
    "Oregon": "Or.", "Pennsylvania": "Pa.", "Rhode Island": "R.I.", "South Carolina": "S.C.",
    "South Dakota": "S.D.", "Tennessee": "Tenn.", "Texas": "Tex.", "Utah": "Utah",
    "Vermont": "Vt.", "Virginia": "Va.", "Washington": "Wash.", "West Virginia": "W. Va.",
    "Wisconsin": "Wis.", "Wyoming": "Wyo.", "Puerto Rico": "P.R."
  };

  // Table T6: words abbreviated in case names, institutional authors and periodical titles.
  var CASE_WORDS = {};
  ("academic,academy=Acad.;accountant,accounting,accountancy=Acct.;administrative,administration=Admin.;administrator=Adm'r;" +
   "administratrix=Adm'x;advertising=Advert.;advocate,advocacy=Advoc.;affair=Aff.;africa,african=Afr.;agriculture,agricultural=Agric.;" +
   "alliance=All.;alternative=Alt.;amendment=Amend.;america,american=Am.;ancestry=Anc.;and=&;annual=Ann.;appellate=App.;" +
   "arbitration,arbitrator=Arb.;associate=Assoc.;association=Ass'n;atlantic=Atl.;attorney=Att'y;authority=Auth.;automobile,automotive=Auto.;" +
   "avenue=Ave.;bankruptcy=Bankr.;behavior,behavioral=Behav.;board=Bd.;british=Brit.;broadcast,broadcaster,broadcasting=Broad.;" +
   "brothers=Bros.;brotherhood=Bhd.;building=Bldg.;bulletin=Bull.;business,businesses=Bus.;capital=Cap.;casualty,casualties=Cas.;" +
   "catholic=Cath.;center,centre=Ctr.;central=Cent.;chemical=Chem.;children=Child.;chronicle=Chron.;circuit=Cir.;civil=Civ.;" +
   "coalition=Coal.;college=Coll.;commentary=Comment.;commerce,commercial=Com.;commission=Comm'n;commissioner=Comm'r;committee=Comm.;" +
   "communication=Commc'n;community=Cmty.;company=Co.;comparative=Compar.;compensation=Comp.;computer=Comput.;condominium=Condo.;" +
   "conference=Conf.;congress,congressional=Cong.;consolidated=Consol.;constitution,constitutional=Const.;construction=Constr.;" +
   "contemporary=Contemp.;continental=Cont'l;contract=Cont.;conveyance,conveyancer=Conv.;cooperation,cooperative=Coop.;" +
   "corporate,corporation=Corp.;correction,corrections,correctional=Corr.;cosmetic=Cosm.;counselor,counselors,counselor's=Couns.;" +
   "county=Cnty.;court=Ct.;criminal=Crim.;defend,defender,defense=Def.;delinquent,delinquency=Delinq.;department=Dep't;detention=Det.;" +
   "developer,development=Dev.;digest=Dig.;digital=Digit.;diplomacy=Dipl.;director=Dir.;discount=Disc.;dispute=Disp.;" +
   "distributor,distributing,distribution=Distrib.;district=Dist.;division=Div.;docket=Dkt.;doctor=Dr.;east,eastern=E.;" +
   "economic,economical,economics,economy=Econ.;editor,editorial=Ed.;education,educational=Educ.;electric,electrical,electricity,electronic=Elec.;" +
   "employee,employer,employment=Emp.;enforcement=Enf't;engineer=Eng'r;engineering=Eng'g;english=Eng.;enterprise=Enter.;entertainment=Ent.;" +
   "environment,environmental=Env't;equality=Equal.;equipment=Equip.;estate=Est.;europe,european=Eur.;examiner=Exam'r;exchange=Exch.;" +
   "executive=Exec.;executor=Ex'r;executrix=Ex'x;exploration,exploratory=Expl.;export,exporter,exportation=Exp.;faculty=Fac.;family=Fam.;" +
   "federal=Fed.;federation=Fed'n;fidelity=Fid.;finance,financial,financing=Fin.;fortnightly=Fort.;forum=F.;foundation=Found.;general=Gen.;" +
   "global=Glob.;government=Gov't;group=Grp.;guaranty,guarantor=Guar.;hispanic=Hisp.;historical,history=Hist.;hospital,hospitality=Hosp.;" +
   "housing=Hous.;human=Hum.;humanity=Human.;immigration=Immigr.;import,importer,importation=Imp.;incorporated=Inc.;indemnity=Indem.;" +
   "independence,independent=Indep.;industry,industrial,industries=Indus.;inequality=Ineq.;information=Info.;injury=Inj.;" +
   "institute,institution=Inst.;insurance=Ins.;intellectual=Intell.;intelligence=Intel.;interdisciplinary=Interdisc.;interest=Int.;" +
   "international=Int'l;investment,investor=Inv.;journal,journals=J.;judicial=Jud.;juridical=Jurid.;jurisprudence=Juris.;justice=Just.;" +
   "juvenile=Juv.;labor=Lab.;laboratory=Lab'y;law,laws=L.;lawyer=Law.;legislation,legislative=Legis.;liability=Liab.;library,librarian=Libr.;" +
   "limited=Ltd.;litigation=Litig.;local=Loc.;machine,machinery=Mach.;magazine=Mag.;maintenance=Maint.;management=Mgmt.;manufacturer=Mfr.;" +
   "manufacturing=Mfg.;maritime=Mar.;market=Mkt.;marketing=Mktg.;matrimonial=Matrim.;mechanic,mechanical=Mech.;medical,medicinal,medicine=Med.;" +
   "memorial=Mem'l;merchant,merchandise,merchandising=Merch.;metropolitan=Metro.;military=Mil.;mineral=Min.;modern=Mod.;mortgage=Mortg.;" +
   "municipal,municipality=Mun.;mutual=Mut.;national=Nat'l;nationality=Nat'y;natural=Nat.;negligence=Negl.;negotiation,negotiator=Negot.;" +
   "newsletter=Newsl.;north,northern=N.;northeast,northeastern=Ne.;northwest,northwestern=Nw.;number=No.;office,official=Off.;opinion=Op.;" +
   "order=Ord.;organization,organizing=Org.;pacific=Pac.;parish=Par.;partnership=P'ship;patent=Pat.;personal,personnel=Pers.;" +
   "perspective=Persp.;pharmaceutic,pharmaceutical=Pharm.;philosophical,philosophy=Phil.;planning=Plan.;policy=Pol'y;political,politics=Pol.;" +
   "practical,practice,practitioner=Prac.;preserve,preservation=Pres.;privacy,private=Priv.;probate,probation=Prob.;problems=Probs.;" +
   "proceeding,procedure=Proc.;product,production=Prod.;profession,professional=Pro.;property=Prop.;protection=Prot.;" +
   "psychological,psychologist,psychology=Psych.;public=Pub.;publication=Publ'n;publishing=Publ'g;quarterly=Q.;railroad=R.R.;railway=Ry.;" +
   "record=Rec.;referee=Ref.;refining,refinement=Refin.;regional=Reg'l;register=Reg.;regulation,regulator,regulatory=Regul.;" +
   "rehabilitation,rehabilitative=Rehab.;relation=Rel.;report,reporter=Rep.;reproduction,reproductive=Reprod.;research=Rsch.;" +
   "reservation,reserve=Rsrv.;resolution=Resol.;resource,resources=Res.;responsibility=Resp.;restaurant=Rest.;retirement=Ret.;" +
   "review,revista=Rev.;rights=Rts.;road=Rd.;savings=Sav.;school=Sch.;science,scientific=Sci.;scottish=Scot.;secretary=Sec'y;" +
   "security,securities=Sec.;sentencing=Sent'g;service=Serv.;shareholder,stockholder=S'holder;social=Soc.;society=Soc'y;" +
   "sociological,sociology=Socio.;solicitor=Solic.;solution=Sol.;south,southern=S.;southeast,southeastern=Se.;southwest,southwestern=Sw.;" +
   "statistics,statistical=Stat.;steamship,steamships=S.S.;street=St.;studies=Stud.;subcommittee=Subcomm.;surety=Sur.;survey=Surv.;" +
   "symposium=Symp.;system,systems=Sys.;taxation=Tax'n;teacher=Tchr.;technical,technique,technology,technological=Tech.;" +
   "telecommunication=Telecomm.;telephone,telegraph=Tel.;temporary=Temp.;township=Twp.;transcontinental=Transcon.;transnational=Transnat'l;" +
   "transport,transportation=Transp.;tribune=Trib.;trust,trustee=Tr.;turnpike=Tpk.;uniform=Unif.;university=Univ.;urban=Urb.;utility=Util.;" +
   "village=Vill.;week=Wk.;weekly=Wkly.;west,western=W.;yearbook=Y.B.").split(";").forEach(function (e) {
    var kv = e.split("="); kv[0].split(",").forEach(function (w) { CASE_WORDS[w] = kv[1]; });
  });
  // Multi-word entries in T6 ("United States" only when it's part of a longer name).
  var T6_PHRASES = { "American Bar Association": "A.B.A.", "American Law Institute": "A.L.I.", "Artificial Intelligence": "A.I.",
    "Civil Liberty": "C.L.", "Civil Liberties": "C.L.", "Civil Rights": "C.R.", "Supreme Court": "Sup. Ct.", "United States": "U.S.", "Year Book": "Y.B." };

  // Table T10: U.S. cities, territories, and countries. Names that aren't abbreviated are left out.
  var PLACES = {};
  ("New York City=N.Y.C.;Austin=Aus.;Baltimore=Balt.;Boston=Bos.;Chicago=Chi.;Dallas=Dall.;Denver=Denv.;Fort Worth=Ft. Wor.;Houston=Hou.;" +
   "Jacksonville=Jack.;Las Vegas=L.V.;Los Angeles=L.A.;Miami=Mia.;Nashville=Nash.;Philadelphia=Phila.;Phoenix=Phx.;San Antonio=S.A.;" +
   "San Diego=S.D.;San Francisco=S.F.;San Jose=S.J.;American Samoa=Am. Sam.;Northern Mariana Islands=N. Mar. I.;Virgin Islands=V.I.;" +
   "British Columbia=B.C.;Ontario=Ont.;Quebec=Que.;Alberta=Alta.;Manitoba=Man.;Saskatchewan=Sask.;Nova Scotia=N.S.;New Brunswick=N.B.;" +
   "Toronto=Toro.;Montreal=Montr.;London=Lond.;England=Eng.;Scotland=Scot.;Northern Ireland=N. Ir.;New South Wales=N.S.W.;Queensland=Queensl.;" +
   "Afghanistan=Afg.;Albania=Alb.;Algeria=Alg.;Argentina=Arg.;Armenia=Arm.;Australia=Austl.;Azerbaijan=Azer.;Bahamas=Bah.;Bahrain=Bahr.;" +
   "Bangladesh=Bangl.;Barbados=Barb.;Belarus=Belr.;Belgium=Belg.;Bermuda=Berm.;Bolivia=Bol.;Botswana=Bots.;Brazil=Braz.;Bulgaria=Bulg.;" +
   "Canada=Can.;Cayman Islands=Cayman Is.;Colombia=Colom.;Croatia=Croat.;Denmark=Den.;Dominican Republic=Dom. Rep.;El Salvador=El Sal.;" +
   "Estonia=Est.;Ethiopia=Eth.;Finland=Fin.;France=Fr.;Germany=Ger.;Great Britain=Gr. Brit.;Guatemala=Guat.;Guyana=Guy.;Honduras=Hond.;" +
   "Hong Kong=H.K.;Hungary=Hung.;Iceland=Ice.;Indonesia=Indon.;Ireland=Ir.;Israel=Isr.;Italy=It.;Jamaica=Jam.;Kazakhstan=Kaz.;" +
   "North Korea=N. Kor.;South Korea=S. Kor.;Latvia=Lat.;Lebanon=Leb.;Liberia=Liber.;Lithuania=Lith.;Luxembourg=Lux.;Malaysia=Malay.;" +
   "Mexico=Mex.;Mongolia=Mong.;Mozambique=Mozam.;Namibia=Namib.;Netherlands=Neth.;New Zealand=N.Z.;Nicaragua=Nicar.;North America=N. Am.;" +
   "Norway=Nor.;Pakistan=Pak.;Palestine=Pal.;Panama=Pan.;Paraguay=Para.;Philippines=Phil.;Poland=Pol.;Portugal=Port.;Romania=Rom.;" +
   "Russia=Russ.;Senegal=Sen.;Serbia=Serb.;Singapore=Sing.;Somalia=Som.;South Africa=S. Afr.;South America=S. Am.;Sweden=Swed.;" +
   "Switzerland=Switz.;Tanzania=Tanz.;Thailand=Thai.;Tunisia=Tunis.;Ukraine=Ukr.;United Arab Emirates=U.A.E.;United Kingdom=U.K.;" +
   "Uruguay=Uru.;Uzbekistan=Uzb.;Venezuela=Venez.;Vietnam=Viet.;Zambia=Zam.;Zimbabwe=Zim.").split(";").forEach(function (e) {
    var kv = e.split("="); PLACES[kv[0]] = kv[1];
  });

  // Periodical titles use T6 with a few differences (T6 intro, T13).
  var JOURNAL_WORDS = {};
  Object.keys(CASE_WORDS).forEach(function (k) { JOURNAL_WORDS[k] = CASE_WORDS[k]; });
  JOURNAL_WORDS.university = "U.\u200b"; JOURNAL_WORDS.state = "St.";

  // Table T13: institution names in periodical titles (multi-word entries are matched first).
  var INSTITUTIONS = {};
  ("Air Force=A.F.;Albany=Alb.;American Intellectual Property Law Association=AIPLA;Boston College=B.C.;Boston University=B.U.;" +
   "Brigham Young University=BYU;Brooklyn=Brook.;Buffalo=Buff.;Capital=Cap.;Chapman=Chap.;Cincinnati=Cin.;City University of New York=CUNY;" +
   "Cleveland=Clev.;Columbia=Colum.;Cornell=Corn.;Cumberland=Cumb.;Detroit=Det.;Dickinson=Dick.;Duquesne=Duq.;" +
   "Florida International University=FIU;George Mason=Geo. Mason;George Washington=Geo. Wash.;Georgetown=Geo.;Gonzaga=Gonz.;Harvard=Harv.;" +
   "Howard=How.;John Marshall=J. Marshall;Loyola=Loy.;Marquette=Marq.;Memphis=Mem.;New England=New Eng.;New York University=N.Y.U.;" +
   "Penn State Dickinson=Penn. St. Dick.;Penn State=Penn. St.;Pepperdine=Pepp.;Pittsburgh=Pitt.;Richmond=Rich.;Saint Louis=St. Louis;Southern Methodist University=SMU;" +
   "Southern California=S. Cal.;Stanford=Stan.;Temple=Temp.;Thomas Jefferson=T. Jefferson;Thurgood Marshall=T. Marshall;Toledo=Tol.;" +
   "Tulane=Tul.;University of California=U.C.;University of California, Los Angeles=UCLA;UCLA=UCLA;Vanderbilt=Vand.;Villanova=Vill.;" +
   "Washington & Lee=Wash. & Lee;Washington and Lee=Wash. & Lee;William & Mary=Wm. & Mary;William and Mary=Wm. & Mary;" +
   "William Mitchell=Wm. Mitchell").split(";").forEach(function (e) { var kv = e.split("="); INSTITUTIONS[kv[0]] = kv[1]; });

  var JOURNAL_DROP = { "a": 1, "at": 1, "in": 1, "of": 1, "the": 1 };

  var MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];

  // Reporters that already identify the U.S. Supreme Court.
  var SCOTUS_REPORTERS = ["U.S.", "S. Ct.", "L. Ed.", "L. Ed. 2d"];

  // Table T8 and Rule 10.7: explanatory phrases, with the endings they can take.
  var HIST_CORE = "(?:aff'd|aff'g|rev'd|rev'g|vacated|vacating|modified|modifying|withdrawn|remanded(?: to)?|enforced|enforcing|overruled by|" +
    "abrogated by|superseded by statute|superseded by constitutional amendment|superseded by|invalidated by|amended by|depublished by|" +
    "repealed by|petition for cert\\. (?:filed|denied|granted)|cert\\. dismissed as improvidently granted|cert\\. (?:denied|granted|dismissed)|" +
    "appeal (?:denied|dismissed|docketed|filed)|reh'g (?:granted|denied)|perm\\. app\\. (?:denied|granted)|prob\\. juris\\. noted|" +
    "mandamus denied|mandate held|nonacq\\.|acq\\. in result|acq\\.|as recognized in|dismissing appeal from|certifying questions? to)" +
    "(?: in part| en banc| per curiam| mem\\.| sub nom\\.| on other grounds| on reh'g| by an equally divided court| summarily| as moot| per stipulation)*";
  var HIST_PHRASE = "(?:and )?" + HIST_CORE + "(?:(?:,? and |, )" + HIST_CORE + ")*";

  // ---------- Small helpers ----------

  function clean(s) { return (s == null ? "" : String(s)).replace(/\s+/g, " ").trim(); }
  function seg(t, s) { return { t: t, s: s || null }; }
  function ordinal(n) {
    n = parseInt(n, 10);
    if (!n) return "";
    var m100 = n % 100, m10 = n % 10;
    if (m100 >= 11 && m100 <= 13) return n + "th";
    if (m10 === 1) return n + "st";
    if (m10 === 2) return n + "d";   // Bluebook uses "2d", "3d"
    if (m10 === 3) return n + "d";
    return n + "th";
  }
  function toRoman(v) {
    v = clean(v);
    if (!/^\d+$/.test(v)) return v.toUpperCase();
    var n = parseInt(v, 10), out = "";
    var map = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
      [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    map.forEach(function (p) { while (n >= p[0]) { out += p[1]; n -= p[0]; } });
    return out;
  }
  function matchCase(abbr, word) {
    // Keep abbreviation's own capitalization unless the source word was lower case.
    if (word && word[0] === word[0].toLowerCase() && abbr[0] !== "&") {
      return abbr[0].toLowerCase() + abbr.slice(1);
    }
    return abbr;
  }

  // Close up adjacent single capitals ("L. J." -> "L.J."), Rule 6.1(a).
  function joinTokens(tokens) {
    var single = function (t) { return /^[A-Z]\.$/.test(t) || /^\d+(st|d|th)$/.test(t); };
    var out = "";
    tokens.forEach(function (t, i) {
      if (i === 0) { out = t; return; }
      var prev = tokens[i - 1];
      out += (single(prev) && single(t)) ? t : " " + t;
    });
    return out;
  }

  // Greedy longest-phrase abbreviation over a word list.
  function abbreviateWords(text, phraseTables, wordTable, opts) {
    opts = opts || {};
    var words = clean(text).split(" ").filter(Boolean);
    var out = [];
    for (var i = 0; i < words.length; i++) {
      var matched = false;
      for (var len = 4; len >= 2 && !matched; len--) {
        if (i + len > words.length) continue;
        var phrase = words.slice(i, i + len).join(" ").replace(/[,]$/, "");
        for (var p = 0; p < phraseTables.length; p++) {
          var tbl = phraseTables[p];
          var hit = Object.keys(tbl).filter(function (k) { return k.toLowerCase() === phrase.toLowerCase(); })[0];
          if (hit) {
            tbl[hit].split(" ").forEach(function (t) { out.push(t); });
            i += len - 1; matched = true; break;
          }
        }
      }
      if (matched) continue;
      var w = words[i];
      var m = w.match(/^([A-Za-z']+)([,.;:]?)$/);
      if (!m || m[2] === ".") { out.push(w); continue; } // "Law." or "Co." is already abbreviated
      var core = m[1], trail = m[2] === "." ? "" : m[2];
      var lower = core.toLowerCase();
      if (opts.drop && opts.drop[lower] && i > 0) continue;
      var single = null;
      for (var q = 0; q < phraseTables.length && !single; q++) {
        var t2 = phraseTables[q];
        var k2 = Object.keys(t2).filter(function (k) { return k.toLowerCase() === lower; })[0];
        if (k2) single = t2[k2];
      }
      if (single) { single.split(" ").forEach(function (t, j, arr) { out.push(j === arr.length - 1 ? t + trail : t); }); continue; }
      if (lower === "law" && i === 0) { out.push(w); continue; } // T6: "Law" stays when it's the first word
      if (wordTable[lower]) { out.push(matchCase(wordTable[lower], core) + trail); continue; }
      // Possessives: "Employees'" -> "Emps.'", "Employee's" -> "Emp.'s"
      var poss = lower.match(/^(.+?)('s|s')$/);
      if (poss && wordTable[poss[1]]) {
        var pa = wordTable[poss[1]];
        out.push(matchCase(poss[2] === "'s" ? pa + "'s" : /\.$/.test(pa) ? pa.slice(0, -1) + "s.'" : pa + "s'", core) + trail); continue;
      }
      // Regular plural: "Associations" -> "Ass'ns", "Hospitals" -> "Hosps."
      var singular = wordTable[lower.slice(0, -1)] ? lower.slice(0, -1) : lower.replace(/ies$/, "y");
      if (/s$/i.test(lower) && wordTable[singular]) {
        var a = wordTable[singular];
        if (a !== "&") {
          a = /\.$/.test(a) ? a.slice(0, -1) + "s." : a + "s";
          out.push(matchCase(a, core) + trail); continue;
        }
      }
      out.push(w);
    }
    return out;
  }

  function abbreviateJournal(name) {
    name = clean(name).replace(/:.*$/, "").replace(/,/g, "");
    if (/^(the )?california law review$/i.test(name)) return "Calif. L. Rev."; // T13: this title only
    var kept = name.split(" ").filter(function (w) { return !JOURNAL_DROP[w.toLowerCase()]; });
    if (kept.length === 1) return kept[0]; // one-word titles aren't abbreviated
    name = name.replace(/^the\s+/i, "");
    var tokens = abbreviateWords(name, [INSTITUTIONS, STATES, PLACES, T6_PHRASES], JOURNAL_WORDS, { drop: JOURNAL_DROP });
    tokens = tokens.map(function (t) { return t.toLowerCase() === "and" ? "&" : t; });
    // "U." for University is an institution, so it is never closed up with "L." or "J."
    // (the zero-width marker stops joinTokens from treating it as a single capital).
    return joinTokens(tokens).replace(/\u200b/g, "");
  }

  // "Cornell L. Rev." -> "Corn. L. Rev.": finishes a title that's only partly abbreviated, or abbreviated by an older edition.
  function updateJournal(typed) {
    var t = clean(typed);
    if (!/\./.test(t)) return t;
    if (/^Calif\. L\. Rev\./.test(t)) return t;
    t = t.replace(/\bHous\. (?=L\.|J\.|Bus)/, "Hou. ");
    [INSTITUTIONS, STATES, PLACES].forEach(function (tbl) {
      Object.keys(tbl).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) {
        t = t.replace(new RegExp("(^|\\s)" + k.replace(/[.]/g, "\\.") + "(?=\\s|$)", "g"), function (all, sp) { return sp + tbl[k]; });
      });
    });
    return t.split(" ").map(function (w, i) {
      if (!/^[A-Z][a-z]+$/.test(w) || (i === 0 && w === "Law")) return w;
      return JOURNAL_WORDS[w.toLowerCase()] ? JOURNAL_WORDS[w.toLowerCase()].replace(/\u200b/g, "") : w;
    }).join(" ");
  }

  // Surnames that happen to be T6 words: "West v. Atkins", "Law v. Siegel".
  var SURNAMES = /^(West|North|South|East|Law|Laws|Parish|Street|Justice|English|Merchant|Week|Weeks|Road|Judge|Human|Law|Cooper|Page)$/;
  function isPlace(n) {
    return !!(n === "United States" || STATES[n] || PLACES[n]) ||
      /^(City|County|Town|Township|Village|Borough|Parish|District) (& County )?of (?!.*\b(Dep't|Department|Board|Bd\.|Authority|School|Police|Commission|Office)\b)[A-Z]/.test(n) ||
      /^[A-Z][a-z]+( [A-Z][a-z]+){0,2} (County|Township|Village|Borough|Parish)$/.test(n);
  }

  var BUSINESS_WORDS = /\b(Co\.|Cos\.|Corp\.|Ass'n|Bros\.|Ins\.|R\.R\.|Ry\.)/;

  function abbreviateParty(name, court, keepFirm) {
    var n = clean(name);
    if (!n) return "";
    // A relator is its own party: "United States ex rel. Smith" keeps "United States" in full.
    if (/ ex rel\. /.test(n)) return n.split(/ ex rel\. /).map(function (x) { return abbreviateParty(x, court, keepFirm); }).join(" ex rel. ");
    n = n.replace(/^the\s+/i, "");
    n = n.replace(/,?\s+et\s+al\.?$/i, "");
    n = n.replace(/,?\s+d\/b\/a\s+.*$/i, "");
    if (/^(United States of America|U\.?\s?S\.?(?:\s?A\.?)?)$/i.test(n)) return "United States";
    var sp = n.match(/^(State|Commonwealth|People)\s+of\s+(?:the\s+State\s+of\s+)?(.+)$/i);
    if (sp) {
      var place = sp[2];
      var abbr = STATES[place] || place;
      // Keep only "State"/"Commonwealth"/"People" when the court is in that state.
      if (court && abbr && clean(court).indexOf(abbr) === 0) return sp[1][0].toUpperCase() + sp[1].slice(1).toLowerCase();
      return place;
    }
    // A party that is only a state name stays spelled out.
    n = n.replace(/^(City|Town) and County of /, "$1 & County of ");
    if (isPlace(n) || SURNAMES.test(n)) return n; // a place that's the whole name is spelled out (Rule 10.2.2)
    var tokens = abbreviateWords(n, [STATES, PLACES, T6_PHRASES], CASE_WORDS, {});
    var out = tokens.join(" ").replace(/\s+,/g, ",").replace(/\bCty\./g, "Cnty.");
    // Rule 10.2.1(h): drop "Inc."/"Ltd."/"L.L.C." when the name already shows it is a business.
    var stripped = out.replace(/,?\s+(Inc\.|Ltd\.|L\.L\.C\.|LLC|L\.P\.|N\.A\.)$/i, "");
    if (stripped !== out && BUSINESS_WORDS.test(stripped)) out = stripped;
    // The book's own example is "Meritor Sav. Bank v. Vinson", without ", FSB".
    if (!keepFirm) out = out.replace(/(\bBank\b.*?),?\s+(N\.A\.|F\.S\.B\.|FSB)$/, "$1");
    return out;
  }

  function caseName(d) {
    var p1 = d.abbreviate === false ? clean(d.party1) : abbreviateParty(d.party1, d.court, d.keepFirm);
    var p2 = d.abbreviate === false ? clean(d.party2) : abbreviateParty(d.party2, d.court, d.keepFirm);
    if (!p2) return p1;
    return p1 + " v. " + p2;
  }

  // Case names are italic in court documents. In law review footnotes they're roman,
  // but procedural phrases are always italic (Rules 2.1(a), 10.2.1(b)).
  function nameSegs(name, mode) {
    if (mode !== "review") return [seg(name, "i")];
    return name.split(/(\bIn re\b|\bEx parte\b|\bex rel\.)/).filter(Boolean).map(function (t) {
      return seg(t, /^(In re|Ex parte|ex rel\.)$/.test(t) ? "i" : null);
    });
  }

  function formatDate(iso) {
    var m = clean(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return clean(iso);
    return MONTHS[parseInt(m[2], 10) - 1] + " " + parseInt(m[3], 10) + ", " + m[1];
  }

  // The part of the court's name the reporter doesn't already show (Rule 10.4).
  function courtText(reporter, court) {
    reporter = clean(reporter); court = clean(court);
    if (!court || SCOTUS_REPORTERS.indexOf(reporter) >= 0 || SCOTUS_REPORTERS.indexOf(fixReporter(reporter)) >= 0) return "";
    var base = reporter.replace(/\s?\d+(st|d|th)$/, "");
    if (base === court || base === court.replace(/\s?Ct\.$/, "")) return "";
    var st = Object.keys(STATES).map(function (k) { return STATES[k]; }).filter(function (a) {
      return (base + " ").indexOf(a + " ") === 0 || (a === "N.Y." && /^N\.Y\.S\./.test(base));
    })[0];
    if (!st || court.indexOf(st + " ") !== 0) return court;
    var left = court.slice(st.length + 1);
    if (/\bApp\.$/.test(base) && /^(Ct\. App\.|App\. Ct\.)/.test(left)) return "";
    if (/\bSuper\.$/.test(base)) left = left.replace(/^Super\. Ct\.\s*/, "");
    return left;
  }
  function courtNeeded(reporter, court) { return !!courtText(reporter, court); }

  // U.S. Reports through volume 90 also name the early reporter: 5 U.S. (1 Cranch) 137 (Rule 10.3.2, T1.1).
  function nominative(volume) {
    var v = parseInt(volume, 10);
    var t = [[1, 4, "Dall."], [5, 13, "Cranch"], [14, 25, "Wheat."], [26, 41, "Pet."], [42, 65, "How."], [66, 67, "Black"], [68, 90, "Wall."]]
      .filter(function (x) { return v >= x[0] && v <= x[1]; })[0];
    return t ? "(" + (v - t[0] + 1) + " " + t[2] + ")" : "";
  }
  function reporterText(d) {
    var r = clean(d.reporter);
    var early = r === "U.S." ? nominative(d.volume) : clean(d.nominative);
    return r + (early ? " " + early : "");
  }

  function authorList(authors) {
    var list = clean(authors).split(/\s*;\s*|\s*\n\s*/).map(clean).filter(Boolean);
    if (list.length === 0) return "";
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + " & " + list[1];
    if (list.length === 3) return list[0] + ", " + list[1] + " & " + list[2]; // Rule 15.1(a)
    return list[0] + " et al.";
  }
  function authorShort(authors) {
    if (/\set al\.?$/.test(clean(authors))) return authorShort(clean(authors).replace(/,?\s+et al\.?$/, "")).split(" & ")[0] + " et al.";
    var list = clean(authors).split(/\s*;\s*|\s*\n\s*/).map(clean).filter(Boolean);
    var last = function (n) {
      var parts = n.replace(/,?\s+(Jr\.|Sr\.|II|III|IV)$/i, "").split(" ");
      return parts[parts.length - 1];
    };
    if (list.length === 0) return "";
    if (list.length === 1) return last(list[0]);
    if (list.length === 2) return last(list[0]) + " & " + last(list[1]);
    if (list.length === 3) return last(list[0]) + ", " + last(list[1]) + " & " + last(list[2]);
    return last(list[0]) + " et al.";
  }

  function sectionMark(sec) {
    sec = clean(sec).replace(/^§+\s*/, "");
    // "to" is clearer than a dash when the section numbers have hyphens or letters: §§ 2000e to 2000e-17 (Rule 3.3(b)).
    if (!/[A-Za-z-].* to |-/.test(sec)) sec = sec.replace(/\s+to\s+/g, "–");
    // Several subsections of one section take one symbol: § 512(c), (i) (Rule 3.3(b)).
    var parts = sec.split(/\s*[,–&]\s*|\s+to\s+/);
    var multi = parts.length > 1 && !parts.slice(1).every(function (x) { return /^\(/.test(x); });
    return (multi ? "§§ " : "§ ") + sec;
  }

  // Segments for prior and subsequent history. Phrases are italic and followed by a roman comma (Table T8),
  // and the names of cases after them are set like any other case name.
  function italicizeHistory(text, mode) {
    var t = clean(text);
    if (!t) return [];
    if (!/^,/.test(t)) t = ", " + t;
    var segs = [], re = new RegExp("(^|[\\s])(" + HIST_PHRASE + "|and(?=,))(?=[\\s,]|$)", "i"), rest = t, m;
    while (rest) {
      var from = 0; m = null;
      // skip matches inside parentheses, like "(citation modified)"
      while ((m = rest.slice(from).match(re))) {
        var head = rest.slice(0, from + m.index);
        if ((head.match(/\(/g) || []).length <= (head.match(/\)/g) || []).length) break;
        from += m.index + m[0].length;
      }
      if (!m) { segs.push(seg(rest)); break; }
      segs.push(seg(rest.slice(0, from + m.index) + m[1]));
      segs.push(seg(m[2], "i"));
      rest = rest.slice(from + m.index + m[0].length).replace(/^,?\s*/, "");
      if (!rest) break;
      segs.push(seg(", "));
      var named = rest.match(/^((?:.+? v\. |In re |Ex parte ).+?)(?=,\s+(?:\d|No\.))/);
      if (named) { nameSegs(named[1], mode).forEach(function (x) { segs.push(x); }); rest = rest.slice(named[0].length); }
    }
    return segs.filter(function (x) { return x.t; });
  }

  function paren(text) { text = clean(text); return text ? " (" + (wrapped(text) ? text.slice(1, -1) : text) + ")" : ""; }
  // Is the whole text inside one pair of parentheses? "(a (b))" yes; "quoting X (2007)" no.
  function wrapped(t) {
    if (t[0] !== "(") return false;
    for (var i = 0, depth = 0; i < t.length; i++) {
      if (t[i] === "(") depth++;
      else if (t[i] === ")" && --depth === 0) return i === t.length - 1;
    }
    return false;
  }

  // ---------- Full citations ----------

  var builders = {};

  builders["case"] = function (d, mode) {
    var name = caseName(d);
    var s = [];
    s = nameSegs(name, mode);
    var cite = ", " + [clean(d.volume), reporterText(d), clean(d.page)].filter(Boolean).join(" ");
    if (clean(d.pin)) cite += ", " + clean(d.pin);
    var inner = [];
    if (courtText(d.reporter, d.court)) inner.push(courtText(d.reporter, d.court));
    if (clean(d.year)) inner.push(clean(d.year));
    if (inner.length) cite += " (" + inner.join(" ") + ")";
    cite += paren(d.parenthetical);
    s.push(seg(cite));
    italicizeHistory(d.history, mode).forEach(function (x) { s.push(x); });
    return s;
  };

  // Cases available only on Westlaw or Lexis (Rule 10.8.1):
  // Name, No. docket, 2019 WL 1234567, at *3 (E.D. Pa. Jan. 5, 2019).
  // Every separate page keeps its star, but not the end of a range: *3, *7 or *18-19 (Rule 3.2(a)).
  function starPin(p) {
    p = clean(p).replace(/^at\s+/, "");
    if (!p) return "";
    return p.split(/\s*,\s*/).map(function (x) { return "*" + trimRanges(x.replace(/[*\s]/g, "")); }).join(", ");
  }
  function normalizeDate(t) {
    t = clean(t);
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return formatDate(t);
    var full = { january: "Jan.", february: "Feb.", march: "Mar.", april: "Apr.", may: "May", june: "June",
      july: "July", august: "Aug.", september: "Sep.", sept: "Sep.", sep: "Sep.", october: "Oct.",
      november: "Nov.", december: "Dec.", jan: "Jan.", feb: "Feb.", mar: "Mar.", apr: "Apr.", jun: "June",
      jul: "July", aug: "Aug.", oct: "Oct.", nov: "Nov.", dec: "Dec." };
    return t.replace(/^([A-Za-z]+)\.?(?=\s+\d)/, function (m, w) { return full[w.toLowerCase()] || m; });
  }

  builders.unreported = function (d, mode) {
    var s = nameSegs(caseName(d), mode);
    var t = "";
    var docket = clean(d.docket).replace(/^(No\.?|Civ(il)?\.?\s*(A(ction)?\.?)?\s*No\.?)\s*/i, "");
    if (docket) t += ", No. " + docket;
    t += ", " + [clean(d.dbYear), clean(d.database) || "WL", clean(d.dbNumber)].filter(Boolean).join(" ");
    if (clean(d.pin)) t += ", at " + starPin(d.pin);
    var inner = [clean(d.court), normalizeDate(d.date)].filter(Boolean).join(" ");
    if (inner) t += " (" + inner + ")";
    t += paren(d.parenthetical);
    s.push(seg(t));
    italicizeHistory(d.history, mode).forEach(function (x) { s.push(x); });
    return s;
  };

  // Law review footnotes set state codes in small caps ("Cal. Penal Code"), but the federal
  // codes (U.S.C., C.F.R.) and statutes cited by name ("Copyright Act") stay roman.
  function codeInSmallCaps(code) {
    var c = clean(code);
    return !!c && !/^(U\.S\.C\.(A\.|S\.)?|C\.F\.R\.)$/.test(c) && !/\bAct\b|Pub\. ?L\.|^Stat\.$/.test(c);
  }

  builders.statute = function (d, mode) {
    var s = [];
    if (clean(d.title)) s.push(seg(clean(d.title) + " "));
    s.push(seg(clean(d.code) || "U.S.C.", mode === "review" && codeInSmallCaps(d.code) ? "sc" : null));
    s.push(seg(" " + sectionMark(d.section)));
    var inner = [clean(d.publisher), clean(d.year)].filter(Boolean).join(" ");
    if (inner) s.push(seg(" (" + inner + ")"));
    if (clean(d.parenthetical)) s.push(seg(paren(d.parenthetical)));
    return s;
  };

  builders.regulation = function (d, mode) {
    var s = [];
    if (clean(d.title)) s.push(seg(clean(d.title) + " "));
    s.push(seg(clean(d.code) || "C.F.R.", mode === "review" && codeInSmallCaps(d.code) ? "sc" : null));
    s.push(seg(" " + sectionMark(d.section)));
    if (clean(d.year)) s.push(seg(" (" + clean(d.year) + ")"));
    if (clean(d.parenthetical)) s.push(seg(paren(d.parenthetical)));
    return s;
  };

  builders.constitution = function (d, mode) {
    var juris = clean(d.jurisdiction) || "U.S.";
    var s = [seg(juris + " Const.", mode === "review" ? "sc" : null)];
    var parts = [];
    if (d.part === "preamble") parts.push("pmbl.");
    else {
      var unit = d.part === "amendment" ? "amend." : "art.";
      if (clean(d.number)) parts.push(unit + " " + toRoman(d.number));
    }
    var rest = [];
    if (clean(d.section)) rest.push("§ " + clean(d.section).replace(/^§\s*/, ""));
    if (clean(d.clause)) rest.push("cl. " + clean(d.clause));
    var text = " " + parts.join(" ");
    if (rest.length) text += ", " + rest.join(", ");
    s.push(seg(text.replace(/\s+$/, "")));
    if (clean(d.parenthetical)) s.push(seg(paren(d.parenthetical)));
    return s;
  };

  builders.article = function (d, mode) {
    var s = [];
    var a = clean(d.authorsText) || authorList(d.authors);
    if (a) s.push(seg(a + ", "));
    if (clean(d.designation)) s.push(seg(clean(d.designation) + ", ")); // "Comment," "Note," (Rule 16.7.1)
    s.push(seg(clean(d.title), "i"));
    s.push(seg(", " + [clean(d.volume)].filter(Boolean).join("") + (clean(d.volume) ? " " : "")));
    s.push(seg(clean(d.journalAbbr) || abbreviateJournal(d.journal), mode === "review" ? "sc" : null));
    var tail = " " + clean(d.page);
    if (clean(d.pin)) tail += ", " + clean(d.pin);
    if (clean(d.year)) tail += " (" + clean(d.year) + ")";
    tail += paren(d.parenthetical);
    if (clean(d.url)) tail += ", " + clean(d.url);
    s.push(seg(tail));
    return s;
  };

  builders.book = function (d, mode) {
    var s = [];
    var a = authorList(d.authors);
    var titleStyle = mode === "review" ? "sc" : "i";
    if (a) {
      s.push(seg(a, mode === "review" ? "sc" : null));
      s.push(seg(", "));
    }
    s.push(seg(clean(d.title), titleStyle));
    var tail = "";
    // "..., 1914-1973, at 114": set the page off when the title ends in a number (Rule 15.3).
    if (clean(d.pin)) tail += (/\d$/.test(clean(d.title)) && !/^§/.test(clean(d.pin)) ? ", at " : " ") + clean(d.pin);
    var inner = [];
    if (clean(d.editor)) {
      var eds = clean(d.editor).split(/\s*;\s*/).filter(Boolean);
      var edText = authorList(eds.join(";")) + (eds.length > 1 ? " eds." : " ed.");
      inner.push(edText);
    }
    var ed = clean(d.edition);
    var edYear = [];
    if (ed && ed !== "1") edYear.push((/^\d+$/.test(ed) ? ordinal(ed) : ed) + " ed.");
    if (clean(d.year)) edYear.push(clean(d.year));
    if (edYear.length) inner.push(edYear.join(" "));
    if (inner.length) tail += " (" + inner.join(", ") + ")";
    tail += paren(d.parenthetical);
    s.push(seg(tail));
    if (clean(d.volumeNo)) s.unshift(seg(clean(d.volumeNo) + " "));
    return s;
  };

  builders.website = function (d, mode) {
    var s = [];
    var a = authorList(d.authors);
    if (a) s.push(seg(a + ", "));
    s.push(seg(clean(d.title), "i"));
    if (clean(d.site)) {
      s.push(seg(", "));
      s.push(seg(clean(d.site), mode === "review" ? "sc" : null));
    }
    var tail = "";
    if (clean(d.date)) tail += " (" + formatDate(d.date) + ")";
    if (clean(d.url)) tail += ", " + clean(d.url);
    if (!clean(d.date) && clean(d.visited)) tail += " (last visited " + formatDate(d.visited) + ")";
    tail += paren(d.parenthetical);
    s.push(seg(tail));
    return s;
  };

  // ---------- Short forms ----------

  // Parties too common to identify a case by: governments, places, agencies (Rule 10.9(a)(i)).
  function commonParty(n) {
    return /^(United States|State|Commonwealth|People|Commissioner|Comm'r|Secretary|Sec'y)$/.test(n) || isPlace(n) ||
      /^[A-Z]{2,6}$/.test(n) || /^U\.S\. |\b(Dep't|Comm'n)\b/.test(n);
  }
  function caseShortName(d) {
    if (clean(d.shortName)) return clean(d.shortName);
    var p1 = abbreviateParty(d.party1, d.court), p2 = abbreviateParty(d.party2, d.court);
    if (/^(In re|Ex parte) /i.test(p1)) return p1;
    var rel = function (p) { return p.replace(/^.* ex rel\. /, ""); };
    p1 = rel(p1); p2 = rel(p2);
    var pick = commonParty(p1) && p2 && !commonParty(p2) ? p2 : p1;
    if (/^(United States|State|Commonwealth|People)$/.test(pick) && p2) pick = p2;
    return pick.split(/,| (?:Co\.|Corp\.|Inc\.)/)[0];
  }

  function shortForm(type, d, mode, opts) {
    opts = opts || {};
    var pin = clean(opts.pin);
    var note = clean(opts.note);
    var supra = function () {
      var t = mode === "review" && note ? " note " + note : "";
      return [seg(", "), seg("supra", "i"), seg(t + (pin ? ", at " + pin : ""))];
    };
    switch (type) {
      case "case": {
        var s = [seg(caseShortName(d), "i")];
        s.push(seg(", " + clean(d.volume) + " " + reporterText(d) + (pin ? " at " + pin : " " + clean(d.page))));
        return s;
      }
      case "unreported": {
        var u = [seg(caseShortName(d), "i")];
        u.push(seg(", " + [clean(d.dbYear), clean(d.database) || "WL", clean(d.dbNumber)].filter(Boolean).join(" ") +
          (pin ? ", at " + starPin(pin) : "")));
        return u;
      }
      case "statute":
      case "regulation":
        return [seg(sectionMark(pin || d.section))];
      case "constitution":
        return builders.constitution(d, mode);
      case "article": {
        var au = authorShort(d.authors);
        return [seg(au || clean(d.title), au ? null : "i")].concat(supra());
      }
      case "book": {
        var bu = authorShort(d.authors);
        if (bu) return [seg(bu, mode === "review" ? "sc" : null)].concat(supra());
        return [seg(clean(d.title), mode === "review" ? "sc" : "i")].concat(supra());
      }
      case "website": {
        var wu = authorShort(d.authors);
        return [seg(wu || clean(d.title), wu ? null : "i")].concat(supra());
      }
    }
    return [];
  }

  function idForm(type, opts) {
    var pin = clean((opts || {}).pin);
    var s = [seg("Id.", "i")];
    if (pin) {
      if (type === "statute" || type === "regulation") s.push(seg(" " + sectionMark(pin)));
      else if (type === "constitution") s.push(seg(" " + pin));
      else if (type === "unreported") s.push(seg(" at " + starPin(pin)));
      else s.push(seg(" at " + pin));
    }
    return s;
  }

  // ---------- Assembly ----------

  var SIGNALS = ["", "E.g.,", "Accord", "See", "See, e.g.,", "Cf.", "Compare", "See also", "See generally", "But see", "But cf.", "Contra", "But see, e.g.,", "Contrast"];

  function finish(segs, opts) {
    opts = opts || {};
    segs = segs.filter(function (x) { return x.t; }).map(function (x) { return { t: x.t, s: x.s }; });
    var signal = clean(opts.signal);
    if (signal) {
      if (segs.length && segs[0].t === "Id.") segs[0].t = "id.";
      // The comma after "e.g." isn't italic (Rule 1.2(a)).
      segs.unshift(seg(/,$/.test(signal) ? ", " : " "));
      segs.unshift(seg(signal.replace(/,$/, ""), "i"));
    }
    if (opts.lowercase) {
      var f = segs[0];
      if (f) f.t = f.t[0].toLowerCase() + f.t.slice(1);
    }
    if (opts.period !== false && segs.length) {
      var last = segs[segs.length - 1];
      if (!/[.?!]$/.test(last.t)) segs.push(seg("."));
    }
    // Merge neighbours with the same style.
    var merged = [];
    segs.forEach(function (x) {
      var prev = merged[merged.length - 1];
      if (prev && prev.s === x.s) prev.t += x.t; else merged.push(x);
    });
    return merged;
  }

  function full(type, d, mode, opts) {
    var b = builders[type];
    if (!b) throw new Error("Unknown source type: " + type);
    return finish(b(d || {}, mode || "court"), opts);
  }
  function short(type, d, mode, opts) { return finish(shortForm(type, d || {}, mode || "court", opts), opts); }
  function id(type, opts) { return finish(idForm(type, opts), opts); }


  // ---------- Reading pasted citations (Westlaw, Lexis, or typed) ----------
  // parse(text) returns { type, data, notes: [..], missing: { field: question } } or null.

  var REPORTER_TOKEN = "(?:[A-Z][A-Za-z.']*\\s?){1,5}?(?:\\d+(?:d|th|st|nd|rd))?";
  var MONTH_RE = "(?:Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec)[a-z]*\\.?";
  var SIGNAL_RE = /^(?:see,?\s+e\.g\.,|see\s+also,?|see\s+generally,?|but\s+see,?|but\s+cf\.,?|see,?|cf\.,?|e\.g\.,|accord,?|contra,?|compare|contrast)\s+/i;
  var BUSINESS_TAIL = /^(Inc\.|Co\.|Corp\.|L\.L\.C\.|LLC|Ltd\.|L\.P\.|L?L?LP|LP|L\.L\.P\.|N\.A\.|P\.C\.|F\.?S\.?B\.?|PLLC|P\.A\.|S\.A\.|SA|PLC|plc|N\.V\.|A\.?G\.?|GmbH|Jr\.|Sr\.|III?)(?=[\s,.]|$)/;

  function normalizePaste(t) {
    return String(t || "")
      .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"')
      .replace(/ /g, " ").replace(/–|—/g, "–")
      .replace(/\r/g, "")
      .replace(/[ \t]+/g, " ");
  }

  // The case name is whatever comes before the citation on its line, after any quoted text or signal.
  function nameBefore(prefix) {
    var p = prefix.split("\n").pop();
    var q = Math.max(p.lastIndexOf('"'), p.lastIndexOf("”"));
    if (q >= 0) p = p.slice(q + 1);
    p = p.replace(/^[\s.;:,(\[]+/, "").replace(/[\s,]+$/, "");
    p = p.replace(SIGNAL_RE, "");
    return clean(p);
  }

  function splitParties(name) {
    var docket = "";
    var dm = name.match(/,\s*((?:No\.|Nos\.|Civ(?:il)?\.?\s*(?:A(?:ction)?\.?)?\s*No\.|Case No\.|Docket No\.)\s*[^,]+)$/i);
    if (dm) { docket = dm[1]; name = name.slice(0, dm.index); }
    var parts = name.split(/\s+(?:v\.?|vs\.?)\s+/);
    var trim = function (party) {
      // Drop trailing location descriptors like ", Shawnee Cty., Kan." but keep ", Inc."
      var i = party.indexOf(", ");
      while (i >= 0) {
        if (!BUSINESS_TAIL.test(party.slice(i + 2))) return party.slice(0, i);
        i = party.indexOf(", ", i + 2);
      }
      return party;
    };
    return { party1: trim(clean(parts[0] || "")), party2: trim(clean(parts.slice(1).join(" v. "))), docket: docket };
  }

  // Page ranges keep the last two digits and drop other repeated ones: 1065-69, 105-06 (Rule 3.2(a)).
  function trimRanges(t) {
    return String(t || "").replace(/(\*?)\b(\d{2,})(\s*[-–]\s*)\*?(\d+)\b/g, function (all, star, a, dash, b) {
      if (b.length === a.length && +b > +a) {
        var k = 0; while (a[k] === b[k]) k++;
        if (k >= a.length - 2 && a.length > 2) b = b.slice(a.length - 2);
      } else if (b.length === 1 && +(a.slice(-2, -1) + b) > +a.slice(-2)) b = a.slice(-2, -1) + b;
      return star + a + dash + b;
    });
  }
  // Pins lose stray spaces, except before a footnote reference: "930 n.9", "12 nn.3-4", "123 & n.90".
  function normPin(p) {
    return trimRanges(String(p || "").replace(/\s+/g, "").replace(/(\d)(nn?\.)/g, "$1 $2").replace(/(\d)&(nn?\.)/g, "$1 & $2").replace(/,/g, ", "));
  }
  var NOTE_PIN = "(?:\\s*(?:&\\s*)?nn?\\.\\s*\\d+(?:[-–]\\d+)?)?";
  var MORE_PINS = "(?:,\\s*\\d+(?:\\s*[-–]\\s*\\d+)?" + NOTE_PIN + "(?!\\d)(?!\\s+[A-Z]))*";
  var EARLY = "(?:\\s*(\\(\\d+\\s+[A-Z][a-z]+\\.?\\)))?"; // "(1 Cranch)"

  function parseCourtParen(inner) {
    inner = clean(inner);
    var out = { court: "", year: "", date: "" };
    var ym = inner.match(/(\d{4})\s*$/);
    if (!ym) { out.court = inner; return out; }
    out.year = ym[1];
    var before = clean(inner.slice(0, ym.index));
    var dm = before.match(new RegExp("(" + MONTH_RE + ")\\s+(\\d{1,2}),?\\s*$"));
    if (dm) { out.date = normalizeDate(dm[1] + " " + dm[2] + ", " + out.year); before = clean(before.slice(0, dm.index)); }
    // Lexis sometimes adds the state after a circuit: "3d Cir. Pa." -> "3d Cir."
    before = before.replace(/(Cir\.)\s+.+$/, "$1").replace(/,\s*$/, "");
    var typed = before;
    before = before.replace(/(\d*)2nd\b/g, "$12d").replace(/(\d*)3rd\b/g, "$13d").replace(/(\d(?:st|d|th)|D\.C\.|Fed\.)Cir\./, "$1 Cir.")
      .replace(/\b([NSEWMC]\.D\.|D\.)(?=[A-Z][a-z])/, "$1 ");
    if (before !== typed) out.fixed = true;
    // Westlaw's older court style: "C.A.3" -> "3d Cir."
    var ca = before.match(/^C\.A\.\s?(\d+)/);
    if (ca) before = ordinal(ca[1]) + " Cir.";
    out.court = before;
    return out;
  }

  // Reads what follows a citation: pin, parallel cites (dropped), court/date, parentheticals, history.
  function parseTail(rest, star) {
    var out = { pin: "", parallel: 0, paren: null, parenthetical: "", history: "" };
    var m;
    var pinRe = star
      ? /^,?\s*(?:at\s*)?\*\s*(\d+(?:\s*[-–]\s*\*?\d+)?(?:,\s*\*\d+(?:\s*[-–]\s*\*?\d+)?)*)/
      : new RegExp("^,\\s*(?:at\\s+)?\\*?(\\d+(?:\\s*[-–]\\s*\\d+)?" + NOTE_PIN + "(?!\\s+[A-Z])(?!\\d)" + MORE_PINS + ")");
    if ((m = rest.match(pinRe))) { out.pin = normPin(m[1]); rest = rest.slice(m[0].length); }
    var parRe = new RegExp("^,\\s*\\d+\\s+" + REPORTER_TOKEN + "\\s+\\d+(?:,\\s*(?:at\\s*)?\\*?\\d+(?:[-–]\\*?\\d+)?(?!\\d)(?!\\s+[A-Z]))?");
    while ((m = rest.match(parRe))) { out.parallel++; rest = rest.slice(m[0].length); }
    if ((m = rest.match(/^\s*\(([^()]*)\)/)) && !(!/\d{4}/.test(m[1]) && /\bJJ?\.|dissent|concurr|plurality|per curiam|opinion/i.test(m[1]))) {
      out.paren = parseCourtParen(m[1]);
      rest = rest.slice(m[0].length);
    }
    if ((m = rest.match(/^\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/))) {
      out.parenthetical = clean(m[1]);
      rest = rest.slice(m[0].length);
    }
    if ((m = rest.match(new RegExp("^\\s*,\\s*(" + HIST_CORE + "[^\\n;]*)", "i")))) {
      out.history = clean(m[1]).replace(/[.;]\s*$/, "");
      rest = rest.slice(m[0].length);
    }
    out.rest = rest;
    return out;
  }

  var SCOTUS_LIKE = /^(U\.S\.|S\. ?Ct\.|L\. ?Ed\.(?: ?2d)?)$/;
  var STATE_REPORTER = /^(Ala|Alaska|Ariz|Ark|Cal|Colo|Conn|Del|Fla|Ga|Haw|Idaho|Ill|Ind|Iowa|Kan|Ky|La|Me|Md|Mass|Mich|Minn|Miss|Mo|Mont|Neb|Nev|N\.H|N\.J|N\.M|N\.Y|N\.C|N\.D|Ohio|Okla|Or|Pa|R\.I|S\.C|S\.D|Tenn|Tex|Utah|Vt|Va|Wash|W\. ?Va|Wis|Wyo)\b/;

  function courtQuestion(reporter) {
    if (/^F\.(\d|\s*App)/.test(reporter) || reporter === "F.") return "Which circuit? e.g. 3d Cir.";
    if (/^F\. ?Supp|^F\.R\.D|^B\.R/.test(reporter)) return "Which court? e.g. E.D. Pa.";
    return "Which court? e.g. Pa. Super. Ct.";
  }

  // Re-space a reporter by Rule 6.1(a): "F.Supp.2d" -> "F. Supp. 2d", "S.Ct." -> "S. Ct.", "F. 3d" -> "F.3d".
  var UNPUNCTUATED_REPORTERS = { "US": "U.S.", "SCt": "S. Ct.", "LEd": "L. Ed.", "LEd2d": "L. Ed. 2d" };

  function fixReporter(r) {
    var bare = clean(r).replace(/[\s.]/g, "");
    if (UNPUNCTUATED_REPORTERS[bare]) return UNPUNCTUATED_REPORTERS[bare];
    var tokens = clean(r).match(/[A-Z][A-Za-z']*\.?|\d+(?:d|th|st|nd|rd)|[a-z][A-Za-z']*\.?/g);
    return tokens ? joinTokens(tokens) : clean(r);
  }

  function parseCase(text) {
    var re = new RegExp("(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")" + EARLY + "\\s+(\\d{1,5}|_{2,})(?![\\d.])", "g");
    var m, found = null;
    while ((m = re.exec(text))) {
      var rep = clean(m[2]);
      if (/LEXIS|WL$|^WL\b|^(?:LX|BL)$|U\.S\.C|C\.F\.R|Const|U\.N\.T\.S|U\.S\.T\.|T\.I\.A\.S|I\.L\.M|^Stat\.|Fed\. ?Reg|Cong\. ?Rec|L\.N\.T\.S|L\. ?Rev|L\. ?J\.|L\. ?Q\.|Law Review|Law Journal/.test(rep)) continue;
      var name = nameBefore(text.slice(0, m.index));
      if (!name || /^\d/.test(name)) continue;
      found = { m: m, rep: rep, name: name };
      break; // the first full citation is the one to use
    }
    if (!found) return null;
    var p = splitParties(found.name);
    var usNote = false;
    ["party1", "party2"].forEach(function (k) {
      if (/^(U\.?\s?S\.?(?:\s?A\.?)?)$/.test(p[k])) { p[k] = "United States"; usNote = true; }
    });
    var tail = parseTail(text.slice(found.m.index + found.m[0].length), false);
    var reporter = fixReporter(found.rep);
    var judgeNote = false;
    tail.parenthetical = tail.parenthetical.replace(/^([A-Z][A-Za-z'\u2019-]+)\s+((?:C\.\s?)?J\.|JJ\.)(,?)\s*(?=[a-z])/, function (all, who, title, comma) {
      judgeNote = true;
      return who + ", " + title.replace(/\s/g, "") + ", ";
    });
    var data = { party1: p.party1, party2: p.party2, abbreviate: true, volume: found.m[1], reporter: reporter,
      page: found.m[4], nominative: found.m[3] || "", typedReporter: found.rep, pin: tail.pin, court: tail.paren ? tail.paren.court : "", year: tail.paren ? tail.paren.year : "",
      parenthetical: tail.parenthetical, history: tail.history };
    var res = { type: "case", data: data, notes: [], missing: {}, rest: tail.rest };
    // lead: anything before the case name that isn't part of it (quotes, signals, prose)
    res.lead = clean(text.slice(0, found.m.index).replace(/[\s,]+$/, "")) === found.name ? "" : "?";
    if (/;\s*\S/.test(text.slice(found.m.index + found.m[0].length))) res.notes.push("Read only the first citation. Paste the others one at a time.");
    if (tail.parallel) res.notes.push("Dropped " + (tail.parallel === 1 ? "a parallel citation" : tail.parallel + " parallel citations") + ": the Bluebook cites one reporter.");
    if (usNote) res.notes.push("Don't abbreviate \u201cUnited States\u201d when it's a party (Rule 10.2.2).");
    if (reporter === "U.S." && squash(nominative(data.volume)) !== squash(data.nominative)) res.notes.push(nominative(data.volume)
      ? "Early U.S. Reports also name the reporter's editor: " + data.volume + " U.S. " + nominative(data.volume) + " (Rule 10.3.2)."
      : "Leave out the early reporter: U.S. Reports after volume 90 don't take one (Rule 10.3.2).");
    if (data.history && squash(toPlain(italicizeHistory(data.history))).replace(/^, /, "") !== squash(data.history)) res.notes.push("Phrases like \u201coverruled by,\u201d take a comma (Table T8).");
    if (judgeNote) res.notes.push("Put a comma between the judge's name and title: (" + tail.parenthetical + ").");
    if (reporter !== found.rep) res.notes.push(/\./.test(found.rep) ? "Fixed the reporter spacing: " + reporter + "." : "The reporter abbreviation needs periods: " + reporter + (/\.$/.test(reporter) ? "" : "."));
    if (tail.paren && tail.paren.fixed) res.notes.push("The court should read \u201c" + data.court + "\u201d (Table T1).");
    if (data.court && !courtNeeded(reporter, data.court)) res.notes.push("Leave the court out of the parenthetical when the reporter already shows it (Rule 10.4).");
    else if (data.court && courtText(reporter, data.court) !== data.court) res.notes.push("The reporter already shows the state, so the parenthetical needs only \u201c" + courtText(reporter, data.court) + "\u201d (Rule 10.4(b)).");
    var needsCourt = !SCOTUS_LIKE.test(reporter) && !STATE_REPORTER.test(reporter);
    if (needsCourt && !data.court) res.missing.court = courtQuestion(reporter);
    // "(M.D.N.C.), rev'd, 208 F.2d 716 (4th Cir. 1953)": one year covers both (Rule 10.5(d)).
    if (/^Eng\. Rep\./.test(reporter)) delete res.missing.court;
    if (!data.year && !/\d{4}\)/.test(data.history)) res.missing.year = "Year of decision?";
    if (!data.pin) res.missing.pin = "Add the page you're citing, if you're citing a specific point.";
    if (/^_+$/.test(data.page)) res.missing.page = "First page isn't assigned yet. Keep the blank or add it when it's published.";
    return res;
  }

  function parseUnreported(text) {
    var re = /(\d{4})\s+(WL|LX|BL|U\.S\.\s*Dist\.\s*LEXIS|U\.S\.\s*App\.\s*LEXIS|U\.S\.\s*LEXIS|[A-Z][A-Za-z.]*(?:\s+[A-Z][A-Za-z.]*){0,3}\s+LEXIS)\s+(\d+)/;
    var m = text.match(re);
    if (!m) return null;
    var name = nameBefore(text.slice(0, m.index));
    var p = splitParties(name);
    var tail = parseTail(text.slice(m.index + m[0].length), true);
    var db = clean(m[2]).replace(/U\.S\.\s*Dist\.\s*LEXIS/, "U.S. Dist. LEXIS").replace(/U\.S\.\s*App\.\s*LEXIS/, "U.S. App. LEXIS");
    var data = { party1: p.party1, party2: p.party2, abbreviate: true, docket: p.docket, dbYear: m[1], database: db,
      dbNumber: m[3], pin: starPin(tail.pin), court: tail.paren ? tail.paren.court : "",
      date: tail.paren ? (tail.paren.date || tail.paren.year) : "", parenthetical: tail.parenthetical, history: tail.history };
    var res = { type: "unreported", data: data, notes: [], missing: {}, rest: tail.rest };
    res.lead = clean(text.slice(0, m.index).replace(/[\s,]+$/, "")) === name ? "" : "?";
    if (!p.party1) res.missing.party1 = "Case name?";
    if (!data.docket) res.missing.docket = "The Bluebook asks for the docket number (it's at the top of the opinion).";
    if (!data.court) res.missing.court = "Which court? e.g. E.D. Pa.";
    if (!tail.paren || !tail.paren.date) res.missing.date = "Exact date of decision? e.g. Jan. 5, 2019";
    if (!data.pin) res.missing.pin = "Star page you're citing? e.g. *3";
    return res;
  }

  var STATE_NAMES_BY_ABBR = { "PA": "Pa.", "NJ": "N.J.", "NY": "N.Y.", "CA": "Cal.", "DE": "Del.", "MD": "Md." };

  function parseConstitution(text) {
    var m = text.match(/\b(U\.\s?S\.\s?C\.\s?A\.|U\.\s?S\.|USCS|[A-Z][A-Za-z]*\.?)\s*Const\.?\s*,?\s*(art(?:icle)?\.?|amend(?:ment)?\.?|pmbl\.?|preamble)\s*([IVXLC\d]*)(?:\s*,\s*§\s*(\d+))?(?:\s*,\s*cl\.\s*(\d+))?/i);
    if (!m) return null;
    var j = m[1].replace(/\s/g, "");
    if (/^(U\.S\.C\.A\.|U\.S\.|USCS)$/i.test(j)) j = "U.S.";
    else if (STATE_NAMES_BY_ABBR[j.toUpperCase().replace(/\./g, "")]) j = STATE_NAMES_BY_ABBR[j.toUpperCase().replace(/\./g, "")];
    var kind = /^amend/i.test(m[2]) ? "amendment" : /^(pmbl|preamble)/i.test(m[2]) ? "preamble" : "article";
    return { type: "constitution", data: { jurisdiction: j, part: kind, number: m[3] || "", section: m[4] || "", clause: m[5] || "" },
      notes: (m[1] !== j ? ["Changed \"" + clean(m[1]) + " Const.\" to " + j + " Const."] : [])
        .concat(/\d/.test(m[3] || "") ? ["Articles and amendments take Roman numerals (Rule 11)."] : []), missing: {},
      lead: text.slice(0, m.index), rest: text.slice(m.index + m[0].length) };
  }

  function parseRegulation(text) {
    var m = text.match(/(\d+)\s*C\.?\s?F\.?\s?R\.?\s*(?:§+|pt\.|part)?\s*(\d+(?:\.\d+[a-z]*(?:-\d+[a-z]*)*)*(?:\([^)\s]{1,3}\))*)(?:[^()\n]*\((\d{4})\))?/);
    if (!m) return null;
    var res = { type: "regulation", data: { title: m[1], code: "C.F.R.", section: m[2], year: m[3] || "" }, notes: [], missing: {},
      lead: text.slice(0, m.index), rest: text.slice(m.index + m[0].length) };
    if (!m[3]) res.missing.year = "C.F.R. citations need the year of the edition you used.";
    return res;
  }

  function looksLikeCodeName(name) {
    var words = clean(name).split(" ");
    if (words.length > 7) return false;
    return words.every(function (w) { return /^[A-Z0-9&]/.test(w) || /^(of|and|the|for|on|in|&)$/.test(w); });
  }

  function parseStatute(text) {
    var m, res;
    // Section number, keeping subsections like 2000e-2(a)(1) but not a following "(West 2023)".
    var SEC = "\\s*(§§?)\\s*([^\\s(,;]+(?:\\([^)\\s]*\\))*(?:,\\s*\\([^)\\s]*\\)(?:\\([^)\\s]*\\))*)*(?:\\s*(?:to|–)\\s*[^\\s(,;]+(?:\\([^)\\s]*\\))*)?(?:,\\s*\\d[\\w.\\-–]*(?:\\([^)\\s]*\\))*(?=[,;.]|\\s*\\(|\\s*$))*(?:\\s+et\\s+seq\\.)?)";
    var yearAfter = function (rest) { var y = rest.match(/^\s*\(([^)]*?)(\d{4})?\)/); return y ? { pub: clean(y[1]), year: y[2] || "", len: y[0].length } : null; };
    var place = function (r, m, after) {
      r.lead = text.slice(0, m.index);
      r.rest = text.slice(m.index + m[0].length + (after ? after.len : 0));
      return r;
    };
    // Federal code, official or annotated (West U.S.C.A., Lexis USCS)
    m = text.match(new RegExp("(\\d+)\\s+(U\\.?\\s?S\\.?\\s?C\\.?\\s?A\\.?|U\\.?\\s?S\\.?\\s?C\\.?\\s?S\\.?|USCA|USCS|U\\.?\\s?S\\.?\\s?C\\.?)" + SEC, "i"));
    if (m) {
      var orig = m[2].replace(/\s/g, "");
      res = { type: "statute", data: { title: m[1], code: "U.S.C.", section: m[4], publisher: "", year: "" }, notes: [], missing: {} };
      if (!/^U\.?S\.?C\.?$/i.test(orig)) res.notes.push("Changed " + orig + " (an annotated code) to U.S.C., the official code the Bluebook prefers. Change the Code field back if you need the annotated version.");
      var fa = yearAfter(text.slice(m.index + m[0].length));
      // For the checker: the annotated codes and a year are allowed (Rule 12.3).
      res.typed = { code: /A\.?$/i.test(orig) ? "U.S.C.A." : /S\.?$/i.test(orig) ? "U.S.C.S." : "U.S.C.", publisher: fa ? fa.pub : "", year: fa ? fa.year : "" };
      return place(res, m, fa);
    }
    // Pennsylvania consolidated statutes: "18 Pa.C.S.A. § 3502", "18 Pa.C.S. § 3502"
    m = text.match(new RegExp("(\\d+)\\s+Pa\\.?\\s?C\\.?\\s?S\\.?\\s?(A\\.?)?" + SEC, "i"));
    if (m) {
      var ann = !!m[2];
      var after = yearAfter(text.slice(m.index + m[0].length));
      res = { type: "statute", data: { title: m[1], code: ann ? "Pa. Stat. and Cons. Stat. Ann." : "Pa. Cons. Stat.", section: m[4],
        publisher: ann ? "West" : "", year: after ? after.year : "" }, notes: ["Rewrote the Pennsylvania code abbreviation for the Bluebook."], missing: {} };
      if (!res.data.year) res.missing.year = "Year of the code volume or supplement?";
      return place(res, m, after);
    }
    // Pennsylvania unconsolidated statutes (Purdon's): "43 P.S. § 951"
    m = text.match(new RegExp("(\\d+)\\s+P\\.\\s?S\\." + SEC));
    if (m) {
      res = { type: "statute", data: { title: m[1], code: "Pa. Stat. and Cons. Stat. Ann.", section: m[3], publisher: "West", year: "" },
        notes: ["Rewrote Purdon's \"P.S.\" as Pa. Stat. and Cons. Stat. Ann. (Table T1.3)."], missing: { year: "Year of the code volume or supplement?" } };
      return place(res, m, yearAfter(text.slice(m.index + m[0].length)));
    }
    // Anything else with a section sign: keep the code name as given.
    m = text.match(new RegExp("(?:^|\\s)(?:(\\d+)\\s+)?([A-Z][A-Za-z. &']*?)\\s*" + SEC.slice(3)));
    if (m && /[A-Za-z]/.test(m[2]) && looksLikeCodeName(m[2])) {
      var after2 = yearAfter(text.slice(m.index + m[0].length));
      res = { type: "statute", data: { title: m[1] || "", code: clean(m[2]), section: m[4],
        publisher: after2 && after2.pub ? after2.pub : "", year: after2 ? after2.year : "" },
        notes: ["Check the code name against Bluebook Table T1 for this state."], missing: {} };
      var code0 = clean(m[2]);
      if (!res.data.year && !/\bR\.|\bRule/.test(code0) && Object.keys(STATES).some(function (k) { return (code0 + " ").indexOf(STATES[k] + " ") === 0; })) {
        res.missing.year = "State codes need the year of the code volume you used (Rule 12.3.2).";
      }
      place(res, m, after2);
      res.lead = res.lead.replace(/\s$/, "");
      return res;
    }
    return null;
  }

  var DESIGNATION = /^(?:Student )?(?:Note|Comment|Essay|Book Review|Book Note|Recent Case|Recent Development|Commentary|Response|Reply|Review Essay|Case Comment|Case Note|Symposium|Survey|Tribute|Lecture|Address|Editorial|Opinion|Annotation)$/;
  function listAuthors(raw) {
    return clean(raw).replace(/,\s+(Jr\.|Sr\.|II|III|IV)(?=,|\s|$)/g, " $1").split(/\s*;\s*|,\s+|\s+&\s+|\s+and\s+/).filter(Boolean).join("; ");
  }
  // Moves a second and third author, or "Comment," out of the title: "A B, C D & E F, Comment, Title".
  function splitAuthors(first, title) {
    var authors = first, m, designation = "";
    if ((m = title.match(/^((?:[A-Z][\w.'\u2019-]*\s){1,3}[A-Z][\w.'\u2019-]*(?:, (?:Jr\.|III?))?\s+(?:&|and)\s+(?:[A-Z][\w.'\u2019-]*\s){1,3}[A-Z][\w.'\u2019-]*),\s+(.+)$/))) { authors += ", " + m[1]; title = m[2]; }
    if ((m = title.match(/^([A-Z][A-Za-z ]+?),\s+(.+)$/)) && DESIGNATION.test(m[1])) { designation = m[1]; title = m[2]; }
    if (DESIGNATION.test(authors)) { designation = authors; authors = ""; }
    return { authors: listAuthors(authors), designation: designation, title: title };
  }

  function parseArticle(text) {
    var line = text.split("\n").map(clean).filter(Boolean).pop() || "";
    line = line.replace(SIGNAL_RE, "").replace(/\.$/, "");
    var url = "", um = line.match(/,\s*(https?:\/\/\S+?)\.?$/);
    if (um) { url = um[1]; line = line.slice(0, um.index); }
    var m = line.match(/^(.+?),\s+(.+),\s+(\d+)\s+(.+?)\s+(\d+)(?:,\s*(\d+(?:\s*[-–]\s*\d+)?(?:\s*(?:&\s*)?nn?\.\s*\d+(?:[-–]\d+)?)?(?:,\s*\d+(?:\s*[-–]\s*\d+)?(?:\s*nn?\.\s*\d+)?)*))?(?:\s*\((?:[^()]*?\s)?(\d{4})\))?(?:\s*\((.+)\))?/);
    if (!m || / v\. /.test(m[1])) return null;
    if (/ v\. /.test(m[2]) && !/L\. ?Rev|L\. ?J\.|L\. ?Q\.|Law Review|Law Journal/.test(m[4])) return null;
    if (!/(L\.|Rev\.|J\.|Law|Review|Journal|Q\.)/.test(m[4])) return null;
    var lead = splitAuthors(m[1], m[2]);
    var spelled = /\b(Law|Review|Journal)\b/.test(m[4]);
    var res = { type: "article", data: { authors: lead.authors, designation: lead.designation, title: lead.title,
      volume: m[3], journal: m[4], journalAbbr: spelled ? abbreviateJournal(m[4]) : updateJournal(m[4]),
      page: m[5], pin: normPin(m[6]), year: m[7] || "", parenthetical: m[8] || "", url: url }, notes: [], missing: {} };
    if (spelled) res.notes.push("Abbreviated the journal name: " + res.data.journalAbbr + ".");
    else if (res.data.journalAbbr !== m[4]) res.notes.push("The journal's abbreviation is " + res.data.journalAbbr + " (Tables T6, T10 and T13).");
    if (/\set al\.?$/.test(m[1])) res.notes.push("Kept \"et al.\" from the paste. Add the other authors if you want them listed.");
    if (!res.data.pin) res.missing.pin = "Add the page you're citing, if you're citing a specific point.";
    if (!res.data.year) res.missing.year = "Year of publication?";
    res.lead = ""; res.rest = line.slice(m[0].length);
    return res;
  }

  function parse(text) {
    var t = normalizePaste(text);
    if (!clean(t)) return null;
    // Remove Westlaw "Copy with Reference" footer lines and stray "(emphasis added)" notes.
    t = t.replace(/\(\s*(?:emphasis|footnote|internal quotation marks?|citations?)[^)]*\)/gi, "");
    // Articles first: "Author, Title, 95 Temp. L. Rev. 1" would otherwise look like a case reporter.
    var res = parseArticle(t) || parseCase(t) || parseUnreported(t) || parseConstitution(t) || parseRegulation(t) || parseStatute(t);
    return res;
  }


  // ---------- Checking citations already in a document ----------
  // Only citation sentences are checked: sentences made up entirely of citations, in the main text
  // or in footnotes. Citations inside ordinary sentences are left alone.
  //
  // Input: blocks in document order. A block is { scope: "body"|"footnote", para, footnote, text,
  //   styles: [{ i, sc }] per character, refs: [{ offset, blocks: [...] }] (footnotes anchored in it) }.
  // Output: { issues: [...], checked: number }.

  var SIGNAL_CANON = { "see": "See", "see also": "See also", "see, e.g.,": "See, e.g.,", "e.g.,": "E.g.,", "cf.": "Cf.",
    "but see": "But see", "but cf.": "But cf.", "see generally": "See generally", "accord": "Accord", "contra": "Contra",
    "but see, e.g.,": "But see, e.g.,", "see also, e.g.,": "See also, e.g.,", "cf., e.g.,": "Cf., e.g.," };
  var PIECE_SIGNAL_RE = /^(see\s+also,?\s+e\.g\.,|but\s+see,?\s+e\.g\.,|see,?\s+e\.g\.,|cf\.,?\s+e\.g\.,|see\s+also,?|see\s+generally,?|but\s+see,?|but\s+cf\.,?|see,?|cf\.,?|e\.g\.,|accord,?|contra,?|compare|contrast)(?=\s)/i;
  var ABBR_LOWER = { "e.g": 1, "cf": 1, "id": 1, "al": 1, "ed": 1, "eds": 1, "cl": 1, "art": 1, "amend": 1, "pmbl": 1,
    "n": 1, "nn": 1, "ch": 1, "pt": 1, "tit": 1, "supp": 1, "cert": 1, "v": 1, "vs": 1, "no": 1, "nos": 1, "p": 1,
    "pp": 1, "para": 1, "paras": 1, "sec": 1, "secs": 1, "seq": 1, "viz": 1, "i.e": 1, "ex": 1, "rel": 1, "app": 1,
    "arts": 1, "cls": 1, "chs": 1, "pts": 1, "amends": 1, "subch": 1, "subsec": 1, "subsecs": 1, "ann": 1,
    "vol": 1, "vols": 1, "ser": 1, "approx": 1, "ibid": 1,
    "dist": 1, "ct": 1, "cir": 1, "jan": 1, "feb": 1, "mar": 1, "apr": 1, "aug": 1, "sept": 1, "sep": 1, "oct": 1, "nov": 1, "dec": 1 };
  var PARTY_LOWER_OK = { parte: 1, "of": 1, "the": 1, "and": 1, "for": 1, "in": 1, "on": 1, "ex": 1, "rel.": 1, "re": 1, "de": 1,
    "du": 1, "la": 1, "le": 1, "van": 1, "von": 1, "der": 1, "den": 1, "et": 1, "al.": 1, "a": 1, "an": 1, "to": 1, "at": 1,
    "by": 1, "d/b/a": 1, "n/k/a": 1, "f/k/a": 1, "aka": 1, "v.": 1, "vs.": 1, "ex.": 1, "&": 1 };

  // Same length as the input, so offsets stay valid.
  function norm1(t) {
    return String(t).replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/ /g, " ")
      .replace(/[‐‑]/g, "-");
  }
  function squash(t) { return clean(norm1(t)); }

  // Capitalized abbreviations that can sit in the middle of a citation.
  var ABBR_UPPER = {};
  [CASE_WORDS, JOURNAL_WORDS, INSTITUTIONS, STATES, PLACES].forEach(function (table) {
    Object.keys(table).forEach(function (k) {
      (String(table[k]).match(/[A-Za-z']+(?=\.)/g) || []).forEach(function (w) { ABBR_UPPER[w.toLowerCase()] = 1; });
    });
  });
  ("const stat cong sess comp laws cons proc evid crim civ bankr super supp rptr misc treas admin reg regs cir dist "
    + "prof hon capt mrs messrs chas thos bros wheat dall wall corp comm atty att'y mass conn tenn wash okla minn miss "
    + "mont ariz calif penn colum harv stan temp prob pract assoc assocs univ dept gov't nat'l int'l ass'n restat unif "
    + "parl aff'd rev'd sched supps annot").split(" ").forEach(function (w) { ABBR_UPPER[w] = 1; });
  var NEW_CITE_RE = /^["'(]?(?:See|But see|But cf\.|Cf\.|Accord|Contra|Compare|E\.g\.,|Id\.)\s/;

  function endsSentence(token, before, rest) {
    if (NEW_CITE_RE.test(rest)) return true;
    // "U.S. Const. amend. IV. A stop..."
    if (/^[IVXLC]+$/.test(token) && /\b(?:amends?|arts?|cls?)\.\s+$/i.test(before)) return /^["'A-Z]/.test(rest);
    if (/\./.test(token) || ABBR_UPPER[token.toLowerCase()]) return false;
    return token.length >= 4 || /^[A-Z]{3}$/.test(token);
  }

  function splitSentences(t) {
    var out = [], start = 0, depth = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (c === "(") depth++;
      else if (c === ")") depth = Math.max(0, depth - 1);
      if (depth || (c !== "." && c !== "?" && c !== "!")) continue;
      var j = i + 1;
      while (j < t.length && /["')\]]/.test(t[j])) j++;
      if (j < t.length && !/\s/.test(t[j])) continue;
      var k = j; while (k < t.length && /\s/.test(t[k])) k++;
      if (k < t.length && !/[A-Z0-9§"'(]/.test(t[k])) continue;
      if (c !== "." && /^(?:[A-Za-z.,]+ )?(?:[A-Z][\w.'-]*(?: |, )(?:& )?)+\S/.test(t.slice(start, i)) && /,/.test(t.slice(start, i))
        && /^[^?!;]*?,\s+\d+\s+[A-Z][A-Za-z.' ]*(?:L\.|J\.|Rev\.|Q\.|Review|Journal)[A-Za-z.' ]*\s\d+/.test(t.slice(k)) && !/^[^,]* v\. /.test(t.slice(k))) continue;
      if (c === ".") {
        var b = i; while (b > 0 && /[A-Za-z'.]/.test(t[b - 1])) b--;
        var token = t.slice(b, i);
        var before = i > 0 ? t[i - 1] : "";
        var boundary;
        if (/[)\d*_]/.test(before)) boundary = true;
        else if (!token) boundary = true;
        else if (/^id$/i.test(token)) boundary = true;
        else if (/^[IVXLC]+$/.test(token) && /\b(?:amends?|arts?|cls?)\.\s+$/i.test(t.slice(0, b))) boundary = true; // "amend. V. The"
        else if (ABBR_LOWER[token.toLowerCase().replace(/\.$/, "")]) boundary = false;
        else if (/^[A-Z]/.test(token)) boundary = endsSentence(token, t.slice(0, b), t.slice(k)); // "Inc." no, "Prohibition." yes
        else boundary = token.length >= 2;                          // ordinary word: "held." "supra."
        if (!boundary) continue;
      }
      out.push({ start: start, end: j });
      start = k;
      i = k - 1;
    }
    if (start < t.length && clean(t.slice(start))) out.push({ start: start, end: t.length });
    return out;
  }

  function splitPieces(t, start, end) {
    var out = [], depth = 0, s0 = start;
    for (var i = start; i < end; i++) {
      var c = t[i];
      if (c === "(") depth++;
      else if (c === ")") depth = Math.max(0, depth - 1);
      else if (c === ";" && !depth) { out.push({ start: s0, end: i }); s0 = i + 1; }
    }
    out.push({ start: s0, end: end });
    // trim whitespace from each piece
    return out.map(function (p) {
      while (p.start < p.end && /\s/.test(t[p.start])) p.start++;
      while (p.end > p.start && /\s/.test(t[p.end - 1])) p.end--;
      return p;
    }).filter(function (p) { return p.end > p.start; });
  }

  function looksLikeParty(name) {
    var words = clean(name).split(" ");
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (/^[a-z]/.test(w) && !PARTY_LOWER_OK[w.toLowerCase()]) return false;
    }
    return true;
  }

  function parseFullPiece(text) {
    var tries = [parseArticle, parseCase, parseUnreported, parseConstitution, parseRegulation, parseStatute];
    for (var i = 0; i < tries.length; i++) {
      var r = tries[i](text);
      if (!r || clean(r.lead || "") || clean(r.rest || "").replace(/^\.$/, "")) continue;
      if ((r.type === "case" || r.type === "unreported") && !(looksLikeParty(r.data.party1) && looksLikeParty(r.data.party2))) continue;
      return r;
    }
    return null;
  }

  function signalOf(text) {
    var m = text.match(PIECE_SIGNAL_RE);
    if (!m) return null;
    var key = m[1].toLowerCase().replace(/\s+/g, " ").replace(/,$/, "").replace(/^(see|cf|but see|but cf|see also)\.?,? e\.g\.,$/, function (x) { return x; });
    var canon = SIGNAL_CANON[key] || SIGNAL_CANON[key.replace(/,$/, "")] || SIGNAL_CANON[m[1].toLowerCase().replace(/\s+/g, " ")];
    if (!canon) {
      var k2 = key.replace(/,?\s+e\.g\.,?$/, ", e.g.,");
      canon = SIGNAL_CANON[k2];
    }
    return { raw: m[1], canon: canon || m[1], len: m[0].length };
  }

  function lowerFirst(t) { return t ? t[0].toLowerCase() + t.slice(1) : t; }
  function upperFirst(t) { return t ? t[0].toUpperCase() + t.slice(1) : t; }

  function charStyles(segs) {
    var out = [];
    segs.forEach(function (x) { for (var i = 0; i < x.t.length; i++) out.push({ c: x.t[i], s: x.s }); });
    return out;
  }

  // Compare letters and digits only, so spacing and punctuation style don't raise flags.
  // Returns messages naming the words whose typeface is wrong, [] if all match, or null if the text differs.
  function typefaceProblems(actualText, actualStyles, expectedSegs) {
    var exp = [];
    expectedSegs.forEach(function (x, si) {
      for (var i = 0; i < x.t.length; i++) if (/[A-Za-z0-9]/.test(x.t[i])) exp.push({ c: x.t[i], s: x.s, seg: si });
    });
    var act = [];
    for (var i = 0; i < actualText.length; i++) if (/[A-Za-z0-9]/.test(actualText[i])) act.push({ c: actualText[i], st: actualStyles[i] || {} });
    if (exp.length !== act.length) return null;
    var found = {}, order = [];
    for (var j = 0; j < exp.length; j++) {
      if (exp[j].c.toLowerCase() !== act[j].c.toLowerCase()) return null;
      var wantI = exp[j].s === "i", wantSc = exp[j].s === "sc";
      var hasI = !!act[j].st.i, hasSc = !!act[j].st.sc;
      var msg = null;
      if (wantI && !hasI) msg = "should be italic";
      else if (!wantI && hasI) msg = "shouldn't be italic";
      else if (wantSc && !hasSc) msg = "should be in small caps";
      else if (!wantSc && hasSc) msg = "shouldn't be in small caps";
      if (!msg) continue;
      var key = exp[j].seg + "|" + msg;
      if (!found[key]) { found[key] = { seg: exp[j].seg, msg: msg }; order.push(key); }
    }
    return order.map(function (k) {
      var f = found[k];
      var words = clean(expectedSegs[f.seg].t).replace(/^[,;]\s*/, "").replace(/[,;]\s*$/, "");
      if (words.length > 40) words = words.slice(0, 37) + "…";
      return "\u201c" + words + "\u201d " + f.msg + ".";
    });
  }

  function segsFromActual(text, styles) {
    var segs = [];
    for (var i = 0; i < text.length; i++) {
      var st = styles[i] || {};
      var sty = st.sc ? "sc" : st.i ? "i" : null;
      var last = segs[segs.length - 1];
      if (last && last.s === sty) last.t += text[i]; else segs.push({ t: text[i], s: sty });
    }
    return segs;
  }

  // Italics inside an explanatory parenthetical ("quoting Bell Atl. Corp. v. Twombly, ...") are the
  // writer's: copy them into the expected citation so they're neither flagged nor lost by Fix.
  function keepParenStyles(expected, actual, styles) {
    var chars = [];
    expected.forEach(function (x) { for (var i = 0; i < x.t.length; i++) chars.push({ t: x.t[i], s: x.s }); });
    var plain = norm1(toPlain(expected)), depth = 0, open = -1;
    for (var i = 0; i < plain.length; i++) {
      if (plain[i] === "(") { if (depth++ === 0) open = i; }
      else if (plain[i] === ")" && depth > 0 && --depth === 0) {
        var inner = plain.slice(open, i + 1);
        var at = /\d{4}\)$/.test(inner) ? -1 : actual.lastIndexOf(inner);
        if (at >= 0) for (var j = 0; j < inner.length; j++) {
          var st = styles[at + j] || {};
          if (!chars[open + j].s) chars[open + j].s = st.sc ? "sc" : st.i ? "i" : null;
        }
      }
    }
    var out = [];
    chars.forEach(function (c) {
      var last = out[out.length - 1];
      if (last && last.s === c.s) last.t += c.t; else out.push({ t: c.t, s: c.s });
    });
    return out;
  }

  function articleKey(title) { return clean(title).toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim(); }

  var NO_FULL_CITE = "No full citation of this case appears before this point. Cite a case in full the first time it's cited (Rule 10.9).";
  var JOURNAL_RE = /(L\.|Rev\.|J\.|Q\.)\s*$|L\. ?Rev|L\.J/;

  // Court documents may close up reporter names, "S.Ct.", "F.Supp.2d" (Bluepages B6).
  function closeReporters(t) {
    return t.replace(new RegExp("(^|[^\\w.])(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")(?=\\s+(?:at\\s|\\d|_|\\())", "g"), function (all, a, vol, rep) {
      return a + vol + " " + rep.replace(/\s/g, "");
    });
  }
  function baseSection(x) { return clean(x).replace(/\(.*$/, "").replace(/[,;.\s].*$/, ""); }

  function checkOnce(blocks, mode) {
    mode = mode || "court";
    var issues = [], checked = 0;
    var seenCases = [];         // { vr, names: [] }
    // Five-footnote rule (10.9(a), 12.10(b), 14.6(c)): in law review footnotes a short form works only if the
    // source is cited, in full or short form (Id. included), in the same footnote or one of the five before it.
    var lastCited = {};         // source id, like "607 U.S." or "§ 1983" -> last footnote citing it, in any form
    var lastAuth = null;        // id of the source cited last, which Id. refers to (null if unknown)
    var seenSections = {};      // "1983" -> { type, data } of the statute or regulation last cited with that section
    function cited(id, block) { lastAuth = id; if (id && block.footnote) lastCited[id] = block.footnote; }
    function tooFar(id, block) {
      return mode === "review" && !!block.footnote && !!lastCited[id] && block.footnote - lastCited[id] > 5;
    }
    function farMessage(what, id, rule) {
      return "This " + what + " was last cited in footnote " + lastCited[id] + ". A short form works only if the same footnote or one of the five before it cites the " +
        what + ", so give the full citation again (Rule " + rule + ").";
    }
    function caseByVr(vr, page) {
      var hits = seenCases.filter(function (c) { return c.vr === vr && (page == null || String(c.page) === String(page)); });
      return hits.filter(function (c) { return c.data; }).pop() || hits.pop() || null;
    }
    var seenArticles = [];      // { key, author, footnote, vj }
    function findArticle(vol, journal) {
      var vj = vol + " " + squash(journal).replace(/\s/g, "");
      for (var i = seenArticles.length - 1; i >= 0; i--) if (seenArticles[i].vj === vj) return seenArticles[i];
      return null;
    }
    var lastSentenceCount = 0;  // citations in the previous citation sentence
    var any = false;
    var keyCount = {};

    function addIssue(block, start, end, kind, extra) {
      var raw = block.text.slice(start, end);
      var group = (kind === "format" || kind === "typeface") ? "cite" : kind;
      var base = group + "|" + (extra.suggested ? squash(toPlain(extra.suggested)) : squash(raw));
      keyCount[base] = (keyCount[base] || 0) + 1;
      issues.push({
        kind: kind, key: base + "|" + keyCount[base],
        scope: block.scope, para: block.para, footnote: block.footnote || null, block: block,
        start: start, end: end, original: raw,
        originalSegs: segsFromActual(raw, block.styles.slice(start, end)),
        suggested: extra.suggested || null, messages: (extra.messages || []).map(function (x) { return x.replace(/([A-Za-z])\.\.$/, "$1."); })
      });
    }

    function findCase(name) {
      var nm = clean(name).toLowerCase();
      for (var i = seenCases.length - 1; i >= 0; i--) {
        if (seenCases[i].names.some(function (n) { return n && n.toLowerCase() === nm; })) return seenCases[i];
      }
      return null;
    }

    function checkPiece(block, p, k) {
      var t = norm1(block.text);
      var raw = t.slice(p.start, p.end);
      var sig = signalOf(raw);
      var restStart = p.start + (sig ? sig.len : 0);
      while (restStart < p.end && /\s/.test(t[restStart])) restStart++;
      var rest = t.slice(restStart, p.end);
      var sigCanon = sig ? (k === 0 ? sig.canon : lowerFirst(sig.canon)) : "";
      if (sig && /^(compare|contrast)$/i.test(sig.raw)) return false; // "Compare ... with ..." isn't checked

      var segsFor = function (body) {
        var segs = [];
        if (sigCanon) { segs.push(seg(sigCanon, "i")); segs.push(seg(" ")); }
        return finish(segs.concat(body), { period: false });
      };
      var caseInTitle = "";
      var compare = function (expected, label) {
        if (caseInTitle) {
          var ta = raw.indexOf(caseInTitle);
          if (ta >= 0 && block.styles.slice(p.start + ta, p.start + ta + caseInTitle.length).some(function (s) { return s.i; })) {
            expected = expected.reduce(function (o, x) {
              return o.concat(norm1(x.t) === caseInTitle ? segsFromActual(caseInTitle, block.styles.slice(p.start + ta)) : [x]);
            }, []);
          }
        }
        if (/\(/.test(toPlain(expected))) expected = keepParenStyles(expected, raw, block.styles.slice(p.start, p.end));
        var exp = toPlain(expected);
        var end = p.end;
        // The sentence's final period belongs to citations ending in an abbreviation ("Id.", "et seq.").
        if (/\.$/.test(exp) && !/\.$/.test(raw) && t[end] === ".") end++;
        var actual = t.slice(p.start, end);
        var same = squash(actual) === squash(exp) || (mode === "court" && squash(closeReporters(actual)) === squash(closeReporters(exp)));
        if (!same) {
          addIssue(block, p.start, end, "format", { suggested: expected, messages: label || [] });
          return;
        }
        var probs = typefaceProblems(actual, block.styles.slice(p.start, end), expected);
        if (probs && probs.length) addIssue(block, p.start, end, "typeface", { suggested: expected, messages: probs });
      };

      // A short form too far from the last cite: suggests the full citation with the new page. True if flagged.
      var flagFar = function (id, hit, pin, note) {
        if (!hit || !tooFar(id, block)) return false; // never cited in full is a different problem
        var blankPin = /^(_+|\[page\])$/.test(pin || "");
        var sugg = null;
        if (hit && hit.data) {
          var d = {}; Object.keys(hit.data).forEach(function (f) { d[f] = hit.data[f]; });
          d.pin = blankPin ? "" : pin || "";
          d.parenthetical = note || "";
          sugg = full(hit.type, d, mode, { signal: sigCanon, period: false });
        }
        addIssue(block, p.start, p.end, "order", { suggested: sugg, messages: [farMessage("case", id, "10.9(a)")].concat(blankPin ? ["Also fill in the page you're citing."] : []) });
        return true;
      };
      // One party's name is italic; both parties' names are set as in a full cite (Rule 10.9(a)(i)).
      var shortName = function (n) { return / v\. /.test(n) ? nameSegs(clean(n), mode) : [seg(clean(n), "i")]; };

      var m;
      // Id.
      if ((m = rest.match(/^(id)\.?(\s+(?:at\s+\S.*|§+\s*\S.*|art\..*|amend\..*|cl\..*))?$/i))) {
        var idWord = (sigCanon || k > 0) ? "id." : "Id.";
        compare(segsFor([seg(idWord, "i"), seg(m[2] ? " " + clean(m[2]) : "")]));
        if (k === 0) {
          if (!any) addIssue(block, p.start, p.end, "order", { messages: ["Id. appears before any citation, so it has nothing to refer to."] });
          else if (lastSentenceCount > 1) addIssue(block, p.start, p.end, "order", { messages: ["Id. follows a citation sentence with more than one source, so it's unclear which one it means (Rule 4.1). Use a short form instead."] });
        }
        cited(k === 0 && lastSentenceCount > 1 ? null : lastAuth, block);
        return true;
      }
      // supra
      if ((m = rest.match(/^(.+?),\s+supra\b(.*)$/))) {
        var caseHit = findCase(m[1]);
        if (caseHit) {
          var at = clean(m[2]).replace(/^,\s*/, "");
          var supraFar = flagFar(caseHit.vr, caseHit, normPin(at.replace(/^at\s+/, "")));
          cited(caseHit.vr, block);
          if (supraFar) return true;
          if (/^at\s+\S/.test(at)) {
            addIssue(block, p.start, p.end, "format", { suggested: segsFor([seg(clean(m[1]), "i"), seg(", " + caseHit.vr + " " + at)]),
              messages: ["Cases can't be cited with supra. Use the case's short form (Rule 10.9)."] });
          } else {
            addIssue(block, p.start, p.end, "order", { messages: ["Cases can't be cited with supra. Use a short form like " + clean(m[1]) + ", " + caseHit.vr + " at [page] (Rule 10.9)."] });
          }
          return true;
        }
        compare(segsFor([seg(clean(m[1]) + ", "), seg("supra", "i"), seg(m[2])]));
        lastAuth = null;
        return true;
      }
      // Incomplete short form: "Riley at 386" for a case already cited in full
      if ((m = rest.match(/^(.+?),?\s+at\s+(\*?\d[\d\-–]*(?:\s*n\.\s*\d+)?)$/)) && !/\d/.test(m[1])) {
        var hit = findCase(m[1]);
        if (!hit) return false;
        var bareFar = flagFar(hit.vr, hit, normPin(m[2]));
        cited(hit.vr, block);
        if (bareFar) return true;
        addIssue(block, p.start, p.end, "format", { suggested: segsFor([seg(clean(m[1]), "i"), seg(", " + hit.vr + " at " + normPin(m[2]))]),
          messages: ["A case's short form needs the volume and reporter (Rule 10.9)."] });
        return true;
      }
      // Short case form: Name, 123 F.3d at 460
      if ((m = rest.match(new RegExp("^(.+?),\\s+(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+at\\s+(\\*?\\d[\\d\\-–]*(?:\\s*nn?\\.\\s*\\d+)?" + MORE_PINS + "|_{2,}|\\[page\\])(?:\\s*\\(([^()]*)\\))?$"))) && looksLikeParty(m[1].replace(/\s+v\.\s+/, " "))) {
        var art = findArticle(m[2], m[3]);
        if (art || (JOURNAL_RE.test(m[3]) && !seenCases.some(function (c) { return c.vr === m[2] + " " + fixReporter(m[3]); }))) {
          var who = art ? art.author : clean(m[1]);
          var noteRef = mode === "review" ? " note " + (art && art.footnote ? art.footnote : "[n]") : "";
          lastAuth = null;
          addIssue(block, p.start, p.end, "format", { suggested: segsFor([seg(who + ", "), seg("supra", "i"), seg(noteRef + ", at " + normPin(m[4]))]),
            messages: ["Articles take a supra short form, not the volume and journal (Rule 16.9)."] });
          return true;
        }
        var vr = m[2] + " " + fixReporter(m[3]);
        var blank = /^(_+|\[page\])$/.test(m[4]);
        var isFar = flagFar(vr, caseByVr(vr), normPin(m[4]), m[5] && clean(m[5]));
        cited(vr, block);
        if (isFar) return true;
        compare(segsFor(shortName(m[1]).concat([seg(", " + vr + " at " + (blank ? m[4] : normPin(m[4])) + (m[5] ? " (" + clean(m[5]) + ")" : ""))])));
        if (blank) addIssue(block, p.start, p.end, "incomplete", { messages: ["Fill in the page you're citing."] });
        if (!seenCases.some(function (c) { return c.vr === vr; })) {
          addIssue(block, p.start, p.end, "order", { messages: [NO_FULL_CITE] });
        }
        return true;
      }
      // The same without a name: "343 U.S. at 585"
      if ((m = rest.match(new RegExp("^(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+at\\s+(\\*?\\d[\\d\\-–]*(?:\\s*nn?\\.\\s*\\d+)?" + MORE_PINS + ")(?:\\s*\\(([^()]*)\\))?$")))) {
        var vr3 = m[1] + " " + fixReporter(m[2]), known = caseByVr(vr3);
        if (!known) return false;
        var farBare = flagFar(vr3, known, normPin(m[3]), m[4] && clean(m[4]));
        cited(vr3, block);
        if (!farBare) compare(segsFor([seg(vr3 + " at " + normPin(m[3]) + (m[4] ? " (" + clean(m[4]) + ")" : ""))]));
        return true;
      }
      // "Cox, 607 U.S. 583" after the full cite: in law reviews, the short form for a whole decision (Rule 10.9(a)(i)).
      // Short forms in court documents always have "at" and a page (Bluepages B10.2).
      if ((m = rest.match(new RegExp("^([^,]+?),\\s+(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+(\\d+)(?:\\s*\\(([^()]*)\\))?$"))) && !/\sv\.?\s/.test(m[1]) && !/\d{4}/.test(m[5] || "")) {
        var vr2 = m[2] + " " + fixReporter(m[3]);
        var prior = caseByVr(vr2, m[4]);
        if (prior) {
          var note = m[5] ? clean(m[5]) : "";
          var farWhole = flagFar(vr2, prior, "", note);
          cited(vr2, block);
          if (farWhole) return true;
          if (mode === "review") {
            compare(segsFor([seg(clean(m[1]), "i"), seg(", " + vr2 + " " + m[4] + (note ? " (" + note + ")" : ""))]));
          } else {
            addIssue(block, p.start, p.end, "incomplete", { messages: ["In a court document, a short form needs “at” and the page you're citing: " + clean(m[1]) + ", " + vr2 + " at [page] (Bluepages B10.2)."] });
          }
          return true;
        }
      }
      // A section on its own, "§ 1983", after the statute or regulation was cited
      if ((m = rest.match(/^§+\s*(\d[\w.:\-–]*(?:\([^()\s]+\))*)(?:\s*\(([^()]*)\))?$/))) {
        var known2 = seenSections[baseSection(m[1])];
        if (!known2) return false;
        var sid = "§ " + baseSection(m[1]), isReg = known2.type === "regulation";
        if (tooFar(sid, block)) {
          var sd = {}; Object.keys(known2.data).forEach(function (f) { sd[f] = known2.data[f]; });
          sd.section = m[1]; sd.parenthetical = m[2] || "";
          addIssue(block, p.start, p.end, "order", { suggested: full(known2.type, sd, mode, { signal: sigCanon, period: false }),
            messages: [farMessage(isReg ? "regulation" : "statute", sid, isReg ? "14.6(c)" : "12.10(b)") + (isReg ? " If this is still the same general discussion of the regulation, you can ignore this." : "")] });
        }
        cited(sid, block);
        return true;
      }
      // Short Westlaw / Lexis form: Name, 2019 WL 1234567, at *4
      if ((m = rest.match(/^(.+?),\s+(\d{4})\s+(WL|LX|BL|U\.S\.\s*(?:Dist\.|App\.)?\s*LEXIS|[A-Z][A-Za-z. ]*LEXIS)\s+(\d+)(?:,\s+at\s+(\*?\s*\d[\d\-–*]*|_{2,}))?$/))) {
        var db = m[2] + " " + clean(m[3]) + " " + m[4];
        var blank2 = /^_+$/.test(m[5] || "");
        var farDb = flagFar(db, caseByVr(db), m[5] ? (blank2 ? m[5] : starPin(m[5].replace(/\s/g, ""))) : "");
        cited(db, block);
        if (farDb) return true;
        compare(segsFor([seg(clean(m[1]), "i"), seg(", " + db + (m[5] ? ", at " + (blank2 ? m[5] : starPin(m[5].replace(/\s/g, ""))) : ""))]));
        if (blank2) addIssue(block, p.start, p.end, "incomplete", { messages: ["Fill in the page you're citing."] });
        if (!seenCases.some(function (c) { return c.vr === db; })) {
          addIssue(block, p.start, p.end, "order", { messages: [NO_FULL_CITE] });
        }
        return true;
      }
      // Full citation
      var r = parseFullPiece(rest);
      if (!r) return false;
      if (r.type === "statute" && r.typed) { // a properly written U.S.C.A. or U.S.C.S. cite, or a year, is allowed (Rule 12.3)
        r.data.code = r.typed.code;
        r.data.publisher = r.typed.code === "U.S.C.A." ? "West" : r.typed.code === "U.S.C.S." ? "LexisNexis" : "";
        r.data.year = r.typed.year;
        r.notes = r.notes.filter(function (n) { return !/^Changed U\.S\.C\./.test(n); });
      }
      var sameSection = null;
      if (r.type === "statute" || r.type === "regulation") {
        var secId = "§ " + baseSection(r.data.section), was = seenSections[baseSection(r.data.section)];
        // After a full cite, a nearby cite of the same section can leave out the year (Rules 12.10(b), 14.6(c)).
        if (was && was.data.code === r.data.code && String(was.data.title || "") === String(r.data.title || "") && !tooFar(secId, block)) sameSection = was;
        if (sameSection && !r.data.year) delete r.missing.year;
        if (!was || r.data.year || !sameSection) seenSections[baseSection(r.data.section)] = { type: r.type, data: r.data };
        cited(secId, block);
      } else if (r.type !== "case" && r.type !== "unreported") lastAuth = null;
      if (r.type === "article") {
        if (/ v\. /.test(r.data.title)) caseInTitle = norm1(r.data.title);
        var key = articleKey(r.data.title);
        if (r.data.year) {
          seenArticles.push({ key: key, author: authorShort(r.data.authors), footnote: block.footnote || 0,
            vj: r.data.volume + " " + squash(r.data.journalAbbr || r.data.journal).replace(/\s/g, "") });
        } else {
          // "Author, Title, 47 J. 801" with no year: usually a shortened repeat of an article cited in full earlier.
          var prior = null;
          for (var ai = seenArticles.length - 1; ai >= 0; ai--) {
            var a = seenArticles[ai];
            if (a.key && key && (a.key === key || a.key.indexOf(key) === 0 || key.indexOf(a.key) === 0)) { prior = a; break; }
          }
          if (prior) {
            var who = prior.author || authorShort(r.data.authors);
            var noteRef = mode === "review" && prior.footnote ? " note " + prior.footnote : "";
            var supraMsg = "This article was already cited in full" + (prior.footnote ? " in footnote " + prior.footnote : " above") +
              ". After that, use the short form: " + who + ", supra" + noteRef + ", at [page] (Rule 16.9).";
            if (r.data.pin) {
              addIssue(block, p.start, p.end, "order", { suggested: segsFor([seg(who + ", "), seg("supra", "i"), seg(noteRef + ", at " + r.data.pin)]), messages: [supraMsg.replace(", at [page]", ", at " + r.data.pin)] });
            } else {
              addIssue(block, p.start, p.end, "order", { messages: [supraMsg] });
            }
            return true;
          }
        }
      }
      var expected = full(r.type, r.data, mode, { signal: sigCanon, period: false });
      var why = r.notes.filter(function (n) { return !/Read only the first/.test(n); });
      if (r.type === "case" || r.type === "unreported") {
        var asTyped = clean(r.data.party1 + (r.data.party2 ? " v. " + r.data.party2 : ""));
        if (squash(caseName(r.data)) !== squash(asTyped)) why.unshift("Abbreviates words in the party names (Table T6).");
        if (r.type === "case" && /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d/.test(rest)) why.push("Published cases give only the year, not the exact date.");
        if (r.type === "unreported" && squash(normalizeDate(r.data.date)) !== squash((rest.match(/\(([^()]*)\)\s*$/) || ["", ""])[1].replace(clean(r.data.court), ""))) why.push("Uses the Bluebook's month abbreviations.");
      }
      if (sig && sig.raw !== sigCanon) why.push("Signal should read \u201c" + sigCanon + "\u201d.");
      compare(expected, why);
      var questions = Object.keys(r.missing).filter(function (f) { return f !== "pin" && f !== "page"; })
        .map(function (f) { return r.missing[f]; });
      if (questions.length) addIssue(block, p.start, p.end, "incomplete", { suggested: null, messages: questions });
      if (r.type === "case") {
        // Re-citing in full is normal in a new section; flag it only close to the first full cite:
        // the same paragraph of text, or within the five footnotes before (Rule 10.9).
        var before = seenCases.filter(function (c) {
          if (c.vr !== r.data.volume + " " + r.data.reporter || c.page !== r.data.page) return false;
          if (block.scope === "footnote") return c.footnote && block.footnote - c.footnote <= 5;
          return c.block === block;
        })[0];
        if (before) {
          var shortName = caseShortName(r.data);
          if (r.data.pin) {
            addIssue(block, p.start, p.end, "order", { suggested: segsFor([seg(shortName, "i"), seg(", " + before.vr + " at " + r.data.pin)]),
              messages: ["This case was already cited in full above, so a short form will do (Rule 10.9)."] });
          } else {
            addIssue(block, p.start, p.end, "order", { messages: ["This case was already cited in full above, so a short form will do: " + shortName + ", " + before.vr + " at [page] (Rule 10.9)."] });
          }
        }
        var names = [caseShortName(r.data), abbreviateParty(r.data.party1), abbreviateParty(r.data.party2)];
        seenCases.push({ vr: r.data.volume + " " + r.data.reporter, page: r.data.page, block: block, footnote: block.footnote || 0, names: names, type: "case", data: r.data });
        // Subsequent history ("aff'd, 676 F.3d 19 (2d Cir. 2012)") can be short-cited too.
        var hre = new RegExp("(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+(\\d+)", "g"), hm;
        while ((hm = hre.exec(r.data.history || ""))) {
          var hvr = hm[1] + " " + fixReporter(clean(hm[2]));
          seenCases.push({ vr: hvr, page: hm[3], block: block, footnote: block.footnote || 0, names: names });
          cited(hvr, block);
        }
        cited(r.data.volume + " " + r.data.reporter, block);
      } else if (r.type === "unreported") {
        cited(r.data.dbYear + " " + r.data.database + " " + r.data.dbNumber, block);
        seenCases.push({ type: "unreported", data: r.data, vr: r.data.dbYear + " " + r.data.database + " " + r.data.dbNumber, names: [caseShortName(r.data), abbreviateParty(r.data.party1), abbreviateParty(r.data.party2)] });
      }
      return true;
    }

    // Citations inside ordinary sentences aren't checked, but they still count as citing the source.
    function noteProse(block, text) {
      var re = new RegExp("(^|[^\\w.])(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+(at\\s+)?(\\d{1,5})([^;]{0,60}?\\(([^()]*\\d{4})\\))?", "g"), m, last = null;
      while ((m = re.exec(text))) {
        var vr = m[2] + " " + fixReporter(clean(m[3]));
        if (!m[4] && m[6] && !caseByVr(vr, m[5])) seenCases.push({ vr: vr, page: m[5], inProse: true, block: null, footnote: 0, names: [] });
        if (caseByVr(vr)) { last = vr; if (block.footnote) lastCited[vr] = block.footnote; }
      }
      var db = /(\d{4}) (WL|LX|BL|[A-Z][A-Za-z. ]*LEXIS) (\d+)/g;
      while ((m = db.exec(text))) {
        var id = m[1] + " " + m[2] + " " + m[3];
        if (/No\. /.test(text.slice(0, m.index)) && !caseByVr(id)) seenCases.push({ vr: id, inProse: true, names: [] });
        if (block.footnote) lastCited[id] = block.footnote;
        last = id;
      }
      var sec = /§+\s*(\d[\w.:\-–]*)/g;
      while ((m = sec.exec(text))) if (seenSections[baseSection(m[1])] && block.footnote) lastCited["§ " + baseSection(m[1])] = block.footnote;
      return last;
    }

    function checkBlock(block) {
      // Tables (charts, answer keys) rarely hold citation sentences; check only their footnotes.
      if (block.table) { (block.refs || []).forEach(function (r) { r.blocks.forEach(checkBlock); }); return; }
      var t = norm1(block.text);
      var events = [];
      splitSentences(t).forEach(function (sn) {
        var end = sn.end;
        // Drop the sentence's own closing quote marks and period from the citations.
        while (end > sn.start && /["'\s]/.test(t[end - 1])) end--;
        if (t[end - 1] === ".") end--;
        events.push({ at: sn.start, sentence: { start: sn.start, end: end } });
      });
      (block.refs || []).forEach(function (r) { events.push({ at: r.offset, ref: r }); });
      events.sort(function (a, b) { return a.at - b.at || (a.ref ? 1 : -1); });
      var firstSentenceStart = events.filter(function (e) { return e.sentence; }).map(function (e) { return e.sentence.start; })[0];
      events.forEach(function (ev) {
        if (ev.ref) { ev.ref.blocks.forEach(checkBlock); return; }
        var pieces = splitPieces(t, ev.sentence.start, ev.sentence.end);
        var sentence = t.slice(ev.sentence.start, ev.sentence.end);
        if (!pieces.length) { noteProse(block, sentence); return; }
        // A citation sentence starts with a citation; otherwise it's ordinary prose and is skipped.
        var count = 0;
        for (var k = 0; k < pieces.length; k++) {
          var ok = checkPiece(block, pieces[k], k);
          if (k === 0 && !ok && block.scope === "footnote" && pieces.length > 1) continue; // a source it can't read, then others it may
          if (k === 0 && !ok) {
            // A footnote that opens with something the checker can't read is probably a citation
            // it doesn't know, so a following Id. may refer to it.
            if (block.scope === "footnote" && ev.sentence.start === firstSentenceStart) lastSentenceCount = 0;
            var inProse = noteProse(block, sentence);
            if (inProse || block.scope === "footnote") lastAuth = inProse;
            return;
          }
          if (ok) { count++; checked++; } else lastAuth = noteProse(block, t.slice(pieces[k].start, pieces[k].end));
        }
        noteProse(block, sentence);
        if (!count) { if (block.scope === "footnote" && ev.sentence.start === firstSentenceStart) lastSentenceCount = 0; return; }
        any = true;
        lastSentenceCount = block.scope === "footnote" ? pieces.length : count;
      });
    }

    blocks.forEach(checkBlock);
    return { issues: issues, checked: checked };
  }

  // A copy of the document with the given fixes made. spans lists where each fix landed.
  function withFixes(blocks, fixes, spans) {
    return blocks.map(function copy(b) {
      var mine = fixes.filter(function (x) { return x.block === b; }).sort(function (a, c) { return a.start - c.start; });
      var nb = {}; Object.keys(b).forEach(function (k) { nb[k] = b[k]; });
      var text = "", styles = [], at = 0, moves = [];
      mine.forEach(function (x) {
        text += b.text.slice(at, x.start); styles = styles.concat(b.styles.slice(at, x.start));
        var from = text.length;
        charStyles(x.suggested).forEach(function (c) { text += c.c; styles.push({ i: c.s === "i", sc: c.s === "sc" }); });
        spans.push({ issue: x, block: nb, start: from, end: text.length });
        at = x.end;
        moves.push({ after: x.end, by: text.length - x.end });
      });
      nb.text = text + b.text.slice(at);
      nb.styles = styles.concat(b.styles.slice(at));
      nb.refs = (b.refs || []).map(function (r) {
        var by = 0; moves.forEach(function (m) { if (r.offset >= m.after) by = m.by; });
        return { offset: r.offset + by, blocks: r.blocks.map(copy) };
      });
      return nb;
    });
  }

  // Checks the document, then checks its own work: the suggested fixes are made in a copy, which goes through
  // every rule again. A fix the rules would still flag isn't offered; the problem stays listed to check by hand.
  function checkDocument(blocks, mode) {
    var res = checkOnce(blocks, mode), withheld = 0;
    [["format", "typeface"], ["order"]].forEach(function (kinds) {
      var fixes = res.issues.filter(function (x) { return x.suggested && kinds.indexOf(x.kind) >= 0; });
      // one fix per citation in each copy
      fixes = fixes.filter(function (x, i) { return !fixes.slice(0, i).some(function (y) { return y.block === x.block && y.start < x.end && x.start < y.end; }); });
      if (!fixes.length) return;
      var spans = [], again = checkOnce(withFixes(blocks, fixes, spans), mode);
      spans.forEach(function (sp) {
        var bad = again.issues.some(function (y) {
          return (y.kind === "format" || y.kind === "typeface") && y.block === sp.block && y.start < sp.end && sp.start < y.end;
        });
        if (!bad) return;
        withheld++;
        sp.issue.suggested = null;
        sp.issue.messages.push("The suggested fix didn't pass the second check, so look this one up in the Bluebook.");
      });
    });
    res.issues.forEach(function (x) { delete x.block; });
    res.withheld = withheld;
    return res;
  }

  // ---------- Output helpers ----------

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function toPlain(segs) { return segs.map(function (x) { return x.t; }).join(""); }

  // Typographic apostrophes (Nat’l, Dep’t) to match what Word types.
  function curly(t) { return String(t).replace(/'/g, "\u2019"); }

  function toHtml(segs) {
    segs = segs.map(function (x) { return { t: curly(x.t), s: x.s }; });
    return segs.map(function (x) {
      if (x.s === "i") return "<i>" + esc(x.t) + "</i>";
      if (x.s === "sc") return '<span style="font-variant:small-caps">' + esc(x.t) + "</span>";
      return esc(x.t);
    }).join("");
  }

  // A minimal Word package with one paragraph of runs. Runs carry only italic / small caps
  // so they pick up the surrounding font in the document.
  function toOoxml(segs) {
    segs = segs.map(function (x) { return { t: curly(x.t), s: x.s }; });
    var runs = segs.map(function (x) {
      var rpr = x.s === "i" ? "<w:rPr><w:i/></w:rPr>" : x.s === "sc" ? "<w:rPr><w:smallCaps/></w:rPr>" : "";
      return "<w:r>" + rpr + '<w:t xml:space="preserve">' + esc(x.t) + "</w:t></w:r>";
    }).join("");
    return '<pkg:package xmlns:pkg="http://schemas.microsoft.com/office/2006/xmlPackage">' +
      '<pkg:part pkg:name="/_rels/.rels" pkg:contentType="application/vnd.openxmlformats-package.relationships+xml"><pkg:xmlData>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships></pkg:xmlData></pkg:part>" +
      '<pkg:part pkg:name="/word/document.xml" pkg:contentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"><pkg:xmlData>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p>' + runs +
      "</w:p></w:body></w:document></pkg:xmlData></pkg:part></pkg:package>";
  }

  // Bump whenever the checker's rules change: progress counts saved under another version are reset.
  var VERSION = "2026.12.12-4";

  var api = {
    VERSION: VERSION,
    full: full, short: short, id: id,
    abbreviateJournal: abbreviateJournal, abbreviateParty: abbreviateParty, caseName: caseName,
    caseShortName: caseShortName, authorShort: authorShort,
    toPlain: toPlain, toHtml: toHtml, toOoxml: toOoxml, SIGNALS: SIGNALS, parse: parse, normalizeDate: normalizeDate,
    checkDocument: checkDocument, splitSentences: splitSentences
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Bluebook = api;
})(this);

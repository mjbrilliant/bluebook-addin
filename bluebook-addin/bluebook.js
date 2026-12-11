/*
 * Bluebook citation engine.
 * Builds citations as a list of "segments": { t: text, s: null | "i" (italic) | "sc" (small caps) }.
 * Two typeface modes:
 *   "court"  – Bluepages style for briefs, memos and court documents
 *   "review" – law review footnote style (large and small caps)
 * Written from general knowledge of the rules. Always check unusual citations against the book.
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

  // Words abbreviated in case names (citation sentences).
  var CASE_WORDS = {
    "academy": "Acad.", "administration": "Admin.", "administrative": "Admin.",
    "administrator": "Adm'r", "administratrix": "Adm'x", "america": "Am.", "american": "Am.",
    "and": "&", "associate": "Assoc.", "association": "Ass'n", "atlantic": "Atl.",
    "authority": "Auth.", "automobile": "Auto.", "automotive": "Auto.", "avenue": "Ave.",
    "board": "Bd.", "broadcast": "Broad.", "broadcasting": "Broad.", "brotherhood": "Bhd.",
    "brothers": "Bros.", "building": "Bldg.", "business": "Bus.", "casualty": "Cas.",
    "center": "Ctr.", "centre": "Ctr.", "central": "Cent.", "chemical": "Chem.",
    "coalition": "Coal.", "college": "Coll.", "commission": "Comm'n", "commissioner": "Comm'r",
    "committee": "Comm.", "communication": "Commc'n", "communications": "Commc'ns",
    "community": "Cmty.", "company": "Co.", "companies": "Cos.", "compensation": "Comp.",
    "condominium": "Condo.", "congress": "Cong.", "congressional": "Cong.",
    "consolidated": "Consol.", "construction": "Constr.", "continental": "Cont'l",
    "cooperative": "Coop.", "corporation": "Corp.", "correction": "Corr.", "corrections": "Corr.",
    "correctional": "Corr.", "defense": "Def.", "department": "Dep't", "detention": "Det.",
    "development": "Dev.", "director": "Dir.", "discount": "Disc.", "distributor": "Distrib.",
    "distributing": "Distrib.", "district": "Dist.", "division": "Div.", "east": "E.",
    "eastern": "E.", "economic": "Econ.", "economics": "Econ.", "economical": "Econ.",
    "education": "Educ.", "educational": "Educ.", "electric": "Elec.", "electrical": "Elec.",
    "electricity": "Elec.", "electronic": "Elec.", "engineer": "Eng'r", "engineering": "Eng'g",
    "enterprise": "Enter.", "entertainment": "Ent.", "environment": "Env't",
    "environmental": "Env't", "equality": "Equal.", "equipment": "Equip.", "examiner": "Exam'r",
    "exchange": "Exch.", "executive": "Exec.", "executor": "Ex'r", "executrix": "Ex'x",
    "export": "Exp.", "exportation": "Exp.", "exporter": "Exp.", "federal": "Fed.",
    "federation": "Fed'n", "fidelity": "Fid.", "finance": "Fin.", "financial": "Fin.",
    "financing": "Fin.", "foundation": "Found.", "general": "Gen.", "government": "Gov't",
    "guaranty": "Guar.", "hospital": "Hosp.", "housing": "Hous.", "human": "Hum.", "import": "Imp.",
    "importation": "Imp.", "importer": "Imp.", "incorporated": "Inc.", "indemnity": "Indem.",
    "independent": "Indep.", "industry": "Indus.", "industries": "Indus.",
    "industrial": "Indus.", "information": "Info.", "institute": "Inst.",
    "institution": "Inst.", "insurance": "Ins.", "international": "Int'l",
    "investment": "Inv.", "labor": "Lab.", "laboratory": "Lab.", "laboratories": "Labs.", "liability": "Liab.",
    "limited": "Ltd.", "litigation": "Litig.", "machine": "Mach.", "machinery": "Mach.",
    "maintenance": "Maint.", "management": "Mgmt.", "manufacturer": "Mfr.",
    "manufacturing": "Mfg.", "maritime": "Mar.", "market": "Mkt.", "marketing": "Mktg.",
    "mechanic": "Mech.", "mechanical": "Mech.", "medical": "Med.", "memorial": "Mem'l",
    "merchant": "Merch.", "merchandise": "Merch.", "merchandising": "Merch.",
    "metropolitan": "Metro.", "mortgage": "Mortg.", "municipal": "Mun.", "mutual": "Mut.",
    "national": "Nat'l", "north": "N.", "northern": "N.", "northeast": "Ne.",
    "northeastern": "Ne.", "northwest": "Nw.", "northwestern": "Nw.", "number": "No.",
    "organization": "Org.", "pacific": "Pac.", "partnership": "P'ship", "personal": "Pers.",
    "personnel": "Pers.", "pharmaceutical": "Pharm.", "pharmaceuticals": "Pharms.",
    "preservation": "Pres.", "probation": "Prob.", "product": "Prod.", "production": "Prod.",
    "products": "Prods.", "professional": "Pro.", "property": "Prop.", "protection": "Prot.",
    "public": "Pub.", "publication": "Publ'n", "publishing": "Publ'g", "railroad": "R.R.",
    "railway": "Ry.", "refining": "Ref.", "regional": "Reg'l", "relation": "Rel.", "relations": "Rels.", "rehabilitation": "Rehab.",
    "reproduction": "Reprod.", "reproductive": "Reprod.", "resource": "Res.",
    "resources": "Res.", "restaurant": "Rest.", "retirement": "Ret.", "road": "Rd.",
    "savings": "Sav.", "school": "Sch.", "schools": "Schs.", "science": "Sci.",
    "secretary": "Sec'y", "security": "Sec.", "securities": "Sec.", "service": "Serv.",
    "services": "Servs.", "shareholder": "S'holder", "social": "Soc.", "society": "Soc'y",
    "south": "S.", "southern": "S.", "southeast": "Se.", "southeastern": "Se.",
    "southwest": "Sw.", "southwestern": "Sw.", "steamship": "S.S.", "steamships": "S.S.",
    "street": "St.", "subcommittee": "Subcomm.", "surety": "Sur.", "system": "Sys.",
    "systems": "Sys.", "technology": "Tech.", "technologies": "Techs.",
    "telecommunication": "Telecomm.", "telecommunications": "Telecomms.", "telephone": "Tel.",
    "telegraph": "Tel.", "temporary": "Temp.", "township": "Twp.",
    "transcontinental": "Transcon.", "transport": "Transp.", "transportation": "Transp.",
    "trustee": "Tr.", "turnpike": "Tpk.", "uniform": "Unif.", "university": "Univ.",
    "utility": "Util.", "utilities": "Utils.", "village": "Vill.", "west": "W.", "western": "W."
  };

  // Words abbreviated in periodical (journal) names.
  var JOURNAL_WORDS = {
    "academy": "Acad.", "administration": "Admin.", "administrative": "Admin.",
    "advocate": "Advoc.", "affairs": "Aff.", "african": "Afr.", "agricultural": "Agric.",
    "agriculture": "Agric.", "america": "Am.", "american": "Am.", "annual": "Ann.",
    "arbitration": "Arb.", "association": "Ass'n", "bankruptcy": "Bankr.",
    "behavior": "Behav.", "behavioral": "Behav.", "board": "Bd.", "business": "Bus.",
    "center": "Ctr.", "civil": "Civ.", "college": "Coll.", "commentary": "Comment.",
    "commerce": "Com.", "commercial": "Com.", "communication": "Commc'n",
    "communications": "Commc'ns", "comparative": "Compar.", "computer": "Comput.",
    "conference": "Conf.", "constitution": "Const.", "constitutional": "Const.",
    "contemporary": "Contemp.", "corporate": "Corp.", "corporation": "Corp.",
    "criminal": "Crim.", "criminology": "Criminology", "development": "Dev.", "digest": "Dig.",
    "dispute": "Disp.", "economic": "Econ.", "economics": "Econ.", "education": "Educ.",
    "employment": "Emp.", "environment": "Env't", "environmental": "Env't",
    "european": "Eur.", "family": "Fam.", "federal": "Fed.", "finance": "Fin.",
    "financial": "Fin.", "forum": "F.", "foundation": "Found.", "government": "Gov't",
    "history": "Hist.", "human": "Hum.", "immigration": "Immigr.", "industrial": "Indus.",
    "information": "Info.", "institute": "Inst.", "intellectual": "Intell.",
    "international": "Int'l", "journal": "J.", "judicial": "Jud.",
    "jurisprudence": "Juris.", "justice": "Just.", "labor": "Lab.", "law": "L.",
    "lawyer": "Law.", "legislation": "Legis.", "legislative": "Legis.",
    "litigation": "Litig.", "management": "Mgmt.", "medical": "Med.", "medicine": "Med.",
    "military": "Mil.", "national": "Nat'l", "natural": "Nat.", "policy": "Pol'y",
    "political": "Pol.", "politics": "Pol.", "practice": "Prac.", "problems": "Probs.",
    "procedure": "Proc.", "property": "Prop.", "public": "Pub.", "quarterly": "Q.",
    "record": "Rec.", "regulation": "Regul.", "report": "Rep.", "reporter": "Rep.",
    "research": "Rsch.", "review": "Rev.", "rights": "Rts.", "science": "Sci.",
    "securities": "Sec.", "social": "Soc.", "society": "Soc'y", "state": "St.",
    "studies": "Stud.", "survey": "Surv.", "taxation": "Tax'n", "technology": "Tech.",
    "transnational": "Transnat'l", "university": "U.\u200b", "urban": "Urb."
  };

  // Institution names in periodical titles (multi-word entries are matched first).
  var INSTITUTIONS = {
    "New York University": "N.Y.U.", "Boston University": "B.U.", "Boston College": "B.C.",
    "Southern California": "S. Cal.", "George Washington": "Geo. Wash.",
    "Washington and Lee": "Wash. & Lee", "Washington & Lee": "Wash. & Lee",
    "William and Mary": "Wm. & Mary", "William & Mary": "Wm. & Mary",
    "Catholic University": "Cath. U.", "Harvard": "Harv.", "Columbia": "Colum.",
    "Stanford": "Stan.", "Georgetown": "Geo.", "Temple": "Temp.", "Chicago": "Chi.",
    "Northwestern": "Nw.", "Vanderbilt": "Vand.", "Villanova": "Vill.", "Brooklyn": "Brook.",
    "Houston": "Hous.", "Loyola": "Loy.", "Tulane": "Tul.", "Pittsburgh": "Pitt.",
    "Dickinson": "Dick.", "Pepperdine": "Pepp.", "Fordham": "Fordham", "Hastings": "Hastings"
  };

  var JOURNAL_DROP = { "a": 1, "at": 1, "in": 1, "of": 1, "the": 1 };

  var MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];

  // Reporters that already identify the U.S. Supreme Court.
  var SCOTUS_REPORTERS = ["U.S.", "S. Ct.", "L. Ed.", "L. Ed. 2d"];

  var HISTORY_PHRASES = [
    "aff'd in part, rev'd in part", "aff'd in part, vacated in part", "rev'd in part, vacated in part",
    "aff'd in part", "rev'd in part", "vacated in part", "aff'd", "aff'g", "rev'd", "rev'g", "cert. denied",
    "cert. granted", "cert. dismissed", "vacated", "vacating", "modified", "overruled by",
    "abrogated by", "superseded by statute", "appeal dismissed", "reh'g denied",
    "reh'g granted", "withdrawn", "remanded"
  ];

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
      if (!m) { out.push(w); continue; }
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
      if (wordTable[lower]) { out.push(matchCase(wordTable[lower], core) + trail); continue; }
      // Regular plural: "Associations" -> "Ass'ns", "Hospitals" -> "Hosps."
      if (/s$/i.test(lower) && wordTable[lower.slice(0, -1)]) {
        var a = wordTable[lower.slice(0, -1)];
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
    var tokens = abbreviateWords(name, [INSTITUTIONS, STATES], JOURNAL_WORDS, { drop: JOURNAL_DROP });
    tokens = tokens.map(function (t) { return t.toLowerCase() === "and" ? "&" : t; });
    // "U." for University is an institution, so it is never closed up with "L." or "J."
    // (the zero-width marker stops joinTokens from treating it as a single capital).
    return joinTokens(tokens).replace(/\u200b/g, "");
  }

  var BUSINESS_WORDS = /\b(Co\.|Cos\.|Corp\.|Ass'n|Bros\.|Ins\.|R\.R\.|Ry\.)/;

  function abbreviateParty(name, court) {
    var n = clean(name);
    if (!n) return "";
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
    if (STATES[n]) return n;
    var tokens = abbreviateWords(n, [STATES], CASE_WORDS, {});
    var out = tokens.join(" ").replace(/\s+,/g, ",");
    // Rule 10.2.1(h): drop "Inc."/"Ltd."/"L.L.C." when the name already shows it is a business.
    var stripped = out.replace(/,?\s+(Inc\.|Ltd\.|L\.L\.C\.|LLC|L\.P\.|N\.A\.)$/i, "");
    if (stripped !== out && BUSINESS_WORDS.test(stripped)) out = stripped;
    return out;
  }

  function caseName(d) {
    var p1 = d.abbreviate === false ? clean(d.party1) : abbreviateParty(d.party1, d.court);
    var p2 = d.abbreviate === false ? clean(d.party2) : abbreviateParty(d.party2, d.court);
    if (!p2) return p1;
    return p1 + " v. " + p2;
  }

  function formatDate(iso) {
    var m = clean(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return clean(iso);
    return MONTHS[parseInt(m[2], 10) - 1] + " " + parseInt(m[3], 10) + ", " + m[1];
  }

  function courtNeeded(reporter, court) {
    reporter = clean(reporter); court = clean(court);
    if (!court) return false;
    if (SCOTUS_REPORTERS.indexOf(reporter) >= 0) return false;
    var base = reporter.replace(/\s?\d+(st|d|th)$/, "");
    var c = court.replace(/\s?Ct\.$/, "");
    return base !== c;
  }

  function authorList(authors) {
    var list = clean(authors).split(/\s*;\s*|\s*\n\s*/).map(clean).filter(Boolean);
    if (list.length === 0) return "";
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + " & " + list[1];
    return list[0] + " et al.";
  }
  function authorShort(authors) {
    var list = clean(authors).split(/\s*;\s*|\s*\n\s*/).map(clean).filter(Boolean);
    var last = function (n) {
      var parts = n.replace(/,?\s+(Jr\.|Sr\.|II|III|IV)$/i, "").split(" ");
      return parts[parts.length - 1];
    };
    if (list.length === 0) return "";
    if (list.length === 1) return last(list[0]);
    if (list.length === 2) return last(list[0]) + " & " + last(list[1]);
    return last(list[0]) + " et al.";
  }

  function sectionMark(sec) {
    sec = clean(sec).replace(/^§+\s*/, "").replace(/\s+to\s+/g, "–");
    // Several subsections of one section take one symbol: § 512(c), (i) (Rule 3.3(b)).
    var parts = sec.split(/\s*[,–&]\s*/);
    var multi = parts.length > 1 && !parts.slice(1).every(function (x) { return /^\(/.test(x); });
    return (multi ? "§§ " : "§ ") + sec;
  }

  function italicizeHistory(text) {
    // Returns segments with history phrases in italics.
    var t = clean(text);
    if (!t) return [];
    if (!/^,/.test(t)) t = ", " + t;
    var segs = [], rest = t;
    var re = new RegExp("(" + HISTORY_PHRASES.map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "i");
    while (rest) {
      var m = rest.match(re);
      if (!m) { segs.push(seg(rest)); break; }
      if (m.index > 0) segs.push(seg(rest.slice(0, m.index)));
      segs.push(seg(m[0], "i"));
      rest = rest.slice(m.index + m[0].length);
    }
    return segs;
  }

  function paren(text) { text = clean(text); return text ? " (" + text.replace(/^\(|\)$/g, "") + ")" : ""; }

  // ---------- Full citations ----------

  var builders = {};

  builders["case"] = function (d, mode) {
    var name = caseName(d);
    var s = [];
    // Court documents italicize case names; law review footnotes print them in roman.
    s.push(seg(name, mode === "court" ? "i" : null));
    var cite = ", " + [clean(d.volume), clean(d.reporter), clean(d.page)].filter(Boolean).join(" ");
    if (clean(d.pin)) cite += ", " + clean(d.pin);
    var inner = [];
    if (courtNeeded(d.reporter, d.court)) inner.push(clean(d.court));
    if (clean(d.year)) inner.push(clean(d.year));
    if (inner.length) cite += " (" + inner.join(" ") + ")";
    cite += paren(d.parenthetical);
    s.push(seg(cite));
    italicizeHistory(d.history).forEach(function (x) { s.push(x); });
    return s;
  };

  // Cases available only on Westlaw or Lexis (Rule 10.8.1):
  // Name, No. docket, 2019 WL 1234567, at *3 (E.D. Pa. Jan. 5, 2019).
  function starPin(p) { p = clean(p); return p ? (/^\*/.test(p) ? p : "*" + p.replace(/^at\s+/, "")) : ""; }
  function normalizeDate(t) {
    t = clean(t);
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return formatDate(t);
    var full = { january: "Jan.", february: "Feb.", march: "Mar.", april: "Apr.", may: "May", june: "June",
      july: "July", august: "Aug.", september: "Sept.", sept: "Sept.", sep: "Sept.", october: "Oct.",
      november: "Nov.", december: "Dec.", jan: "Jan.", feb: "Feb.", mar: "Mar.", apr: "Apr.", jun: "June",
      jul: "July", aug: "Aug.", oct: "Oct.", nov: "Nov.", dec: "Dec." };
    return t.replace(/^([A-Za-z]+)\.?(?=\s+\d)/, function (m, w) { return full[w.toLowerCase()] || m; });
  }

  builders.unreported = function (d, mode) {
    var s = [seg(caseName(d), mode === "court" ? "i" : null)];
    var t = "";
    var docket = clean(d.docket).replace(/^(No\.?|Civ(il)?\.?\s*(A(ction)?\.?)?\s*No\.?)\s*/i, "");
    if (docket) t += ", No. " + docket;
    t += ", " + [clean(d.dbYear), clean(d.database) || "WL", clean(d.dbNumber)].filter(Boolean).join(" ");
    if (clean(d.pin)) t += ", at " + starPin(d.pin);
    var inner = [clean(d.court), normalizeDate(d.date)].filter(Boolean).join(" ");
    if (inner) t += " (" + inner + ")";
    t += paren(d.parenthetical);
    s.push(seg(t));
    italicizeHistory(d.history).forEach(function (x) { s.push(x); });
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
    var a = authorList(d.authors);
    if (a) s.push(seg(a + ", "));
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
    if (clean(d.pin)) tail += " " + clean(d.pin);
    var inner = [];
    if (clean(d.editor)) {
      var eds = clean(d.editor).split(/\s*;\s*/).filter(Boolean);
      var edText = (eds.length > 2 ? eds[0] + " et al." : eds.join(" & ")) + (eds.length > 1 ? " eds." : " ed.");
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

  function caseShortName(d) {
    if (clean(d.shortName)) return clean(d.shortName);
    var p1 = abbreviateParty(d.party1, d.court);
    if (/^In re /i.test(p1)) return p1;
    if (/^(United States|State|Commonwealth|People)$/.test(p1) && clean(d.party2)) return abbreviateParty(d.party2, d.court);
    return p1.split(/,| (?:Co\.|Corp\.|Inc\.)/)[0];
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
        s.push(seg(", " + clean(d.volume) + " " + clean(d.reporter) + (pin ? " at " + pin : " " + clean(d.page))));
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

  var SIGNALS = ["", "E.g.,", "Accord", "See", "See, e.g.,", "Cf.", "Compare", "See also", "See generally", "But see", "But cf.", "Contra", "But see, e.g.,"];

  function finish(segs, opts) {
    opts = opts || {};
    segs = segs.filter(function (x) { return x.t; }).map(function (x) { return { t: x.t, s: x.s }; });
    var signal = clean(opts.signal);
    if (signal) {
      if (segs.length && segs[0].t === "Id.") segs[0].t = "id.";
      segs.unshift(seg(" "));
      segs.unshift(seg(signal, "i"));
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
  var SIGNAL_RE = /^(?:see,?\s+e\.g\.,|see\s+also,?|see\s+generally,?|but\s+see,?|but\s+cf\.,?|see,?|cf\.,?|e\.g\.,|accord,?|contra,?|compare)\s+/i;
  var BUSINESS_TAIL = /^(Inc\.|Co\.|Corp\.|L\.L\.C\.|LLC|Ltd\.|L\.P\.|LLP|N\.A\.|P\.C\.)/;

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

  // Pins lose stray spaces, except before a footnote reference: "930 n.9", "12 nn.3-4".
  function normPin(p) { return String(p || "").replace(/\s+/g, "").replace(/(\d)(nn?\.)/, "$1 $2"); }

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
      ? /^,?\s*(?:at\s*)?\*\s*(\d+(?:\s*[-–]\s*\*?\d+)?)/
      : /^,\s*(?:at\s+)?\*?(\d+(?:\s*[-–]\s*\d+)?(?:\s*n\.\s*\d+)?)(?!\s+[A-Z])(?!\d)/;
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
    if ((m = rest.match(/^\s*,\s*((?:aff'd|rev'd|cert\.|vacated|overruled|abrogated|modified|reh'g|appeal)[^\n;]*)/i))) {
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
    var re = new RegExp("(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+(\\d{1,5}|_{2,})(?![\\d.])", "g");
    var m, found = null;
    while ((m = re.exec(text))) {
      var rep = clean(m[2]);
      if (/LEXIS|WL$|^WL\b|U\.S\.C|C\.F\.R|Const|U\.N\.T\.S|U\.S\.T\.|T\.I\.A\.S|I\.L\.M|^Stat\.|Fed\. ?Reg|Cong\. ?Rec|L\.N\.T\.S/.test(rep)) continue;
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
      page: found.m[3], pin: tail.pin, court: tail.paren ? tail.paren.court : "", year: tail.paren ? tail.paren.year : "",
      parenthetical: tail.parenthetical, history: tail.history };
    var res = { type: "case", data: data, notes: [], missing: {}, rest: tail.rest };
    // lead: anything before the case name that isn't part of it (quotes, signals, prose)
    res.lead = clean(text.slice(0, found.m.index).replace(/[\s,]+$/, "")) === found.name ? "" : "?";
    if (/;\s*\S/.test(text.slice(found.m.index + found.m[0].length))) res.notes.push("Read only the first citation. Paste the others one at a time.");
    if (tail.parallel) res.notes.push("Dropped " + (tail.parallel === 1 ? "a parallel citation" : tail.parallel + " parallel citations") + ": the Bluebook cites one reporter.");
    if (usNote) res.notes.push("Don't abbreviate \u201cUnited States\u201d when it's a party (Rule 10.2.2).");
    if (judgeNote) res.notes.push("Put a comma between the judge's name and title: (" + tail.parenthetical + ").");
    if (reporter !== found.rep) res.notes.push(/\./.test(found.rep) ? "Fixed the reporter spacing: " + reporter + "." : "The reporter abbreviation needs periods: " + reporter + (/\.$/.test(reporter) ? "" : "."));
    if (data.court && !courtNeeded(reporter, data.court)) res.notes.push("Leave the court out of the parenthetical when the reporter already shows it (Rule 10.4).");
    var needsCourt = !SCOTUS_LIKE.test(reporter) && !STATE_REPORTER.test(reporter);
    if (needsCourt && !data.court) res.missing.court = courtQuestion(reporter);
    if (!data.year) res.missing.year = "Year of decision?";
    if (!data.pin) res.missing.pin = "Add the page you're citing, if you're citing a specific point.";
    if (/^_+$/.test(data.page)) res.missing.page = "First page isn't assigned yet. Keep the blank or add it when it's published.";
    return res;
  }

  function parseUnreported(text) {
    var re = /(\d{4})\s+(WL|U\.S\.\s*Dist\.\s*LEXIS|U\.S\.\s*App\.\s*LEXIS|U\.S\.\s*LEXIS|[A-Z][A-Za-z.]*(?:\s+[A-Z][A-Za-z.]*){0,3}\s+LEXIS)\s+(\d+)/;
    var m = text.match(re);
    if (!m) return null;
    var name = nameBefore(text.slice(0, m.index));
    var p = splitParties(name);
    var tail = parseTail(text.slice(m.index + m[0].length), true);
    var db = clean(m[2]).replace(/U\.S\.\s*Dist\.\s*LEXIS/, "U.S. Dist. LEXIS").replace(/U\.S\.\s*App\.\s*LEXIS/, "U.S. App. LEXIS");
    var data = { party1: p.party1, party2: p.party2, abbreviate: true, docket: p.docket, dbYear: m[1], database: db,
      dbNumber: m[3], pin: tail.pin ? "*" + tail.pin.replace(/^\*/, "") : "", court: tail.paren ? tail.paren.court : "",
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
    var m = text.match(/(\d+)\s*C\.?\s?F\.?\s?R\.?\s*(?:§+|pt\.|part)?\s*(\d+(?:\.\d+)*)(?:[^()\n]*\((\d{4})\))?/);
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
    var SEC = "\\s*(§§?)\\s*([^\\s(,;]+(?:\\([^)\\s]*\\))*(?:,\\s*\\([^)\\s]*\\)(?:\\([^)\\s]*\\))*)*(?:\\s*(?:to|–)\\s*[^\\s(,;]+(?:\\([^)\\s]*\\))*)?(?:\\s+et\\s+seq\\.)?)";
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
      return place(res, m, yearAfter(text.slice(m.index + m[0].length)));
    }
    // Pennsylvania consolidated statutes: "18 Pa.C.S.A. § 3502", "18 Pa.C.S. § 3502"
    m = text.match(new RegExp("(\\d+)\\s+Pa\\.?\\s?C\\.?\\s?S\\.?\\s?(A\\.?)?" + SEC, "i"));
    if (m) {
      var ann = !!m[2];
      var after = yearAfter(text.slice(m.index + m[0].length));
      res = { type: "statute", data: { title: m[1], code: ann ? "Pa. Cons. Stat. Ann." : "Pa. Cons. Stat.", section: m[4],
        publisher: ann ? "West" : "", year: after ? after.year : "" }, notes: ["Rewrote the Pennsylvania code abbreviation for the Bluebook."], missing: {} };
      if (ann && !res.data.year) res.missing.year = "Year of the code volume or supplement?";
      return place(res, m, after);
    }
    // Pennsylvania unconsolidated statutes (Purdon's): "43 P.S. § 951"
    m = text.match(new RegExp("(\\d+)\\s+P\\.\\s?S\\." + SEC));
    if (m) {
      res = { type: "statute", data: { title: m[1], code: "Pa. Stat. Ann.", section: m[3], publisher: "West", year: "" },
        notes: ["Rewrote Purdon's \"P.S.\" as Pa. Stat. Ann."], missing: { year: "Year of the code volume or supplement?" } };
      return place(res, m, yearAfter(text.slice(m.index + m[0].length)));
    }
    // Anything else with a section sign: keep the code name as given.
    m = text.match(new RegExp("(?:^|\\s)(?:(\\d+)\\s+)?([A-Z][A-Za-z. &']*?)\\s*" + SEC.slice(3)));
    if (m && /[A-Za-z]/.test(m[2]) && looksLikeCodeName(m[2])) {
      var after2 = yearAfter(text.slice(m.index + m[0].length));
      res = { type: "statute", data: { title: m[1] || "", code: clean(m[2]), section: m[4],
        publisher: after2 && after2.pub ? after2.pub : "", year: after2 ? after2.year : "" },
        notes: ["Check the code name against Bluebook Table T1 for this state."], missing: {} };
      place(res, m, after2);
      res.lead = res.lead.replace(/\s$/, "");
      return res;
    }
    return null;
  }

  function parseArticle(text) {
    var line = text.split("\n").map(clean).filter(Boolean).pop() || "";
    line = line.replace(SIGNAL_RE, "").replace(/\.$/, "");
    var url = "", um = line.match(/,\s*(https?:\/\/\S+?)\.?$/);
    if (um) { url = um[1]; line = line.slice(0, um.index); }
    var m = line.match(/^(.+?),\s+(.+),\s+(\d+)\s+(.+?)\s+(\d+)(?:,\s*(\d+(?:\s*[-–]\s*\d+)?(?:\s*nn?\.\s*\d+(?:[-–]\d+)?)?))?(?:\s*\((?:[^()]*?\s)?(\d{4})\))?(?:\s*\((.+)\))?/);
    if (!m || / v\. /.test(m[1] + m[2])) return null;
    if (!/(L\.|Rev\.|J\.|Law|Review|Journal|Q\.)/.test(m[4])) return null;
    var res = { type: "article", data: { authors: m[1].replace(/\s+&\s+/g, "; ").replace(/\s+and\s+/g, "; "), title: m[2],
      volume: m[3], journal: m[4], journalAbbr: /\b(Law|Review|Journal)\b/.test(m[4]) ? abbreviateJournal(m[4]) : m[4],
      page: m[5], pin: normPin(m[6]), year: m[7] || "", parenthetical: m[8] || "", url: url }, notes: [], missing: {} };
    if (/\b(Law|Review|Journal)\b/.test(m[4])) res.notes.push("Abbreviated the journal name: " + res.data.journalAbbr + ".");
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
  var PIECE_SIGNAL_RE = /^(see\s+also,?\s+e\.g\.,|but\s+see,?\s+e\.g\.,|see,?\s+e\.g\.,|cf\.,?\s+e\.g\.,|see\s+also,?|see\s+generally,?|but\s+see,?|but\s+cf\.,?|see,?|cf\.,?|e\.g\.,|accord,?|contra,?|compare)(?=\s)/i;
  var ABBR_LOWER = { "e.g": 1, "cf": 1, "id": 1, "al": 1, "ed": 1, "eds": 1, "cl": 1, "art": 1, "amend": 1, "pmbl": 1,
    "n": 1, "nn": 1, "ch": 1, "pt": 1, "tit": 1, "supp": 1, "cert": 1, "v": 1, "vs": 1, "no": 1, "nos": 1, "p": 1,
    "pp": 1, "para": 1, "paras": 1, "sec": 1, "secs": 1, "seq": 1, "viz": 1, "i.e": 1, "ex": 1, "rel": 1, "app": 1,
    "arts": 1, "cls": 1, "chs": 1, "pts": 1, "amends": 1, "subch": 1, "subsec": 1, "subsecs": 1, "ann": 1,
    "vol": 1, "vols": 1, "ser": 1, "approx": 1, "ibid": 1,
    "dist": 1, "ct": 1, "cir": 1, "jan": 1, "feb": 1, "mar": 1, "apr": 1, "aug": 1, "sept": 1, "oct": 1, "nov": 1, "dec": 1 };
  var PARTY_LOWER_OK = { "of": 1, "the": 1, "and": 1, "for": 1, "in": 1, "on": 1, "ex": 1, "rel.": 1, "re": 1, "de": 1,
    "du": 1, "la": 1, "le": 1, "van": 1, "von": 1, "der": 1, "den": 1, "et": 1, "al.": 1, "a": 1, "an": 1, "to": 1, "at": 1,
    "by": 1, "d/b/a": 1, "n/k/a": 1, "f/k/a": 1, "aka": 1, "v.": 1, "vs.": 1, "ex.": 1, "&": 1 };

  // Same length as the input, so offsets stay valid.
  function norm1(t) {
    return String(t).replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/ /g, " ")
      .replace(/[‐‑]/g, "-");
  }
  function squash(t) { return clean(norm1(t)); }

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
      if (c === ".") {
        var b = i; while (b > 0 && /[A-Za-z'.]/.test(t[b - 1])) b--;
        var token = t.slice(b, i);
        var before = i > 0 ? t[i - 1] : "";
        var boundary;
        if (/[)\d*_]/.test(before)) boundary = true;
        else if (!token) boundary = true;
        else if (/^id$/i.test(token)) boundary = true;
        else if (ABBR_LOWER[token.toLowerCase().replace(/\.$/, "")]) boundary = false;
        else if (/^[A-Z]/.test(token)) boundary = false;           // Co., Inc., Jones. : treat as abbreviation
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

  function articleKey(title) { return clean(title).toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim(); }

  var NO_FULL_CITE = "No full citation of this case appears before this point. Cite a case in full the first time it's cited (Rule 10.9).";
  var JOURNAL_RE = /(L\.|Rev\.|J\.|Q\.)\s*$|L\. ?Rev|L\.J/;

  function checkDocument(blocks, mode) {
    mode = mode || "court";
    var issues = [], checked = 0;
    var seenCases = [];         // { vr, names: [] }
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
        scope: block.scope, para: block.para, footnote: block.footnote || null,
        start: start, end: end, original: raw,
        originalSegs: segsFromActual(raw, block.styles.slice(start, end)),
        suggested: extra.suggested || null, messages: extra.messages || []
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
      if (sig && /^compare$/i.test(sig.raw)) return false; // "Compare ... with ..." isn't checked

      var segsFor = function (body) {
        var segs = [];
        if (sigCanon) { segs.push(seg(sigCanon, "i")); segs.push(seg(" ")); }
        return finish(segs.concat(body), { period: false });
      };
      var compare = function (expected, label) {
        var exp = toPlain(expected);
        var end = p.end;
        // The sentence's final period belongs to citations ending in an abbreviation ("Id.", "et seq.").
        if (/\.$/.test(exp) && !/\.$/.test(raw) && t[end] === ".") end++;
        var actual = t.slice(p.start, end);
        if (squash(actual) !== squash(exp)) {
          addIssue(block, p.start, end, "format", { suggested: expected, messages: label || [] });
          return;
        }
        var probs = typefaceProblems(actual, block.styles.slice(p.start, end), expected);
        if (probs && probs.length) addIssue(block, p.start, end, "typeface", { suggested: expected, messages: probs });
      };

      var m;
      // Id.
      if ((m = rest.match(/^(id)\.?(\s+(?:at\s+\S.*|§+\s*\S.*|art\..*|amend\..*|cl\..*))?$/i))) {
        var idWord = (sigCanon || k > 0) ? "id." : "Id.";
        compare(segsFor([seg(idWord, "i"), seg(m[2] ? " " + clean(m[2]) : "")]));
        if (k === 0) {
          if (!any) addIssue(block, p.start, p.end, "order", { messages: ["Id. appears before any citation, so it has nothing to refer to."] });
          else if (lastSentenceCount > 1) addIssue(block, p.start, p.end, "order", { messages: ["Id. follows a citation sentence with more than one source, so it's unclear which one it means (Rule 4.1). Use a short form instead."] });
        }
        return true;
      }
      // supra
      if ((m = rest.match(/^(.+?),\s+supra\b(.*)$/))) {
        var caseHit = findCase(m[1]);
        if (caseHit) {
          var at = clean(m[2]).replace(/^,\s*/, "");
          if (/^at\s+\S/.test(at)) {
            addIssue(block, p.start, p.end, "format", { suggested: segsFor([seg(clean(m[1]), "i"), seg(", " + caseHit.vr + " " + at)]),
              messages: ["Cases can't be cited with supra. Use the case's short form (Rule 10.9)."] });
          } else {
            addIssue(block, p.start, p.end, "order", { messages: ["Cases can't be cited with supra. Use a short form like " + clean(m[1]) + ", " + caseHit.vr + " at [page] (Rule 10.9)."] });
          }
          return true;
        }
        compare(segsFor([seg(clean(m[1]) + ", "), seg("supra", "i"), seg(m[2])]));
        return true;
      }
      // Incomplete short form: "Riley at 386" for a case already cited in full
      if ((m = rest.match(/^(.+?),?\s+at\s+(\*?\d[\d\-–]*(?:\s*n\.\s*\d+)?)$/)) && !/\d/.test(m[1])) {
        var hit = findCase(m[1]);
        if (!hit) return false;
        addIssue(block, p.start, p.end, "format", { suggested: segsFor([seg(clean(m[1]), "i"), seg(", " + hit.vr + " at " + normPin(m[2]))]),
          messages: ["A case's short form needs the volume and reporter (Rule 10.9)."] });
        return true;
      }
      // Short case form: Name, 123 F.3d at 460
      if ((m = rest.match(new RegExp("^(.+?),\\s+(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+at\\s+(\\*?\\d[\\d\\-–]*(?:\\s*nn?\\.\\s*\\d+)?|_{2,}|\\[page\\])(?:\\s*\\(([^()]*)\\))?$"))) && looksLikeParty(m[1].replace(/\s+v\.\s+/, " "))) {
        var art = findArticle(m[2], m[3]);
        if (art || (JOURNAL_RE.test(m[3]) && !seenCases.some(function (c) { return c.vr === m[2] + " " + fixReporter(m[3]); }))) {
          var who = art ? art.author : clean(m[1]);
          var noteRef = mode === "review" ? " note " + (art && art.footnote ? art.footnote : "[n]") : "";
          addIssue(block, p.start, p.end, "format", { suggested: segsFor([seg(who + ", "), seg("supra", "i"), seg(noteRef + ", at " + normPin(m[4]))]),
            messages: ["Articles take a supra short form, not the volume and journal (Rule 16.9)."] });
          return true;
        }
        var vr = m[2] + " " + fixReporter(m[3]);
        var blank = /^(_+|\[page\])$/.test(m[4]);
        compare(segsFor([seg(clean(m[1]), "i"), seg(", " + vr + " at " + (blank ? m[4] : normPin(m[4])) + (m[5] ? " (" + clean(m[5]) + ")" : ""))]));
        if (blank) addIssue(block, p.start, p.end, "incomplete", { messages: ["Fill in the page you're citing."] });
        if (!seenCases.some(function (c) { return c.vr === vr; })) {
          addIssue(block, p.start, p.end, "order", { messages: [NO_FULL_CITE] });
        }
        return true;
      }
      // Short form missing "at": "Cox, 607 U.S. 583" after the case was cited in full
      if ((m = rest.match(new RegExp("^([^,]+?),\\s+(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+(\\d+)(?:\\s*\\(([^()]*)\\))?$"))) && !/\sv\.?\s/.test(m[1]) && !/\d{4}/.test(m[5] || "")) {
        var vr2 = m[2] + " " + fixReporter(m[3]);
        var prior = seenCases.filter(function (c) { return c.vr === vr2 && String(c.page) === m[4]; })[0];
        if (prior) {
          var extra = m[5] && /\bJJ?\.|dissent|concurr|plurality|opinion/i.test(m[5]) ? " (" + clean(m[5]) + ")" : "";
          addIssue(block, p.start, p.end, "incomplete", { messages: ["A short form needs \u201cat\u201d and the page you're citing: " + clean(m[1]) + ", " + vr2 + " at [page]" + extra + " (Rule 10.9)."] });
          return true;
        }
      }
      // Short Westlaw / Lexis form: Name, 2019 WL 1234567, at *4
      if ((m = rest.match(/^(.+?),\s+(\d{4})\s+(WL|U\.S\.\s*(?:Dist\.|App\.)?\s*LEXIS|[A-Z][A-Za-z. ]*LEXIS)\s+(\d+)(?:,\s+at\s+(\*?\s*\d[\d\-–*]*|_{2,}))?$/))) {
        var db = m[2] + " " + clean(m[3]) + " " + m[4];
        var blank2 = /^_+$/.test(m[5] || "");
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
      if (r.type === "article") {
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
        seenCases.push({ vr: r.data.volume + " " + r.data.reporter, page: r.data.page, block: block, footnote: block.footnote || 0, names: names });
        // Subsequent history ("aff'd, 676 F.3d 19 (2d Cir. 2012)") can be short-cited too.
        var hre = new RegExp("(\\d{1,4})\\s+(" + REPORTER_TOKEN + ")\\s+(\\d+)", "g"), hm;
        while ((hm = hre.exec(r.data.history || ""))) {
          seenCases.push({ vr: hm[1] + " " + fixReporter(clean(hm[2])), page: hm[3], block: block, footnote: block.footnote || 0, names: names });
        }
      } else if (r.type === "unreported") {
        seenCases.push({ vr: r.data.dbYear + " " + r.data.database + " " + r.data.dbNumber, names: [caseShortName(r.data), abbreviateParty(r.data.party1), abbreviateParty(r.data.party2)] });
      }
      return true;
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
        if (!pieces.length) return;
        // A citation sentence starts with a citation; otherwise it's ordinary prose and is skipped.
        var count = 0;
        for (var k = 0; k < pieces.length; k++) {
          var ok = checkPiece(block, pieces[k], k);
          if (k === 0 && !ok) {
            // A footnote that opens with something the checker can't read is probably a citation
            // it doesn't know, so a following Id. may refer to it.
            if (block.scope === "footnote" && ev.sentence.start === firstSentenceStart) lastSentenceCount = 0;
            return;
          }
          if (ok) { count++; checked++; }
        }
        any = true;
        lastSentenceCount = count;
      });
    }

    blocks.forEach(checkBlock);
    return { issues: issues, checked: checked };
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
  var VERSION = "2026.12.11-4";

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

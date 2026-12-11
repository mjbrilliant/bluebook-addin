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
    "aff'd in part, rev'd in part", "aff'd", "aff'g", "rev'd", "rev'g", "cert. denied",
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
    if (/^United States of America$/i.test(n)) return "United States";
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
    var multi = /[,–&]/.test(sec);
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

  builders.statute = function (d, mode) {
    var s = [];
    if (clean(d.title)) s.push(seg(clean(d.title) + " "));
    s.push(seg(clean(d.code) || "U.S.C.", mode === "review" ? "sc" : null));
    s.push(seg(" " + sectionMark(d.section)));
    var inner = [clean(d.publisher), clean(d.year)].filter(Boolean).join(" ");
    if (inner) s.push(seg(" (" + inner + ")"));
    if (clean(d.parenthetical)) s.push(seg(paren(d.parenthetical)));
    return s;
  };

  builders.regulation = function (d, mode) {
    var s = [];
    if (clean(d.title)) s.push(seg(clean(d.title) + " "));
    s.push(seg(clean(d.code) || "C.F.R.", mode === "review" ? "sc" : null));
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

  // ---------- Output helpers ----------

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function toPlain(segs) { return segs.map(function (x) { return x.t; }).join(""); }

  function toHtml(segs) {
    return segs.map(function (x) {
      if (x.s === "i") return "<i>" + esc(x.t) + "</i>";
      if (x.s === "sc") return '<span style="font-variant:small-caps">' + esc(x.t) + "</span>";
      return esc(x.t);
    }).join("");
  }

  // A minimal Word package with one paragraph of runs. Runs carry only italic / small caps
  // so they pick up the surrounding font in the document.
  function toOoxml(segs) {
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

  var api = {
    full: full, short: short, id: id,
    abbreviateJournal: abbreviateJournal, abbreviateParty: abbreviateParty, caseName: caseName,
    caseShortName: caseShortName, authorShort: authorShort,
    toPlain: toPlain, toHtml: toHtml, toOoxml: toOoxml, SIGNALS: SIGNALS
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Bluebook = api;
})(this);

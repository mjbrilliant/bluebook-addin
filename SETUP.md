# Brilliant Bluebook Citations: a Word add-in

A side panel in Word for Mac that builds Bluebook citations and inserts them at your cursor or as a footnote.

## What it does

- **Sources:** cases, statutes, regulations (C.F.R.), constitutions, journal articles, books and websites.
- **Two typefaces:** *Court doc* (Bluepages: italics) and *Law review* (footnotes in large and small caps).
- **Abbreviations:** fills in Table T6 words in case names (Ass'n, Dep't, Nat'l…) and journal names (Temple Law Review → Temp. L. Rev.).
- **Short forms:** the **Already cited** tab lists every source you've inserted in the document, with *Id.*, short form and *supra* buttons. The source you cited last is outlined in blue.
- **Signals:** *See*, *Cf.*, *But see* and the others, plus explanatory parentheticals and subsequent history.
- **Paste from Westlaw or Lexis:** paste a citation into the box at the top and click **Read citation**. It fills the form, fixes the format (party names, reporter spacing, U.S.C.A./USCS to U.S.C., Pa.C.S.A., parallel citations, Lexis court styles) and highlights anything missing with a question. It reads one full citation at a time.
- **Check document:** scans the main text and footnotes for citation sentences (sentences made up only of citations) and flags format, typeface (italics and small caps), missing details and citation-order problems (*Id.* after a string cite, short forms before the full cite, *supra* for cases). Each problem has **Go to**, **Fix** and **Ignore**. Fixes can go in as tracked changes. A progress bar counts how many flagged problems have been fixed, whether by the Fix button or by hand, and it updates as you edit. Citations inside ordinary sentences, and text in tables, are skipped. It checks form only: it can't tell whether a case exists or whether a volume, page or year is right.
- **Unpublished cases:** citations like 2019 WL 1234567, at \*3 and 2019 U.S. Dist. LEXIS 12345.

## One-time setup (about 15 minutes, free)

### 1. Put the files on GitHub Pages

1. Make a free account at github.com if you don't have one.
2. Create a new repository named exactly **bluebook-addin**. Make it **Public**. Code in a public repository can be seen by anyone, but these files hold only formatting rules, never your documents.
3. On the repository page, click **uploading an existing file**. Drag in these files and the `assets` folder:
   `taskpane.html`, `taskpane.js`, `bluebook.js`, `assets/`
   Then click **Commit changes**.
4. Go to **Settings → Pages**. Under *Branch*, choose **main** and **/ (root)**, then **Save**.
5. Wait a minute, then open `https://YOUR-USERNAME.github.io/bluebook-addin/taskpane.html`. The panel should appear (Insert stays grey outside Word).

### 2. Install it in Word

In Terminal, from this folder, run:

```bash
./install.sh YOUR-USERNAME
```

Quit Word completely (Cmd+Q) and reopen it. On the **Home** tab, click **Citations** in the **Brilliant Bluebook** group.
If the button isn't there, look under **Insert → Add-ins → My Add-ins**, in the *Developer Add-ins* section.

## Using it

1. At the top, set **Style** to **Court doc** or **Law review**, and **Insert** to **In text** (at the cursor) or **Footnote**.
2. Choose a source type and fill in the fields. The preview updates as you type.
3. Click **Insert**.
4. For later references, open **Already cited**. Enter a pin cite and click **Id.** or **Short form**. In law review mode, type the footnote number of the full citation for *supra*.

The list of cited sources is saved inside each Word document.

## Updating it

Edit the files and upload them to the same GitHub repository again. Word picks up the change the next time you open the panel. Run `./install.sh` again only if you change `manifest.template.xml`.

## Limits

- It formats what you type or paste. It does not look cases up, so details missing from a paste have to come from you.
- *Id.* is based on what you inserted with the panel, not on citations you typed by hand.
- Footnote numbers for *supra* are typed by you, so update them if footnotes are renumbered.
- Check document only reviews citations it recognizes, in sentences made up entirely of citations. A clean result doesn't mean every citation in the document is correct.
- The rules were written from general Bluebook knowledge, not copied from the book. Check unusual sources against *The Bluebook*.

## Files

| File | Purpose |
|---|---|
| `bluebook.js` | The citation rules and abbreviation tables |
| `taskpane.html`, `taskpane.js` | The side panel |
| `manifest.template.xml` | Tells Word where the panel lives (filled in by `install.sh`) |
| `install.sh` | Creates `manifest.xml` and installs it into Word |
| `tests/test.js` | Checks against known correct citations: `node tests/test.js` |
| `tests/parse-test.js` | Checks the paste reader on sample Westlaw and Lexis citations |
| `tests/check-test.js`, `tests/sample-package.xml` | Checks the document checker on sample documents |

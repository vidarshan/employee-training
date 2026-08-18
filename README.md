# Topic Quiz

A quiz website with no server and no database. All questions live in a Google
Sheet, and the site reads that sheet live every time someone opens it — so
editing quiz content never requires touching code or redeploying anything.

## Editing quiz content (no coding needed)

1. Open the Google Sheet linked below (ask the site owner for the link/access
   if you don't have it).
2. The sheet has one row per question, with these columns:

   | Column | What to put in it |
   | --- | --- |
   | `Topic` | The quiz/topic name this question belongs to, e.g. `Safety Basics`. Rows with the same Topic name are grouped into one quiz. |
   | `Question` | The question text. |
   | `OptionA` / `OptionB` / `OptionC` / `OptionD` | The four multiple-choice answers. |
   | `CorrectOption` | Which one is correct: type exactly `A`, `B`, `C`, or `D`. |
   | `Explanation` | Optional. A short note shown on the results page if the question is answered incorrectly. |

3. **To add a question**: add a new row and fill in all the columns above.
4. **To add a brand-new topic/quiz**: just type a new name in the `Topic`
   column on a new row — it will automatically show up as its own quiz on the
   site's home screen. No one needs to change any code.
5. **To edit or remove a question**: edit the row's text, or delete the row.

Changes appear on the live site the next time someone loads the page —
usually within a few seconds, no publishing step beyond saving the sheet.

### A few things to avoid
- Don't rename the column headers (`Topic`, `Question`, `OptionA`, etc.) —
  the site looks for those exact names.
- Don't leave `CorrectOption` blank, or type anything other than `A`, `B`,
  `C`, or `D` — that row will be skipped automatically.
- Don't leave any of the four options blank — a row needs all four to show
  up as a question.

## For developers

- **Stack**: plain HTML/CSS/JS (ES modules), no framework, no build step,
  no npm dependency at runtime. Chosen so the site can run for years with
  zero maintenance — nothing to upgrade, nothing that can break on a
  dependency update.
- **Vendored libraries** (`assets/vendor/`): `papaparse.min.js` (CSV
  parsing) and `jspdf.umd.min.js` (PDF export) are pinned local copies, not
  loaded from a CDN.
- **Font**: `Plus Jakarta Sans` (SIL OFL licensed), self-hosted in
  `assets/fonts/`, no Google Fonts CDN dependency.
- **Design tokens** (`css/styles.css`): the color/radius/spacing scale and
  component styles (pill buttons, soft-shadow cards, tinted answer states,
  minimal top bar) mirror the design system used in the Papyrus app, for a
  consistent look across projects.
- **Content source**: `js/data.js` exports `CSV_URL`, the published-to-web
  CSV link for the Google Sheet described above. To point the site at a
  different sheet, update that one constant.
- **Progress saving**: `js/progress.js` stores in-progress attempts in the
  browser's `localStorage`, keyed per topic. This is per-device/per-browser
  only, not synced anywhere.
- **Deployment**: GitHub Pages, served directly from the `main` branch —
  no GitHub Actions workflow needed since there's no build step.

### Running locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

**Do not open `index.html` by double-clicking it (a `file://` URL).** Browsers
block ES module scripts from loading over `file://`, so `js/main.js` never
runs and the page sits on "Loading quiz content…" forever with no error.
It must be served over `http://` (locally) or `https://` (once deployed).

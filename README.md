# Use what you have. Keep what's yours.

A lightweight, English-first static tool site. It works without accounts or a backend. The English pages live at the root; the preserved Simplified Chinese site is under `/zh/`.

## Pages

- `/` — My Closet, Fridge Tracker, Prompt Redactor, AI Text Cleaner, Fine Print Check
- `/wardrobe/` — local closet, manual outfit suggestions, and optional weather lookup
- `/fridge/` — food dates, shopping list, meal ideas, and local backups
- `/redact/` — local text redaction and in-memory restore map
- `/clean-text/` — line-wrap and Markdown cleanup with local style hints
- `/terms-check/` — local contract keyword hints and a redacted AI prompt
- `/privacy/` — privacy policy
- `/zh/` and its matching subpages — preserved Simplified Chinese version

## Local preview

From the repository root, run `python -m http.server 8000`, then open `http://localhost:8000/`. IndexedDB is used by the closet and fridge pages. Clipboard and optional weather requests work on localhost or HTTPS.

## Data and deployment

Text tools process text in the current page's memory. Closet and fridge records and compressed photos stay in this browser's IndexedDB and can be exported as JSON. The closet requests Open-Meteo data only after the visitor clicks the weather button.

Cloudflare Pages can publish the repository root as the output directory with no build command. `robots.txt` and `sitemap.xml` use `https://xqtalento.com`. `ads.txt` is a placeholder for future AdSense publisher details. There are no external CSS or JavaScript CDNs.

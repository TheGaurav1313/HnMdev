# HnM V2 deployment checklist

## Project structure
The contents of this folder are the repository root. `package.json`, `index.html`,
`vite.config.ts`, `netlify.toml`, `src/`, `content/`, and `public/` must all be
at the top level of the GitHub repository. Do not push only the contents of `src/`.

## Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Base directory: leave blank
- Node version: 24 (also configured in `netlify.toml`)

## Local setup
Install Node.js 24 LTS, then run:
```bash
npm ci
npm run build
npm test
```

## Data integrations that still need real credentials/URLs
- `src/config.ts`: Google Sheets CSV URLs for POCs and issue counts, and the
  Google Form embed URLs for menu suggestions and daily feedback.
- Until these are supplied, the POC directory and issue counter show their
  intentional empty/placeholder states, and the form pages show "Form coming soon".
- Do not put private or restricted contact information in a public Google Sheet.

## Included menu data
`src/generated/content.json` contains the two-menu December 2026 / January 2027
transition generated from `content/menu-transition-example.xlsx`. The build uses
this committed snapshot. `npm run content` regenerates it from the Excel files.

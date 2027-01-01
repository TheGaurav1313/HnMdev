# HnM app · MDI Gurgaon

A mobile-first campus companion for the Hostel & Mess Committee. It includes the mess menu, order-on-call directory, important contacts, hostel rules, Hostel POCs, menu suggestions, daily food feedback and a resolved-issues counter.

## Run it

Requires Node 22.18 or newer.

```sh
npm install
npm run dev
npm test
npm run build
```

## Connect Google Sheets

Publish each data tab separately as CSV: open the Google Sheet → **File → Share → Publish to web** → select the worksheet → choose **Comma-separated values (.csv)**. Paste the resulting URLs into `src/config.ts`.

- `previousMenu`: the current/previous month's menu worksheet.
- `nextMenu`: the upcoming month's menu worksheet. The website reads the implementation date from **cell I2** (the `Date of implementation` value). It displays the previous menu through the day before that date, then switches to the upcoming menu on that date. Both menu tabs should contain one monthly menu with the title in the first populated cell of the title row and the standard `Day`, `Breakfast`, `Lunch`, `Snacks`, `Dinner` header row.
- `shops`, `contacts`, `rules`, `mealTimes`: existing directory worksheets.
- `pocs`: a worksheet with columns `Name`, `Roll No`, `Contact No`, `Hostel`, `Responsibility`. `Secretary` and `Joint Secretary` responsibility rows appear in a separate leadership section at the top. All other POCs are grouped by hostel name; leave `Hostel` blank only when the person is not hostel-specific.
- `issues`: either a numeric `Resolved` or `Count` column (one total value), or a `Status` column. For the status format, rows with `Resolved`, `Closed` or `Done` are counted automatically.

The menu transition date is taken from the upcoming menu tab, not inferred from the month name. This allows the next month's menu to be published early while the old menu remains active until the actual implementation date.

## Embed the two forms

Create two Google Forms and link their response destinations to Google Sheets if you want submissions stored in Sheets. In Google Forms choose **Send → Embed HTML** and copy the iframe `src` URL (the `https://docs.google.com/forms/d/e/.../viewform?embedded=true` URL) into:

- `EMBEDS.menuSuggestion`: next-month menu suggestion form.
- `EMBEDS.dailyFeedback`: daily mess food feedback form.

The forms are embedded directly in their respective app pages. Do not paste the entire iframe HTML, only its `src` URL.

## Updating content

Once the Google Sheet tabs are published and their URLs configured, the app refreshes content when opened, when it returns to the foreground and when the device comes back online. The last successful copy is retained locally if a sheet is temporarily unavailable.

## Deploy

Build with `npm run build` and deploy the generated `dist/` directory to Netlify. The included `netlify.toml` contains the hosting configuration.

**Visibility note:** Published CSV worksheets are publicly readable by anyone who has the published URL. Only publish information intended for all students; avoid private or sensitive personal details.


## Production build note

The generated content snapshot is committed at `src/generated/content.json`.
The production build uses this checked-in snapshot, so Netlify does not need to
execute the TypeScript Excel-import script during deployment. This avoids
runtime differences between Node versions when executing `.ts` scripts.

To regenerate the snapshot from the supplied Excel workbooks, use Node.js 24
and run `npm run content`. Review the generated JSON before committing it.

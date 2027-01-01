/**
 * Publish each Google Sheets tab as CSV (File → Share → Publish to web).
 * Google Form embeds use the URL from Send → <> Embed HTML, without the iframe wrapper.
 */
export const SHEETS = {
  previousMenu: "", // previous/current menu tab, published as CSV
  nextMenu: "",     // next month's menu tab, published as CSV; implementation date is read from I2
  shops: "",
  contacts: "",
  rules: "",
  mealTimes: "",
  pocs: "",         // columns: Name, Roll No, Contact No, Hostel, Responsibility
  issues: "",       // a small published CSV with a column named resolved (or count)
};

export const EMBEDS = {
  menuSuggestion: "", // Google Form embed URL for next-month menu suggestions
  dailyFeedback: "",  // Google Form embed URL for daily mess feedback
};

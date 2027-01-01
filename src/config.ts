/**
 * Publish each Google Sheets tab as CSV (File → Share → Publish to web).
 * Google Form embeds use the URL from Send → <> Embed HTML, without the iframe wrapper.
 */
export const SHEETS = {
  previousMenu: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSBvsnxRxQYdqzQ44PMxfdVU43hp1AT6dCKkVjFU3h88QywRHwwnQiEonddmHyx47_wn97ohVjv9uGQ/pub?gid=978285853&single=true&output=csv", // previous/current menu tab, published as CSV
  nextMenu: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSBvsnxRxQYdqzQ44PMxfdVU43hp1AT6dCKkVjFU3h88QywRHwwnQiEonddmHyx47_wn97ohVjv9uGQ/pub?gid=287593180&single=true&output=csv",     // next month's menu tab, published as CSV; implementation date is read from I2
  shops: "",
  contacts: "",
  rules: "",
  mealTimes: "",
  pocs: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT2B3C0ccYlNo4ut2-A-V9-MS21pR3-g66QerYPBxaa2x-VFT8HP2auLf2R0HOTzjnJsg7uDNnGI_3T/pub?output=csv",         // columns: Name, Roll No, Contact No, Hostel, Responsibility
  issues: "",       // a small published CSV with a column named resolved (or count)
  doctors: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSplBW32oyCKMb7hOKmfV8COJPUedKQc3vkPJbw68uRd-7-pUiUGbuzyia31TFeOdZbJdNc7Vx0RzIh/pub?gid=0&single=true&output=csv",
  wevolve: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSplBW32oyCKMb7hOKmfV8COJPUedKQc3vkPJbw68uRd-7-pUiUGbuzyia31TFeOdZbJdNc7Vx0RzIh/pub?gid=447990793&single=true&output=csv",
};

export const EMBEDS = {
  menuSuggestion: "", // Google Form embed URL for next-month menu suggestions
  dailyFeedback: "",  // Google Form embed URL for daily mess feedback
};

/* opening hours: say whether the business is open now (Israel time). Hours come from data-hours on [data-now]. */
(() => {
  const now = document.querySelector("[data-now]");
  if (!now) return;
  const hours = JSON.parse(now.dataset.hours || "{}");
  const label = now.dataset.label || "פתוח";
  const names = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  const fmt = (x) => `${Math.floor(x)}:${x % 1 ? "30" : "00"}`;
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const h = +get("hour") + +get("minute") / 60;
  document.querySelector(`[data-week] [data-day="${day}"]`)?.classList.add("is-today");
  const today = hours[day];
  if (today && h >= today[0] && h < today[1]) {
    now.innerHTML = `<i class="dot dot--open"></i>${label} עכשיו, עד ${fmt(today[1])}`;
  } else {
    let d = day, guard = 0;
    do { d = (d + 1) % 7; guard++; } while (!hours[d] && guard < 7);
    const opensToday = today && h < today[0];
    const next = opensToday ? today : hours[d];
    now.innerHTML = `<i class="dot"></i>סגור עכשיו. ${opensToday ? "נפתח היום" : `נפתח ביום ${names[d]}`} ב-${fmt(next[0])}`;
  }
})();

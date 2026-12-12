export function money(n?: number | null, suffix = " so'm") {
  if (n == null || isNaN(Number(n))) return "—";
  return Math.round(Number(n)).toLocaleString("ru-RU").replace(/,/g, " ").replace(/ /g, " ") + suffix;
}

export function shortMoney(n: number) {
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + " mlrd";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + " mln";
  if (n >= 1e3) return Math.round(n / 1e3) + " ming";
  return String(n);
}

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

export function fmtDate(s?: string | null, time = false) {
  if (!s) return "—";
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  const base = `${d.getDate()}-${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
  if (!time) return base;
  return `${base} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function timeAgo(s?: string | null) {
  if (!s) return "";
  const diff = (Date.now() - new Date(s).getTime()) / 1000;
  if (diff < 60) return "hozirgina";
  if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} kun oldin`;
  return fmtDate(s);
}

export function initials(name?: string | null) {
  return (name || "?").split(" ").map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

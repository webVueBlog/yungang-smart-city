import "./style.css";
import { createCity } from "./scene.js";
import { dashboards } from "./data.js";
import {
  createIcons,
  Users,
  Map,
  Car,
  Zap,
  Gauge,
  Activity,
  ParkingSquare,
  Leaf,
  Sun,
  Maximize,
  Plus,
  Minus,
  LocateFixed,
  Orbit,
  MapPin,
  PanelsTopLeft,
  X,
  ChevronRight,
} from "lucide";
const icons = () =>
  createIcons({
    icons: {
      Users,
      Map,
      Car,
      Zap,
      Gauge,
      Activity,
      ParkingSquare,
      Leaf,
      Sun,
      Maximize,
      Plus,
      Minus,
      LocateFixed,
      Orbit,
      MapPin,
      PanelsTopLeft,
      X,
      ChevronRight,
    },
  });
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const popup = $("article");
let view = 0;
function details(title, rows) {
  popup.hidden = false;
  popup.innerHTML =
    '<button title="关闭"><i data-lucide="x"></i></button><h2>' +
    title +
    "</h2>" +
    rows.map(([k, v]) => "<p>" + k + "<b>" + v + "</b></p>").join("");
  popup.querySelector("button").onclick = () => (popup.hidden = true);
  icons();
}
document.onkeydown = (e) => {
  if (e.key === "Escape") popup.hidden = true;
};
const city = createCity($("#map"), (b, name) => {
  if (!b) {
    popup.hidden = true;
    return;
  }
  const floors = Math.ceil(b.h * 10);
  details(
    name || b.name,
    name && view
      ? view === 1
        ? [
            ["路段均速", 32 + (floors % 13) + " km/h"],
            ["车道数", "双向六车道"],
            ["状态", "畅通"],
          ]
        : [
            ["供电负荷", floors + " MW"],
            ["设备状态", "正常"],
          ]
      : [
          ["楼层", floors + " 层"],
          ["建筑高度", floors * 3.5 + " m"],
          ["今日用电", (floors * 137).toLocaleString() + " 度"],
          ["消防系统", "正常"],
        ],
  );
});
const fmt = (n) => n.toLocaleString("zh-CN");
const started = Date.now();
const clock = (t) => new Date(t).toTimeString().slice(0, 8);
function tick() {
  $("time").textContent = clock(Date.now());
}
tick();
setInterval(tick, 1000);
function trend(d) {
  const max = Math.ceil(Math.max(...d.series) / 4) * 4;
  const points = d.series.map((v, i) => [32 + i * 11, 134 - (v / max) * 120]);
  const line = "M" + points.join(" L");
  return `<div class="sub">${d.unit}<span>昨日 00–23 时</span></div>
 <svg class="chart" viewBox="0 0 300 163"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#16ddd9" stop-opacity=".48"/><stop offset="1" stop-color="#16ddd9" stop-opacity="0"/></linearGradient></defs>
 ${[0, 1, 2, 3, 4].map((i) => `<path d="M32 ${134 - i * 30}h253" stroke="#244460" stroke-dasharray="3 4"/><text x="0" y="${138 - i * 30}">${(max * i) / 4}</text>`).join("")}
 <path fill="url(#fade)" d="${line}V134 H32Z"/><path fill="none" stroke="#35ebdc" stroke-width="2.3" d="${line}"/>
 ${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3" fill="#98fff8"><title>${i} 时　${d.series[i]} ${d.unit}</title></circle>${[0, 6, 12, 18, 23].includes(i) ? `<text text-anchor="middle" x="${x}" y="158">${i}时</text>` : ""}`).join("")}</svg>`;
}
const colors = ["#3fe5d2", "#518eff", "#ffb560"];
function draw(n) {
  view = n;
  city.layer(n);
  popup.hidden = true;
  all("nav button").forEach((b, i) => b.classList.toggle("active", i === n));
  const d = dashboards[n];
  $("#left").innerHTML =
    `<section><h2>${d.title}</h2><div class="metrics">${d.metrics.map(([k, v, u, icon]) => `<div><label><i data-lucide="${icon}"></i>${k}</label><b>${v}</b> ${u}</div>`).join("")}</div></section>
 <section><h2>${d.chart}</h2>${trend(d)}</section>`;
  let offset = 0;
  $("#right").innerHTML =
    `<section><h2>${d.ring}</h2><div class="ring"><div><svg viewBox="0 0 100 100">${d.counts
      .map((c, i) => {
        const r = (c / d.total) * 100;
        const s = `<circle cx="50" cy="50" r="43" fill="none" stroke="${colors[i]}" stroke-width="9" pathLength="100" stroke-dasharray="${r - 0.7} 100" stroke-dashoffset="${-offset}"/>`;
        offset += r;
        return s;
      })
      .join(
        "",
      )}</svg><b>${fmt(d.total)}</b>${["设备总数", "路段总数", "万度"][n]}</div>
 <ul>${d.parts.map((p, i) => `<li style="--c:${colors[i]}">${p}<b>${fmt(d.counts[i])}</b></li>`).join("")}</ul></div></section>
 <section><h2>事件动态</h2>${d.events.map(([type, title, place, status], i) => `<button class="event" style="--c:${[colors[2], colors[1], colors[0], colors[1]][i]}"><em>${type}</em><div>${title}<small>${clock(started - [2, 7, 13, 22][i] * 60000)}　${status}</small></div><i data-lucide="chevron-right"></i></button>`).join("")}</section>`;
  all(".event").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        const [type, title, place, status] = d.events[i];
        details(title, [
          ["事件类型", type],
          ["位置", place],
          ["进度", status],
        ]);
      }),
  );
  icons();
}
draw(0);
all("nav button").forEach((b, i) => (b.onclick = () => draw(i)));
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
const actions = [
  () => city.zoom(0.8),
  () => city.zoom(1.25),
  () => {
    city.reset();
    popup.hidden = true;
  },
  city.orbit,
  city.labels,
  () => document.body.classList.toggle("clean"),
  () => $("#flows").setAttribute("aria-pressed", String(city.flow())),
];
all("#dock button").forEach(
  (b, i) =>
    (b.onclick = () => {
      actions[i]();
      if (i === 4 || i === 5) b.classList.toggle("active");
    }),
);

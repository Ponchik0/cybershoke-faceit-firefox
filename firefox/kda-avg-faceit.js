(function () {
  "use strict";

  if (window.__csxKdaAvgLoaded) return;
  window.__csxKdaAvgLoaded = true;

  const STYLE_ID = "csx-kda-avg-css";
  const KDA_RE = /^\s*(\d{1,3})\s*\/\s*(\d{1,3})\s*\/\s*(\d{1,3})\s*$/;
  const HEAD_RE = /^(?:у\s*\/\s*с\s*\/\s*а|k\s*\/\s*d\s*\/\s*a)$/i;
  let rafId = 0;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .csx-kda-avg-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin-left: 7px;
        padding: 2px 6px;
        border-radius: 5px;
        font-size: 11px;
        font-weight: 700;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.01em;
        vertical-align: middle;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.06);
        color: rgba(241, 241, 245, 0.88);
        pointer-events: auto;
      }
      .csx-kda-avg-pill.is-good {
        color: #4ade80;
        background: rgba(34, 197, 94, 0.13);
        border-color: rgba(34, 197, 94, 0.28);
      }
      .csx-kda-avg-pill.is-bad {
        color: #f87171;
        background: rgba(239, 68, 68, 0.13);
        border-color: rgba(239, 68, 68, 0.28);
      }
      .csx-kda-avg-head {
        display: inline-flex;
        align-items: center;
        margin-left: 6px;
        padding: 2px 6px;
        border-radius: 5px;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.2;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.03em;
        color: rgba(241, 241, 245, 0.78);
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.12);
        vertical-align: middle;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function findLeafWithKda(cell) {
    if (!cell || cell.querySelector(".csx-kda-avg-pill")) return null;
    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const m = KDA_RE.exec(node.nodeValue || "");
      if (!m) continue;
      const k = Number(m[1]);
      const d = Number(m[2]);
      const a = Number(m[3]);
      if (k > 150 || d > 150 || a > 150) continue;
      return { el: node.parentElement || cell, k, d, a };
    }
    return null;
  }

  function formatTone(kd) {
    if (kd >= 1.15) return "is-good";
    if (kd < 0.9) return "is-bad";
    return "";
  }

  function updateTableHeaders(tableStats) {
    for (const [table, stats] of tableStats.entries()) {
      if (!stats || stats.count === 0) continue;
      const headers = table.querySelectorAll('th, [role="columnheader"]');
      for (const th of headers) {
        const raw = (th.dataset.csxKdaRaw || th.textContent || "").trim();
        if (!HEAD_RE.test(raw)) continue;
        th.dataset.csxKdaRaw = raw;
        const avgK = (stats.sumK / stats.count).toFixed(1);
        const avgKd = (stats.sumD > 0 ? stats.sumK / stats.sumD : stats.sumK).toFixed(2);
        let badge = th.querySelector(".csx-kda-avg-head");
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "csx-kda-avg-head";
          th.appendChild(badge);
        }
        const text = `AVG ${avgK}`;
        if (badge.textContent !== text) {
          badge.textContent = text;
        }
        badge.title = `AVG Kills: ${avgK} · AVG K/D: ${avgKd} (${stats.count})`;
      }
    }
  }

  function scanAndApply() {
    rafId = 0;
    ensureStyles();

    const tableStats = new Map();
    const cells = document.querySelectorAll('td, [role="cell"]');
    for (const cell of cells) {
      const existingPill = cell.querySelector(".csx-kda-avg-pill");
      if (existingPill) {
        const k = Number(existingPill.dataset.k);
        const d = Number(existingPill.dataset.d);
        const table = cell.closest('table, [role="table"]');
        if (table && Number.isFinite(k) && Number.isFinite(d)) {
          const st = tableStats.get(table) || { count: 0, sumK: 0, sumD: 0 };
          st.count += 1;
          st.sumK += k;
          st.sumD += d;
          tableStats.set(table, st);
        }
        continue;
      }

      const hit = findLeafWithKda(cell);
      if (!hit) continue;

      const kd = hit.d === 0 ? hit.k : hit.k / hit.d;
      const kdStr = kd.toFixed(2);
      const pill = document.createElement("span");
      const tone = formatTone(kd);
      pill.className = tone ? `csx-kda-avg-pill ${tone}` : "csx-kda-avg-pill";
      pill.textContent = kdStr;
      pill.dataset.k = String(hit.k);
      pill.dataset.d = String(hit.d);
      pill.title = `K/D: ${kdStr} (${hit.k} / ${hit.d} / ${hit.a})`;

      hit.el.appendChild(pill);

      const table = cell.closest('table, [role="table"]');
      if (table) {
        const st = tableStats.get(table) || { count: 0, sumK: 0, sumD: 0 };
        st.count += 1;
        st.sumK += hit.k;
        st.sumD += hit.d;
        tableStats.set(table, st);
      }
    }

    updateTableHeaders(tableStats);
  }

  function scheduleScan() {
    if (rafId) return;
    rafId = requestAnimationFrame(scanAndApply);
  }

  scheduleScan();
  const observer = new MutationObserver(() => scheduleScan());
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();

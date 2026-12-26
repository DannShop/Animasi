/**
 * ============================================================
 *  DS DIGITAL STUDIO — ACCOUNTING ENGINE & UI CONTROLLER
 *  Pure Vanilla ES6+ | Zero build step | Balanced double-entry
 *  Includes: Supabase Live Sync + Mobile/Tablet Responsive 3D
 *  Fixed: 100% Dynamic Account Resolver (Custom CoA Safe)
 * ============================================================
 */

(() => {
  "use strict";

  // ---------- Utility Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (str) =>
    String(str ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));

  const rp = (val) => {
    const n = Math.round(Number(val) || 0);
    const abs = Math.abs(n).toLocaleString("id-ID");
    return n < 0 ? `-Rp${abs}` : `Rp${abs}`;
  };

  const rpShort = (val) => {
    const n = Math.round(Number(val) || 0);
    const abs = Math.abs(n);
    const sign = n < 0 ? "-" : "";
    if (abs >= 1_000_000) {
      const jt = (abs / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 });
      return `${sign}Rp${jt} jt`;
    }
    if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)} rb`;
    return `${sign}Rp${abs}`;
  };

  const refreshIcons = () => {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  };

  const toast = (msg) => {
    const stack = $("#toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  };

  // ---------- Dynamic Account Resolver (100% Aman untuk Custom CoA) ----------
  const isPriveAcc = (acc) =>
    !!acc && (
      acc.code === "312" ||
      acc.code === "3120" ||
      (acc.group === "Ekuitas" && (/prive|drawing|withdraw/i.test(acc.name || "") || acc.normal === "D"))
    );

  const isModalAcc = (acc) =>
    !!acc && (
      acc.code === "311" ||
      acc.code === "3110" ||
      (acc.group === "Ekuitas" && !isPriveAcc(acc) && (/modal|capital|equity/i.test(acc.name || "") || acc.normal === "K"))
    );

  const findAcc = (coa, predicate, fallbackCode) =>
    coa.find(predicate) || coa.find((a) => a.code === fallbackCode) || null;

  const resolveKeyAccounts = (coa) => ({
    kas: findAcc(coa, (a) => a.group === "Aset" && /\bkas\b|cash/i.test(a.name), "111"),
    pendapatan: findAcc(coa, (a) => a.group === "Pendapatan", "411"),
    bebanGaji: findAcc(coa, (a) => a.group === "Beban" && /gaji|salary|upah/i.test(a.name), "511"),
    bebanSewa: findAcc(coa, (a) => a.group === "Beban" && /sewa|rent/i.test(a.name), "514"),
    sewaDibayarDimuka: findAcc(coa, (a) => a.group === "Aset" && /sewa/i.test(a.name), "114"),
    bebanPerlengkapan: findAcc(coa, (a) => a.group === "Beban" && /perlengkapan|suppl/i.test(a.name), "515"),
    perlengkapan: findAcc(coa, (a) => a.group === "Aset" && /perlengkapan|suppl/i.test(a.name), "113"),
    modal: findAcc(coa, isModalAcc, "311"),
    prive: findAcc(coa, isPriveAcc, "312")
  });

  // ---------- Application State ----------
  const cloneData = (src) => JSON.parse(JSON.stringify(src));

  const loadInitialDataset = () => ({ ...cloneData(window.DS_DATA), isCustom: false });

  const state = {
    base: loadInitialDataset(),
    sim: { revDelta: 0, salaryDelta: 0, rentUsedDelta: 0, supplyUsedDelta: 0, priveDelta: 0 },
    simPreview: { revDelta: 0, salaryDelta: 0, rentUsedDelta: 0, supplyUsedDelta: 0, priveDelta: 0 },
    activeSimKey: "revDelta",
    catalogMode: "tx",       // 'tx' | 'coa'
    catalogFilter: "Semua",
    dialIndex: 0,
    activeRoom: "transaksi",
    journalFilter: "ALL",    // 'ALL' | 'REG' | 'AJP'
    ledgerCode: "111",
    lajurView: "AJP",        // 'AJP' | 'SHEET'
    reportTab: "LR",         // 'LR' | 'EKUITAS' | 'NERACA'
    isClosed: false,
    pendingImport: null,
    activeStepIdx: 0
  };

  // ---------- Simulator Definition (Dynamic CoA) ----------
  const getSimItems = (coa) => {
    const k = resolveKeyAccounts(coa);
    const lbl = (acc, fb) => acc ? `${acc.name} (${acc.code})` : fb;
    return [
      { key: "revDelta", label: "Pendapatan Jasa", min: -5000000, max: 15000000, step: 500000, acc: k.pendapatan, contra: lbl(k.kas, "Kas") },
      { key: "salaryDelta", label: "Beban Gaji", min: -2000000, max: 8000000, step: 250000, acc: k.bebanGaji, contra: lbl(k.kas, "Kas") },
      { key: "rentUsedDelta", label: "Beban Sewa", min: -1000000, max: 5000000, step: 250000, acc: k.bebanSewa, contra: lbl(k.sewaDibayarDimuka, "Sewa Dibayar di Muka") },
      { key: "supplyUsedDelta", label: "Perlengkapan", min: -700000, max: 1800000, step: 100000, acc: k.bebanPerlengkapan, contra: lbl(k.perlengkapan, "Perlengkapan Studio") },
      { key: "priveDelta", label: "Prive", min: -1000000, max: 5000000, step: 250000, acc: k.prive, contra: lbl(k.kas, "Kas") }
    ];
  };

  const buildEffectiveTx = (simObj) => {
    const reg = cloneData(state.base.regularTx);
    const adj = cloneData(state.base.adjTx);
    const keys = resolveKeyAccounts(state.base.coa);

    const pushDelta = (target, id, desc, accD, accK, amount) => {
      if (!amount || !accD || !accK) return;
      if (amount > 0) {
        target.push({ id, date: "2026-12-31", category: "Simulasi", desc, lines: [{ code: accD.code, debit: amount, credit: 0 }, { code: accK.code, debit: 0, credit: amount }] });
      } else {
        const abs = Math.abs(amount);
        target.push({ id, date: "2026-12-31", category: "Simulasi", desc, lines: [{ code: accK.code, debit: abs, credit: 0 }, { code: accD.code, debit: 0, credit: abs }] });
      }
    };

    pushDelta(reg, "SIM-REV", "Simulasi perubahan Pendapatan Jasa", keys.kas, keys.pendapatan, simObj.revDelta);
    pushDelta(reg, "SIM-SAL", "Simulasi perubahan Beban Gaji", keys.bebanGaji, keys.kas, simObj.salaryDelta);
    pushDelta(reg, "SIM-PRV", "Simulasi perubahan Prive Pemilik", keys.prive, keys.kas, simObj.priveDelta);
    pushDelta(adj, "SIM-RNT", "Simulasi pemakaian Sewa Dibayar di Muka", keys.bebanSewa, keys.sewaDibayarDimuka, simObj.rentUsedDelta);
    pushDelta(adj, "SIM-SUP", "Simulasi pemakaian Perlengkapan Studio", keys.bebanPerlengkapan, keys.perlengkapan, simObj.supplyUsedDelta);

    return { reg, adj };
  };

  // ---------- Core Accounting Engine ----------
  const computeAccounting = (regTx, adjTx) => {
    const coaMap = {};
    state.base.coa.forEach((a) => { coaMap[a.code] = a; });

    const keys = resolveKeyAccounts(state.base.coa);
    const modalAcc = keys.modal || { code: "311", name: "Modal", group: "Ekuitas", normal: "K" };
    const priveAcc = keys.prive || { code: "312", name: "Prive", group: "Ekuitas", normal: "D" };
    const modalCode = modalAcc.code;
    const priveCode = priveAcc.code;

    const initBalances = () => {
      const m = {};
      state.base.coa.forEach((a) => { m[a.code] = 0; });
      return m;
    };

    const applyTxList = (list, bal) => {
      let totalTxDiff = 0;
      list.forEach((tx) => {
        const dSum = tx.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
        const cSum = tx.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
        totalTxDiff += Math.abs(dSum - cSum);
        tx.lines.forEach((l) => {
          const acc = coaMap[l.code];
          if (!acc) return;
          const d = Number(l.debit) || 0;
          const c = Number(l.credit) || 0;
          bal[l.code] += acc.normal === "D" ? d - c : c - d;
        });
      });
      return totalTxDiff;
    };

    const nssb = initBalances();
    const diffReg = applyTxList(regTx, nssb);

    const ajpDeltaD = initBalances();
    const ajpDeltaK = initBalances();
    let diffAdj = 0;
    adjTx.forEach((tx) => {
      const dSum = tx.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
      const cSum = tx.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
      diffAdj += Math.abs(dSum - cSum);
      tx.lines.forEach((l) => {
        if (!coaMap[l.code]) return;
        ajpDeltaD[l.code] += Number(l.debit) || 0;
        ajpDeltaK[l.code] += Number(l.credit) || 0;
      });
    });

    const nsd = initBalances();
    applyTxList(regTx.concat(adjTx), nsd);

    // Ledger (running balance per account)
    const ledgers = {};
    state.base.coa.forEach((a) => { ledgers[a.code] = []; });
    const running = initBalances();
    regTx.concat(adjTx).forEach((tx) => {
      tx.lines.forEach((l) => {
        const acc = coaMap[l.code];
        if (!acc) return;
        const d = Number(l.debit) || 0;
        const c = Number(l.credit) || 0;
        running[l.code] += acc.normal === "D" ? d - c : c - d;
        ledgers[l.code].push({
          date: tx.date, id: tx.id, desc: tx.desc, ref: adjTx.includes(tx) ? "AJP" : "JU",
          debit: d, credit: c, balance: running[l.code]
        });
      });
    });

    const toDK = (code, val) => {
      const acc = coaMap[code];
      if (!acc || !val) return { d: 0, k: 0 };
      if (acc.normal === "D") return val >= 0 ? { d: val, k: 0 } : { d: 0, k: Math.abs(val) };
      return val >= 0 ? { d: 0, k: val } : { d: Math.abs(val), k: 0 };
    };

    const sumTB = (balMap) => {
      let td = 0, tk = 0;
      state.base.coa.forEach((a) => {
        const { d, k } = toDK(a.code, balMap[a.code]);
        td += d; tk += k;
      });
      return { td, tk, diff: td - tk };
    };

    const nssbTot = sumTB(nssb);
    const nsdTot = sumTB(nsd);
    const ajpTotD = Object.values(ajpDeltaD).reduce((s, v) => s + v, 0);
    const ajpTotK = Object.values(ajpDeltaK).reduce((s, v) => s + v, 0);

    // Income Statement
    const revItems = state.base.coa.filter((a) => a.group === "Pendapatan").map((a) => ({ ...a, val: nsd[a.code] }));
    const expItems = state.base.coa.filter((a) => a.group === "Beban").map((a) => ({ ...a, val: nsd[a.code] }));
    const totalRev = revItems.reduce((s, x) => s + x.val, 0);
    const totalExp = expItems.reduce((s, x) => s + x.val, 0);
    const netIncome = totalRev - totalExp;

    // Equity Changes (Dynamic Modal & Prive)
    const modalAwal = nsd[modalCode] || 0;
    const prive = state.base.coa.filter(isPriveAcc).reduce((s, a) => s + (nsd[a.code] || 0), 0);
    const modalAkhir = modalAwal + netIncome - prive;

    // Balance Sheet (contra-asset reduces Net Assets)
    const assetGrossItems = state.base.coa.filter((a) => a.group === "Aset" && a.normal === "D").map((a) => ({ ...a, val: nsd[a.code] }));
    const contraAssetItems = state.base.coa.filter((a) => a.group === "Aset" && a.normal === "K").map((a) => ({ ...a, val: nsd[a.code] }));
    const liabItems = state.base.coa.filter((a) => a.group === "Liabilitas").map((a) => ({ ...a, val: nsd[a.code] }));

    const totalAssetGross = assetGrossItems.reduce((s, x) => s + x.val, 0);
    const totalContraAsset = contraAssetItems.reduce((s, x) => s + x.val, 0);
    const totalAssetsNet = totalAssetGross - totalContraAsset;
    const totalLiab = liabItems.reduce((s, x) => s + x.val, 0);
    const totalLiabEquity = totalLiab + modalAkhir;

    // Closing Journal (4 standard entries, dynamic codes)
    const closingEntries = [];
    if (totalRev !== 0) {
      closingEntries.push({
        id: "JP-01", desc: "Menutup akun Pendapatan ke Ikhtisar Laba Rugi",
        lines: [
          ...revItems.filter((x) => x.val !== 0).map((x) => ({ name: x.name, code: x.code, debit: x.val, credit: 0 })),
          { name: "Ikhtisar Laba Rugi", code: "399", debit: 0, credit: totalRev }
        ]
      });
    }
    if (totalExp !== 0) {
      closingEntries.push({
        id: "JP-02", desc: "Menutup akun Beban ke Ikhtisar Laba Rugi",
        lines: [
          { name: "Ikhtisar Laba Rugi", code: "399", debit: totalExp, credit: 0 },
          ...expItems.filter((x) => x.val !== 0).map((x) => ({ name: x.name, code: x.code, debit: 0, credit: x.val }))
        ]
      });
    }
    if (netIncome >= 0) {
      closingEntries.push({
        id: "JP-03", desc: "Menutup Laba Bersih ke Modal Pemilik",
        lines: [
          { name: "Ikhtisar Laba Rugi", code: "399", debit: netIncome, credit: 0 },
          { name: modalAcc.name, code: modalCode, debit: 0, credit: netIncome }
        ]
      });
    } else {
      closingEntries.push({
        id: "JP-03", desc: "Menutup Rugi Bersih ke Modal Pemilik",
        lines: [
          { name: modalAcc.name, code: modalCode, debit: Math.abs(netIncome), credit: 0 },
          { name: "Ikhtisar Laba Rugi", code: "399", debit: 0, credit: Math.abs(netIncome) }
        ]
      });
    }
    if (prive !== 0) {
      closingEntries.push({
        id: "JP-04", desc: "Menutup akun Prive ke Modal Pemilik",
        lines: [
          { name: modalAcc.name, code: modalCode, debit: prive, credit: 0 },
          { name: priveAcc.name, code: priveCode, debit: 0, credit: prive }
        ]
      });
    }

    // Post-Closing Trial Balance (NSSP) — Exclude Pendapatan, Beban, and Prive; use Modal Akhir!
    const nsspRows = [];
    let nsspD = 0, nsspK = 0;
    state.base.coa.forEach((a) => {
      if (a.group === "Pendapatan" || a.group === "Beban" || isPriveAcc(a)) return;
      const val = a.code === modalCode ? modalAkhir : nsd[a.code];
      if (!val) return;
      const { d, k } = toDK(a.code, val);
      nsspD += d; nsspK += k;
      nsspRows.push({ ...a, val, d, k });
    });

    // 10-Column Worksheet Rows
    const worksheet = state.base.coa.map((a) => {
      const u = toDK(a.code, nssb[a.code]);
      const adjD = ajpDeltaD[a.code];
      const adjK = ajpDeltaK[a.code];
      const s = toDK(a.code, nsd[a.code]);
      const isLR = a.group === "Pendapatan" || a.group === "Beban";
      return {
        ...a,
        uD: u.d, uK: u.k,
        aD: adjD, aK: adjK,
        sD: s.d, sK: s.k,
        lrD: isLR ? s.d : 0, lrK: isLR ? s.k : 0,
        nrD: !isLR ? s.d : 0, nrK: !isLR ? s.k : 0
      };
    });

    const isBalanced = diffReg === 0 && diffAdj === 0 && nssbTot.diff === 0 && nsdTot.diff === 0 && (nsspD === nsspK) && (totalAssetsNet === totalLiabEquity);

    return {
      coaMap, regTx, adjTx, nssb, nsd, ledgers,
      nssbTot, nsdTot, ajpTotD, ajpTotK, toDK,
      revItems, expItems, totalRev, totalExp, netIncome,
      modalAwal, prive, modalAkhir,
      assetGrossItems, contraAssetItems, liabItems,
      totalAssetGross, totalContraAsset, totalAssetsNet, totalLiab, totalLiabEquity,
      closingEntries, nsspRows, nsspD, nsspK, worksheet, isBalanced
    };
  };

  let engine = null;
  let baselineEngine = null;

  const recompute = () => {
    baselineEngine = computeAccounting(state.base.regularTx, state.base.adjTx);
    const { reg, adj } = buildEffectiveTx(state.sim);
    engine = computeAccounting(reg, adj);
  };

  // Teks ringkasan mengikuti data aktif (jumlah transaksi/akun bisa berubah)
  const syncStaticText = () => {
    const n = baselineEngine.regTx.length, a = baselineEngine.adjTx.length;
    const sc = state.base.walkthroughScenes;
    if (sc[2]) sc[2].title = `${a} penyesuaian menyempurnakan laporan.`;
    if (sc[3]) sc[3].caption = `Lanjutkan menggulir untuk memeriksa seluruh ${n} transaksi + ${a} AJP.`;
    const lead = $("#heroLead");
    if (lead) lead.textContent = lead.textContent.replace(/\d+ transaksi reguler dan \d+ penyesuaian/, `${n} transaksi reguler dan ${a} penyesuaian`);
    const screen = $(".screen-title");
    if (screen) screen.textContent = `${n} Transaksi & ${a} AJP Siap Diproses`;
  };

  // ---------- 1. Hero & Global Status ----------
  const renderHeroAndChrome = () => {
    $("#heroBadgeText").textContent = `${state.base.meta.period} · NSSP ${rp(engine.nsspD)} · ${engine.isBalanced ? "Balanced" : "Cek Selisih"}`;
    $("#heroKpiNssp").textContent = rp(engine.nsspD);
    $("#heroKpiRevenue").textContent = rpShort(engine.totalRev);
    $("#heroKpiNet").textContent = rpShort(engine.netIncome);
    $("#heroKpiAssets").textContent = rpShort(engine.totalAssetsNet);

    const pill = $("#navBalancePill");
    pill.classList.toggle("unbalanced", !engine.isBalanced);
    $("#navBalanceText").textContent = engine.isBalanced
      ? `Balanced · ${rpShort(engine.nsspD)}`
      : `Selisih ${rp(engine.nsspD - engine.nsspK)}`;

    $("#bpStatusPill").classList.toggle("err", !engine.isBalanced);
    $("#bpStatusPill").textContent = engine.isBalanced
      ? `Debit = Kredit · Selisih Rp0`
      : `Tidak seimbang · ${rp(engine.nsspD - engine.nsspK)}`;

    $("#footerNsspPill").textContent = `NSSP ${rp(engine.nsspD)} · ${engine.isBalanced ? "Balanced" : "Perlu Cek"}`;
    $("#footerCourse").textContent = state.base.meta.course;
    $("#footerTeamGrid").innerHTML = state.base.meta.team.map((m) => `
      <div class="team-item">
        <strong>${esc(m.name)}</strong>
        <span>${esc(m.role)}</span>
      </div>
    `).join("");
  };

  // ---------- 2. Sticky Scroll Walkthrough & Portal Laptop ----------
  const sceneSvg = (idx) => {
    const svgs = [
      `<svg class="wt-scene-svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs><linearGradient id="g0" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14213D"/><stop offset="100%" stop-color="#27406B"/></linearGradient></defs>
        <rect width="1200" height="720" fill="url(#g0)"/>
        <g opacity="0.16" stroke="#93C5FD" stroke-width="1.5">
          <line x1="0" y1="180" x2="1200" y2="180"/><line x1="0" y1="360" x2="1200" y2="360"/><line x1="0" y1="540" x2="1200" y2="540"/>
          <line x1="240" y1="0" x2="240" y2="720"/><line x1="600" y1="0" x2="600" y2="720"/><line x1="960" y1="0" x2="960" y2="720"/>
        </g>
        <g transform="translate(670,130)">
          <rect x="0" y="0" width="290" height="360" rx="22" fill="#FBF9F5" opacity="0.96"/>
          <rect x="30" y="34" width="110" height="14" rx="7" fill="#FF6B4A"/>
          <rect x="30" y="72" width="220" height="12" rx="6" fill="#CBD5E1"/>
          <rect x="30" y="98" width="180" height="12" rx="6" fill="#E2E8F0"/>
          <rect x="30" y="150" width="230" height="60" rx="12" fill="#EDF4FB"/>
          <text x="48" y="188" font-family="JetBrains Mono" font-size="22" font-weight="700" fill="#1B2A4A">Rp35.000.000</text>
          <rect x="30" y="232" width="230" height="60" rx="12" fill="#ECFDF5"/>
          <text x="48" y="270" font-family="JetBrains Mono" font-size="22" font-weight="700" fill="#065F46">Rp14.400.000</text>
        </g>
        <circle cx="880" cy="490" r="170" fill="#FF6B4A" opacity="0.16"/>
      </svg>`,
      `<svg class="wt-scene-svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0E3B39"/><stop offset="100%" stop-color="#1E6A63"/></linearGradient></defs>
        <rect width="1200" height="720" fill="url(#g1)"/>
        <g transform="translate(610,190)">
          <line x1="20" y1="150" x2="430" y2="115" stroke="#FBF9F5" stroke-width="10" stroke-linecap="round"/>
          <line x1="225" y1="40" x2="225" y2="300" stroke="#FBF9F5" stroke-width="10" stroke-linecap="round"/>
          <rect x="135" y="294" width="180" height="22" rx="11" fill="#6EE7B7"/>
          <circle cx="85" cy="210" r="64" fill="#FBF9F5" opacity="0.95"/>
          <text x="85" y="218" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="20" font-weight="800" fill="#0E3B39">DEBIT</text>
          <circle cx="365" cy="180" r="64" fill="#FF6B4A"/>
          <text x="365" y="188" text-anchor="middle" font-family="Plus Jakarta Sans" font-size="20" font-weight="800" fill="#FBF9F5">KREDIT</text>
        </g>
      </svg>`,
      `<svg class="wt-scene-svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs><linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4A251B"/><stop offset="100%" stop-color="#9A4320"/></linearGradient></defs>
        <rect width="1200" height="720" fill="url(#g2)"/>
        <g transform="translate(560,150)">
          ${[0,1,2,3,4].map((i) => `<g transform="translate(${i*16},${i*68})">
            <rect width="420" height="54" rx="14" fill="rgba(251,249,245,0.14)" stroke="rgba(251,249,245,0.32)"/>
            <circle cx="28" cy="27" r="10" fill="#FDE68A"/>
            <rect x="54" y="20" width="${180 + (i%3)*45}" height="14" rx="7" fill="rgba(251,249,245,0.72)"/>
          </g>`).join("")}
        </g>
      </svg>`,
      `<svg class="wt-scene-svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <rect width="1200" height="720" fill="#112036"/>
        <circle cx="600" cy="360" r="340" fill="#2563EB" opacity="0.22"/>
      </svg>`
    ];
    return svgs[idx] || svgs[0];
  };

  const renderWalkthroughScenes = () => {
    const stack = $("#wtSceneStack");
    stack.innerHTML = state.base.meta ? state.base.walkthroughScenes.map((sc, i) => `
      <div class="wt-scene ${i === 0 ? "active" : ""}" style="background:${sc.bg}">
        ${sc.imageUrl ? `<img src="${esc(sc.imageUrl)}" alt="${esc(sc.title)}" />` : sceneSvg(i)}
      </div>
    `).join("") : "";
  };

  // Layar tegak (HP/tablet): bingkai gambar ke objeknya supaya tidak terpotong
  const SCENE_BOX = ["650 110 340 420", "610 200 450 340", "540 130 524 366"];
  const fitScenes = () => {
    const tall = window.innerWidth / window.innerHeight < 1.25;
    $$(".wt-scene-svg").forEach((svg, i) => {
      if (!SCENE_BOX[i]) return;
      svg.setAttribute("viewBox", tall ? SCENE_BOX[i] : "0 0 1200 720");
      svg.setAttribute("preserveAspectRatio", tall ? "xMidYMid meet" : "xMidYMid slice");
      svg.classList.toggle("fit", tall);
    });
  };

  let wtTicking = false;
  const updateWalkthroughScroll = () => {
    const wrap = $("#walkthrough");
    const rect = wrap.getBoundingClientRect();
    const scrollable = Math.max(1, wrap.offsetHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, -rect.top / scrollable));

    $("#wtProgressBar").style.width = `${(progress * 100).toFixed(1)}%`;

    const scenes = state.base.walkthroughScenes;
    const idx = Math.min(scenes.length - 1, Math.floor(progress * scenes.length));
    $$(".wt-scene").forEach((el, i) => el.classList.toggle("active", i === idx));

    const sc = scenes[idx];
    $("#wtCounter").textContent = `${sc.step} / 0${scenes.length}`;
    $("#wtLabel").textContent = sc.label;
    $("#wtTitle").textContent = sc.title;
    $("#wtCaption").textContent = sc.caption;

    const portal = $("#wtPortalFrame");
    if (progress > 0.62) {
      const p = (progress - 0.62) / 0.38;
      const eased = p * p * (3 - 2 * p);
      let start = 0.72, end = 3.27;
      if (window.innerWidth <= 1024) {
        const shell = $(".laptop-shell");
        end = Math.min((window.innerWidth * 0.94) / (shell.offsetWidth * 1.12), (window.innerHeight * 0.7) / shell.offsetHeight);
        start = end * 0.7;
      }
      const scale = start + eased * (end - start);
      portal.style.opacity = String(Math.min(1, p * 2.2));
      portal.style.transform = `scale(${scale.toFixed(3)})`;
    } else {
      portal.style.opacity = "0";
      portal.style.transform = "scale(0.72)";
    }
    wtTicking = false;
  };

  // ---------- 3. Katalog Transaksi & CoA ----------
  const categoryTone = (cat) => {
    if (cat === "Kas Masuk") return { cls: "tone-emerald", rim: "rim-in", icon: "trending-up" };
    if (cat === "Pendapatan") return { cls: "tone-emerald", rim: "rim-in", icon: "receipt" };
    if (cat === "Kas Keluar") return { cls: "tone-coral", rim: "rim-out", icon: "wallet" };
    if (cat === "Beban") return { cls: "tone-coral", rim: "rim-out", icon: "wallet" };
    if (cat === "AJP") return { cls: "tone-amber", rim: "rim-ajp", icon: "sliders-horizontal" };
    if (cat === "Ekuitas") return { cls: "tone-indigo", rim: "", icon: "scale" };
    return { cls: "tone-blue", rim: "", icon: "receipt" };
  };

  const renderCatalog = () => {
    const { regTx, adjTx } = engine;
    const allTx = regTx.concat(adjTx);
    $("#catalogCount").textContent = String(allTx.length);

    const filters = state.catalogMode === "tx"
      ? ["Semua", "Kas Masuk", "Kas Keluar", "Pendapatan", "Beban", "Aset", "Ekuitas", "AJP"]
      : ["Semua", "Aset", "Liabilitas", "Ekuitas", "Pendapatan", "Beban"];

    if (!filters.includes(state.catalogFilter)) state.catalogFilter = "Semua";

    $("#filterPills").innerHTML = filters.map((f) => `
      <button type="button" class="filter-pill ${state.catalogFilter === f ? "active" : ""}" data-filter="${esc(f)}">${esc(f)}</button>
    `).join("");

    const grid = $("#catalogGrid");
    if (state.catalogMode === "tx") {
      const list = state.catalogFilter === "Semua"
        ? allTx
        : allTx.filter((t) => t.category === state.catalogFilter);

      grid.innerHTML = list.map((tx) => {
        const tot = tx.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
        const tone = categoryTone(tx.category);
        const prefix = tx.category === "Kas Masuk" ? "+" : (tx.category === "Beban" || tx.category === "Kas Keluar") ? "-" : "";
        return `
          <button type="button" class="tx-card" data-open-tx="${esc(tx.id)}">
            <div class="tx-medallion-wrap">
              <div class="tx-medallion ${tone.cls}"><i data-lucide="${tone.icon}"></i></div>
              <span class="tx-badge-rim ${tone.rim}">${prefix}${rpShort(tot).replace("Rp", "")}</span>
            </div>
            <div class="tx-meta">${esc(tx.id)} · ${esc(tx.date)} · ${esc(tx.category)}</div>
            <h3 class="tx-title">${esc(tx.desc)}</h3>
            <div class="tx-foot">
              <span>Lihat Jurnal D/K</span>
              <i data-lucide="arrow-right"></i>
            </div>
          </button>`;
      }).join("");
    } else {
      const list = state.catalogFilter === "Semua"
        ? state.base.coa
        : state.base.coa.filter((a) => a.group === state.catalogFilter);

      grid.innerHTML = list.map((acc) => {
        const bal = engine.nsd[acc.code] || 0;
        return `
          <button type="button" class="tx-card" data-open-coa="${esc(acc.code)}">
            <div style="width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
              <span class="coa-card-code">${esc(acc.code)}</span>
              <span class="coa-tag-dk ${acc.normal === "D" ? "dk-d" : "dk-k"}">Normal ${acc.normal}</span>
            </div>
            <div class="tx-meta">${esc(acc.group)}</div>
            <h3 class="tx-title" style="margin-bottom:0.4rem;">${esc(acc.name)}</h3>
            <div class="tx-foot">
              <span class="mono" style="color:var(--indigo);font-weight:700;">${rp(bal)}</span>
              <span style="display:inline-flex;align-items:center;gap:0.25rem;">Buku Besar <i data-lucide="arrow-right"></i></span>
            </div>
          </button>`;
      }).join("");
    }
    refreshIcons();
  };

  // ---------- 5. What-If Simulator Live ----------
  const renderSimulator = () => {
    const simItems = getSimItems(state.base.coa);
    const item = simItems.find((x) => x.key === state.activeSimKey) || simItems[0];
    const baseVal = item.acc ? (baselineEngine.nsd[item.acc.code] || 0) : 0;
    const delta = state.simPreview[item.key] || 0;
    const previewVal = baseVal + delta;

    $("#simChips").innerHTML = simItems.map((it) => `
      <button type="button" class="sim-chip ${it.key === item.key ? "active" : ""}" data-sim-key="${it.key}">${esc(it.label)}</button>
    `).join("");

    const slider = $("#simSlider");
    slider.min = item.min;
    slider.max = item.max;
    slider.step = item.step;
    slider.value = delta;

    $("#simActiveName").textContent = item.label;
    $("#simReadout").textContent = rp(previewVal);
    $("#simSliderMin").textContent = rpShort(baseVal + item.min);
    $("#simSliderMax").textContent = rpShort(baseVal + item.max);
    $("#simHint").textContent = `Penyesuaian berpasangan otomatis dengan akun ${item.contra} agar Debit = Kredit tetap seimbang.`;

    const dTag = $("#simReadoutDelta");
    dTag.textContent = delta === 0 ? "Sesuai data awal" : `${delta > 0 ? "+" : ""}${rp(delta)} dari awal`;
    dTag.classList.toggle("neg", delta < 0);

    const { reg, adj } = buildEffectiveTx(state.simPreview);
    const pv = computeAccounting(reg, adj);
    const netDiff = pv.netIncome - baselineEngine.netIncome;

    $("#simCenterLabel").textContent = "Laba Bersih";
    $("#simCenterVal").textContent = rp(pv.netIncome);
    const cDelta = $("#simCenterDelta");
    cDelta.textContent = netDiff === 0 ? "Sesuai data awal" : `${netDiff > 0 ? "+" : ""}${rp(netDiff)}`;
    cDelta.classList.toggle("neg", netDiff < 0);

    const segs = [
      { val: Math.max(0, pv.totalAssetsNet), color: "#1B2A4A" },
      { val: Math.max(0, pv.netIncome), color: "#0D9488" },
      { val: Math.max(0, pv.totalExp), color: "#FF6B4A" },
      { val: Math.max(0, pv.totalLiab), color: "#D97706" }
    ];
    const total = segs.reduce((s, x) => s + x.val, 0) || 1;
    const circ = 2 * Math.PI * 118;
    let offset = 0;

    const svg = $("#simDonutSvg");
    const circles = segs.map((sg) => {
      const len = (sg.val / total) * circ;
      const html = `<circle class="arc-seg" cx="160" cy="160" r="118" fill="none" stroke="${sg.color}" stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"></circle>`;
      offset += len;
      return html;
    }).join("");
    svg.innerHTML = `<circle cx="160" cy="160" r="118" fill="none" stroke="#E5DEC9" stroke-width="26"></circle>${circles}`;

    $("#simKpiGrid").innerHTML = `
      <div class="sim-kpi-tile"><span>Pendapatan</span><strong>${rpShort(pv.totalRev)}</strong></div>
      <div class="sim-kpi-tile"><span>Modal Akhir</span><strong>${rpShort(pv.modalAkhir)}</strong></div>
      <div class="sim-kpi-tile"><span>Total Neraca</span><strong>${rpShort(pv.totalAssetsNet)}</strong></div>
    `;
  };

  // ---------- 6. Tab Siklus Akuntansi ----------
  const STAGES = [
    ["transaksi", "Transaksi", "Daftar transaksi selama periode berjalan."],
    ["pda", "PDA", "Pengaruh tiap transaksi pada Aset = Liabilitas + Ekuitas."],
    ["jurnal", "Jurnal Umum", "Pencatatan kronologis transaksi reguler (tanpa penyesuaian)."],
    ["buku-besar", "Buku Besar", "Posting per akun. Kolom Ref menunjukkan asal: JU atau AJP."],
    ["nssb", "Neraca Saldo", "Saldo akun sebelum penyesuaian."],
    ["ajp", "AJP", "Jurnal penyesuaian akhir periode."],
    ["nsd", "NS Disesuaikan", "Saldo akun setelah penyesuaian."],
    ["lajur", "Worksheet", "Neraca lajur 10 kolom."],
    ["laporan", "Laporan Keuangan", "Laba Rugi, Perubahan Ekuitas, dan Posisi Keuangan."],
    ["jp", "Jurnal Penutup", "Menutup Pendapatan, Beban, dan Prive."],
    ["nssp", "NSSP", "Neraca saldo setelah penutupan, hanya akun riil."]
  ].map(([id, label, desc]) => ({ id, label, desc }));

  const tableHtml = (head, rows, foot = "") => `<div class="table-scroll"><table class="acc-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody>${foot ? `<tfoot><tr>${foot}</tr></tfoot>` : ""}</table></div>`;

  const journalHtml = (list) => {
    let d = 0, k = 0;
    const rows = list.map((tx) => tx.lines.map((l, i) => {
      d += Number(l.debit) || 0; k += Number(l.credit) || 0;
      return `<tr><td class="mono">${i ? "" : esc(tx.date)}</td><td class="${l.credit > 0 ? "indent-credit" : ""}">${esc(engine.coaMap[l.code]?.name || l.code)}</td><td class="mono">${esc(l.code)}</td><td class="num">${l.debit ? rp(l.debit) : "-"}</td><td class="num">${l.credit ? rp(l.credit) : "-"}</td></tr>`;
    }).join("")).join("");
    return tableHtml(`<th>Tanggal</th><th>Nama Akun</th><th>Ref</th><th class="num">Debit</th><th class="num">Kredit</th>`, rows,
      `<td colspan="3">TOTAL</td><td class="num">${rp(d)}</td><td class="num">${rp(k)}</td>`);
  };

  const pdaHtml = () => {
    const used = new Set(engine.regTx.flatMap((t) => t.lines.map((l) => l.code)));
    const cols = state.base.coa.filter((a) => used.has(a.code) && (a.group === "Aset" || a.group === "Liabilitas"));
    const totals = cols.map(() => 0);
    let eq = 0;
    const cell = (v) => `<td class="num">${v ? rp(v) : "-"}</td>`;
    const rows = engine.regTx.map((tx, n) => {
      const net = (l) => (Number(l.debit) || 0) - (Number(l.credit) || 0);
      const vals = cols.map((a) => tx.lines.filter((l) => l.code === a.code).reduce((s, l) => s + net(l), 0) * (a.group === "Aset" ? 1 : -1));
      const eqLines = tx.lines.filter((l) => ["Ekuitas", "Pendapatan", "Beban"].includes(engine.coaMap[l.code]?.group));
      const e = -eqLines.reduce((s, l) => s + net(l), 0);
      vals.forEach((v, i) => { totals[i] += v; });
      eq += e;
      return `<tr><td>${n + 1}</td><td class="mono">${esc(tx.date)}</td>${vals.map(cell).join("")}${cell(e)}<td>${esc(eqLines.map((l) => engine.coaMap[l.code].name).join(", "))}</td></tr>`;
    }).join("");
    const sum = (group) => cols.reduce((s, a, i) => s + (a.group === group ? totals[i] : 0), 0);
    const ok = sum("Aset") === sum("Liabilitas") + eq;
    return tableHtml(`<th>No</th><th>Tanggal</th>${cols.map((a) => `<th class="num">${esc(a.name)}</th>`).join("")}<th class="num">Ekuitas</th><th>Keterangan</th>`, rows,
      `<td colspan="2">TOTAL</td>${totals.map(cell).join("")}${cell(eq)}<td></td>`) +
      `<p><span class="status-inline ${ok ? "status-ok" : "status-warn"}">Aset ${rp(sum("Aset"))} = Liabilitas + Ekuitas ${rp(sum("Liabilitas") + eq)}</span></p>`;
  };

  const trialHtml = (bal, tot) => tableHtml(`<th>Kode</th><th>Nama Akun</th><th class="num">Debit</th><th class="num">Kredit</th>`,
    state.base.coa.filter((a) => bal[a.code]).map((a) => {
      const { d, k } = engine.toDK(a.code, bal[a.code]);
      return `<tr><td class="mono">${esc(a.code)}</td><td>${esc(a.name)}</td><td class="num">${d ? rp(d) : "-"}</td><td class="num">${k ? rp(k) : "-"}</td></tr>`;
    }).join(""), `<td colspan="2">TOTAL</td><td class="num">${rp(tot.td)}</td><td class="num">${rp(tot.tk)}</td>`);

  const trialNssp = (rows) => tableHtml(`<th>Kode</th><th>Nama Akun</th><th>Kelompok</th><th class="num">Debit</th><th class="num">Kredit</th>`, rows,
    `<td colspan="3">TOTAL NSSP</td><td class="num">${rp(engine.nsspD)}</td><td class="num">${rp(engine.nsspK)}</td>`);

  const renderFloorplan = () => {
    const bar = $("#cycleTabs");
    bar.innerHTML = STAGES.map((r, i) => `<button type="button" role="tab" aria-selected="${r.id === state.activeRoom}" class="cycle-tab ${r.id === state.activeRoom ? "active" : ""}" data-room-id="${r.id}">${i + 1}. ${r.label}</button>`).join("");
    const on = bar.querySelector(".active");
    if (on) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
    renderInspector();
  };

  const renderInspector = () => {
    const idx = Math.max(0, STAGES.findIndex((r) => r.id === state.activeRoom));
    const room = STAGES[idx];

    $("#inspectorRoomTag").textContent = `Tahap ${idx + 1} dari ${STAGES.length} · ${state.base.meta.period}`;
    $("#inspectorTitle").textContent = room.label;
    $("#inspectorDesc").textContent = room.desc;

    const actions = $("#inspectorHeaderActions");
    const body = $("#inspectorBody");
    actions.innerHTML = "";

    if (room.id === "transaksi") {
      body.innerHTML = tableHtml(`<th>No</th><th>Tanggal</th><th>Transaksi</th>`,
        engine.regTx.map((t, i) => `<tr><td>${i + 1}</td><td class="mono">${esc(t.date)}</td><td>${esc(t.desc)}</td></tr>`).join(""));
    } else if (room.id === "pda") {
      body.innerHTML = pdaHtml();
    } else if (room.id === "jurnal") {
      body.innerHTML = journalHtml(engine.regTx);
    } else if (room.id === "buku-besar") {
      const selAcc = engine.coaMap[state.ledgerCode] || state.base.coa[0];
      const moves = engine.ledgers[selAcc.code] || [];
      const pills = state.base.coa.map((a) => `
        <button type="button" class="acct-pill ${a.code === selAcc.code ? "active" : ""}" data-ledger-code="${a.code}">${a.code} · ${esc(a.name)}</button>
      `).join("");

      const rows = moves.length ? moves.map((m) => `
        <tr>
          <td class="mono">${esc(m.date)}</td>
          <td class="mono">${m.ref}</td>
          <td>${esc(m.desc)}</td>
          <td class="num">${m.debit ? rp(m.debit) : "-"}</td>
          <td class="num">${m.credit ? rp(m.credit) : "-"}</td>
          <td class="num"><strong>${rp(m.balance)}</strong></td>
        </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:var(--muted);">Tidak ada mutasi pada akun ini.</td></tr>`;

      body.innerHTML = `
        <div class="account-pill-bar">${pills}</div>
        <div style="margin-bottom:0.85rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
          <strong>${esc(selAcc.code)} — ${esc(selAcc.name)} <span style="color:var(--muted);font-weight:500;">(Saldo normal: ${selAcc.normal === "D" ? "Debit" : "Kredit"})</span></strong>
          <span class="status-inline status-ok">Saldo Akhir: ${rp(engine.nsd[selAcc.code] || 0)}</span>
        </div>
        <div class="table-scroll">
          <table class="acc-table">
            <thead><tr><th>Tanggal</th><th>Ref</th><th>Keterangan</th><th class="num">Debit</th><th class="num">Kredit</th><th class="num">Saldo Berjalan</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    } else if (room.id === "nssb") {
      body.innerHTML = trialHtml(engine.nssb, engine.nssbTot);
    } else if (room.id === "ajp") {
      body.innerHTML = journalHtml(engine.adjTx);
    } else if (room.id === "nsd") {
      body.innerHTML = trialHtml(engine.nsd, engine.nsdTot);
    } else if (room.id === "lajur") {
        const w = engine.worksheet;
        let lrD = 0, lrK = 0, nrD = 0, nrK = 0;
        const rows = w.map((r) => {
          lrD += r.lrD; lrK += r.lrK; nrD += r.nrD; nrK += r.nrK;
          return `<tr>
            <td class="mono">${r.code}</td>
            <td>${esc(r.name)}</td>
            <td class="num">${r.uD ? rp(r.uD) : "-"}</td><td class="num">${r.uK ? rp(r.uK) : "-"}</td>
            <td class="num">${r.aD ? rp(r.aD) : "-"}</td><td class="num">${r.aK ? rp(r.aK) : "-"}</td>
            <td class="num">${r.sD ? rp(r.sD) : "-"}</td><td class="num">${r.sK ? rp(r.sK) : "-"}</td>
            <td class="num">${r.lrD ? rp(r.lrD) : "-"}</td><td class="num">${r.lrK ? rp(r.lrK) : "-"}</td>
            <td class="num">${r.nrD ? rp(r.nrD) : "-"}</td><td class="num">${r.nrK ? rp(r.nrK) : "-"}</td>
          </tr>`;
        }).join("");
        const laba = engine.netIncome;
        body.innerHTML = `
          <div class="table-scroll">
            <table class="acc-table wide-sheet">
              <thead>
                <tr class="group-row">
                  <th colspan="2">Akun</th><th colspan="2">NSSB</th><th colspan="2">AJP</th><th colspan="2">NSD</th><th colspan="2">Laba Rugi</th><th colspan="2">Neraca</th>
                </tr>
                <tr>
                  <th>Kode</th><th>Nama</th>
                  <th class="num">D</th><th class="num">K</th>
                  <th class="num">D</th><th class="num">K</th>
                  <th class="num">D</th><th class="num">K</th>
                  <th class="num">D</th><th class="num">K</th>
                  <th class="num">D</th><th class="num">K</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
                <tr class="row-highlight">
                  <td colspan="8">${laba >= 0 ? "Laba Bersih" : "Rugi Bersih"}</td>
                  <td class="num">${laba >= 0 ? rp(laba) : "-"}</td>
                  <td class="num">${laba < 0 ? rp(Math.abs(laba)) : "-"}</td>
                  <td class="num">${laba < 0 ? rp(Math.abs(laba)) : "-"}</td>
                  <td class="num">${laba >= 0 ? rp(laba) : "-"}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2">TOTAL</td>
                  <td class="num">${rp(engine.nssbTot.td)}</td><td class="num">${rp(engine.nssbTot.tk)}</td>
                  <td class="num">${rp(engine.ajpTotD)}</td><td class="num">${rp(engine.ajpTotK)}</td>
                  <td class="num">${rp(engine.nsdTot.td)}</td><td class="num">${rp(engine.nsdTot.tk)}</td>
                  <td class="num">${rp(lrD + (laba >= 0 ? laba : 0))}</td><td class="num">${rp(lrK + (laba < 0 ? Math.abs(laba) : 0))}</td>
                  <td class="num">${rp(nrD + (laba < 0 ? Math.abs(laba) : 0))}</td><td class="num">${rp(nrK + (laba >= 0 ? laba : 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>`;
    } else if (room.id === "laporan") {
      actions.innerHTML = `
        <div class="sub-tabs">
          <button type="button" class="sub-tab ${state.reportTab === "LR" ? "active" : ""}" data-rt="LR">Laba Rugi</button>
          <button type="button" class="sub-tab ${state.reportTab === "EKUITAS" ? "active" : ""}" data-rt="EKUITAS">Perubahan Ekuitas</button>
          <button type="button" class="sub-tab ${state.reportTab === "NERACA" ? "active" : ""}" data-rt="NERACA">Posisi Keuangan</button>
        </div>`;

      if (state.reportTab === "LR") {
        const margin = engine.totalRev > 0 ? Math.round((engine.netIncome / engine.totalRev) * 100) : 0;
        body.innerHTML = `
          <div class="stmt-split">
            <div class="stmt-box">
              <h4>Pendapatan</h4>
              ${engine.revItems.map((x) => `<div class="stmt-row"><span>${esc(x.name)}</span><strong class="mono">${rp(x.val)}</strong></div>`).join("")}
              <div class="stmt-row total"><span>Total Pendapatan</span><span class="mono">${rp(engine.totalRev)}</span></div>
              <div style="margin-top:1.25rem;font-size:0.8rem;color:var(--muted);">Margin Laba Bersih: <strong class="mono" style="color:var(--emerald);">${margin}%</strong></div>
              <div class="bar-meter"><i style="width:${Math.max(0, Math.min(100, margin))}%"></i></div>
            </div>
            <div class="stmt-box">
              <h4>Beban Operasional</h4>
              ${engine.expItems.map((x) => `<div class="stmt-row"><span>${esc(x.name)}</span><strong class="mono">${rp(x.val)}</strong></div>`).join("")}
              <div class="stmt-row total"><span>Total Beban</span><span class="mono">${rp(engine.totalExp)}</span></div>
              <div class="stmt-row total" style="color:#065F46;border-top-color:#10B981;"><span>${engine.netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih"}</span><span class="mono">${rp(engine.netIncome)}</span></div>
            </div>
          </div>`;
      } else if (state.reportTab === "EKUITAS") {
        body.innerHTML = `
          <div class="stmt-box" style="max-width:560px;">
            <h4>Laporan Perubahan Ekuitas (${esc(state.base.meta.period)})</h4>
            <div class="stmt-row"><span>Modal Awal (1 Desember 2026)</span><strong class="mono">${rp(engine.modalAwal)}</strong></div>
            <div class="stmt-row"><span>${engine.netIncome >= 0 ? "Ditambah: Laba Bersih" : "Dikurangi: Rugi Bersih"}</span><strong class="mono">${rp(engine.netIncome)}</strong></div>
            <div class="stmt-row"><span>Dikurangi: Prive Pemilik</span><strong class="mono">(${rp(engine.prive)})</strong></div>
            <div class="stmt-row total"><span>Modal Akhir (31 Desember 2026)</span><span class="mono">${rp(engine.modalAkhir)}</span></div>
          </div>`;
      } else {
        body.innerHTML = `
          <div class="stmt-split">
            <div class="stmt-box">
              <h4>Aset (Aktiva)</h4>
              ${engine.assetGrossItems.map((x) => `<div class="stmt-row"><span>${esc(x.name)}</span><strong class="mono">${rp(x.val)}</strong></div>`).join("")}
              ${engine.contraAssetItems.map((x) => `<div class="stmt-row"><span>${esc(x.name)}</span><strong class="mono" style="color:var(--coral-dark);">(${rp(x.val)})</strong></div>`).join("")}
              <div class="stmt-row total"><span>Total Aset Neto</span><span class="mono">${rp(engine.totalAssetsNet)}</span></div>
            </div>
            <div class="stmt-box">
              <h4>Liabilitas &amp; Ekuitas (Pasiva)</h4>
              ${engine.liabItems.map((x) => `<div class="stmt-row"><span>${esc(x.name)}</span><strong class="mono">${rp(x.val)}</strong></div>`).join("")}
              <div class="stmt-row"><strong>Total Liabilitas</strong><strong class="mono">${rp(engine.totalLiab)}</strong></div>
              <div class="stmt-row" style="margin-top:0.5rem;"><span>Modal Akhir Pemilik</span><strong class="mono">${rp(engine.modalAkhir)}</strong></div>
              <div class="stmt-row total"><span>Total Liabilitas &amp; Ekuitas</span><span class="mono">${rp(engine.totalLiabEquity)}</span></div>
              <div style="margin-top:0.85rem;">
                <span class="status-inline ${engine.totalAssetsNet === engine.totalLiabEquity ? "status-ok" : "status-warn"}">
                  Aktiva = Pasiva (${engine.totalAssetsNet === engine.totalLiabEquity ? "Selisih Rp0" : rp(engine.totalAssetsNet - engine.totalLiabEquity)})
                </span>
              </div>
            </div>
          </div>`;
      }
    } else if (room.id === "jp" || room.id === "nssp") {
      const jpRows = engine.closingEntries.map((jp) => jp.lines.map((l, li) => `
        <tr>
          <td class="mono">${li === 0 ? esc(jp.id) : ""}</td>
          <td>${li === 0 ? esc(jp.desc) : ""}</td>
          <td class="${l.credit > 0 ? "indent-credit" : ""}">${esc(l.name)}</td>
          <td class="num">${l.debit ? rp(l.debit) : "-"}</td>
          <td class="num">${l.credit ? rp(l.credit) : "-"}</td>
        </tr>`).join("")).join("");

      const nominalPreview = state.base.coa
        .filter((a) => a.group === "Pendapatan" || a.group === "Beban" || isPriveAcc(a))
        .map((a) => `<tr class="${state.isClosed ? "row-closed" : ""}">
          <td class="mono">${a.code}</td><td>${esc(a.name)}</td><td>${esc(a.group)}</td>
          <td class="num">${state.isClosed ? "Rp0" : rp(engine.nsd[a.code])}</td>
          <td>${state.isClosed ? '<span class="status-inline status-ok">Ditutup</span>' : '<span class="status-inline status-warn">Aktif</span>'}</td>
        </tr>`).join("");

      const nsspBody = engine.nsspRows.map((r) => `
        <tr>
          <td class="mono">${r.code}</td><td>${esc(r.name)}</td><td>${esc(r.group)}</td>
          <td class="num">${r.d ? rp(r.d) : "-"}</td><td class="num">${r.k ? rp(r.k) : "-"}</td>
        </tr>`).join("");

      body.innerHTML = room.id === "nssp"
        ? trialNssp(nsspBody)
        : `
        <div class="closing-banner ${state.isClosed ? "closed" : ""}">
          <strong>${state.isClosed ? "Buku sudah ditutup" : "Simulasi tutup buku"}</strong>
          <button type="button" class="pill-btn ${state.isClosed ? "pill-outline-dark" : "pill-coral"}" id="btnToggleCloseBook">${state.isClosed ? "Buka kembali" : "Tutup buku"}</button>
        </div>
        <h4 class="sub-heading">Status akun nominal</h4>
        <div class="table-scroll">
          <table class="acc-table">
            <thead><tr><th>Kode</th><th>Nama Akun</th><th>Kelompok</th><th class="num">Saldo</th><th>Status</th></tr></thead>
            <tbody>${nominalPreview}</tbody>
          </table>
        </div>

        <h4 class="sub-heading">Jurnal penutup</h4>
        <div class="table-scroll">
          <table class="acc-table">
            <thead><tr><th>ID</th><th>Keterangan</th><th>Akun</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead>
            <tbody>${jpRows}</tbody>
          </table>
        </div>

        `;
    }
    refreshIcons();
  };

  // ---------- Detail Drawer ----------
  const openTxDrawer = (txId) => {
    const tx = engine.regTx.concat(engine.adjTx).find((t) => t.id === txId);
    if (!tx) return;
    const rows = tx.lines.map((l) => {
      const acc = engine.coaMap[l.code];
      return `<tr>
        <td class="mono">${esc(l.code)}</td>
        <td class="${l.credit > 0 ? "indent-credit" : ""}">${esc(acc ? acc.name : l.code)}</td>
        <td class="num">${l.debit ? rp(l.debit) : "-"}</td>
        <td class="num">${l.credit ? rp(l.credit) : "-"}</td>
      </tr>`;
    }).join("");

    let dA = 0, dL = 0, dE = 0;
    tx.lines.forEach((l) => {
      const acc = engine.coaMap[l.code];
      if (!acc) return;
      const net = (Number(l.debit) || 0) - (Number(l.credit) || 0);
      if (acc.group === "Aset") dA += net;
      if (acc.group === "Liabilitas") dL -= net;
      if (acc.group === "Ekuitas" || acc.group === "Pendapatan" || acc.group === "Beban") dE -= net;
    });

    $("#drawerEyebrow").textContent = `${tx.id} · ${tx.category.toUpperCase()}`;
    $("#drawerContent").innerHTML = `
      <h3 style="margin:0 0 0.4rem;font-size:1.2rem;color:var(--indigo);line-height:1.35;">${esc(tx.desc)}</h3>
      <p style="margin:0 0 1rem;font-size:0.84rem;color:var(--muted);" class="mono">Tanggal: ${esc(tx.date)}</p>
      <div class="table-scroll">
        <table class="acc-table" style="min-width:100%;">
          <thead><tr><th>Kode</th><th>Akun</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="drawer-impact-box">
        <strong>Dampak Persamaan Akuntansi (Aset = Liabilitas + Ekuitas)</strong>
        <div class="drawer-impact-grid">
          <div class="drawer-impact-chip">Aset<strong>${dA >= 0 ? "+" : ""}${rpShort(dA)}</strong></div>
          <div class="drawer-impact-chip">Liabilitas<strong>${dL >= 0 ? "+" : ""}${rpShort(dL)}</strong></div>
          <div class="drawer-impact-chip">Ekuitas<strong>${dE >= 0 ? "+" : ""}${rpShort(dE)}</strong></div>
        </div>
      </div>`;
    $("#detailDrawer").classList.add("open");
    $("#detailDrawer").setAttribute("aria-hidden", "false");
  };

  const closeDrawer = () => {
    $("#detailDrawer").classList.remove("open");
    $("#detailDrawer").setAttribute("aria-hidden", "true");
  };

  // ---------- CSV / Excel Import & Template Download ----------
  const exportTemplateCsv = () => {
    const header = "id,date,category,description,type,account_code,debit,credit";
    const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [];
    state.base.regularTx.forEach((tx) => tx.lines.forEach((l) => {
      rows.push([tx.id, tx.date, tx.category, tx.desc, "REGULAR", l.code, l.debit, l.credit].map(escapeCsv).join(","));
    }));
    state.base.adjTx.forEach((tx) => tx.lines.forEach((l) => {
      rows.push([tx.id, tx.date, tx.category, tx.desc, "AJP", l.code, l.debit, l.credit].map(escapeCsv).join(","));
    }));
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "DS_Digital_Studio_Template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast("Template CSV berhasil diunduh.");
  };

  // ---------- Full UI Refresh ----------
  const refreshAll = () => {
    recompute();
    syncStaticText();
    renderHeroAndChrome();
    renderCatalog();
    renderSimulator();
    renderFloorplan();
    refreshIcons();
  };

  const bindScrollEvents = () => {
    window.addEventListener("scroll", () => {
      $("#siteHeader").classList.toggle("scrolled", window.scrollY > 40);
      if (!wtTicking) {
        requestAnimationFrame(updateWalkthroughScroll);
        wtTicking = true;
      }
    }, { passive: true });
  };

  // ---------- Wire All Events ----------
  const bindEvents = () => {
    $("#btnToggleMenu").addEventListener("click", () => {
      const m = $("#mobileNav");
      m.hidden = !m.hidden;
    });
    $$("#mobileNav a").forEach((a) => a.addEventListener("click", () => { $("#mobileNav").hidden = true; }));

    $("#modeTxBtn").addEventListener("click", () => {
      state.catalogMode = "tx";
      $("#modeTxBtn").classList.add("active");
      $("#modeCoaBtn").classList.remove("active");
      renderCatalog();
    });
    $("#modeCoaBtn").addEventListener("click", () => {
      state.catalogMode = "coa";
      $("#modeCoaBtn").classList.add("active");
      $("#modeTxBtn").classList.remove("active");
      renderCatalog();
    });
    $("#filterPills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      state.catalogFilter = btn.dataset.filter;
      renderCatalog();
    });
    $("#catalogGrid").addEventListener("click", (e) => {
      const txBtn = e.target.closest("[data-open-tx]");
      if (txBtn) return openTxDrawer(txBtn.dataset.openTx);
      const coaBtn = e.target.closest("[data-open-coa]");
      if (coaBtn) {
        state.ledgerCode = coaBtn.dataset.openCoa;
        state.activeRoom = "buku-besar";
        renderFloorplan();
        $("#blueprint").scrollIntoView({ behavior: "smooth" });
      }
    });

    $("#btnToJurnal").addEventListener("click", () => { state.activeRoom = "jurnal"; renderFloorplan(); });

    $("#simChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-sim-key]");
      if (!chip) return;
      state.activeSimKey = chip.dataset.simKey;
      renderSimulator();
    });
    $("#simSlider").addEventListener("input", (e) => {
      state.simPreview[state.activeSimKey] = Number(e.target.value) || 0;
      renderSimulator();
    });
    $("#simApplyBtn").addEventListener("click", () => {
      state.sim = { ...state.simPreview };
      refreshAll();
      toast("Perubahan simulasi diterapkan ke seluruh laporan & NSSP.");
    });
    $("#simResetBtn").addEventListener("click", () => {
      state.sim = { revDelta: 0, salaryDelta: 0, rentUsedDelta: 0, supplyUsedDelta: 0, priveDelta: 0 };
      state.simPreview = { ...state.sim };
      refreshAll();
      toast("Simulasi dikembalikan ke angka awal.");
    });

    $("#cycleTabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-room-id]");
      if (!b) return;
      state.activeRoom = b.dataset.roomId;
      renderFloorplan();
    });
    $("#inspectorCard").addEventListener("click", (e) => {
      const rt = e.target.closest("[data-rt]");
      if (rt) { state.reportTab = rt.dataset.rt; return renderInspector(); }
      const lc = e.target.closest("[data-ledger-code]");
      if (lc) { state.ledgerCode = lc.dataset.ledgerCode; return renderInspector(); }
      if (e.target.closest("#btnToggleCloseBook")) {
        state.isClosed = !state.isClosed;
        renderInspector();
        toast(state.isClosed ? "Tutup buku selesai: akun nominal menjadi Rp0." : "Buku dibuka kembali.");
      }
    });

    $("#drawerClose").addEventListener("click", closeDrawer);
    $("#drawerBackdrop").addEventListener("click", closeDrawer);
    $("#btnDownloadCsv").addEventListener("click", exportTemplateCsv);
    $("#btnPrintSummary").addEventListener("click", () => window.print());
    $("#btnResetAll").addEventListener("click", () => {
      state.base = { ...cloneData(window.DS_DATA), isCustom: false };
      state.sim = { revDelta: 0, salaryDelta: 0, rentUsedDelta: 0, supplyUsedDelta: 0, priveDelta: 0 };
      state.simPreview = { ...state.sim };
      state.isClosed = false;
      refreshAll();
      toast("Seluruh simulasi & cache data di-reset.");
      syncFromSupabase();
    });

    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
    window.addEventListener("resize", updateWalkthroughScroll);
  };

  // ---------- Supabase Live Sync ----------
  const syncFromSupabase = async () => {
    const sb = window.createDsSupabaseClient ? window.createDsSupabaseClient() : null;
    if (!sb) return;

    try {
      const [accRes, jrnRes] = await Promise.all([
        sb.from("accounts").select("*").order("code", { ascending: true }),
        sb.from("journal_lines").select("*").order("date", { ascending: true })
      ]);

      if (accRes.error) throw accRes.error;
      if (jrnRes.error) throw jrnRes.error;

      const accRows = accRes.data || [];
      const jrnRows = jrnRes.data || [];
      if (!accRows.length || !jrnRows.length) return;

      jrnRows.sort((x, y) => String(x.date).localeCompare(String(y.date)) || (x.row_id ?? 0) - (y.row_id ?? 0));

      const GROUPS = ["Aset", "Liabilitas", "Ekuitas", "Pendapatan", "Beban"];
      const defaults = new Map(window.DS_DATA.coa.map((a) => [a.code, a]));
      const coa = accRows.map((a) => {
        const code = String(a.code || a.account_code || "").trim();
        const def = defaults.get(code) || {};
        const normal = String(a.normal_balance || def.normal || "").charAt(0).toUpperCase();
        return {
          code,
          name: a.name || a.account_name || def.name || code,
          group: GROUPS.includes(a.group_name) ? a.group_name : def.group,
          normal: normal === "C" ? "K" : normal,
          desc: def.desc || ""
        };
      });

      const groupedReg = new Map();
      const groupedAdj = new Map();

      jrnRows.forEach((r) => {
        const isAjp = String(r.type || "REGULAR").toUpperCase() === "AJP";
        const map = isAjp ? groupedAdj : groupedReg;

        const dateStr = String(r.date || "2026-12-31").trim();
        const descStr = String(r.description || r.id || "").trim();
        const groupKey = `${dateStr}__${descStr}`;

        if (!map.has(groupKey)) {
          map.set(groupKey, {
            id: String(r.id || `TX-${map.size + 1}`).trim(),
            date: dateStr,
            category: r.category || (isAjp ? "AJP" : "Umum"),
            desc: descStr,
            lines: []
          });
        }

        map.get(groupKey).lines.push({
          code: String(r.account_code || "").trim(),
          debit: Number(r.debit) || 0,
          credit: Number(r.credit) || 0
        });
      });

      const codes = new Set(coa.map((a) => a.code));
      const allTx = [...groupedReg.values(), ...groupedAdj.values()];
      const valid = allTx.length > 0 &&
        coa.every((a) => a.group && (a.normal === "D" || a.normal === "K")) &&
        allTx.every((tx) =>
          tx.lines.every((l) => codes.has(l.code)) &&
          Math.abs(tx.lines.reduce((n, l) => n + l.debit - l.credit, 0)) < 0.01
        );
      if (!valid) {
        console.warn("Data Supabase tidak lengkap/tidak balance, memakai data lokal.", { coa, allTx });
        toast("Data Supabase belum sesuai format, pakai data lokal.");
        return;
      }

      // Kategori diturunkan dari akun kalau database cuma isi "Umum"/kosong
      const byCode = new Map(coa.map((a) => [a.code, a]));
      const kasCode = resolveKeyAccounts(coa).kas?.code;
      const deriveCategory = (lines) => {
        const has = (group, side) => lines.some((l) => byCode.get(l.code)?.group === group && (!side || l[side] > 0));
        if (has("Ekuitas")) return "Ekuitas";
        if (lines.some((l) => l.code === kasCode && l.debit > 0)) return "Kas Masuk";
        if (has("Beban", "debit")) return "Beban";
        if (has("Pendapatan", "credit")) return "Pendapatan";
        if (has("Liabilitas", "debit")) return "Kas Keluar";
        return "Aset";
      };
      const finalize = (map, prefix, isAjp) => Array.from(map.values()).map((tx, i) => ({
        ...tx,
        id: `${prefix}-${String(i + 1).padStart(2, "0")}`,
        category: isAjp ? "AJP" : (tx.category && tx.category !== "Umum" ? tx.category : deriveCategory(tx.lines))
      }));

      state.base.coa = coa;
      state.base.regularTx = finalize(groupedReg, "T", false);
      state.base.adjTx = finalize(groupedAdj, "AJP", true);
      if (!coa.some((a) => a.code === state.ledgerCode)) {
        state.ledgerCode = coa[0]?.code || "111";
      }
      state.base.isCustom = true;

      refreshAll();
    } catch (err) {
      console.warn("Supabase sync dilewati, memakai data lokal:", err.message || err);
    }
  };

  // ---------- Boot ----------
  const init = () => {
    renderWalkthroughScenes();
    fitScenes();
    window.addEventListener("resize", fitScenes);
    recompute();
    refreshAll();
    updateWalkthroughScroll();
    bindScrollEvents();
    bindEvents();
    syncFromSupabase();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
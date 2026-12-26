/**
 * ============================================================
 *  DS DIGITAL STUDIO — ACCOUNTING ENGINE & UI CONTROLLER
 *  Pure Vanilla ES6+ | Zero build step | Balanced double-entry
 *  Includes: Supabase Live Sync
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
    stack.replaceChildren(el);
    setTimeout(() => {
      el.style.opacity = "0";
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
    $("#heroLead").textContent = `Studi kasus siklus akuntansi perusahaan jasa fotografi dengan ${n} transaksi reguler dan ${a} penyesuaian.`;
    renderWalkthroughScenes();
  };

  // ---------- 1. Hero & Global Status ----------
  const renderHeroAndChrome = () => {
    const source = state.base.isCustom ? "Supabase" : "Data lokal";
    const applied = Object.values(state.sim).some(Boolean);
    $("#heroBadgeText").textContent = `${state.base.meta.period} · ${source}${applied ? " · Simulasi aktif" : ""}`;
    $("#heroKpiNssp").textContent = rp(engine.nsspD);
    $("#heroKpiRevenue").textContent = rp(engine.totalRev);
    $("#heroKpiNet").previousElementSibling.textContent = engine.netIncome < 0 ? "Rugi bersih" : "Laba bersih";
    $("#heroKpiNet").textContent = rp(engine.netIncome);
    $("#heroKpiAssets").textContent = rp(engine.totalAssetsNet);

    const status = engine.isBalanced ? "Seimbang" : "Tidak seimbang";
    $("#navBalancePill").classList.toggle("unbalanced", !engine.isBalanced);
    $("#navBalanceText").textContent = status;
    $("#bpStatusPill").classList.toggle("err", !engine.isBalanced);
    $("#bpStatusPill").textContent = engine.isBalanced ? "Debit = Kredit · Selisih Rp0" : "Periksa selisih debit dan kredit";
    $("#footerNsspPill").textContent = `NSSP · Debit ${rp(engine.nsspD)} · Kredit ${rp(engine.nsspK)} · ${status}`;
    $("#footerCourse").textContent = state.base.meta.course;
    $("#footerTeamGrid").innerHTML = state.base.meta.team.map((m) => `
      <div class="team-item">
        <strong>${esc(m.name)}</strong>
        <span>${esc(m.role)}</span>
      </div>
    `).join("");
  };

  // ---------- 2. Alur pencatatan ----------
  const renderWalkthroughScenes = () => {
    const captions = [
      "Kumpulkan nota sewa, faktur pemotretan, dan bukti uang muka klien.",
      "Tentukan akun yang berubah dan pastikan jumlah debit sama dengan kredit.",
      `Catat ${baselineEngine.adjTx.length} penyesuaian sebelum menyusun laporan.`,
      "Telusuri saldo setiap akun dari jurnal umum dan jurnal penyesuaian."
    ];
    $("#wtSceneStack").innerHTML = state.base.walkthroughScenes.map((scene, i) => `
      <li class="wt-scene">
        <h3>${esc(i === 3 ? "Buku besar" : scene.label.split(" · ").pop())}</h3>
        <p>${esc(captions[i] || scene.caption)}</p>
      </li>`).join("");
  };

  // ---------- 3. Katalog transaksi dan akun ----------
  const renderCatalog = () => {
    const { regTx, adjTx } = engine;
    const allTx = regTx.concat(adjTx);
    $("#catalogCount").textContent = String(allTx.length);

    $("#coaCount").textContent = String(state.base.coa.length);
    $("#modeTxBtn").setAttribute("aria-pressed", state.catalogMode === "tx");
    $("#modeCoaBtn").setAttribute("aria-pressed", state.catalogMode === "coa");
    const filters = state.catalogMode === "tx"
      ? ["Semua", "Kas Masuk", "Kas Keluar", "Pendapatan", "Beban", "Aset", "Ekuitas", "AJP"]
      : ["Semua", "Aset", "Liabilitas", "Ekuitas", "Pendapatan", "Beban"];

    if (!filters.includes(state.catalogFilter)) state.catalogFilter = "Semua";

    $("#filterPills").innerHTML = filters.map((f) => `
      <button type="button" class="filter-pill ${state.catalogFilter === f ? "active" : ""}" aria-pressed="${state.catalogFilter === f}" data-filter="${esc(f)}">${esc(f)}</button>
    `).join("");

    const grid = $("#catalogGrid");
    if (state.catalogMode === "tx") {
      const list = state.catalogFilter === "Semua"
        ? allTx
        : allTx.filter((t) => t.category === state.catalogFilter);

      grid.innerHTML = list.map((tx) => {
        const tot = tx.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
        return `
          <button type="button" class="tx-card" data-open-tx="${esc(tx.id)}" aria-haspopup="dialog">
            <span class="tx-meta">${esc(tx.id)} · ${esc(tx.date)} · ${esc(tx.category)}</span>
            <span class="tx-title">${esc(tx.desc)}</span>
            <span class="tx-foot"><span class="mono">${rp(tot)}</span>Detail <i data-lucide="arrow-right"></i></span>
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
            <span class="tx-meta"><span class="mono">${esc(acc.code)}</span> · ${esc(acc.group)} · Normal ${acc.normal === "D" ? "debit" : "kredit"}</span>
            <span class="tx-title">${esc(acc.name)}</span>
            <span class="tx-foot"><span class="mono">${rp(bal)}</span>Buku besar <i data-lucide="arrow-right"></i></span>
          </button>`;
      }).join("");
    }
    if (!grid.childElementCount) grid.innerHTML = '<p role="status">Tidak ada hasil untuk kategori ini.</p>';
    refreshIcons();
  };

  // ---------- 5. What-If Simulator Live ----------
  const renderSimulator = () => {
    const simItems = getSimItems(state.base.coa);
    const item = simItems.find((x) => x.key === state.activeSimKey) || simItems[0];
    const baseVal = item.acc ? (baselineEngine.nsd[item.acc.code] || 0) : 0;
    const delta = state.simPreview[item.key] || 0;
    const previewVal = baseVal + delta;

    if (!$("#simChips").childElementCount) $("#simChips").innerHTML = simItems.map((it) => `
      <button type="button" class="sim-chip ${it.key === item.key ? "active" : ""}" data-sim-key="${it.key}">${esc(it.label)}</button>
    `).join("");

    $$("#simChips button").forEach((button) => {
      const selected = button.dataset.simKey === item.key;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", selected);
    });
    const slider = $("#simSlider");
    slider.min = item.min;
    slider.max = item.max;
    slider.step = item.step;
    slider.value = delta;
    slider.setAttribute("aria-valuetext", rp(previewVal));

    $("#simActiveName").textContent = item.label;
    $("#simReadout").textContent = rp(previewVal);
    $("#simSliderMin").textContent = rp(baseVal + item.min);
    $("#simSliderMax").textContent = rp(baseVal + item.max);
    $("#simHint").textContent = `Nilai awal ${rp(baseVal)} · Akun lawan ${item.contra}.`;

    const dTag = $("#simReadoutDelta");
    dTag.textContent = delta === 0 ? "Sesuai data awal" : `${delta > 0 ? "+" : ""}${rp(delta)} dari awal`;
    dTag.classList.toggle("neg", delta < 0);

    const { reg, adj } = buildEffectiveTx(state.simPreview);
    const pv = computeAccounting(reg, adj);
    const netDiff = pv.netIncome - baselineEngine.netIncome;

    $("#simCenterLabel").textContent = pv.netIncome >= 0 ? "Laba bersih" : "Rugi bersih";
    $("#simCenterVal").textContent = rp(pv.netIncome);
    const cDelta = $("#simCenterDelta");
    cDelta.textContent = netDiff === 0 ? "Sesuai data awal" : `${netDiff > 0 ? "+" : ""}${rp(netDiff)}`;
    cDelta.classList.toggle("neg", netDiff < 0);

    // Each pair shares the same zero and scale, including loss scenarios.
    const metrics = [
      ["Pendapatan", "totalRev"], ["Beban", "totalExp"], ["Laba bersih", "netIncome"],
      ["Modal akhir", "modalAkhir"], ["Aset bersih", "totalAssetsNet"], ["Liabilitas", "totalLiab"]
    ];
    const values = metrics.flatMap(([, key]) => [baselineEngine[key], pv[key]]);
    const min = Math.min(0, ...values);
    const span = Math.max(0, ...values) - min || 1;
    const bar = (value) => `<svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true">
      <rect x="${100 * (Math.min(0, value) - min) / span}" width="${100 * Math.abs(value) / span}" height="5" />
    </svg>`;
    $("#simKpiGrid").innerHTML = `<table class="comparison">
      <thead><tr><th>Indikator</th><th>Awal</th><th>Pratinjau</th></tr></thead>
      <tbody>${metrics.map(([label, key]) => `<tr>
        <th scope="row">${label}</th>
        <td>${rp(baselineEngine[key])}${bar(baselineEngine[key])}</td>
        <td>${rp(pv[key])}${bar(pv[key])}</td>
      </tr>`).join("")}</tbody></table>`;
  };

  // ---------- 6. Tab Siklus Akuntansi ----------
  const STAGES = [
    ["transaksi", "Transaksi", "Daftar transaksi selama periode berjalan."],
    ["pda", "Persamaan dasar akuntansi", "Pengaruh tiap transaksi pada Aset = Liabilitas + Ekuitas."],
    ["jurnal", "Jurnal umum", "Pencatatan kronologis transaksi reguler (tanpa penyesuaian)."],
    ["buku-besar", "Buku besar", "Posting per akun. Kolom Ref menunjukkan asal: JU atau AJP."],
    ["nssb", "Neraca saldo sebelum penyesuaian", "Saldo akun sebelum penyesuaian."],
    ["ajp", "Jurnal penyesuaian", "Penyesuaian akhir periode (AJP)."],
    ["nsd", "Neraca saldo disesuaikan", "Saldo akun setelah penyesuaian."],
    ["lajur", "Neraca lajur", "Worksheet 10 kolom debit dan kredit."],
    ["laporan", "Laporan keuangan", ""],
    ["jp", "Jurnal penutup", "Menutup Pendapatan, Beban, dan Prive."],
    ["nssp", "Neraca saldo setelah penutupan", "Saldo akun riil setelah penutupan (NSSP)."]
  ].map(([id, label, desc]) => ({ id, label, desc }));

  const tableHtml = (head, rows, foot = "") => `<div class="table-scroll" tabindex="0"><table class="acc-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody>${foot ? `<tfoot><tr>${foot}</tr></tfoot>` : ""}</table></div>`;

  const journalHtml = (list) => {
    let d = 0, k = 0;
    const rows = list.map((tx) => tx.lines.map((l, i) => {
      d += Number(l.debit) || 0; k += Number(l.credit) || 0;
      return `<tr class="${i ? "" : "entry-start"}"><td class="mono">${i ? "" : esc(tx.date)}</td><td class="${l.credit > 0 ? "indent-credit" : ""}">${esc(engine.coaMap[l.code]?.name || l.code)}${i ? "" : `<small>${esc(tx.desc)}</small>`}</td><td class="mono">${esc(l.code)}</td><td class="num">${l.debit ? rp(l.debit) : "-"}</td><td class="num">${l.credit ? rp(l.credit) : "-"}</td></tr>`;
    }).join("")).join("");
    return tableHtml(`<th>Tanggal</th><th>Nama akun / keterangan</th><th>Ref</th><th class="num">Debit</th><th class="num">Kredit</th>`, rows,
      `<td colspan="3">Total</td><td class="num">${rp(d)}</td><td class="num">${rp(k)}</td>`);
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
      `<td colspan="2">Total</td>${totals.map(cell).join("")}${cell(eq)}<td></td>`) +
      `<p><span class="status-inline ${ok ? "status-ok" : "status-warn"}">Aset ${rp(sum("Aset"))} = Liabilitas + Ekuitas ${rp(sum("Liabilitas") + eq)}</span></p>`;
  };

  const trialHtml = (bal, tot) => tableHtml(`<th>Kode</th><th>Nama Akun</th><th class="num">Debit</th><th class="num">Kredit</th>`,
    state.base.coa.filter((a) => bal[a.code]).map((a) => {
      const { d, k } = engine.toDK(a.code, bal[a.code]);
      return `<tr><td class="mono">${esc(a.code)}</td><td>${esc(a.name)}</td><td class="num">${d ? rp(d) : "-"}</td><td class="num">${k ? rp(k) : "-"}</td></tr>`;
    }).join(""), `<td colspan="2">Total</td><td class="num">${rp(tot.td)}</td><td class="num">${rp(tot.tk)}</td>`);

  const trialNssp = (rows) => tableHtml(`<th>Kode</th><th>Nama Akun</th><th>Kelompok</th><th class="num">Debit</th><th class="num">Kredit</th>`, rows,
    `<td colspan="3">Total NSSP</td><td class="num">${rp(engine.nsspD)}</td><td class="num">${rp(engine.nsspK)}</td>`);

  const renderFloorplan = () => {
    const bar = $("#cycleTabs");
    if (!bar.childElementCount) {
      bar.innerHTML = STAGES.map((r, i) => `<button type="button" role="tab" id="stage-${r.id}" aria-controls="inspectorCard" class="cycle-tab" data-room-id="${r.id}">${i + 1}. ${r.label}</button>`).join("");
    }
    for (const tab of bar.children) {
      const active = tab.dataset.roomId === state.activeRoom;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active);
      tab.tabIndex = active ? 0 : -1;
      if (active) {
        $("#inspectorCard").setAttribute("aria-labelledby", tab.id);
        bar.scrollLeft = tab.offsetLeft - 6;
      }
    }
    renderInspector();
  };

  const renderInspector = () => {
    const idx = Math.max(0, STAGES.findIndex((r) => r.id === state.activeRoom));
    const room = STAGES[idx];

    $("#inspectorRoomTag").textContent = `Tahap ${idx + 1} dari ${STAGES.length} · ${state.base.meta.period}${Object.values(state.sim).some(Boolean) ? " · Simulasi aktif" : ""}`;
    $("#inspectorTitle").textContent = room.label;
    $("#inspectorDesc").hidden = !room.desc;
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
        <button type="button" class="acct-pill ${a.code === selAcc.code ? "active" : ""}" data-ledger-code="${esc(a.code)}">${esc(a.code)} · ${esc(a.name)}</button>
      `).join("");

      const rows = moves.length ? moves.map((m) => `
        <tr>
          <td class="mono">${esc(m.date)}</td>
          <td class="mono">${m.ref}</td>
          <td>${esc(m.desc)}</td>
          <td class="num">${m.debit ? rp(m.debit) : "-"}</td>
          <td class="num">${m.credit ? rp(m.credit) : "-"}</td>
          <td class="num"><strong>${rp(m.balance)}</strong></td>
        </tr>`).join("") : `<tr><td colspan="6" class="secondary">Tidak ada mutasi pada akun ini.</td></tr>`;

      body.innerHTML = `
        <div class="account-pill-bar" role="group" aria-label="Pilih akun">${pills}</div>
        <div class="ledger-head">
          <strong>${esc(selAcc.code)} — ${esc(selAcc.name)} <span class="secondary">(Saldo normal: ${selAcc.normal === "D" ? "Debit" : "Kredit"})</span></strong>
          <span class="mono">Saldo akhir ${rp(engine.nsd[selAcc.code] || 0)}</span>
        </div>
        <div class="table-scroll" tabindex="0">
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
            <td class="mono">${esc(r.code)}</td>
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
          <div class="table-scroll" tabindex="0">
            <table class="acc-table wide-sheet">
              <thead>
                <tr class="group-row">
                  <th scope="colgroup" colspan="2">Akun</th><th scope="colgroup" colspan="2">NSSB</th><th scope="colgroup" colspan="2">AJP</th><th scope="colgroup" colspan="2">NSD</th><th scope="colgroup" colspan="2">Laba Rugi</th><th scope="colgroup" colspan="2">Neraca</th>
                </tr>
                <tr>
                  <th>Kode</th><th>Nama</th>
                  <th class="num">Debit</th><th class="num">Kredit</th>
                  <th class="num">Debit</th><th class="num">Kredit</th>
                  <th class="num">Debit</th><th class="num">Kredit</th>
                  <th class="num">Debit</th><th class="num">Kredit</th>
                  <th class="num">Debit</th><th class="num">Kredit</th>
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
                  <td colspan="2">Total</td>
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
        <div class="sub-tabs" role="group" aria-label="Laporan keuangan">
          <button type="button" class="sub-tab ${state.reportTab === "LR" ? "active" : ""}" data-rt="LR">Laba Rugi</button>
          <button type="button" class="sub-tab ${state.reportTab === "EKUITAS" ? "active" : ""}" data-rt="EKUITAS">Perubahan Ekuitas</button>
          <button type="button" class="sub-tab ${state.reportTab === "NERACA" ? "active" : ""}" data-rt="NERACA">Neraca</button>
        </div>`;

      if (state.reportTab === "LR") {
        const margin = engine.totalRev > 0 ? Math.round((engine.netIncome / engine.totalRev) * 100) : 0;
        body.innerHTML = `
          <div class="stmt-split">
            <div class="stmt-box">
              <table class="statement"><caption>Pendapatan</caption><tbody>
              ${engine.revItems.map((x) => `<tr class="stmt-row"><th scope="row">${esc(x.name)}</th><td class="mono">${rp(x.val)}</td></tr>`).join("")}
              <tr class="stmt-row total"><th scope="row">Total Pendapatan</th><td class="mono">${rp(engine.totalRev)}</td></tr>
              </tbody></table>
              <div class="secondary">Margin Laba Bersih: <strong class="mono">${margin}%</strong></div>
              <div class="bar-meter"><i style="width:${Math.max(0, Math.min(100, margin))}%"></i></div>
            </div>
            <div class="stmt-box">
              <table class="statement"><caption>Beban Operasional</caption><tbody>
              ${engine.expItems.map((x) => `<tr class="stmt-row"><th scope="row">${esc(x.name)}</th><td class="mono">${rp(x.val)}</td></tr>`).join("")}
              <tr class="stmt-row total"><th scope="row">Total Beban</th><td class="mono">${rp(engine.totalExp)}</td></tr>
              <tr class="stmt-row total"><th scope="row">${engine.netIncome >= 0 ? "Laba Bersih" : "Rugi Bersih"}</th><td class="mono">${rp(engine.netIncome)}</td></tr>
              </tbody></table>
            </div>
          </div>`;
      } else if (state.reportTab === "EKUITAS") {
        body.innerHTML = `
          <div class="stmt-box">
            <table class="statement" aria-label="Perubahan ekuitas"><tbody>
              <tr class="stmt-row"><th scope="row">Modal awal</th><td class="mono">${rp(engine.modalAwal)}</td></tr>
              <tr class="stmt-row"><th scope="row">${engine.netIncome >= 0 ? "Ditambah: Laba Bersih" : "Dikurangi: Rugi Bersih"}</th><td class="mono">${rp(engine.netIncome)}</td></tr>
              <tr class="stmt-row"><th scope="row">Dikurangi: Prive Pemilik</th><td class="mono">(${rp(engine.prive)})</td></tr>
              <tr class="stmt-row total"><th scope="row">Modal akhir</th><td class="mono">${rp(engine.modalAkhir)}</td></tr>
            </tbody></table>
          </div>`;
      } else {
        body.innerHTML = `
          <div class="stmt-split">
            <div class="stmt-box">
              <table class="statement"><caption>Aset (Aktiva)</caption><tbody>
              ${engine.assetGrossItems.map((x) => `<tr class="stmt-row"><th scope="row">${esc(x.name)}</th><td class="mono">${rp(x.val)}</td></tr>`).join("")}
              ${engine.contraAssetItems.map((x) => `<tr class="stmt-row"><th scope="row">${esc(x.name)}</th><td class="mono">(${rp(x.val)})</td></tr>`).join("")}
              <tr class="stmt-row total"><th scope="row">Total Aset Neto</th><td class="mono">${rp(engine.totalAssetsNet)}</td></tr>
              </tbody></table>
            </div>
            <div class="stmt-box">
              <table class="statement"><caption>Liabilitas &amp; Ekuitas (Pasiva)</caption><tbody>
              ${engine.liabItems.map((x) => `<tr class="stmt-row"><th scope="row">${esc(x.name)}</th><td class="mono">${rp(x.val)}</td></tr>`).join("")}
              <tr class="stmt-row"><th scope="row">Total Liabilitas</th><td class="mono">${rp(engine.totalLiab)}</td></tr>
              <tr class="stmt-row"><th scope="row">Modal Akhir Pemilik</th><td class="mono">${rp(engine.modalAkhir)}</td></tr>
              <tr class="stmt-row total"><th scope="row">Total Liabilitas &amp; Ekuitas</th><td class="mono">${rp(engine.totalLiabEquity)}</td></tr>
              </tbody></table>
              <div>
                <span class="status-inline ${engine.totalAssetsNet === engine.totalLiabEquity ? "status-ok" : "status-warn"}">
                  Aktiva = Pasiva (${engine.totalAssetsNet === engine.totalLiabEquity ? "Selisih Rp0" : rp(engine.totalAssetsNet - engine.totalLiabEquity)})
                </span>
              </div>
            </div>
          </div>`;
      }
      const report = $(".sub-tab.active", actions).textContent;
      const meta = state.base.meta;
      body.insertAdjacentHTML("afterbegin", `<div class="report-heading"><strong>${esc(meta.brandTop)} ${esc(meta.brandBottom)}</strong><h4>${esc(report)}</h4>${esc(meta.period)}</div>`);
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
          <td class="mono">${esc(a.code)}</td><td>${esc(a.name)}</td><td>${esc(a.group)}</td>
          <td class="num">${state.isClosed ? "Rp0" : rp(engine.nsd[a.code])}</td>
          <td>${state.isClosed ? '<span class="status-inline status-ok">Ditutup</span>' : '<span class="status-inline status-warn">Aktif</span>'}</td>
        </tr>`).join("");

      const nsspBody = engine.nsspRows.map((r) => `
        <tr>
          <td class="mono">${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.group)}</td>
          <td class="num">${r.d ? rp(r.d) : "-"}</td><td class="num">${r.k ? rp(r.k) : "-"}</td>
        </tr>`).join("");

      body.innerHTML = room.id === "nssp"
        ? trialNssp(nsspBody)
        : `
        <div class="closing-banner ${state.isClosed ? "closed" : ""}">
          <strong>${state.isClosed ? "Simulasi selesai · Akun nominal ditutup" : "Simulasi tutup buku"}</strong>
          <button type="button" class="btn ${state.isClosed ? "" : "primary"}" id="btnToggleCloseBook">${state.isClosed ? "Buka kembali" : "Tutup buku"}</button>
        </div>
        <h4 class="sub-heading">Status akun nominal</h4>
        <div class="table-scroll" tabindex="0">
          <table class="acc-table">
            <thead><tr><th>Kode</th><th>Nama Akun</th><th>Kelompok</th><th class="num">Saldo</th><th>Status</th></tr></thead>
            <tbody>${nominalPreview}</tbody>
          </table>
        </div>

        <h4 class="sub-heading">Jurnal penutup</h4>
        <div class="table-scroll" tabindex="0">
          <table class="acc-table">
            <thead><tr><th>ID</th><th>Keterangan</th><th>Akun</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead>
            <tbody>${jpRows}</tbody>
          </table>
        </div>

        `;
    }
    $$(".acct-pill, .sub-tab").forEach((button) => button.setAttribute("aria-pressed", button.classList.contains("active")));
    const ledger = $(".acct-pill.active");
    if (ledger) ledger.parentNode.scrollLeft = ledger.offsetLeft - 8;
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

    $("#drawerEyebrow").textContent = `${tx.id} · ${tx.category}`;
    $("#drawerContent").innerHTML = `
      <h3>${esc(tx.desc)}</h3>
      <p>Tanggal: ${esc(tx.date)}</p>
      <div class="table-scroll" tabindex="0">
        <table class="acc-table">
          <thead><tr><th>Kode</th><th>Akun</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="drawer-impact-box">
        <strong>Dampak Persamaan Akuntansi (Aset = Liabilitas + Ekuitas)</strong>
        <div class="drawer-impact-grid">
          <div class="drawer-impact-chip">Aset<strong>${dA >= 0 ? "+" : ""}${rp(dA)}</strong></div>
          <div class="drawer-impact-chip">Liabilitas<strong>${dL >= 0 ? "+" : ""}${rp(dL)}</strong></div>
          <div class="drawer-impact-chip">Ekuitas<strong>${dE >= 0 ? "+" : ""}${rp(dE)}</strong></div>
        </div>
      </div>`;
    $("#detailDrawer").showModal();
    $("#drawerClose").focus();
    $("#drawerContent").scrollTop = 0;
  };

  const closeDrawer = () => $("#detailDrawer").close();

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

  const setMenu = (open) => {
    $("#mobileNav").hidden = !open;
    $("#btnToggleMenu").setAttribute("aria-expanded", open);
  };

  // ---------- Wire All Events ----------
  const bindEvents = () => {
    $("#btnToggleMenu").addEventListener("click", () => setMenu($("#mobileNav").hidden));
    $$("#mobileNav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("focusin", (e) => {
      if (!e.target.closest("#siteHeader")) setMenu(false);
    });
    window.matchMedia("(max-width: 900px)").addEventListener("change", () => setMenu(false));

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
      $("#filterPills .active").focus({ preventScroll: true });
    });
    $("#catalogGrid").addEventListener("click", (e) => {
      const txBtn = e.target.closest("[data-open-tx]");
      if (txBtn) {
        txBtn.focus({ preventScroll: true });
        return openTxDrawer(txBtn.dataset.openTx);
      }
      const coaBtn = e.target.closest("[data-open-coa]");
      if (coaBtn) {
        state.ledgerCode = coaBtn.dataset.openCoa;
        state.activeRoom = "buku-besar";
        renderFloorplan();
        $("#blueprint").focus({ preventScroll: true });
        $("#blueprint").scrollIntoView();
      }
    });

    for (const [id, room] of [["btnStart", "transaksi"], ["btnReports", "laporan"], ["btnToJurnal", "jurnal"]]) {
      $("#" + id).addEventListener("click", () => {
        state.activeRoom = room;
        renderFloorplan();
      });
    }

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

    window.addEventListener("resize", () => {
      const active = $("#cycleTabs .active");
      if (active) $("#cycleTabs").scrollLeft = active.offsetLeft - 6;
    });
    $("#cycleTabs").addEventListener("keydown", (event) => {
      const tabs = $$("#cycleTabs button");
      const index = tabs.indexOf(event.target);
      const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].click();
      tabs[next].focus({ preventScroll: true });
    });
    $("#cycleTabs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-room-id]");
      if (!b) return;
      state.activeRoom = b.dataset.roomId;
      renderFloorplan();
    });
    $("#inspectorCard").addEventListener("click", (e) => {
      const rt = e.target.closest("[data-rt]");
      if (rt) { state.reportTab = rt.dataset.rt; renderInspector(); return $(".sub-tab.active").focus({ preventScroll: true }); }
      const lc = e.target.closest("[data-ledger-code]");
      if (lc) { state.ledgerCode = lc.dataset.ledgerCode; renderInspector(); return $(".acct-pill.active").focus({ preventScroll: true }); }
      if (e.target.closest("#btnToggleCloseBook")) {
        state.isClosed = !state.isClosed;
        renderInspector();
        $("#btnToggleCloseBook").focus({ preventScroll: true });
        toast(state.isClosed ? "Simulasi selesai. Saldo akun nominal menjadi Rp0." : "Buku dibuka kembali.");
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

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!$("#mobileNav").hidden) {
        setMenu(false);
        $("#btnToggleMenu").focus();
      } else closeDrawer();
    });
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
      console.warn("Sinkronisasi gagal. Data lokal tetap digunakan.");
    }
  };

  // ---------- Boot ----------
  const init = () => {
    refreshAll();
    bindEvents();
    syncFromSupabase();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function () {
  'use strict';

  var sb = window.createDsSupabaseClient ? window.createDsSupabaseClient() : null;
  var currentUser = null;
  var cache = { accounts: [], journals: [], logs: [] };
  var staged = null;
  var PUBLIC_CACHE_KEY = 'ds_studio_custom_data_v1';

  var $ = function (id) { return document.getElementById(id); };

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRp(n) {
    var num = Number(n) || 0;
    return 'Rp' + Math.round(num).toLocaleString('id-ID');
  }

  function clearPublicCache() {
    try { localStorage.removeItem(PUBLIC_CACHE_KEY); } catch (e) {}
  }

  function parseNumber(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = String(v == null ? '' : v).replace(/rp\.?/i, '').replace(/,-\s*$/, '').replace(/[^\d.,-]/g, '');
    if (/^-?\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, ''); // 9.000.000 / 9,000,000
    else if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
    return Number(s) || 0;
  }

  function toIsoDate(v) {
    var d = typeof v === 'number' && window.XLSX ? window.XLSX.SSF.parse_date_code(v) : null;
    if (!d) return String(v == null ? '' : v).trim();
    return d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0');
  }

  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-visible'); }, 2600);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function updateClock() {
    var el = $('wibTime');
    if (!el) return;
    try {
      el.textContent = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta'
      }).format(new Date()) + ' WIB';
    } catch (e) {}
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('ds-admin-theme', theme); } catch (e) {}
    var iconName = theme === 'dark' ? 'sun' : 'moon';
    document.querySelectorAll('#themeToggle i, #loginThemeToggle i').forEach(function (i) {
      i.setAttribute('data-lucide', iconName);
    });
    refreshIcons();
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  function setMsg(text, isOk) {
    var el = $('uploadMsg');
    if (!text) { el.hidden = true; return; }
    el.textContent = text;
    el.className = 'inline-msg' + (isOk ? ' is-ok' : '');
    el.hidden = false;
  }

  function showLogin(errMsg) {
    $('loginView').hidden = false;
    $('appView').hidden = true;
    var err = $('loginError');
    if (errMsg) { err.textContent = errMsg; err.hidden = false; } else { err.hidden = true; }
    refreshIcons();
  }

  function showApp(user) {
    currentUser = user;
    $('loginView').hidden = true;
    $('appView').hidden = false;
    $('userEmail').textContent = user && user.email ? user.email : 'Admin';
    refreshIcons();
    loadAllData();
  }

  async function loadAllData() {
    if (!sb) return;
    try {
      var [accRes, jrnRes, logRes] = await Promise.all([
        sb.from('accounts').select('*').order('code', { ascending: true }),
        sb.from('journal_lines').select('*').order('date', { ascending: false }).limit(1000),
        sb.from('upload_logs').select('*').order('created_at', { ascending: false }).limit(100)
      ]);
      if (accRes.error) throw accRes.error;
      if (jrnRes.error) throw jrnRes.error;
      if (logRes.error) throw logRes.error;

      cache.accounts = accRes.data || [];
      cache.journals = jrnRes.data || [];
      cache.logs = logRes.data || [];

      renderKPIs();
      renderAccounts();
      renderJournals();
      renderLogs();
    } catch (err) {
      toast('Gagal memuat data: ' + (err.message || err));
    }
  }

  function renderKPIs() {
    var totalDebit = 0;
    var totalCredit = 0;
    cache.journals.forEach(function (r) {
      totalDebit += Number(r.debit) || 0;
      totalCredit += Number(r.credit) || 0;
    });
    var balanced = Math.abs(totalDebit - totalCredit) < 0.01;

    $('kpiAccounts').textContent = cache.accounts.length.toLocaleString('id-ID');
    $('kpiLines').textContent = cache.journals.length.toLocaleString('id-ID');
    $('kpiDebit').textContent = formatRp(totalDebit);
    $('kpiCredit').textContent = formatRp(totalCredit);

    var pill = $('kpiBalanceState');
    pill.textContent = cache.journals.length === 0 ? 'Belum ada data' : (balanced ? 'Seimbang' : 'Selisih ' + formatRp(Math.abs(totalDebit - totalCredit)));
    pill.className = 'status-pill mono ' + (cache.journals.length === 0 ? '' : (balanced ? 'is-ok' : 'is-err'));
  }

  // ---------- TAB AKUN (KODE, NAMA, KELOMPOK, SALDO NORMAL BISA DIEDIT SEMUA) ----------
  function renderAccounts() {
    var q = ($('accountsSearch').value || '').trim().toLowerCase();
    var rows = cache.accounts.filter(function (a) {
      if (!q) return true;
      return String(a.code || '').toLowerCase().includes(q) ||
             String(a.name || '').toLowerCase().includes(q);
    });
    var tbody = $('accountsTableBody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">Belum ada data akun.</td></tr>';
      return;
    }

    var groups = ['Aset', 'Liabilitas', 'Ekuitas', 'Pendapatan', 'Beban'];

    tbody.innerHTML = rows.map(function (a) {
      var code = a.code || a.account_code || '';
      var name = a.name || a.account_name || '';
      var grp = a.group_name || a.category || a.type || 'Aset';
      var norm = a.normal_balance || 'D';

      var grpOpts = groups.map(function (g) {
        return '<option value="' + g + '"' + (g === grp ? ' selected' : '') + '>' + g + '</option>';
      }).join('');

      return '<tr data-acc-code="' + esc(code) + '">' +
        '<td><input type="text" class="search-input mono" data-field="code" value="' + esc(code) + '" style="width:92px;font-weight:600;"></td>' +
        '<td><input type="text" class="search-input" data-field="name" value="' + esc(name) + '" style="width:100%;min-width:160px;"></td>' +
        '<td><select class="search-input" data-field="group_name">' + grpOpts + '</select></td>' +
        '<td><select class="search-input mono" data-field="normal_balance">' +
          '<option value="D"' + (norm === 'D' ? ' selected' : '') + '>D (Debit)</option>' +
          '<option value="K"' + (norm === 'K' ? ' selected' : '') + '>K (Kredit)</option>' +
        '</select></td>' +
        '<td><button type="button" class="btn btn-primary" data-save-acc="' + esc(code) + '" style="padding:0.35rem 0.7rem;font-size:0.78rem;">Simpan</button></td>' +
        '</tr>';
    }).join('');
  }

  async function saveAccountRow(oldCode, tr) {
    if (!sb) return;
    var newCode = tr.querySelector('[data-field="code"]').value.trim();
    var name = tr.querySelector('[data-field="name"]').value.trim();
    var groupName = tr.querySelector('[data-field="group_name"]').value;
    var normalBalance = tr.querySelector('[data-field="normal_balance"]').value;

    if (!newCode) return toast('Kode akun tidak boleh kosong.');

    var payload = {
      code: newCode,
      code_3: newCode.slice(0, 3),
      name: name,
      group_name: groupName,
      normal_balance: normalBalance
    };

    if (newCode !== oldCode) {
      var exists = cache.accounts.some(function (a) { return String(a.code) === newCode; });
      if (exists) return toast('Kode ' + newCode + ' sudah dipakai akun lain.');

      var insRes = await sb.from('accounts').insert(payload);
      if (insRes.error) return toast('Gagal membuat kode baru: ' + insRes.error.message);

      var updJrn = await sb.from('journal_lines')
        .update({ account_code: newCode })
        .eq('account_code', oldCode);
      if (updJrn.error) return toast('Gagal memindahkan jurnal: ' + updJrn.error.message);

      var delRes = await sb.from('accounts').delete().eq('code', oldCode);
      if (delRes.error) return toast('Kode baru aktif, tapi gagal hapus kode lama: ' + delRes.error.message);
    } else {
      var { error } = await sb.from('accounts').update(payload).eq('code', oldCode);
      if (error) return toast('Gagal simpan akun: ' + error.message);
    }

    clearPublicCache();
    toast('Akun ' + (newCode !== oldCode ? (oldCode + ' → ' + newCode) : newCode) + ' tersimpan & sinkron!');
    loadAllData();
  }

  // ---------- TAB JURNAL (DROPDOWN AKUN DARI DAFTAR COA) ----------
  function buildAccountOptions(selectedCode) {
    var sel = String(selectedCode || '').trim();
    var found = false;
    var opts = cache.accounts.map(function (a) {
      var c = String(a.code || a.account_code || '').trim();
      var n = a.name || a.account_name || c;
      if (c === sel) found = true;
      return '<option value="' + esc(c) + '"' + (c === sel ? ' selected' : '') + '>' + esc(c + ' — ' + n) + '</option>';
    });
    if (sel && !found) {
      opts.unshift('<option value="' + esc(sel) + '" selected>' + esc(sel + ' (belum di CoA)') + '</option>');
    }
    return opts.join('');
  }

  function renderJournals() {
    var q = ($('journalsSearch').value || '').trim().toLowerCase();
    var rows = cache.journals.filter(function (r) {
      if (!q) return true;
      return String(r.account_code || r.code || '').toLowerCase().includes(q) ||
             String(r.description || '').toLowerCase().includes(q) ||
             String(r.id || '').toLowerCase().includes(q);
    });
    var dSum = 0, cSum = 0;
    var tbody = $('journalsTableBody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Belum ada baris jurnal.</td></tr>';
    } else {
      tbody.innerHTML = rows.map(function (r, idx) {
        var pkField = r.row_id != null ? 'row_id' : 'id';
        var pkVal = r[pkField] != null ? r[pkField] : '';
        var d = Number(r.debit) || 0;
        var c = Number(r.credit) || 0;
        dSum += d;
        cSum += c;

        return '<tr data-jrn-pk-field="' + esc(pkField) + '" data-jrn-pk="' + esc(pkVal) + '" data-jrn-idx="' + idx + '">' +
          '<td><input type="text" class="search-input mono" data-field="date" value="' + esc(r.date || '') + '" style="width:110px;"></td>' +
          '<td><input type="text" class="search-input mono" data-field="ref" value="' + esc(r.id || '') + '" style="width:76px;"></td>' +
          '<td><select class="search-input mono" data-field="account_code" style="min-width:170px;">' + buildAccountOptions(r.account_code || r.code) + '</select></td>' +
          '<td><input type="text" class="search-input" data-field="description" value="' + esc(r.description || '') + '" style="width:100%;min-width:160px;"></td>' +
          '<td class="num"><input type="number" class="search-input mono" data-field="debit" value="' + d + '" style="width:110px;text-align:right;"></td>' +
          '<td class="num"><input type="number" class="search-input mono" data-field="credit" value="' + c + '" style="width:110px;text-align:right;"></td>' +
          '<td><button type="button" class="btn btn-primary" data-save-jrn="1" style="padding:0.35rem 0.7rem;font-size:0.78rem;">Simpan</button></td>' +
          '</tr>';
      }).join('');
    }
    $('journalFooterDebit').textContent = formatRp(dSum);
    $('journalFooterCredit').textContent = formatRp(cSum);
  }

  async function saveJournalRow(tr) {
    if (!sb) return;
    var pkField = tr.getAttribute('data-jrn-pk-field');
    var pkVal = tr.getAttribute('data-jrn-pk');
    if (!pkVal) return toast('Baris ini tidak punya ID unik untuk di-update.');

    var updateData = {
      date: tr.querySelector('[data-field="date"]').value.trim(),
      account_code: tr.querySelector('[data-field="account_code"]').value.trim(),
      description: tr.querySelector('[data-field="description"]').value.trim(),
      debit: Number(tr.querySelector('[data-field="debit"]').value) || 0,
      credit: Number(tr.querySelector('[data-field="credit"]').value) || 0
    };
    var refVal = tr.querySelector('[data-field="ref"]').value.trim();
    if (refVal) updateData.id = refVal;

    var old = cache.journals.find(function (r) { return String(r[pkField]) === pkVal; });
    var { error } = await sb.from('journal_lines').update(updateData).eq(pkField, pkVal);
    if (error) return toast('Gagal simpan jurnal: ' + error.message);

    if (old && (old.date !== updateData.date || (old.description || '') !== updateData.description)) {
      var siblings = cache.journals.filter(function (r) {
        return String(r[pkField]) !== pkVal && r.date === old.date && r.description === old.description && r.type === old.type;
      }).map(function (r) { return r[pkField]; });
      if (siblings.length) {
        var sib = await sb.from('journal_lines')
          .update({ date: updateData.date, description: updateData.description })
          .in(pkField, siblings);
        if (sib.error) return toast('Gagal menyamakan baris pasangan: ' + sib.error.message);
      }
    }

    clearPublicCache();
    toast('Baris jurnal tersimpan & cache publik diperbarui.');
    loadAllData();
  }

  function renderLogs() {
    var tbody = $('logsTableBody');
    if (!cache.logs.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">Belum ada riwayat upload.</td></tr>';
      return;
    }
    tbody.innerHTML = cache.logs.map(function (l) {
      var ts = l.created_at ? new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta'
      }).format(new Date(l.created_at)) : '-';
      var st = l.status || 'success';
      return '<tr>' +
        '<td class="mono">' + esc(ts) + '</td>' +
        '<td>' + esc(l.file_name || '-') + '</td>' +
        '<td class="mono">' + esc(currentUser && l.uploaded_by === currentUser.id ? currentUser.email : (l.uploaded_by || '-')) + '</td>' +
        '<td class="num mono">' + esc(l.row_count != null ? l.row_count : '-') + '</td>' +
        '<td><span class="status-pill mono ' + (st === 'success' ? 'is-ok' : 'is-err') + '">' + esc(st) + '</span></td>' +
        '</tr>';
    }).join('');
  }

  function pickKey(obj, candidates) {
    var keys = Object.keys(obj);
    for (var i = 0; i < candidates.length; i++) {
      var target = candidates[i];
      for (var j = 0; j < keys.length; j++) {
        if (keys[j].trim().toLowerCase() === target) return obj[keys[j]];
      }
    }
    return '';
  }

  // Membaca format buku kerja siklus akuntansi: sheet JURNAL UMUM, AJP, TRANSAKSI
  function readJournalWorkbook(wb) {
    var findSheet = function (re) { return wb.SheetNames.find(function (n) { return re.test(n.trim()); }); };
    var juName = findSheet(/^jurnal umum$/i);
    if (!juName) return null; // bukan format ini, pakai pembaca tabel biasa

    function table(name, needed) {
      var rows = window.XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
      var h = rows.findIndex(function (r) {
        return needed.every(function (re) { return r.some(function (c) { return re.test(String(c).trim()); }); });
      });
      if (h < 0) throw new Error('Judul kolom di sheet "' + name + '" tidak dikenali.');
      var col = function (re) { return rows[h].findIndex(function (c) { return re.test(String(c).trim()); }); };
      return { rows: rows.slice(h + 1), col: col, first: h + 2 };
    }

    // Keterangan transaksi diambil dari sheet TRANSAKSI, dicocokkan per tanggal
    var descByDate = {};
    var trxName = findSheet(/^transaksi$/i);
    if (trxName) {
      var t = table(trxName, [/^tanggal$/i, /transaksi|keterangan/i]);
      var tDate = t.col(/^tanggal$/i), tDesc = t.col(/transaksi|keterangan/i);
      t.rows.forEach(function (r) {
        if (r[tDate] === '' || !r[tDesc]) return;
        var d = toIsoDate(r[tDate]);
        (descByDate[d] = descByDate[d] || []).push(String(r[tDesc]).trim());
      });
    }

    // Peta nama akun -> kode: dari database, lalu dari sheet yang punya kolom Kode & Nama Akun
    var codeByName = {};
    var key = function (n) { return String(n).replace(/\s+/g, ' ').trim().toLowerCase(); };
    cache.accounts.forEach(function (a) { codeByName[key(a.name)] = String(a.code); });
    wb.SheetNames.forEach(function (n) {
      var rows = window.XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' });
      var cc = -1, cn = -1;
      rows.forEach(function (r) {
        var i = r.findIndex(function (c) { return /^kode$/i.test(String(c).trim()); });
        var j = r.findIndex(function (c) { return /^nama akun$/i.test(String(c).trim()); });
        if (i >= 0 && j >= 0) { cc = i; cn = j; }
        else if (cc >= 0 && /^\d+$/.test(String(r[cc]).trim()) && r[cn]) codeByName[key(r[cn])] = String(r[cc]).trim();
      });
    });
    var out = [], used = {};

    function readJournal(name, type) {
      var t = table(name, [/^tanggal$/i, /^deb[ie]t$/i]);
      var cDate = t.col(/^tanggal$/i), cAcc = t.col(/akun/i), cRef = t.col(/^(ref|kode)/i),
          cD = t.col(/^deb[ie]t$/i), cK = t.col(/^kredit$/i);
      var groups = [], cur = null, date = '';
      t.rows.some(function (r, i) {
        if (r.some(function (c) { return /^\s*(jumlah|total)\s*$/i.test(String(c)); })) return true;
        var d = parseNumber(r[cD]), k = parseNumber(r[cK]);
        if (!d && !k) return false;
        var accName = String(r[cAcc] || '').trim();
        var code = String(cRef < 0 ? '' : r[cRef]).trim() || codeByName[key(accName)];
        if (!code) throw new Error('Sheet ' + name + ' baris ' + (t.first + i) + ': kode Ref akun "' + accName + '" kosong.');
        codeByName[key(accName)] = code;
        // transaksi baru: ada tanggal, atau debit muncul lagi setelah kredit
        var hasDate = r[cDate] !== '';
        if (hasDate) date = toIsoDate(r[cDate]);
        if (!cur || hasDate || (d && cur.hasCredit)) { cur = { date: date, lines: [], hasCredit: false }; groups.push(cur); }
        if (k) cur.hasCredit = true;
        cur.lines.push({ kode: code, nama_akun: accName, debit: d, kredit: k });
        return false;
      });

      groups.forEach(function (g, i) {
        var id = (type === 'AJP' ? 'AJP-' : 'T-') + String(i + 1).padStart(2, '0');
        var desc = type === 'AJP'
          ? 'Penyesuaian: ' + g.lines[0].nama_akun
          : ((descByDate[g.date] || []).shift() || 'Jurnal: ' + g.lines[0].nama_akun);
        var key = g.date + desc;
        if (used[key]) desc += ' (' + id + ')';
        used[key] = true;
        g.lines.forEach(function (l) {
          out.push(Object.assign({ id: id, tanggal: g.date, keterangan: desc, type: type, category: type === 'AJP' ? 'AJP' : 'Umum' }, l));
        });
      });
    }

    readJournal(juName, 'REGULAR');
    var ajpName = findSheet(/^(ajp|jurnal penyesuaian)$/i);
    if (ajpName) readJournal(ajpName, 'AJP');
    return out;
  }

  function normalizeRows(rawRows) {
    var lines = [];
    var accMap = {};
    var totalDebit = 0;
    var totalCredit = 0;

    rawRows.forEach(function (row) {
      var code = String(pickKey(row, ['account_code', 'kode', 'kode_akun', 'code'])).trim();
      var name = String(pickKey(row, ['account_name', 'nama_akun', 'nama', 'name'])).trim();
      var date = toIsoDate(pickKey(row, ['date', 'tanggal', 'tgl']));
      var id = String(pickKey(row, ['id'])).trim();
      var type = String(pickKey(row, ['type', 'tipe'])).trim().toUpperCase() === 'AJP' ? 'AJP' : 'REGULAR';
      var ref = String(pickKey(row, ['ref', 'reference', 'no_bukti', 'bukti'])).trim();
      var desc = String(pickKey(row, ['description', 'keterangan', 'uraian', 'memo'])).trim();
      var cat = String(pickKey(row, ['category', 'kategori'])).trim();
      var debit = parseNumber(pickKey(row, ['debit', 'debet']));
      var credit = parseNumber(pickKey(row, ['credit', 'kredit']));

      if (!code && !debit && !credit) return;
      totalDebit += debit;
      totalCredit += credit;

      if (code && !accMap[code]) {
        accMap[code] = { code: code, name: name || code, category: cat || null };
      }
      lines.push({
        id: id || ref || null,
        type: type,
        category: type === 'AJP' ? 'AJP' : (cat || 'Umum'),
        date: date || null,
        ref: ref || null,
        account_code: code,
        account_name: name || code,
        description: desc || '',
        debit: debit,
        credit: credit
      });
    });

    return {
      accounts: Object.values(accMap),
      lines: lines,
      totalDebit: totalDebit,
      totalCredit: totalCredit,
      balanced: lines.length > 0 && Math.abs(totalDebit - totalCredit) < 0.01
    };
  }

  function handleFile(file) {
    setMsg('', false);
    if (!file) return;
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    var reader = new FileReader();

    reader.onload = function (ev) {
      try {
        var raw = [];
        if (ext === 'json') {
          var parsed = JSON.parse(ev.target.result);
          raw = Array.isArray(parsed) ? parsed : (parsed.journal_lines || parsed.lines || []);
        } else {
          if (!window.XLSX) throw new Error('Parser spreadsheet (SheetJS) belum selesai dimuat.');
          var wb = window.XLSX.read(ev.target.result, { type: 'array', raw: ext === 'csv' });
          var sheet = wb.Sheets[wb.SheetNames[0]];
          raw = readJournalWorkbook(wb) || window.XLSX.utils.sheet_to_json(sheet, { defval: '' });
        }

        var norm = normalizeRows(raw);
        if (!norm.lines.length) throw new Error('Tidak ditemukan baris jurnal yang valid pada file ini.');

        staged = {
          fileName: file.name,
          accounts: norm.accounts,
          lines: norm.lines,
          balanced: norm.balanced
        };

        $('previewMeta').textContent = file.name + ' · ' + norm.lines.length + ' baris · ' + norm.accounts.length + ' akun';
        var st = $('previewStatus');
        st.textContent = norm.balanced
          ? 'Seimbang (' + formatRp(norm.totalDebit) + ')'
          : 'Tidak seimbang (D: ' + formatRp(norm.totalDebit) + ' / K: ' + formatRp(norm.totalCredit) + ')';
        st.className = 'status-pill mono ' + (norm.balanced ? 'is-ok' : 'is-err');

        $('previewTableBody').innerHTML = norm.lines.slice(0, 1000).map(function (r) {
          return '<tr>' +
            '<td class="mono">' + esc(r.date || '-') + '</td>' +
            '<td class="mono">' + esc(r.account_code) + '</td>' +
            '<td>' + esc(r.account_name) + '</td>' +
            '<td>' + esc(r.description || '-') + '</td>' +
            '<td class="num mono">' + (r.debit ? formatRp(r.debit) : '-') + '</td>' +
            '<td class="num mono">' + (r.credit ? formatRp(r.credit) : '-') + '</td>' +
            '</tr>';
        }).join('');

        $('syncRpcBtn').disabled = !norm.balanced;
        $('previewWrap').hidden = false;
      } catch (err) {
        staged = null;
        $('previewWrap').hidden = true;
        setMsg(err.message || 'Gagal membaca file.', false);
      }
    };

    if (ext === 'json') reader.readAsText(file);
    else reader.readAsArrayBuffer(file);
  }

  async function syncToSupabase() {
    if (!sb || !staged || !staged.balanced) return;
    var btn = $('syncRpcBtn');
    btn.disabled = true;
    setMsg('', false);

    try {
      var { error } = await sb.rpc('replace_journal_data', {
        p_accounts: staged.accounts,
        p_journal_lines: staged.lines.map(function (r) {
          return {
            id: r.id,
            type: r.type,
            category: r.category,
            date: r.date,
            ref: r.ref,
            account_code: r.account_code,
            description: r.description,
            debit: r.debit,
            credit: r.credit
          };
        }),
        p_file_name: staged.fileName,
        p_uploaded_by: currentUser && currentUser.email ? currentUser.email : 'admin'
      });

      if (error) throw error;

      clearPublicCache();
      setMsg('Sinkronisasi berhasil: ' + staged.lines.length + ' baris jurnal diperbarui.', true);
      staged = null;
      $('previewWrap').hidden = true;
      $('fileInput').value = '';
      await loadAllData();
      toast('Data jurnal berhasil disinkronkan.');
    } catch (err) {
      setMsg('RPC gagal: ' + (err.message || err), false);
      btn.disabled = false;
    }
  }

  function bindEvents() {
    $('themeToggle').addEventListener('click', toggleTheme);
    $('loginThemeToggle').addEventListener('click', toggleTheme);
    $('refreshBtn').addEventListener('click', function () { loadAllData(); toast('Data diperbarui.'); });
    $('accountsSearch').addEventListener('input', renderAccounts);
    $('journalsSearch').addEventListener('input', renderJournals);

    $('accountsTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-save-acc]');
      if (!btn) return;
      saveAccountRow(btn.getAttribute('data-save-acc'), btn.closest('tr'));
    });

    $('journalsTableBody').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-save-jrn]');
      if (!btn) return;
      saveJournalRow(btn.closest('tr'));
    });

    document.querySelectorAll('.nav-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var name = tab.getAttribute('data-tab');
        document.querySelectorAll('.nav-tab').forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        document.querySelectorAll('.tab-panel').forEach(function (p) { p.hidden = p.id !== 'tab-' + name; });
      });
    });

    $('loginForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!sb) { showLogin('Supabase belum dikonfigurasi di ../config.js.'); return; }
      var email = $('loginEmail').value.trim();
      var password = $('loginPassword').value;
      var btn = $('loginBtn');
      btn.disabled = true;
      $('loginError').hidden = true;

      var { data, error } = await sb.auth.signInWithPassword({ email: email, password: password });
      btn.disabled = false;
      if (error) {
        $('loginError').textContent = error.message || 'Email atau kata sandi salah.';
        $('loginError').hidden = false;
        return;
      }
      showApp(data.user);
    });

    $('logoutBtn').addEventListener('click', async function () {
      if (sb) await sb.auth.signOut();
      currentUser = null;
      showLogin('');
    });

    var dz = $('dropzone');
    dz.addEventListener('click', function () { $('fileInput').click(); });
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('fileInput').click(); } });
    dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('is-drag'); });
    dz.addEventListener('dragleave', function () { dz.classList.remove('is-drag'); });
    dz.addEventListener('drop', function (e) {
      e.preventDefault();
      dz.classList.remove('is-drag');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    $('fileInput').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
    });
    $('clearPreviewBtn').addEventListener('click', function () {
      staged = null;
      $('previewWrap').hidden = true;
      $('fileInput').value = '';
      setMsg('', false);
    });
    $('syncRpcBtn').addEventListener('click', syncToSupabase);
  }

  document.addEventListener('DOMContentLoaded', async function () {
    updateClock();
    setInterval(updateClock, 30000);
    applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
    bindEvents();

    if (!sb) {
      $('configAlert').hidden = false;
      showLogin('');
      return;
    }

    var { data } = await sb.auth.getSession();
    if (data && data.session && data.session.user) {
      showApp(data.session.user);
    } else {
      showLogin('');
    }

    sb.auth.onAuthStateChange(function (event, session) {
      if (event === 'SIGNED_OUT') showLogin('');
      else if (event === 'SIGNED_IN' && session && session.user && !currentUser) showApp(session.user);
    });
  });
})();
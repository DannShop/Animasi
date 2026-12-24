(function () {
  'use strict';

  var sb = window.createDsSupabaseClient ? window.createDsSupabaseClient() : null;
  var currentUser = null;
  var cache = { accounts: [], journals: [], logs: [] };
  var staged = null;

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

  function parseNumber(v) {
    if (typeof v === 'number' && !isNaN(v)) return v;
    var s = String(v == null ? '' : v).trim();
    if (!s) return 0;
    s = s.replace(/[^\d.,-]/g, '');
    if (s.indexOf(',') > -1 && s.indexOf('.') > -1) {
      s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (s.indexOf(',') > -1) {
      s = s.replace(',', '.');
    }
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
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
    var icons = document.querySelectorAll('#themeToggle i, #loginThemeToggle i');
    icons.forEach(function (i) { i.setAttribute('data-lucide', iconName); });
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

  function renderAccounts() {
    var q = ($('accountsSearch').value || '').trim().toLowerCase();
    var rows = cache.accounts.filter(function (a) {
      if (!q) return true;
      return String(a.code || a.account_code || '').toLowerCase().includes(q) ||
             String(a.name || a.account_name || '').toLowerCase().includes(q);
    });
    var tbody = $('accountsTableBody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada data akun.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (a) {
      return '<tr>' +
        '<td class="mono">' + esc(a.code || a.account_code) + '</td>' +
        '<td>' + esc(a.name || a.account_name) + '</td>' +
        '<td>' + esc(a.category || a.type || '-') + '</td>' +
        '<td class="mono">' + esc(a.normal_balance || '-') + '</td>' +
        '</tr>';
    }).join('');
  }

  function renderJournals() {
    var q = ($('journalsSearch').value || '').trim().toLowerCase();
    var rows = cache.journals.filter(function (r) {
      if (!q) return true;
      return String(r.account_code || r.code || '').toLowerCase().includes(q) ||
             String(r.description || '').toLowerCase().includes(q) ||
             String(r.ref || r.reference || '').toLowerCase().includes(q);
    });
    var dSum = 0, cSum = 0;
    var tbody = $('journalsTableBody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Belum ada baris jurnal.</td></tr>';
    } else {
      tbody.innerHTML = rows.map(function (r) {
        var d = Number(r.debit) || 0;
        var c = Number(r.credit) || 0;
        dSum += d;
        cSum += c;
        return '<tr>' +
          '<td class="mono">' + esc(r.date || '-') + '</td>' +
          '<td class="mono">' + esc(r.ref || r.reference || '-') + '</td>' +
          '<td class="mono">' + esc(r.account_code || r.code || '-') + '</td>' +
          '<td>' + esc(r.description || '-') + '</td>' +
          '<td class="num mono">' + (d ? formatRp(d) : '-') + '</td>' +
          '<td class="num mono">' + (c ? formatRp(c) : '-') + '</td>' +
          '</tr>';
      }).join('');
    }
    $('journalFooterDebit').textContent = formatRp(dSum);
    $('journalFooterCredit').textContent = formatRp(cSum);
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
        '<td class="mono">' + esc(l.uploaded_by || '-') + '</td>' +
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

  function normalizeRows(rawRows) {
    var lines = [];
    var accMap = {};
    var totalDebit = 0;
    var totalCredit = 0;

    rawRows.forEach(function (row) {
      var code = String(pickKey(row, ['account_code', 'kode', 'kode_akun', 'code'])).trim();
      var name = String(pickKey(row, ['account_name', 'nama_akun', 'nama', 'name'])).trim();
      var date = String(pickKey(row, ['date', 'tanggal', 'tgl'])).trim();
      var ref = String(pickKey(row, ['ref', 'reference', 'no_bukti', 'bukti'])).trim();
      var desc = String(pickKey(row, ['description', 'keterangan', 'uraian', 'memo'])).trim();
      var cat = String(pickKey(row, ['category', 'tipe', 'type', 'kategori'])).trim();
      var debit = parseNumber(pickKey(row, ['debit', 'debet']));
      var credit = parseNumber(pickKey(row, ['credit', 'kredit']));

      if (!code && !debit && !credit) return;
      totalDebit += debit;
      totalCredit += credit;

      if (code && !accMap[code]) {
        accMap[code] = { code: code, name: name || code, category: cat || null };
      }
      lines.push({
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
          var wb = window.XLSX.read(ev.target.result, { type: 'array' });
          var sheet = wb.Sheets[wb.SheetNames[0]];
          raw = window.XLSX.utils.sheet_to_json(sheet, { defval: '' });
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

        $('previewTableBody').innerHTML = norm.lines.slice(0, 50).map(function (r) {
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
      // Pastikan nama parameter p_* sesuai dengan signature SQL replace_journal_data kamu
      var { error } = await sb.rpc('replace_journal_data', {
        p_accounts: staged.accounts,
        p_journal_lines: staged.lines.map(function (r) {
          return {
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

    document.querySelectorAll('.nav-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var name = tab.getAttribute('data-tab');
        document.querySelectorAll('.nav-tab').forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        document.querySelectorAll('.tab-panel').forEach(function (p) { p.hidden = p.id !== 'tab-' + name; });
      });
    });

    $('loginForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!sb) { showLogin('Supabase belum dikonfigurasi di ../supabase-config.js.'); return; }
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
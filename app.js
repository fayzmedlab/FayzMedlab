/* =====================================================================
   KLINIKA — LABORATORIYA va UTT  ·  sayt (GitHub Pages + Supabase)  v3.0
   Bu fayl saytning butun ishini bajaradi. Sozlash: config.js
   ===================================================================== */
(function () {
'use strict';

/* ---------------- sozlama va ulanish ---------------- */
var CFG = window.KLINIKA || {};
var sozlangan = CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && CFG.SUPABASE_URL.indexOf('XXXX') < 0 && window.supabase;
var sb = sozlangan ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { lock: async function (n, t, fn) { return await fn(); } } }) : null;
var ME = null;          // joriy xodim (men() funksiyasidan)
var TIMER = null;       // sahifani avtomatik yangilash
var APP = document.getElementById('app');
var OZGARGAN = false;   // saqlanmagan o'zgarish bor (natija, sozlama)
var CHIZILGAN = '';     // oxirgi chizilgan sahifa manzili
var QAYT = null;        // saqlanmagan o'zgarishda orqaga qaytish uchun

/* ---------------- yordamchi funksiyalar ---------------- */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function pul(n) { return Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/\s/g, ' '); }
function num(v) { return parseInt(String(v == null ? '' : v).replace(/\D/g, ''), 10) || 0; }
function yosh(y) { var n = (ME ? Number(String(ME.bugun).slice(0, 4)) : new Date().getFullYear()) - Number(y); return y && n >= 0 && n < 130 ? n : ''; }
function telf(t) {
  var d = String(t || '').replace(/\D/g, '');
  return d.length === 12 && d.indexOf('998') === 0 ? '+998 ' + d.slice(3, 5) + ' ' + d.slice(5, 8) + ' ' + d.slice(8, 10) + ' ' + d.slice(10) : (t || '');
}
function jinsN(j) { return { E: 'Erkak', A: 'Ayol' }[j] || ''; }
var OYLAR = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
var HAFTA = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
function sanaF(s) {
  if (!s) return '';
  var p = String(s).slice(0, 10).split('-');
  return Number(p[2]) + '-' + OYLAR[Number(p[1]) - 1] + ', ' + p[0];
}
function kunQosh(s, n) {
  var d = new Date(String(s).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function bugun() { return ME ? String(ME.bugun).slice(0, 10) : new Date().toISOString().slice(0, 10); }
function vaqtF(ts) { if (!ts) return ''; var d = new Date(ts); return isNaN(d) ? String(ts) : d.toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' }).slice(0, 17); }
function chegara(q, m, jins) {
  q = String(q || '').trim(); if (!/^-?\d+([.,]\d+)?$/.test(q)) return '';
  var v = parseFloat(q.replace(',', '.')); m = String(m || '').replace(/,/g, '.').trim();
  // jinsga qarab: «Erkak: 53–97; Ayol: 44–80»
  var jr = jins === 'E' ? /erkak[^:;]*:\s*([\d.]+)\s*[-–—]\s*([\d.]+)/i : (jins === 'A' ? /ayol[^:;]*:\s*([\d.]+)\s*[-–—]\s*([\d.]+)/i : null);
  var r = jr && m.match(jr); if (r) return v > parseFloat(r[2]) ? '↑' : (v < parseFloat(r[1]) ? '↓' : '');
  r = m.match(/^([\d.]+)\s*[-–—]\s*([\d.]+)/); if (r) return v > parseFloat(r[2]) ? '↑' : (v < parseFloat(r[1]) ? '↓' : '');
  r = m.match(/^(?:<|≤|до)\s*([\d.]+)/); if (r) return v > parseFloat(r[1]) ? '↑' : '';
  r = m.match(/^(?:>|≥)\s*([\d.]+)/); if (r) return v < parseFloat(r[1]) ? '↓' : '';
  return '';
}
var HOLAT = { bekor: ['Bekor qilingan', 'r'], berildi: ['Natija berildi', 'g'], tayyor: ['Tayyor — berish kerak', 'y'] };
function holat(b) {
  var h = HOLAT[b.hkod] || ['Jarayonda · ' + b.tayyor + '/' + b.soni, 'o'];
  return '<span class="tag ' + h[1] + '">' + esc(h[0]) + '</span>';
}
function huquq(p) {
  if (!ME || !ME.faol) return false;
  if (ME.admin) return true;
  return p !== 'admin' && !!ME['p_' + p];
}
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function debounce(fn, ms) { var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); }; }

var ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', plus: 'M12 5v14M5 12h14',
  flask: 'M9 3h6M10 3v6.5L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9.5V3M7.5 15h9', wave: 'M2 12h3l3-7 4 14 3-9 2 4h5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', cash: 'M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 12h.01M18 12h.01',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', chart: 'M3 3v18h18M7 15l4-4 3 3 6-7',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
  receipt: 'M5 2v20l2.5-1.5L10 22l2-1.5 2 1.5 2.5-1.5L19 22V2l-2.5 1.5L14 2l-2 1.5L10 2 7.5 3.5zM9 8h6M9 12h6M9 16h4',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  key: 'M15.5 7.5 19 4m2-2-2 2m0 0 3 3-3.5 3.5-3-3M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  printer: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  check: 'M20 6 9 17l-5-5', x: 'M18 6 6 18M6 6l12 12',
  steth: 'M5 3H4a1 1 0 0 0-1 1v5a5 5 0 0 0 10 0V4a1 1 0 0 0-1-1h-1M8 14v1a6 6 0 0 0 12 0v-3M20 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2', menu: 'M3 6h18M3 12h18M3 18h18',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  arrow: 'M5 12h14M13 6l6 6-6 6', back: 'M19 12H5M11 18l-6-6 6-6', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
  text: 'M4 7V4h16v3M9 20h6M12 4v16', wallet: 'M20 7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4z',
  box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', undo: 'M3 7v6h6M3 13a9 9 0 1 0 3-7.7L3 9',
  truck: 'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  trend: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
  db: 'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3zM4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  card: 'M3 5h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM1 10h22', bank: 'M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-7 10 7z',
  calc: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01',
  circle: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', cok: 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14l-3-3',
  minus: 'M5 12h14', tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01'
};
var TURI_M = { naqd: 'Naqd', karta: 'Karta', otkazma: "O'tkazma" }, TURI_I = { naqd: 'cash', karta: 'card', otkazma: 'bank' };
function turiMatn(t) { return TURI_M[t] || TURI_M.naqd; }
function turiN(t) { t = TURI_M[t] ? t : 'naqd'; return ic(TURI_I[t], 16) + ' ' + TURI_M[t]; }
function turiSeg(nom, tanlangan) {
  return '<div class="seg seg3">' + ['naqd', 'karta', 'otkazma'].map(function (t) {
    return '<input type="radio" name="' + nom + '" value="' + t + '" id="' + nom + '_' + t + '"' + (t === (tanlangan || 'naqd') ? ' checked' : '') +
      '><label for="' + nom + '_' + t + '">' + turiN(t) + '</label>';
  }).join('') + '</div>';
}
function turiOl(nom, el) { var r = $('input[name="' + nom + '"]:checked', el); return r ? r.value : 'naqd'; }

/* ---------------- grafiklar (SVG, tashqi kutubxonasiz) ---------------- */
var RANGLAR = ['#3355ff', '#0e9384', '#7a5af8', '#f79009', '#ee46bc', '#12b76a', '#f04438', '#667085', '#06aed4', '#a15c07'];
function qisqaPul(v) { return v >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '') + ' mln' : (v >= 1e4 ? Math.round(v / 1e3) + ' ming' : String(Math.round(v))); }
function chiziqGrafik(labels, values, h) {
  var w = 640; h = h || 220; var pl = 56, pr = 14, pt = 14, pb = 30;
  var mx = Math.max.apply(null, values.concat([1]));
  var st = Math.pow(10, Math.max(0, String(Math.floor(mx)).length - 1)), top = Math.ceil(mx / st) * st;
  var n = Math.max(1, values.length - 1);
  var xs = values.map(function (v, i) { return pl + i * (w - pl - pr) / n; });
  var ys = values.map(function (v) { return pt + (h - pt - pb) * (1 - v / top); });
  var o = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img">';
  for (var i = 0; i < 5; i++) {
    var y = pt + (h - pt - pb) * i / 4;
    o += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#eef0f4"/><text x="' + (pl - 8) + '" y="' + (y + 4) +
      '" font-size="11" fill="#98a2b3" text-anchor="end">' + qisqaPul(top * (1 - i / 4)) + '</text>';
  }
  if (values.length) {
    var pts = xs.map(function (x, i) { return x.toFixed(1) + ',' + ys[i].toFixed(1); }).join(' ');
    o += '<defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3355ff" stop-opacity=".22"/><stop offset="1" stop-color="#3355ff" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon points="' + xs[0].toFixed(1) + ',' + (h - pb) + ' ' + pts + ' ' + xs[xs.length - 1].toFixed(1) + ',' + (h - pb) + '" fill="url(#lg)"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="#3355ff" stroke-width="2.5" stroke-linejoin="round"/>';
    var har = Math.max(1, Math.floor(values.length / 10));
    values.forEach(function (v, i) {
      o += '<circle cx="' + xs[i].toFixed(1) + '" cy="' + ys[i].toFixed(1) + '" r="4" fill="#fff" stroke="#3355ff" stroke-width="2"><title>' + esc(labels[i]) + ': ' + pul(v) + " so'm</title></circle>";
      if (i % har === 0 || i === values.length - 1) o += '<text x="' + xs[i].toFixed(1) + '" y="' + (h - 8) + '" font-size="11" fill="#667085" text-anchor="middle">' + esc(labels[i]) + '</text>';
    });
  }
  return o + '</svg>';
}
function aylanaGrafik(items, size) {
  size = size || 190;
  var jami = items.reduce(function (s, x) { return s + Number(x[1]); }, 0);
  if (jami <= 0) return '<p class="muted sm">Hali ma\'lumot yo\'q</p>';
  var r = 70, c = size / 2, a0 = -Math.PI / 2;
  var o = '<svg class="chart" viewBox="0 0 ' + size + ' ' + size + '" style="max-width:' + size + 'px;margin:0 auto">';
  items.forEach(function (it, i) {
    var f = it[1] / jami, a1 = a0 + f * 2 * Math.PI, col = RANGLAR[i % RANGLAR.length];
    if (f >= 0.9999) o += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="26"/>';
    else o += '<path d="M' + (c + r * Math.cos(a0)).toFixed(2) + ',' + (c + r * Math.sin(a0)).toFixed(2) + ' A' + r + ',' + r + ' 0 ' + (f > 0.5 ? 1 : 0) +
      ' 1 ' + (c + r * Math.cos(a1)).toFixed(2) + ',' + (c + r * Math.sin(a1)).toFixed(2) + '" fill="none" stroke="' + col + '" stroke-width="26"><title>' +
      esc(it[0]) + ': ' + pul(it[1]) + '</title></path>';
    a0 = a1;
  });
  o += '<text x="' + c + '" y="' + (c - 2) + '" text-anchor="middle" font-size="12" fill="#667085">Jami</text><text x="' + c + '" y="' + (c + 16) +
    '" text-anchor="middle" font-size="14" font-weight="700" fill="#101828">' + qisqaPul(jami) + '</text></svg>';
  return o + '<div class="legend">' + items.map(function (it, i) {
    return '<span><i style="background:' + RANGLAR[i % RANGLAR.length] + '"></i>' + esc(it[0]) + ' — ' + Math.round(it[1] / jami * 100) + '%</span>';
  }).join('') + '</div>';
}
function topVaBoshqa(rows, nomK, qK, n) {
  var a = rows.slice(0, n).map(function (r) { return [r[nomK], Number(r[qK]) || 0]; });
  var qolgan = rows.slice(n).reduce(function (s, r) { return s + (Number(r[qK]) || 0); }, 0);
  if (qolgan > 0) a.push(['Boshqalar', qolgan]);
  return a;
}
function ic(n, s) {
  s = s || 18;
  return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICONS[n] || '') + '"/></svg>';
}

/* ---------------- xabarlar ---------------- */
function toast(msg, tur) {
  var box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  var m = document.createElement('div');
  m.className = 'msg ' + (tur || 'ok'); m.textContent = msg;
  m.addEventListener('click', function () { m.remove(); });
  box.appendChild(m);
  var t = tur === 'xato' ? 9000 : (tur === 'ogoh' ? 9000 : 4500);
  setTimeout(function () { m.remove(); }, t);
}
function xatoMatn(e) {
  var m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(m)) return "Internet bilan aloqa yo'q. Internetni tekshirib, qayta urinib ko'ring.";
  if (/jwt expired|invalid jwt|refresh token|not authenticated|permission denied/i.test(m)) return 'Sessiya tugagan. Qaytadan kiring.';
  if (/invalid login credentials/i.test(m)) return "Email yoki parol noto'g'ri.";
  if (/email not confirmed/i.test(m)) return 'Hisob hali tasdiqlanmagan. Administrator «Xodimlar» bo\'limida uni faollashtirishi kerak.';
  if (/user already registered|already been registered/i.test(m)) return 'Bu email bilan hisob allaqachon bor.';
  if (/password should be at least/i.test(m)) return "Parol kamida 6 belgidan iborat bo'lsin.";
  if (/rate limit/i.test(m)) return "Juda ko'p urinish. Bir necha daqiqadan keyin qayta urining.";
  if (/unable to validate email|invalid email|email address .* is invalid/i.test(m)) return "Email manzili noto'g'ri yozilgan.";
  return m;
}

/* ---------------- bazaga murojaat ---------------- */
async function rpc(nom, params) {
  var r = await Promise.race([sb.rpc(nom, params || {}),
    new Promise(function (_, no) { setTimeout(function () { no(new Error("Server javob bermadi. Internetni tekshirib, «Qayta urinish»ni bosing.")); }, 20000); })]);
  if (r.error) {
    var m = xatoMatn(r.error);
    if (m.indexOf('Sessiya tugagan') === 0) { setTimeout(chiqish, 1500); }
    throw new Error(m);
  }
  return r.data;
}
/* tugma bosilganda: kutish holati + xatoni ko'rsatish */
async function bajar(btn, fn, okMsg) {
  if (btn) { if (btn.disabled) return; btn.disabled = true; }
  try {
    var r = await fn();
    if (okMsg) toast(okMsg, 'ok');
    return r;
  } catch (e) {
    toast(xatoMatn(e), 'xato');
    throw e;
  } finally {
    if (btn) btn.disabled = false;
  }
}
function jim(p) { if (p && p.catch) p.catch(function () {}); }

/* ---------------- chop etish (yashirin oyna orqali) ---------------- */
function chopEt(html) {
  var f = document.getElementById('prf');
  if (f) f.remove();
  f = document.createElement('iframe'); f.id = 'prf';
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.appendChild(f);
  f.onload = function () { try { trTugun(f.contentDocument.body); } catch (e) {} setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast("Chop etib bo'lmadi: " + e.message, 'xato'); } }, 250); };
  f.srcdoc = html;
}

/* ---------------- kirish / chiqish ---------------- */
async function chiqish() {
  try { await sb.auth.signOut(); } catch (e) { /* baribir chiqamiz */ }
  ME = null; location.hash = '#/'; kirishSahifasi();
}

function kirishSahifasi(rejim, nom) {
  clearInterval(TIMER);
  document.body.className = 'auth';
  var kn = esc(nom || CFG.KLINIKA_NOMI || 'Klinika');
  APP.innerHTML =
    '<section class="lside"><div class="feat"><span>' + ic('flask', 16) + ' Laboratoriya</span><span>' + ic('wave', 16) + ' UTT</span><span>' + ic('cash', 16) + ' Kassa</span></div>' +
    '<div><h1>' + kn + '</h1><p>Bemorlarni qabul qilish, tahlil natijalari va kassa — bitta oddiy dasturda.</p></div>' +
    '<p class="sm" style="opacity:.6">Har bir xodim o\'z hisobi bilan kiradi</p></section>' +
    '<main><div class="login"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:18px"><img src="logo.png" alt="" class="llogo">' + yozuvTugma('yozuv2') + '</div>' + (rejim === 'royxat'
      ? '<h1>Ro\'yxatdan o\'tish</h1><p class="sub" style="margin-bottom:18px">Bu sahifa faqat <b>birinchi marta</b>, administrator uchun. Xodimlarni keyin administrator o\'zi qo\'shadi.</p>' +
        '<form id="lf"><label>Ismingiz</label><input name="ism" required placeholder="Masalan: Ustoz">' +
        '<label>Email</label><input name="email" type="email" required autocomplete="username">' +
        '<label>Parol (kamida 6 belgi)</label><input name="parol" type="password" required minlength="6" autocomplete="new-password">' +
        '<button>Ro\'yxatdan o\'tish ' + ic('arrow') + '</button></form><div class="alt"><a id="sw">← Kirish sahifasiga qaytish</a></div>'
      : '<h1>Xush kelibsiz</h1><p class="sub" style="margin-bottom:22px">Email va parolingizni kiriting</p>' +
        '<form id="lf"><label>Email</label><input name="email" type="email" required autofocus autocomplete="username">' +
        '<label>Parol</label><input name="parol" type="password" required autocomplete="current-password">' +
        '<button>Kirish ' + ic('arrow') + '</button></form>' +
        '<button type="button" class="g orn" id="orn" hidden style="margin-top:12px;width:100%">' + ic('download', 16) + ' Kompyuter / telefonga ilova qilib o\'rnatish</button>' +
        '<div class="alt" id="altb" hidden>Birinchi marta o\'rnatyapsizmi? <a id="sw">Administrator sifatida ro\'yxatdan o\'ting</a></div>') +
    '</div></main><div id="toasts"></div>';
  $('#yozuv2').onclick = yozuvAlmash; ornTugma($('#orn'));
  if ($('#sw')) $('#sw').onclick = function () { kirishSahifasi(rejim === 'royxat' ? '' : 'royxat', nom); };
  // «Ro'yxatdan o'tish» havolasi faqat tizimda hali administrator yo'q paytda ko'rinadi
  if (!rejim && sb) jim(sb.rpc('birinchi_marta').then(function (r) { var b = $('#altb'); if (b && r.data === true) b.hidden = false; }));
  $('#lf').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, btn = $('button', f);
    jim(bajar(btn, async function () {
      var email = f.email.value.trim().toLowerCase(), parol = f.parol.value;
      if (rejim === 'royxat') {
        var r = await sb.auth.signUp({ email: email, password: parol, options: { data: { ism: f.ism.value.trim() } } });
        if (r.error) throw r.error;
        if (!r.data.session) {
          throw new Error("Hisob yaratildi, lekin Supabase email tasdiqlashni so'rayapti. Supabase → Authentication → Sign In / Providers → Email bo'limida «Confirm email» ni o'chiring, so'ng shu yerdan kiring.");
        }
      } else {
        var s = await sb.auth.signInWithPassword({ email: email, password: parol });
        if (s.error) throw s.error;
      }
      await boshlash();
    }));
  });
  if (!nom && sb) jim(sb.rpc('klinika_nomi').then(function (r) { if (r.data && r.data !== 'Klinika') { var h = $('.lside h1'); if (h) h.textContent = r.data; } }));
}

function sozlanmaganSahifa() {
  document.body.className = 'auth';
  APP.innerHTML = '<main style="grid-column:1/-1"><div class="card cfgbox"><h1>Sayt hali sozlanmagan</h1>' +
    '<p>GitHub\'dagi <code>config.js</code> fayliga Supabase loyihangizning manzili (<b>Project URL</b>) va kalitini (<b>anon / publishable key</b>) yozing.</p>' +
    '<p class="muted">Supabase → Project Settings → API (yoki «Connect» tugmasi). Batafsil: QOLLANMA.md</p>' +
    (window.supabase ? '' : '<div class="msg xato">Supabase kutubxonasi yuklanmadi — internetni tekshiring.</div>') + '</div></main>';
}

/* ---------------- asosiy oyna (yon menyu) ---------------- */
function navLink(href, icon, txt, badge) {
  return '<a href="' + href + '" data-nav="' + href + '">' + ic(icon) + '<span>' + esc(txt) + '</span>' +
    (badge ? '<em class="bdg">' + badge + '</em>' : '') + '</a>';
}
function rollar() {
  if (ME.admin) return 'Administrator';
  return [ME.p_qabul ? 'Qabul' : '', ME.p_lab ? 'Laboratoriya' : '', ME.p_utt ? 'UTT' : ''].filter(Boolean).join(' · ');
}
function qobiq() {
  var k = ME.klinika || {};
  document.title = k.nom || 'Klinika';
  document.body.className = 'app';
  var foizli = Number(ME.lab_foiz) > 0 || Number(ME.utt_foiz) > 0;
  APP.innerHTML =
    '<header class="mtop np"><button type="button" class="ib" id="menu" aria-label="Menyu">' + ic('menu', 22) + '</button><b>' + esc(k.nom) + '</b>' +
    (huquq('qabul') ? '<a class="btn sm" href="#/qabul">' + ic('plus', 16) + ' Qabul</a>' : '') + '</header>' +
    '<aside id="side">' +
      '<a class="brand" href="#/"><img class="logo" src="icon-192.png" alt=""><span><b>' + esc(k.nom) + '</b><small>Laboratoriya · UTT</small></span></a>' +
      '<button type="button" class="g sm orn" id="orn" hidden>' + ic('download', 15) + ' Ilova qilib o\'rnatish</button>' +
      (huquq('qabul') ? '<a class="cta" href="#/qabul">' + ic('plus') + ' Yangi qabul <kbd>F2</kbd></a>' : '') +
      '<form class="gsrch" id="gs"><input id="gq" placeholder="Bemor qidirish  ( / )" autocomplete="off">' + ic('search', 16) + '</form>' +
      '<nav class="nav" id="nav">' +
        navLink('#/', 'home', 'Bosh sahifa') + navLink('#/buyurtmalar', 'list', 'Buyurtmalar') +
        (huquq('lab') ? navLink('#/lab', 'flask', 'Laboratoriya', ME.nav && ME.nav.lab) : '') +
        (huquq('utt') ? navLink('#/utt', 'wave', 'UTT', ME.nav && ME.nav.utt) : '') +
        navLink('#/bemorlar', 'users', 'Bemorlar') +
        navLink('#/ombor', 'box', 'Ombor (reagentlar)', ME.nav && ME.nav.ombor) +
        (huquq('qabul') ? '<div class="gl">Pul</div>' + navLink('#/kassa', 'cash', 'Kassa') + navLink('#/qarzdorlar', 'alert', 'Qarzdorlar') : '') +
        (foizli ? navLink('#/mening', 'wallet', 'Mening ulushim') : '') +
        (huquq('admin') ? '<div class="gl">Boshqaruv</div>' + navLink('#/hisobot', 'chart', 'Hisobotlar') + navLink('#/maosh', 'wallet', 'Xodimlar oyligi') + navLink('#/xarajatlar', 'receipt', 'Xarajatlar') +
          navLink('#/sozlamalar', 'sliders', 'Sozlamalar') + navLink('#/jurnal', 'book', 'Jurnal') : '') +
        '<div class="gl">Yordam</div>' + navLink('#/yordam', 'help', "Qo'llanma va yordam") +
      '</nav>' +
      '<div class="me"><div class="who"><div class="av">' + esc((ME.ism || ME.email || '?').charAt(0).toUpperCase()) + '</div><div><b>' + esc(ME.ism || ME.email) +
        '</b><small>' + esc(rollar()) + '</small></div></div>' +
        '<div class="row3"><button type="button" class="g sm" id="bigtxt" title="Yozuvni kattalashtirish">' + ic('text', 15) + ' Aa</button>' +
        yozuvTugma('yozuv') + '<a class="btn g sm" href="#/parol">' + ic('key', 15) + ' Parol</a><button type="button" class="g sm" id="logout">' + ic('logout', 15) + ' Chiqish</button></div></div>' +
    '</aside>' +
    '<main><div id="toasts"></div><div id="view"></div></main>' +
    '<a class="fab np" href="#/yordam" title="Yordam kerakmi?">' + ic('help', 24) + '</a>';
  $('#logout').onclick = function () { if (confirm('Tizimdan chiqasizmi?')) chiqish(); };
  ornTugma($('#orn'));
  $('#yozuv').onclick = yozuvAlmash;
  $('#menu').onclick = function () { document.body.classList.toggle('menu'); };
  $('#bigtxt').onclick = function () { var on = document.body.classList.toggle('katta'); try { localStorage.setItem('katta', on ? '1' : '0'); } catch (e) {} };
  try { if (localStorage.getItem('katta') === '1') document.body.classList.add('katta'); } catch (e) {}
  bemorTaklif($('#gq'), function (b) { location.hash = '#/bemor/' + b.id; });
  $('#gs').addEventListener('submit', function (e) { e.preventDefault(); location.hash = '#/bemorlar?q=' + encodeURIComponent($('#gq').value.trim()); });
}
function navYangila() {
  var h = location.hash.split('?')[0] || '#/';
  $$('#nav a').forEach(function (a) {
    var n = a.getAttribute('data-nav');
    var on = n === '#/' ? (h === '#/' || h === '') : (h === n || h.indexOf(n + '/') === 0 ||
      (n === '#/buyurtmalar' && h.indexOf('#/b/') === 0) || (n === '#/bemorlar' && h.indexOf('#/bemor/') === 0) ||
      (n === '#/lab' && /^#\/natija\/\d+\/lab/.test(h)) || (n === '#/utt' && /^#\/natija\/\d+\/utt/.test(h)) ||
      (n === '#/sozlamalar' && /^#\/(xizmat|xodim)\//.test(h)) || (n === '#/ombor' && h.indexOf('#/kirim') === 0));
    a.classList.toggle('on', on);
  });
  document.body.classList.remove('menu');
}
function badgeYangila() {
  ['lab', 'utt', 'ombor'].forEach(function (b) {
    var a = $('#nav a[data-nav="#/' + b + '"]'); if (!a || !ME.nav) return;
    var em = $('.bdg', a), n = ME.nav[b];
    if (n && !em) { em = document.createElement('em'); em.className = 'bdg'; a.appendChild(em); }
    if (em) { if (n) em.textContent = n; else em.remove(); }
  });
}

/* bemor qidirish takliflari (yon menyu, qabul, bemorlar sahifasi) */
function bemorTaklif(inp, tanlash) {
  var box = document.createElement('div'), act = -1, joriy = [];
  box.className = 'sug'; inp.parentNode.style.position = 'relative'; inp.parentNode.appendChild(box);
  var izla = debounce(async function () {
    var v = inp.value.trim(); act = -1;
    if (v.length < 2) { box.innerHTML = ''; return; }
    try { joriy = await rpc('bemor_qidir', { p_q: v }); } catch (e) { return; }
    if (inp.value.trim() !== v) return;
    box.innerHTML = joriy.map(function (b, i) {
      return '<div class="si" data-i="' + i + '"><b>' + esc(b.fio) + '</b><span>' + esc(telf(b.telefon)) +
        (b.tug_yil ? ' · ' + yosh(b.tug_yil) + ' yosh' : '') + '</span></div>';
    }).join('');
  }, 180);
  inp.addEventListener('input', izla);
  box.addEventListener('mousedown', function (e) {
    var si = e.target.closest('.si'); if (!si || si.dataset.i == null) return;
    e.preventDefault(); box.innerHTML = ''; tanlash(joriy[+si.dataset.i]);
  });
  inp.addEventListener('keydown', function (e) {
    var it = $$('.si', box); if (!it.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length;
      it.forEach(function (x, i) { x.classList.toggle('act', i === act); });
    }
    if (e.key === 'Enter' && act >= 0) { e.preventDefault(); box.innerHTML = ''; tanlash(joriy[act]); }
  });
  inp.addEventListener('blur', function () { setTimeout(function () { box.innerHTML = ''; }, 150); });
  return box;
}

/* ---------------- sahifalar yo'riqnomasi (router) ---------------- */
var VIEWS = {};      // pastda to'ldiriladi
var RUXSAT = { maosh: 'admin', qabul: 'qabul', kassa: 'qabul', qarzdorlar: 'qabul', lab: 'lab', utt: 'utt', hisobot: 'admin', xarajatlar: 'admin',
               sozlamalar: 'admin', xizmat: 'admin', xodim: 'admin', jurnal: 'admin', kirim: 'lab' };

async function yonalish() {
  if (!ME) return;
  clearInterval(TIMER); TIMER = null;
  var h = location.hash.replace(/^#\/?/, '');
  var qm = h.indexOf('?'), q = new URLSearchParams(qm >= 0 ? h.slice(qm + 1) : '');
  var parts = (qm >= 0 ? h.slice(0, qm) : h).split('/').filter(Boolean);
  var nom = parts[0] || 'bosh';
  if (ME.majbur && nom !== 'parol') { location.hash = '#/parol'; return; }
  var V = document.getElementById('view');
  if (!V) return;
  var shu = location.hash === CHIZILGAN; CHIZILGAN = location.hash; OZGARGAN = false;
  navYangila();
  if (RUXSAT[nom] && !huquq(RUXSAT[nom])) { V.innerHTML = xatoBlok("Sizda bu bo'lim uchun ruxsat yo'q. Kerak bo'lsa administratorga ayting."); return; }
  var fn = VIEWS[nom];
  if (!fn) { V.innerHTML = xatoBlok('Sahifa topilmadi.'); return; }
  var y = window.scrollY;
  if (!shu) { V.innerHTML = '<div class="ldg"><div class="spin"></div> Yuklanmoqda…</div>'; window.scrollTo(0, 0); }
  try {
    await fn(V, parts.slice(1), q);
    if (shu) window.scrollTo(0, y);
  } catch (e) {
    V.innerHTML = xatoBlok(xatoMatn(e), true);
  }
  // menyudagi raqamlarni (kutayotganlar) yangilab qo'yamiz
  jim(rpc('men').then(function (m) { if (m) { ME = m; badgeYangila(); } }));
}
function xatoBlok(matn, qayta) {
  return '<div class="card" style="max-width:560px;margin:50px auto;text-align:center;padding:34px"><p style="font-size:17px">' + esc(matn) +
    '</p><div class="row" style="justify-content:center">' + (qayta ? '<button class="auto" onclick="location.reload()">Qayta urinish</button>' : '') +
    '<a class="btn g auto" href="#/">Bosh sahifa</a></div></div>';
}
var OXIRGI_FAOL = 0;
['keydown', 'input', 'change', 'paste'].forEach(function (e) { document.addEventListener(e, function () { OXIRGI_FAOL = Date.now(); }, true); });
/* foydalanuvchi hozir nimadir yozyaptimi yoki yozib bo'lmagan maydon bormi? — shunda sahifani tegmaymiz */
function bandmi(V) {
  if (OZGARGAN || Date.now() - OXIRGI_FAOL < 20000) return true;
  var a = document.activeElement;
  if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'button' && a.type !== 'submit') return true;
  var els = V.querySelectorAll('input,textarea,select');
  for (var i = 0; i < els.length; i++) {
    var e = els[i], t = e.type;
    if (t === 'hidden' || t === 'button' || t === 'submit') continue;
    if (t === 'checkbox' || t === 'radio') { if (e.checked !== e.defaultChecked) return true; }
    else if (e.tagName === 'SELECT') { for (var k = 0; k < e.options.length; k++) if (e.options[k].selected !== e.options[k].defaultSelected) return true; }
    else if (e.value !== e.defaultValue) return true;
  }
  return false;
}
function yangilab(V, fn, soniya) {
  clearInterval(TIMER);
  TIMER = setInterval(function () {
    if (document.hidden || !document.body.contains(V) || bandmi(V)) return;
    jim(fn());
  }, soniya * 1000);
}

/* ---------------- ishga tushish ---------------- */
async function boshlash() {
  var m = await rpc('men');
  if (!m) { await sb.auth.signOut(); throw new Error('Profil topilmadi. Qaytadan kiring.'); }
  ME = m;
  if (!ME.faol) {
    document.body.className = 'auth';
    APP.innerHTML = '<main style="grid-column:1/-1"><div class="card cfgbox" style="text-align:center"><h1>Hisobingiz yaratildi ✓</h1>' +
      '<p style="font-size:17px">Endi <b>administrator</b> sizni «Sozlamalar → Xodimlar» bo\'limida faollashtirishi kerak.</p>' +
      '<p class="muted">' + esc(ME.email) + '</p><div class="row" style="justify-content:center"><button class="auto" onclick="location.reload()">Tekshirish</button>' +
      '<button class="g auto" id="lo">Chiqish</button></div></div></main><div id="toasts"></div>';
    $('#lo').onclick = chiqish;
    return;
  }
  qobiq();
  await yonalish();
  avtoZaxira();
}
/* administrator har kuni birinchi kirganda zaxira fayli o'zi yuklab olinadi (Sozlamalar → Qoidalar) */
function avtoZaxira() {
  if (!ME || !ME.admin || ME.klinika.auto_zaxira !== '1' || String(ME.klinika.oxirgi_zaxira || '') === bugun()) return;
  setTimeout(function () {
    jim(zaxiraYukla().then(function () {
      ME.klinika.oxirgi_zaxira = bugun();
      toast("Bugungi zaxira avtomatik yuklab olindi («Yuklab olinganlar» papkasida). Uni fleshka yoki Telegramga saqlab qo'ying.", 'ok');
    }).catch(function (e) { toast('Avtomatik zaxira olinmadi: ' + xatoMatn(e), 'ogoh'); }));
  }, 2500);
}

window.addEventListener('hashchange', function () {
  if (QAYT === location.hash) { QAYT = null; return; }
  if (OZGARGAN && CHIZILGAN && !confirm("Saqlanmagan o'zgarishlar bor. Saqlamasdan chiqasizmi?")) {
    QAYT = CHIZILGAN; history.replaceState(null, '', CHIZILGAN); QAYT = null; return;
  }
  jim(yonalish());
});
window.addEventListener('beforeunload', function (e) { if (OZGARGAN) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('online', function () { var o = $('.offline'); if (o) o.remove(); });
window.addEventListener('offline', function () {
  if (!$('.offline')) { var d = document.createElement('div'); d.className = 'offline'; d.textContent = "Internet yo'q — ulanish tiklanishini kuting"; document.body.appendChild(d); }
});
document.addEventListener('keydown', function (e) {
  var tag = (document.activeElement || {}).tagName || '';
  if (e.key === 'F2' && ME && huquq('qabul')) { e.preventDefault(); location.hash = '#/qabul'; }
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)) { var s = $('#gq'); if (s) { e.preventDefault(); s.focus(); } }
});
/* pul maydonlari: 1 000 000 ko'rinishida */
document.addEventListener('input', function (e) {
  var i = e.target;
  if (i.classList && i.classList.contains('pulinp')) { var d = i.value.replace(/\D/g, ''); i.value = d ? pul(Number(d)) : ''; }
});
document.addEventListener('click', function (e) {
  if (document.body.classList.contains('menu') && !e.target.closest('#side') && !e.target.closest('#menu')) document.body.classList.remove('menu');
  var tr = e.target.closest('tr[data-href]');
  if (tr && !e.target.closest('a,button,form,input,select')) location.hash = tr.getAttribute('data-href');
});

/* =====================================================================
   SAHIFALAR — 1-qism: bosh sahifa, qabul, buyurtmalar, chop etish
   ===================================================================== */
function sarlavha(h1, sub, acts, crumb) {
  return '<div class="ph"><div>' + (crumb ? '<div class="crumb">' + crumb + '</div>' : '') + '<h1>' + h1 + '</h1>' +
    (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div>';
}
function bosh(matn, icon) { return '<div class="empty">' + ic(icon || 'check', 30) + esc(matn) + '</div>'; }
function chiplar(r) {
  return '<div class="chips">' + (r.lab_soni ? '<span class="tag lab">' + ic('flask', 13) + ' ' + r.lab_soni + '</span>' : '') +
    (r.utt_soni ? '<span class="tag utt">' + ic('wave', 13) + ' ' + r.utt_soni + '</span>' : '') + '</div>';
}
function qarzTag(r) { return r.qarz > 0 && huquq('qabul') ? ' <span class="tag r">qarz ' + pul(r.qarz) + '</span>' : ''; }
var ORN_P = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ORN_P = e; var b = document.getElementById('orn'); if (b) b.hidden = false; });
window.addEventListener('appinstalled', function () { ORN_P = null; var b = document.getElementById('orn'); if (b) b.hidden = true; toast("Ilova o'rnatildi.", 'ok'); });
function ornatilganmi() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
function ornTugma(bt) {
  if (!bt) return;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  bt.hidden = ornatilganmi() || !(ORN_P || ios);
  bt.onclick = async function () {
    if (ORN_P) { ORN_P.prompt(); try { await ORN_P.userChoice; } catch (e) {} ORN_P = null; bt.hidden = true; return; }
    alert("iPhone / iPad:\n1. Safari'da pastdagi «Ulashish» (⬆️) tugmasini bosing.\n2. «На экран Домой» / «Add to Home Screen» ni tanlang.\n3. «Добавить» ni bosing.\n\nIlova bosh ekranda belgicha bo'lib turadi.");
  };
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
function klinikaInfo() { var k = ME.klinika || {}; return [k.manzil, k.telefon].filter(Boolean).join(' · '); }

/* ---------- bosh sahifa ---------- */
var GRAFIK_KUN = 7;
function omborOgoh(o) {
  if (!o || (!o.kam.length && !o.muddat.length)) return '';
  return '<div class="card"><div class="ch"><h2>' + ic('box') + ' Ombor: diqqat talab qiladi</h2><a class="sm" href="#/ombor">Omborga →</a></div>' +
    o.kam.map(function (x) {
      return '<div class="lrow"><span class="tag r">kam</span><div class="grow"><b>' + esc(x.nom) + '</b><span>eng kami: ' + Number(x.min) + ' ' + esc(x.birlik) +
        '</span></div><b class="qarz">' + Number(x.qoldiq) + ' ' + esc(x.birlik) + '</b></div>';
    }).join('') +
    o.muddat.map(function (x) {
      var o2 = x.muddat < bugun();
      return '<div class="lrow"><span class="tag ' + (o2 ? 'r' : 'o') + '">' + (o2 ? 'muddati o\'tgan' : 'muddati yaqin') + '</span><div class="grow"><b>' + esc(x.nom) +
        '</b><span>' + Number(x.qoldiq) + ' ' + esc(x.birlik) + '</span></div><b>' + esc(sanaF(x.muddat)) + '</b></div>';
    }).join('') + '</div>';
}
VIEWS.bosh = async function (V) {
  async function chiz() {
    var d = await rpc('bosh_sahifa'), s = ME.soat;
    var salom = s < 11 ? 'Xayrli tong' : (s < 17 ? 'Xayrli kun' : 'Xayrli kech');
    var bdate = new Date(bugun() + 'T12:00:00Z');
    var h = sarlavha(esc(salom) + ', ' + esc(String(ME.ism || '').split(' ')[0] || 'xush kelibsiz') + '!', esc(HAFTA[bdate.getUTCDay()] + ', ' + sanaF(bugun())),
      ME.admin ? '<a class="btn g" href="#/hisobot">' + ic('chart', 16) + ' Hisobotlar</a>' : '');
    (d.farqlar || []).forEach(function (f) {
      h += '<div class="msg xato">' + ic('alert') + '<span>Kassa farqi: <b>' + esc(f.kim) + '</b> — ' + pul(f.farq) + ' so\'m. <a href="#/kassa">Ko\'rish</a></span></div>';
    });
    if (huquq('qabul') && !ME.admin && !d.topshirgan && s >= 17)
      h += '<div class="msg ogoh">' + ic('clock') + '<span>Ish kuni tugayapti — <a href="#/kassa"><b>kassani topshirishni</b></a> unutmang.</span></div>';
    if (ME.admin && d.zaxira_kun >= 7)
      h += '<div class="msg ogoh">' + ic('file') + '<span>' + (d.zaxira_kun >= 999 ? 'Hali birorta ham zaxira olinmagan.' : 'Oxirgi zaxira ' + d.zaxira_kun + ' kun oldin olingan.') +
        ' <a href="#/sozlamalar/zaxira"><b>Zaxirani yuklab oling</b></a> — 1 daqiqa ishi.</span></div>';
    var setup = (d.setup || []).filter(function (x) { return !x.ok; });
    if (setup.length) {
      h += '<div class="card"><h2>' + ic('check') + ' Ishni boshlashdan oldin</h2>' + (d.setup || []).map(function (x) {
        return '<div class="lrow"><span style="font-size:18px">' + (x.ok ? '<span style="color:var(--ok,#12b76a)">' + ic('cok', 20) + '</span>' : '<span style="color:var(--mu2)">' + ic('circle', 20) + '</span>') + '</span><div class="grow">' + esc(x.nom) + '</div>' +
          (x.ok ? '' : '<a class="btn g sm" href="' + esc(x.url) + '">Bajarish ' + ic('arrow', 14) + '</a>') + '</div>';
      }).join('') + '</div>';
    }
    if (huquq('qabul') && !ME.admin)
      h += '<div class="hero"><div class="ht"><h2>Bemor keldimi?</h2><p>Ismini yozing, tahlillarni bosib tanlang, pulni oling — tayyor.</p></div>' +
        '<a class="btn lg" href="#/qabul">' + ic('plus') + ' Yangi qabul <kbd>F2</kbd></a></div>';
    var faol = d.bugungi.filter(function (r) { return !r.bekor; }).length;
    var om = d.ombor || { kam: [], muddat: [] };

    if (ME.admin && d.stat) {
      var st = d.stat, k = d.kassa;
      h += '<div class="stats wide">' +
        '<a class="st ok" href="#/hisobot?tur=qabullar"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(st.net) + '</b><span>Bugungi xizmatlar (otkazsiz)</span></div></a>' +
        '<a class="st" href="#/buyurtmalar"><div class="si">' + ic('users', 22) + '</div><div><b>' + st.soni + '</b><span>Qabul · o\'rtacha chek ' + pul(st.soni ? st.net / st.soni : 0) + '</span></div></a>' +
        '<a class="st utt" href="#/hisobot?tur=foyda"><div class="si">' + ic('trend', 22) + '</div><div><b>' + pul(st.foyda) + '</b><span>Bugungi sof foyda</span></div></a>' +
        '<a class="st lab" href="#/lab"><div class="si">' + ic('flask', 22) + '</div><div><b>' + d.kut.lab + ' / ' + d.kut.utt + '</b><span>Kutmoqda: lab / UTT</span></div></a>' +
        '<a class="st ok" href="#/buyurtmalar?f=tayyor"><div class="si">' + ic('check', 22) + '</div><div><b>' + d.tayyor.length + '</b><span>Natija tayyor, berilmagan</span></div></a>' +
        '<a class="st" href="#/bemorlar"><div class="si">' + ic('users', 22) + '</div><div><b>' + st.bemorlar + '</b><span>Jami bemorlar</span></div></a>' +
        '<a class="st er" href="#/qarzdorlar"><div class="si">' + ic('alert', 22) + '</div><div><b>' + pul(d.qarz) + '</b><span>Qarzdorlik · ' + st.qarzdor + ' ta bemor</span></div></a>' +
        '<a class="st wa" href="#/ombor"><div class="si">' + ic('box', 22) + '</div><div><b>' + om.jami + '</b><span>Reagent · ' + om.kam_soni + ' ta kam · ' + om.muddat_soni + ' ta muddati yaqin</span></div></a>' +
        (st.otkaz_soni ? '<a class="st wa" href="#/hisobot?tur=otkazlar"><div class="si">' + ic('undo', 22) + '</div><div><b>' + pul(st.otkaz) + '</b><span>Bugun otkaz · ' + st.otkaz_soni + ' ta tekshiruv</span></div></a>' : '') +
        '</div>';
      var kun = d.kunlar.slice(-GRAFIK_KUN);
      h += '<div class="cols g21"><div class="card"><div class="ch"><h2>' + ic('trend') + ' Xizmatlar dinamikasi</h2><div class="row" style="margin:0">' +
        '<button type="button" class="sm auto ' + (GRAFIK_KUN === 7 ? '' : 'g') + '" data-kun="7">7 kun</button><button type="button" class="sm auto ' + (GRAFIK_KUN === 30 ? '' : 'g') + '" data-kun="30">30 kun</button></div></div>' +
        chiziqGrafik(kun.map(function (x) { return String(x.sana).slice(8, 10) + '.' + String(x.sana).slice(5, 7); }), kun.map(function (x) { return Number(x.net); })) + '</div>' +
        '<div class="card"><h2>' + ic('tag') + ' Xizmatlar ulushi (30 kun)</h2>' + aylanaGrafik(topVaBoshqa(d.xizmat_ulush, 'nom', 'summa', 6)) + '</div></div>';
      h += '<div class="cols eq"><div class="card"><h2>' + ic('cash') + ' Bugungi kassa</h2>' +
        '<div class="stats mini"><div class="st"><div><span>' + ic('cash', 15) + ' Naqd</span><b>' + pul(k.naqd) + '</b></div></div><div class="st"><div><span>' + ic('card', 15) + ' Karta</span><b>' + pul(k.karta) + '</b></div></div>' +
        '<div class="st"><div><span>' + ic('bank', 15) + ' O\'tkazma</span><b>' + pul(k.otkazma) + '</b></div></div><div class="st"><div><span>' + ic('book', 15) + ' Qarzga qoldi</span><b class="qarz">' + pul(k.qarzga) + '</b></div></div></div>' +
        '<div class="lrow"><div class="grow"><b>Oldingi qarzlar bo\'yicha to\'lovlar</b><span>bugun undirildi (yuqoridagi summalar ichida)</span></div><b class="yaxshi">+' + pul(k.eski_qarz) + '</b></div>' +
        '<div class="lrow"><div class="grow"><b>Naqd qaytarishlar (otkaz)</b><span>bemorlarga qaytarib berildi</span></div><b class="qarz">−' + pul(k.naqd_qaytar) + '</b></div>' +
        '<div class="lrow"><div class="grow"><b>Naqd xarajatlar</b><span>kassadan chiqqan</span></div><b class="qarz">−' + pul(k.naqd_xarajat) + '</b></div>' +
        '<div class="lrow hl"><div class="grow"><b>Kassada bo\'lishi kerak (naqd)</b><span>naqd tushum − qaytarishlar − xarajatlar</span></div><b class="big">' +
        pul(k.naqd - k.naqd_qaytar - k.naqd_xarajat) + '</b></div><a class="sm" href="#/kassa">Kassa sahifasi →</a></div>' +
        '<div class="card"><div class="ch"><h2>' + ic('receipt') + ' Oxirgi qabullar</h2><a class="sm" href="#/buyurtmalar">Hammasi →</a></div>' +
        '<div class="tw"><table><thead><tr><th>№</th><th>Bemor</th><th class="right">Summa</th><th>Holat</th><th></th></tr></thead><tbody>' +
        (d.oxirgi.length ? d.oxirgi.map(function (r) {
          return '<tr class="cl" data-href="#/b/' + r.id + '"><td><span class="nr">' + r.raqam + '</span></td><td><b>' + esc(r.fio) + '</b><br><span class="muted sm">' +
            esc(r.sana !== bugun() ? sanaF(r.sana) + ', ' : '') + esc(r.vaqt) + '</span></td><td class="right n"><b>' + pul(r.net) + '</b>' +
            (r.qarz > 0 ? '<br><span class="qarz sm">qarz ' + pul(r.qarz) + '</span>' : '') + '</td><td>' + holat(r) + '</td>' +
            '<td class="nowrap"><button type="button" class="ib" title="Chek" data-chek="' + r.id + '">' + ic('printer', 17) + '</button>' +
            (ME.admin && !r.bekor && r.tayyor < r.soni ? '<a class="ib" title="Otkaz" href="#/b/' + r.id + '?otkaz=1">' + ic('undo', 17) + '</a>' : '') + '</td></tr>';
        }).join('') : '<tr><td colspan="5">' + bosh('Hali qabul yo\'q', 'clock') + '</td></tr>') + '</tbody></table></div></div></div>';
    } else {
      h += '<div class="stats"><a class="st" href="#/buyurtmalar"><div class="si">' + ic('users', 22) + '</div><div><b>' + faol + '</b><span>Bugun qabul qilindi</span></div></a>' +
        (huquq('lab') ? '<a class="st lab" href="#/lab"><div class="si">' + ic('flask', 22) + '</div><div><b>' + d.kut.lab + '</b><span>Laboratoriyada kutmoqda</span></div></a>' : '') +
        (huquq('utt') ? '<a class="st utt" href="#/utt"><div class="si">' + ic('wave', 22) + '</div><div><b>' + d.kut.utt + '</b><span>UTT da kutmoqda</span></div></a>' : '') +
        '<a class="st ok" href="#/buyurtmalar?f=tayyor"><div class="si">' + ic('check', 22) + '</div><div><b>' + d.tayyor.length + '</b><span>Natija tayyor, berilmagan</span></div></a>' +
        (huquq('lab') && (om.kam_soni || om.muddat_soni) ? '<a class="st wa" href="#/ombor"><div class="si">' + ic('box', 22) + '</div><div><b>' + (om.kam_soni + om.muddat_soni) +
          '</b><span>Reagent: kam qolgan / muddati yaqin</span></div></a>' : '') + '</div>';
    }
    h += '<div class="cols"><div class="card"><div class="ch"><h2>Bugungi qabullar</h2><a class="sm" href="#/buyurtmalar">Hammasi →</a></div>' +
      (d.bugungi.length ? '<div class="tw"><table><thead><tr><th>№</th><th>Bemor</th><th>Tekshiruv</th><th>Holat</th></tr></thead><tbody>' +
        d.bugungi.slice(0, 15).map(function (r) {
          return '<tr class="cl" data-href="#/b/' + r.id + '"><td><span class="nr">' + r.raqam + '</span></td><td><b>' + esc(r.fio) + '</b><br><span class="muted sm">' + esc(r.vaqt) +
            '</span></td><td>' + chiplar(r) + '</td><td>' + holat(r) + qarzTag(r) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : bosh('Bugun hali bemor qabul qilinmadi', 'clock')) + '</div>' +
      '<div><div class="card"><div class="ch"><h2>Natijasi tayyor — bemorga bering</h2></div>' +
      (d.tayyor.length ? d.tayyor.slice(0, 14).map(function (r) {
        return '<div class="lrow"><span class="nr">' + r.raqam + '</span><div class="grow"><b>' + esc(r.fio) + '</b><span>' +
          (r.sana !== bugun() ? esc(sanaF(r.sana)) + ' · ' : '') + '<a href="tel:' + esc(r.telefon) + '">' + esc(telf(r.telefon)) + '</a></span></div>' +
          qarzTag(r) + '<a class="btn g sm" href="#/b/' + r.id + '">Ochish</a></div>';
      }).join('') : bosh("Hozircha berilishi kerak bo'lgan natija yo'q")) + '</div>' +
      (ME.admin || huquq('lab') || huquq('utt') ? omborOgoh(om) : '') + '</div></div>';
    V.innerHTML = h;
    $$('[data-kun]', V).forEach(function (b) { b.onclick = function () { GRAFIK_KUN = +b.dataset.kun; jim(chiz()); }; });
    $$('[data-chek]', V).forEach(function (b) { b.onclick = function () { jim(bajar(b, function () { return chekChop(+b.dataset.chek); })); }; });
  }
  await chiz();
  yangilab(V, chiz, 15);
};

/* ---------- yangi qabul ---------- */
VIEWS.qabul = async function (V, p, q) {
  var res = await Promise.all([rpc('katalog'), q.get('bemor') ? rpc('bemor_info', { p_id: +q.get('bemor') }) : null]);
  var KAT = res[0], K = KAT.xizmatlar, BY = {};
  K.forEach(function (x) { BY[x.id] = x; });
  var sel = [], tab = 'all', touched = false, KN = null;
  var grp = function (bo, nom, icon) {
    var t = K.filter(function (x) { return x.bolim === bo; });
    if (!t.length) return '';
    return '<div class="grp" data-g="' + bo + '"><div class="gh ' + bo + '">' + ic(icon, 16) + ' ' + nom + '</div><div class="tiles">' +
      t.map(function (x) {
        return '<button type="button" class="tile x' + bo + '" data-id="' + x.id + '" data-b="' + bo + '" data-n="' + esc(x.nom.toLowerCase()) + '"><span class="tn">' +
          esc(x.nom) + '</span><span class="tp">' + pul(x.narx) + ' so\'m</span><span class="tk">' + ic('check', 13) + '</span></button>';
      }).join('') + '</div></div>';
  };
  V.innerHTML = sarlavha('Yangi qabul', '① Bemor → ② tahlil va UTT ni bosib tanlang → ③ pulni oling va saqlang',
      '<button type="button" class="g" id="tozala">' + ic('x', 16) + ' Tozalash</button>') +
    '<form id="pf" autocomplete="off" novalidate><div class="pos">' +
    '<section class="pcol"><div class="card"><div class="ch"><span class="stepn">1</span><h2>Bemor</h2></div>' +
      '<div class="srch big"><input id="ps" placeholder="Qidirish: ism yoki telefon" autocomplete="off">' + ic('search') + '<div class="sug" id="psug"></div></div>' +
      '<div class="known" id="known" hidden><div class="av" id="kav"></div><div class="kt"><b id="kfio"></b><span id="kinfo"></span></div><button type="button" class="g sm" id="kclr">Boshqa</button></div>' +
      '<div class="warn r" id="kqarz" hidden></div>' +
      '<div id="newp"><div class="or">yoki yangi bemor</div>' +
        '<label for="fio">Familiya va ism *</label><input id="fio" placeholder="Masalan: Aliyev Vali" autocomplete="off">' +
        '<label for="tel">Telefon *</label><div class="tel"><span>+998</span><input id="tel" inputmode="tel" placeholder="90 123 45 67" autocomplete="off"></div>' +
        '<div class="hint" id="dup" hidden></div></div>' +
      '<div class="r2"><div><label for="yil">Tug\'ilgan yil</label><input id="yil" inputmode="numeric" maxlength="4" placeholder="1985"></div>' +
      '<div><label>Jinsi</label><div class="seg"><input type="radio" name="jins" value="E" id="jE"><label for="jE">Erkak</label><input type="radio" name="jins" value="A" id="jA"><label for="jA">Ayol</label></div></div></div>' +
      '<label for="shif">Yo\'llagan shifokor</label><select id="shif"><option value="">— O\'zi kelgan —</option>' +
        KAT.shifokorlar.map(function (s) { return '<option value="' + s.id + '">' + esc(s.fio) + (s.joy ? ' (' + esc(s.joy) + ')' : '') + '</option>'; }).join('') + '</select>' +
      '<label for="izoh">Izoh</label><input id="izoh" placeholder="ixtiyoriy">' +
    '</div></section>' +
    '<section class="mcol"><div class="card"><div class="ch"><span class="stepn">2</span><h2>Tahlil va tekshiruvlar</h2></div>' +
      '<div class="cattools"><div class="tabs" id="tabs"><button type="button" data-t="all" class="on">Hammasi</button><button type="button" data-t="lab" class="tl">' + ic('flask', 15) +
      ' Laboratoriya <i id="cl"></i></button><button type="button" data-t="utt" class="tu">' + ic('wave', 15) + ' UTT <i id="cu"></i></button></div>' +
      '<div class="srch"><input id="xs" placeholder="Nomini yozing... (Enter — tanlash)">' + ic('search') + '</div></div>' +
      grp('lab', 'Laboratoriya', 'flask') + grp('utt', 'UTT (ultratovush tekshiruvi)', 'wave') +
      '<div class="empty" id="none" hidden>' + ic('search', 26) + (K.length ? 'Hech narsa topilmadi' : 'Narxlar ro\'yxati bo\'sh. Administrator Sozlamalar → Narxlar bo\'limida qo\'shadi.') + '</div>' +
    '</div></section>' +
    '<aside class="rcol"><div class="card cart sticky"><div class="ch"><span class="stepn">3</span><h2>Hisob</h2><span class="cnt" id="cnt">0</span></div>' +
      '<div class="lines" id="lines"></div>' +
      '<div class="tot" style="margin-top:6px"><span class="muted">Jami</span><b id="jami">0</b></div>' +
      '<div class="tot"><span class="muted">Chegirma' + (ME.admin ? '' : ' <small>(≤' + KAT.max_chegirma + '%)</small>') + '</span><input id="ch" class="pulinp" inputmode="numeric" placeholder="0"></div>' +
      '<div class="tot big"><span>To\'lanadi</span><b id="net">0</b></div>' +
      '<label>To\'lov turi</label>' + turiSeg('turi') +
      '<label for="tolov">Bemor to\'ladi</label><div class="payrow"><input id="tolov" class="pulinp" inputmode="numeric" placeholder="0"><button type="button" class="g auto" id="toliq">To\'liq</button></div>' +
      '<div class="warn" id="qw" hidden></div>' +
      '<button class="go" id="save">' + ic('check', 20) + ' Saqlash va chek</button>' +
      '<p class="muted sm" style="text-align:center;margin:8px 0 0">tezkor: <kbd style="background:var(--ln2);color:var(--mu);border-color:var(--ln)">Ctrl</kbd> + <kbd style="background:var(--ln2);color:var(--mu);border-color:var(--ln)">Enter</kbd></p>' +
      '<div class="ferr" id="err"></div></div></aside></div></form>';

  var tiles = $$('.tile', V);
  function filtr() {
    var s = $('#xs').value.trim().toLowerCase(), n = 0;
    tiles.forEach(function (t) { var ok = (tab === 'all' || t.dataset.b === tab) && (!s || t.dataset.n.indexOf(s) > -1); t.hidden = !ok; if (ok) n++; });
    $$('.grp', V).forEach(function (g) { g.hidden = !g.querySelector('.tile:not([hidden])'); });
    $('#none').hidden = n > 0; return n;
  }
  function toggle(id) { var i = sel.indexOf(id); if (i > -1) sel.splice(i, 1); else sel.push(id); render(); }
  function hisob() {
    var items = sel.map(function (i) { return BY[i]; }).filter(Boolean);
    var jami = items.reduce(function (s, x) { return s + Number(x.narx); }, 0), ch = Math.min(num($('#ch').value), jami);
    return { items: items, jami: jami, ch: ch, net: jami - ch };
  }
  function render() {
    tiles.forEach(function (t) { t.classList.toggle('on', sel.indexOf(+t.dataset.id) > -1); });
    var h = hisob(), L = $('#lines'), out = '';
    if (!h.items.length) out = '<div class="empty">Chap tomondan tahlil yoki UTT ni bosing</div>';
    ['lab', 'utt'].forEach(function (b) {
      var gr = h.items.filter(function (x) { return x.bolim === b; }); if (!gr.length) return;
      out += '<div class="lh ' + b + '">' + (b === 'lab' ? 'Laboratoriya' : 'UTT') + ' · ' + gr.length + '</div>' + gr.map(function (x) {
        return '<div class="ln"><span>' + esc(x.nom) + '</span><b>' + pul(x.narx) + '</b><button type="button" class="rm" data-rm="' + x.id + '" title="Olib tashlash">×</button></div>';
      }).join('');
    });
    L.innerHTML = out;
    $('#jami').textContent = pul(h.jami); $('#net').textContent = pul(h.net) + " so'm"; $('#cnt').textContent = h.items.length;
    var nl = h.items.filter(function (x) { return x.bolim === 'lab'; }).length, nu = h.items.length - nl;
    $('#cl').textContent = nl || ''; $('#cu').textContent = nu || '';
    if (!touched) $('#tolov').value = h.net ? pul(h.net) : '';
    var paid = num($('#tolov').value), w = $('#qw');
    if (!h.items.length) w.hidden = true;
    else if (paid < h.net) { w.hidden = false; w.className = 'warn'; w.textContent = 'Qarz qoladi: ' + pul(h.net - paid) + " so'm (natija to'lovdan keyin beriladi)"; }
    else if (paid > h.net) { w.hidden = false; w.className = 'warn r'; w.textContent = "To'lov hisobdan ko'p — " + pul(h.net) + " so'm yozing"; }
    else w.hidden = true;
  }
  tiles.forEach(function (t) { t.addEventListener('click', function () { toggle(+t.dataset.id); }); });
  $('#lines').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) toggle(+b.dataset.rm); });
  $$('#tabs button').forEach(function (b) {
    b.addEventListener('click', function () { tab = b.dataset.t; $$('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); filtr(); });
  });
  $('#xs').addEventListener('input', filtr);
  $('#xs').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var v = tiles.filter(function (t) { return !t.hidden; });
      if (v.length === 1) { toggle(+v[0].dataset.id); $('#xs').value = ''; filtr(); }
      else if (v.length > 1) { $('#err').textContent = 'Bir nechta topildi — sichqoncha bilan bosing yoki aniqroq yozing.'; setTimeout(function () { $('#err').textContent = ''; }, 2500); }
    }
    if (e.key === 'Escape') { $('#xs').value = ''; filtr(); }
  });
  $('#ch').addEventListener('input', render);
  $('#tolov').addEventListener('input', function () { touched = true; render(); });
  $('#toliq').addEventListener('click', function () { touched = false; render(); });

  function setJins(v) { $('#jE').checked = v === 'E'; $('#jA').checked = v === 'A'; }
  function jinsVal() { var r = $('input[name=jins]:checked', V); return r ? r.value : ''; }
  function tanla(b) {
    KN = b; $('#psug').innerHTML = ''; $('#ps').value = '';
    $('#known').hidden = false; $('#newp').hidden = true; $('#dup').hidden = true;
    $('#kav').textContent = (b.fio || '?').charAt(0).toUpperCase(); $('#kfio').textContent = b.fio;
    $('#kinfo').textContent = [telf(b.telefon), b.tug_yil ? yosh(b.tug_yil) + ' yosh' : ''].filter(Boolean).join(' · ') + '\n' +
      (b.tashrif ? 'Avval ' + b.tashrif + ' marta kelgan' + (b.oxirgi ? ' · oxirgi: ' + sanaF(b.oxirgi) : '') : 'Birinchi tashrif');
    $('#yil').value = b.tug_yil || ''; setJins(b.jins || '');
    var kq = $('#kqarz');
    if (b.qarz > 0) { kq.hidden = false; kq.textContent = "Diqqat: bu bemorning oldingi qarzi bor: " + pul(b.qarz) + " so'm"; } else kq.hidden = true;
    $('#xs').focus();
  }
  function bemorTozala() {
    KN = null; $('#known').hidden = true; $('#newp').hidden = false; $('#kqarz').hidden = true;
    $('#fio').value = ''; $('#tel').value = ''; $('#yil').value = ''; setJins(''); $('#ps').focus();
  }
  $('#kclr').addEventListener('click', bemorTozala);
  function fioFmt() {
    var f = $('#fio');
    f.value = f.value.replace(/\s+/g, ' ').replace(/^\s/, '').split(' ').map(function (w) { return w ? w.charAt(0).toUpperCase() + w.slice(1) : w; }).join(' ');
  }
  function telFmt() {
    var t = $('#tel'), d = t.value.replace(/\D/g, '');
    if (d.length > 9 && d.indexOf('998') === 0) d = d.slice(3);
    d = d.slice(0, 9);
    t.value = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
  }
  // qidiruv: topilmasa — yozilganini yangi bemor maydoniga o'tkazamiz
  var ps = $('#ps'), sug = $('#psug'), tm, act = -1, topilgan = [];
  ps.addEventListener('input', function () {
    clearTimeout(tm); var v = ps.value.trim(); act = -1;
    if (v.length < 2) { sug.innerHTML = ''; return; }
    tm = setTimeout(async function () {
      try { topilgan = await rpc('bemor_qidir', { p_q: v }); } catch (e) { return; }
      if (ps.value.trim() !== v) return;
      sug.innerHTML = topilgan.length ? topilgan.map(function (b, i) {
        return '<div class="si" data-i="' + i + '"><b>' + esc(b.fio) + '</b><span>' + esc(telf(b.telefon)) + (b.tug_yil ? ' · ' + yosh(b.tug_yil) + ' yosh' : '') + '</span></div>';
      }).join('') : '<div class="si" data-yangi="1"><span style="text-align:left">Topilmadi. Bosing — yangi bemor sifatida yozamiz</span></div>';
    }, 170);
  });
  function yangiga() {
    var t = ps.value.trim(); sug.innerHTML = '';
    if (/\d{5,}/.test(t)) { $('#tel').value = t.replace(/\D/g, '').slice(-9); telFmt(); $('#fio').focus(); }
    else { $('#fio').value = t; fioFmt(); $('#tel').focus(); }
    ps.value = '';
  }
  sug.addEventListener('mousedown', function (e) {
    var si = e.target.closest('.si'); if (!si) return; e.preventDefault();
    if (si.dataset.yangi) yangiga(); else tanla(topilgan[+si.dataset.i]);
  });
  ps.addEventListener('keydown', function (e) {
    var it = $$('.si', sug);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!it.length) return; e.preventDefault();
      act = (act + (e.key === 'ArrowDown' ? 1 : -1) + it.length) % it.length;
      it.forEach(function (x, i) { x.classList.toggle('act', i === act); });
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      var x = it[act >= 0 ? act : (it.length === 1 ? 0 : -1)];
      if (x) { if (x.dataset.yangi) yangiga(); else tanla(topilgan[+x.dataset.i]); }
    }
  });
  ps.addEventListener('blur', function () { setTimeout(function () { sug.innerHTML = ''; }, 150); });
  $('#fio').addEventListener('blur', fioFmt);
  var tt;
  $('#tel').addEventListener('input', function () {
    telFmt(); clearTimeout(tt);
    var d = $('#tel').value.replace(/\D/g, ''), h = $('#dup');
    if (d.length < 9) { h.hidden = true; return; }
    tt = setTimeout(async function () {
      var a; try { a = await rpc('bemor_qidir', { p_q: d }); } catch (e) { return; }
      if (!a.length) { h.hidden = true; return; }
      h.hidden = false;
      h.innerHTML = '<span>Bu raqam bilan ro\'yxatda bor:</span>' + a.slice(0, 3).map(function (b, i) {
        return '<button type="button" class="g sm" data-d="' + i + '">' + esc(b.fio) + (b.tug_yil ? ' (' + yosh(b.tug_yil) + ')' : '') + ' — tanlash</button>';
      }).join('');
      $$('[data-d]', h).forEach(function (bt) { bt.onclick = function () { tanla(a[+bt.dataset.d]); }; });
    }, 250);
  });
  $('#yil').addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 4); });

  var pf = $('#pf');
  pf.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pf.requestSubmit(); return; }
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault();
  });
  pf.addEventListener('submit', function (e) {
    e.preventDefault();
    var er = []; $$('.bad', V).forEach(function (x) { x.classList.remove('bad'); }); $('#err').textContent = '';
    if (!sel.length) er.push('Kamida bitta tahlil yoki UTT tanlang.');
    if (!KN) {
      fioFmt();
      if ($('#fio').value.trim().split(/\s+/).filter(Boolean).length < 2) { er.push("Familiya va ismni to'liq yozing."); $('#fio').classList.add('bad'); }
      if ($('#tel').value.replace(/\D/g, '').length < 9) { er.push("Telefon raqamini to'liq yozing."); $('#tel').classList.add('bad'); }
    }
    var y = $('#yil').value.trim();
    if (y && !/^(19|20)\d\d$/.test(y)) { er.push("Tug'ilgan yil noto'g'ri."); $('#yil').classList.add('bad'); }
    if (er.length) { $('#err').textContent = er.join(' '); return; }
    var h = hisob(), paid = Math.min(num($('#tolov').value), h.net);
    if (paid < h.net && !ME.admin && ME.klinika.qarzga_qabul === '0') {
      $('#err').textContent = "To'liq to'lovsiz qabul qilish o'chirilgan. Bemor " + pul(h.net) + " so'm to'lashi kerak (yoki administratorga ayting).";
      return;
    }
    if (paid < h.net && !confirm("Bemor to'liq to'lamadi.\nQarz: " + pul(h.net - paid) + " so'm.\n\nShunday saqlaymizmi?")) return;
    jim(bajar($('#save'), async function () {
      var r = await rpc('yangi_qabul', { p: {
        bemor_id: KN ? KN.id : null, fio: $('#fio').value, telefon: $('#tel').value, tug_yil: y, jins: jinsVal(),
        xizmatlar: sel, chegirma: h.ch, tolov: paid, turi: turiOl('turi', V),
        shifokor_id: $('#shif').value || null, izoh: $('#izoh').value } });
      sel = [];
      location.hash = '#/b/' + r.id + '?yangi=1';
    }).catch(function (e) { $('#err').textContent = xatoMatn(e); }));
  });
  $('#tozala').addEventListener('click', function () { if (!sel.length || confirm('Hammasini tozalaymizmi?')) { jim(yonalish()); } });
  if (res[1]) tanla(res[1]);
  render(); filtr();
  if (!KN) ps.focus();
};

/* ---------- buyurtmalar ro'yxati ---------- */
VIEWS.buyurtmalar = async function (V, p, q) {
  var sana = q.get('sana') || bugun(), f = q.get('f') || 'hammasi', s = (q.get('q') || '').trim();
  var rows = await rpc('buyurtmalar', { p_sana: sana, p_q: s });
  var FL = { hammasi: function () { return true; }, jarayon: function (r) { return r.hkod === 'jarayon'; }, tayyor: function (r) { return r.hkod === 'tayyor'; },
             berildi: function (r) { return r.hkod === 'berildi'; }, qarz: function (r) { return r.qarz > 0; }, bekor: function (r) { return r.bekor; } };
  if (!FL[f]) f = 'hammasi';
  var baza = s ? 'q=' + encodeURIComponent(s) : 'sana=' + sana;
  var nav = '<form class="datenav" id="dn"><a class="btn g sm" href="#/buyurtmalar?sana=' + kunQosh(sana, -1) + '" title="Oldingi kun">‹</a>' +
    '<input type="date" id="dsana" value="' + sana + '"><a class="btn g sm" href="#/buyurtmalar?sana=' + kunQosh(sana, 1) + '" title="Keyingi kun">›</a>' +
    (sana !== bugun() || s ? '<a class="btn g sm" href="#/buyurtmalar">Bugun</a>' : '') + '</form>' +
    '<form class="srch" id="bq" style="min-width:250px"><input id="bqi" value="' + esc(s) + '" placeholder="Bemor ismi yoki telefon">' + ic('search') + '</form>';
  var tl = [['hammasi', 'Hammasi'], ['jarayon', 'Jarayonda'], ['tayyor', 'Tayyor'], ['berildi', 'Berilgan'], ['qarz', 'Qarzi bor'], ['bekor', 'Bekor']];
  var ko = rows.filter(FL[f]);
  V.innerHTML = sarlavha('Buyurtmalar', s ? 'Qidiruv: «' + esc(s) + '» — barcha kunlar' : esc(sanaF(sana)), nav) +
    '<div class="flt">' + tl.map(function (t) {
      return '<a href="#/buyurtmalar?' + baza + '&f=' + t[0] + '" class="' + (f === t[0] ? 'on' : '') + '">' + t[1] + '<i>' + rows.filter(FL[t[0]]).length + '</i></a>';
    }).join('') + '</div>' +
    '<div class="card"><div class="tw"><table><thead><tr><th>№</th><th>' + (s ? 'Sana' : 'Vaqt') + '</th><th>Bemor</th><th>Tekshiruvlar</th><th class="right">Summa</th><th>Holat</th></tr></thead><tbody>' +
    (ko.length ? ko.map(function (r) {
      return '<tr class="cl" data-href="#/b/' + r.id + '"><td><span class="nr">' + r.raqam + '</span></td><td class="muted n">' + esc(s ? r.sana : r.vaqt) + '</td>' +
        '<td><b>' + esc(r.fio) + '</b><br><span class="muted sm">' + esc(telf(r.telefon)) + '</span></td>' +
        '<td>' + chiplar(r) + '<span class="muted sm">' + esc(String(r.nomlar || '').slice(0, 80)) + '</span></td>' +
        '<td class="right n"><b>' + pul(r.net) + '</b>' + (r.qarz > 0 ? '<br><span class="qarz sm">qarz ' + pul(r.qarz) + '</span>' : '') + '</td><td>' + holat(r) + '</td></tr>';
    }).join('') : '<tr><td colspan="6">' + bosh(s ? 'Hech narsa topilmadi' : 'Bu kunda buyurtma yo\'q', 'list') + '</td></tr>') +
    '</tbody></table></div></div>';
  $('#dsana').addEventListener('change', function () { if (this.value) location.hash = '#/buyurtmalar?sana=' + this.value; });
  $('#dn').addEventListener('submit', function (e) { e.preventDefault(); });
  $('#bq').addEventListener('submit', function (e) { e.preventDefault(); var v = $('#bqi').value.trim(); location.hash = '#/buyurtmalar' + (v ? '?q=' + encodeURIComponent(v) : ''); });
  if (!s && sana === bugun()) yangilab(V, function () { return yonalishJim(); }, 10);
};
function yonalishJim() {
  // ro'yxatni qayta chizish (sahifani butunlay qayta yuklamasdan)
  return yonalish();
}

/* ---------- bitta buyurtma ---------- */
VIEWS.b = async function (V, p, q) {
  var id = +p[0];
  if (!id) throw new Error('Buyurtma topilmadi.');
  var yangi = q.get('yangi') === '1', otkazOch = q.get('otkaz') === '1';
  if (yangi || otkazOch) history.replaceState(null, '', '#/b/' + id);
  async function yukla() { return rpc('buyurtma', { p_id: id }); }
  var D = await yukla();
  function chiz() {
    var b = D.b, Q = huquq('qabul') && !b.bekor;
    var OTK = D.otkaz_mumkin && !b.bekor;
    var kutil = D.items.filter(function (x) { return x.holat !== 'tayyor'; });
    var natijaMumkin = b.tayyor > 0 && (b.qarz <= 0 || ME.admin) && !b.bekor;
    var lab = D.items.some(function (x) { return x.bolim === 'lab'; }), utt = D.items.some(function (x) { return x.bolim === 'utt'; });
    var h = sarlavha(esc(b.fio),
      '№ ' + b.raqam + ' · ' + esc(sanaF(b.sana)) + ', ' + esc(b.vaqt) + ' · <a href="tel:' + esc(b.telefon) + '">' + esc(telf(b.telefon)) + '</a>' +
        (b.tug_yil ? ' · ' + yosh(b.tug_yil) + ' yosh' : '') + (b.jins ? ' · ' + jinsN(b.jins) : '') + ' · <a href="#/bemor/' + b.bemor_id + '">bemor kartasi</a>',
      (Q ? '<button type="button" class="g" data-a="chek">' + ic('printer', 16) + ' Chek</button>' : '') +
      (OTK && kutil.length ? '<button type="button" class="g" data-a="otkaz">' + ic('undo', 16) + ' Otkaz</button>' : '') +
      (natijaMumkin ? '<button type="button" class="g" data-a="natija">' + ic('file', 16) + ' Natija blankasi</button>' : '') +
      (huquq('qabul') ? '<a class="btn" href="#/qabul">' + ic('plus', 16) + ' Yangi qabul</a>' : ''),
      '<a href="#/buyurtmalar?sana=' + esc(b.sana) + '">Buyurtmalar</a> / № ' + b.raqam);
    if (yangi) h += '<div class="success"><div class="sn">№ ' + b.raqam + '</div><div class="stx"><b>Qabul saqlandi!</b>Bemorga navbat raqamini ayting' +
      (ME.klinika.auto_chek === '1' ? ' — chek chop etilmoqda…' : '') + '</div><a class="btn" href="#/qabul">' + ic('plus', 16) + ' Keyingi bemor</a></div>';
    if (b.bekor) h += '<div class="next r"><div class="ni">' + ic('x', 22) + '</div><div class="nt"><b>Buyurtma bekor qilingan.</b> Sabab: ' + esc(b.bekor_sabab || '—') + '</div></div>';
    else if (b.qarz > 0) h += '<div class="next"><div class="ni">' + ic('cash', 22) + '</div><div class="nt"><b>To\'lov olinmagan: ' + pul(b.qarz) + ' so\'m.</b> Pulni oling — natija faqat to\'lovdan keyin beriladi.</div>' +
      (huquq('qabul') ? '<button type="button" data-a="tolovga">To\'lov olish ↓</button>' : '') + '</div>';
    else if (b.qarz < 0) h += '<div class="next r"><div class="ni">' + ic('alert', 22) + '</div><div class="nt"><b>Bemor ' + pul(-b.qarz) + ' so\'m ortiqcha to\'lagan.</b> To\'lovlar ro\'yxatidan «Qaytarish» ni bosing.</div></div>';
    else if (b.tayyor < b.soni) h += '<div class="next b"><div class="ni">' + ic('clock', 22) + '</div><div class="nt"><b>Natijalar tayyorlanmoqda: ' + b.tayyor + ' / ' + b.soni +
      '.</b> Tayyor bo\'lgach shu sahifada va bosh sahifada ko\'rinadi.' + (b.tayyor > 0 ? ' Tayyorlarini hozir ham chop etsa bo\'ladi.' : '') + '</div></div>';
    else if (!b.berildi) h += '<div class="next ok"><div class="ni">' + ic('check', 22) + '</div><div class="nt"><b>Hammasi tayyor!</b> Natija blankasini chop etib, bemorga bering.</div>' +
      '<button type="button" class="ok" data-a="natija">' + ic('printer', 16) + ' Chop etish</button>' +
      (huquq('qabul') ? '<button type="button" class="g" data-a="berildi">Bemorga berildi ✓</button>' : '') + '</div>';
    else h += '<div class="next ok"><div class="ni">' + ic('check', 22) + '</div><div class="nt"><b>Natija bemorga berilgan</b> — ' + esc(vaqtF(b.berildi)) + '.</div></div>';

    h += '<div class="cols"><div><div class="card"><div class="ch"><h2>Tahlil va tekshiruvlar</h2>' + holat(b) + '</div>' +
      D.items.map(function (x) {
        return '<div class="it"><div class="bi ' + x.bolim + '">' + ic(x.bolim === 'lab' ? 'flask' : 'wave') + '</div>' +
          '<div class="nm"><b>' + esc(x.nom) + '</b><span>' + (x.bolim === 'lab' ? 'Laboratoriya' : 'UTT') +
          (x.holat === 'tayyor' && x.bajardi_ism ? ' · ' + esc(x.bajardi_ism) + ', ' + esc(String(x.tayyor_vaqt || '').slice(11)) : '') + '</span></div>' +
          '<div class="n hide-m muted">' + pul(x.narx) + '</div>' +
          '<div>' + (x.holat === 'tayyor' ? '<span class="tag y">' + ic('check', 13) + ' Tayyor</span>' : '<span class="tag o">' + ic('clock', 13) + ' Kutilmoqda</span>') + '</div>' +
          '<div>' + (OTK && x.holat !== 'tayyor' ?
            '<button type="button" class="rg sm" data-a="otkaz1" data-id="' + x.id + '" title="Bemor shu tekshiruvdan voz kechdi">' + ic('undo', 14) + ' Otkaz</button>' : '') + '</div></div>';
      }).join('') +
      (!b.bekor ? '<div class="row" style="margin-top:14px">' +
        (lab && huquq('lab') ? '<a class="btn lab auto" href="#/natija/' + b.id + '/lab">' + ic('edit', 16) + ' Laboratoriya natijasi</a>' : '') +
        (utt && huquq('utt') ? '<a class="btn utt auto" href="#/natija/' + b.id + '/utt">' + ic('edit', 16) + ' UTT xulosasi</a>' : '') + '</div>' +
        (Q && D.katalog.length ? '<div class="row" style="margin-top:14px"><select id="qx"><option value="">+ Yana tahlil yoki UTT qo\'shish…</option>' +
          [['lab', 'Laboratoriya'], ['utt', 'UTT']].map(function (g) {
            return '<optgroup label="' + g[1] + '">' + D.katalog.filter(function (x) { return x.bolim === g[0]; }).map(function (x) {
              return '<option value="' + x.id + '">' + esc(x.nom) + ' — ' + pul(x.narx) + '</option>'; }).join('') + '</optgroup>';
          }).join('') + '</select><button type="button" class="g auto" data-a="qosh">' + ic('plus', 16) + ' Qo\'shish</button></div>' : '') : '') +
      '</div>' +
      (OTK && kutil.length ? '<div class="card otk" id="otkk"' + (otkazOch ? '' : ' hidden') + '><h2>' + ic('undo') + ' Otkaz — bemor tekshiruvdan voz kechdi</h2>' +
        '<p class="muted sm" style="margin-top:-6px">Faqat natijasi hali chiqmagan tekshiruvlarga. Sabab va bemorning hozir ishlayotgan telefon raqami majburiy — hammasi jurnalga yoziladi.</p>' +
        '<div class="chk">' + kutil.map(function (x) {
          return '<label class="cb"><input type="checkbox" name="ox" value="' + x.id + '" data-narx="' + x.narx + '"> ' + esc(x.nom) + ' <span class="muted">— ' + pul(x.narx) + ' so\'m</span></label>';
        }).join('') + '</div>' +
        '<label>Sababi *</label><input id="osabab" maxlength="300" placeholder="Masalan: bemor fikridan qaytdi / pul yetmadi / shifokor kerak emas dedi">' +
        '<label>Bemorning ishlayotgan telefon raqami *</label><div class="tel"><span>+998</span><input id="otel" inputmode="tel" value="' +
          esc(String(b.telefon || '').replace(/\D/g, '').slice(-9).replace(/^(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4')) + '"></div>' +
        '<p class="hint" style="margin:6px 0 0">Raqamni bemordan qayta so\'rab tekshiring. O\'zgarsa, bemor kartasiga ham yoziladi.</p>' +
        '<div id="oqayt" hidden><label>Ortiqcha to\'langan pul qanday qaytariladi?</label>' + turiSeg('oturi') + '</div>' +
        '<div class="warn" id="oinfo" hidden></div>' +
        '<div class="row" style="margin-top:12px"><button type="button" class="r auto" id="obtn">' + ic('check', 16) + ' Otkazni tasdiqlash</button>' +
        '<button type="button" class="g auto" data-a="otkazyop">Yopish</button></div></div>' : '') +
      (D.otkazlar.length ? '<div class="card"><h2>' + ic('undo') + ' Otkazlar tarixi</h2>' + D.otkazlar.map(function (o) {
        return '<div class="lrow"><div class="grow"><b>' + esc(o.nom) + ' — ' + pul(o.narx) + ' so\'m</b><span>' + esc(sanaF(o.sana)) + ' ' + esc(o.vaqt) + ' · ' + esc(o.kim_ism) +
          ' · sabab: ' + esc(o.sabab) + ' · tel: ' + esc(telf(o.telefon)) + '</span></div>' +
          (o.qaytarildi ? '<span class="tag r">qaytarildi ' + pul(o.qaytarildi) + ' (' + esc(turiMatn(o.turi)) + ')</span>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      '</div>';

    var tol = D.tolovlar;
    h += '<div><div class="card" id="tolovk"><h2>Hisob</h2>' +
      '<div class="kv"><span>Jami</span><b>' + pul(b.jami) + '</b></div><div class="kv"><span>Chegirma</span><b>' + pul(b.chegirma) + '</b></div>' +
      '<div class="kv"><span>To\'lanishi kerak</span><b>' + pul(b.net) + '</b></div><div class="kv"><span>To\'landi</span><b class="yaxshi">' + pul(b.tolangan) + '</b></div>' +
      '<div class="kv big"><span>' + (b.qarz > 0 ? 'Qarz' : (b.qarz < 0 ? 'Ortiqcha' : 'Holat')) + '</span>' +
        (b.qarz > 0 ? '<b class="qarz">' + pul(b.qarz) + ' so\'m</b>' : (b.qarz < 0 ? '<b class="qarz">' + pul(-b.qarz) + ' so\'m</b>' : (b.bekor ? '<b>—</b>' : '<b class="yaxshi">To\'liq to\'langan ✓</b>'))) + '</div>' +
      (Q && b.qarz > 0 ? '<form id="tf" style="margin-top:12px">' + turiSeg('pt') +
        '<div class="payrow" style="margin-top:10px"><input id="tsum" class="pulinp" inputmode="numeric" value="' + pul(b.qarz) + '"><button class="ok auto">' + ic('check', 16) + ' To\'lov olish</button></div></form>' : '') +
      (Q ? '<details style="margin-top:12px"><summary class="muted sm">Chegirma berish</summary><form class="row" id="chf" style="margin-top:8px">' +
        '<input id="chs" class="pulinp" inputmode="numeric" value="' + pul(b.chegirma) + '"><button class="g auto">Saqlash</button></form>' +
        (ME.admin ? '' : '<p class="muted sm">Eng ko\'pi ' + ME.klinika.max_chegirma + '%. Kattaroq chegirmani administrator beradi.</p>') + '</details>' : '') +
      (tol.length ? '<hr><div class="muted sm" style="margin-bottom:4px;font-weight:600">To\'lovlar' + (ME.admin ? '' : ' (siz olganlari)') + '</div>' + tol.map(function (t) {
        return '<div class="lrow"><div class="grow"><b class="' + (t.summa < 0 ? 'qarz' : '') + '">' + pul(t.summa) + ' so\'m</b><span>' + esc(t.sana) + ' ' + esc(t.vaqt) + ' · ' +
          turiN(t.turi) + ' · ' + esc(t.kim_ism) + (t.izoh ? ' · ' + esc(t.izoh) : '') + '</span></div>' +
          (t.mumkin && huquq('qabul') ? '<button type="button" class="rg sm" data-a="qaytar" data-id="' + t.id + '" data-s="' + t.summa + '">Qaytarish</button>' :
            (t.qaytarilgan && t.summa > 0 ? '<span class="tag r">qaytarilgan</span>' : '')) + '</div>';
      }).join('') : '') + '</div>';
    h += '<div class="card"><h2>Ma\'lumot</h2>' +
      (Q ? '<label style="margin-top:0">Yo\'llagan shifokor</label><select id="shs"><option value="">— O\'zi kelgan —</option>' + D.shifokorlar.map(function (s) {
        return '<option value="' + s.id + '"' + (s.id === b.shifokor_id ? ' selected' : '') + '>' + esc(s.fio) + '</option>'; }).join('') + '</select>'
        : '<div class="kv"><span>Yo\'llagan shifokor</span><b>' + esc(b.shifokor || "O'zi kelgan") + '</b></div>') +
      (b.izoh ? '<div class="kv"><span>Izoh</span><b>' + esc(b.izoh) + '</b></div>' : '') +
      '<div class="kv"><span>Qabul qildi</span><b>' + esc(b.yaratgan_ism || '—') + '</b></div>' +
      (Q && ME.admin ? '<details style="margin-top:10px"><summary class="muted sm">Buyurtmani butunlay bekor qilish (administrator)</summary><form id="bkf" style="margin-top:8px">' +
        '<input id="sabab" placeholder="Sababi (masalan: xato kiritilgan)"><button class="rg" style="margin-top:8px;width:100%">Bekor qilish</button></form>' +
        '<p class="muted sm">To\'lov olingan bo\'lsa, avval «Qaytarish» qiling. Bemor voz kechgan bo\'lsa — «Otkaz» tugmasidan foydalaning.</p></details>' : '') + '</div></div></div>';
    V.innerHTML = h;
    bogla();
    if (otkazOch) { otkazOch = false; otkazOchish(); }
  }
  function otkazOchish(bxId) {
    var k = $('#otkk', V); if (!k) return;
    k.hidden = false;
    if (bxId) $$('input[name=ox]', k).forEach(function (c) { c.checked = c.value === String(bxId); });
    otkazHisob();
    k.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(function () { var s = $('#osabab', V); if (s) s.focus(); }, 300);
  }
  function otkazHisob() {
    var b = D.b, S = 0, n = 0;
    $$('input[name=ox]:checked', V).forEach(function (c) { S += +c.dataset.narx; n++; });
    var jami = b.jami - S, ch = Math.min(b.chegirma, Math.max(jami, 0)), net = jami <= 0 ? 0 : jami - ch;
    var ortiq = Math.max(b.tolangan - net, 0), info = $('#oinfo', V);
    $('#oqayt', V).hidden = !(n && ortiq > 0);
    info.hidden = !n;
    info.className = 'warn' + (ortiq > 0 ? ' r' : '');
    info.innerHTML = n ? (n + ' ta tekshiruv, ' + pul(S) + " so'm. Yangi summa: <b>" + pul(net) + " so'm</b>. " +
      (ortiq > 0 ? 'Bemorga <b>' + pul(ortiq) + " so'm</b> qaytariladi." : (net - b.tolangan > 0 ? 'Qolgan qarz: ' + pul(net - b.tolangan) + " so'm." : '')) +
      (n === D.items.length ? ' Buyurtma to\'liq bekor bo\'ladi.' : '')) : '';
    return { n: n, ortiq: ortiq };
  }
  async function qayta(fn, ok) {
    await fn(); if (ok) toast(ok, 'ok');
    D = await yukla(); yangi = false; chiz();
  }
  function bogla() {
    $$('[data-a]', V).forEach(function (el) {
      el.addEventListener('click', function () {
        var a = el.dataset.a;
        if (a === 'chek') jim(bajar(el, function () { return chekChop(id); }));
        if (a === 'natija') jim(bajar(el, function () { return natijaChop(id); }));
        if (a === 'otkaz') otkazOchish();
        if (a === 'otkaz1') otkazOchish(+el.dataset.id);
        if (a === 'otkazyop') { var kk = $('#otkk', V); if (kk) kk.hidden = true; }
        if (a === 'tolovga') { var t = $('#tsum'); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); t.select(); } }
        if (a === 'berildi') jim(bajar(el, function () { return qayta(function () { return rpc('natija_berildi', { p_buyurtma: id }); }, 'Belgilandi: natija bemorga berildi.'); }));
        if (a === 'ochir' && confirm('«' + el.dataset.nom + '» olib tashlansinmi?'))
          jim(bajar(el, function () { return qayta(function () { return rpc('xizmat_olib_tashlash', { p_bx: +el.dataset.id }); }, 'Olib tashlandi.'); }));
        if (a === 'qosh') {
          var v = +$('#qx').value; if (!v) { toast('Ro\'yxatdan tanlang.', 'ogoh'); return; }
          jim(bajar(el, function () { return qayta(function () { return rpc('xizmat_qoshish', { p_buyurtma: id, p_xizmat: v }); }, "Qo'shildi. Endi qolgan to'lovni oling."); }));
        }
        if (a === 'qaytar' && confirm('Bemorga ' + pul(el.dataset.s) + ' so\'m qaytarilsinmi?'))
          jim(bajar(el, function () { return qayta(function () { return rpc('tolov_qaytarish', { p_tolov: +el.dataset.id }); }, 'Qaytarildi. Pulni bemorga bering.'); }));
      });
    });
    var tf = $('#tf');
    if (tf) tf.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = num($('#tsum').value), turi = turiOl('pt', tf);
      jim(bajar($('button', tf), function () { return qayta(function () { return rpc('tolov_olish', { p_buyurtma: id, p_summa: s, p_turi: turi, p_izoh: '' }); }, pul(s) + " so'm qabul qilindi."); }));
    });
    $$('input[name=ox]', V).forEach(function (c) { c.addEventListener('change', otkazHisob); });
    var otel = $('#otel', V);
    if (otel) otel.addEventListener('input', function () {
      var dd = otel.value.replace(/\D/g, ''); if (dd.length > 9 && dd.indexOf('998') === 0) dd = dd.slice(3); dd = dd.slice(0, 9);
      otel.value = [dd.slice(0, 2), dd.slice(2, 5), dd.slice(5, 7), dd.slice(7, 9)].filter(Boolean).join(' ');
    });
    var obtn = $('#obtn', V);
    if (obtn) obtn.addEventListener('click', function () {
      var hs = otkazHisob(), ids = $$('input[name=ox]:checked', V).map(function (c) { return +c.value; });
      var sabab = $('#osabab').value.trim(), tel = $('#otel').value.replace(/\D/g, '');
      if (!ids.length) { toast('Qaysi tekshiruvga otkaz qilinayotganini belgilang.', 'ogoh'); return; }
      if (sabab.length < 3) { toast('Otkaz sababini yozing.', 'ogoh'); $('#osabab').focus(); return; }
      if (tel.length < 9) { toast("Bemorning ishlayotgan telefon raqamini to'liq yozing.", 'ogoh'); $('#otel').focus(); return; }
      var turi = turiOl('oturi', V);
      if (!confirm(ids.length + ' ta tekshiruvga otkaz qilinsinmi?' + (hs.ortiq > 0 ? '\nBemorga ' + pul(hs.ortiq) + " so'm qaytariladi (" + turiMatn(turi) + ').' : ''))) return;
      jim(bajar(obtn, function () {
        return qayta(function () {
          return rpc('otkaz_qilish', { p_buyurtma: id, p_bxlar: ids, p_sabab: sabab, p_telefon: tel, p_qaytar: hs.ortiq > 0 ? turi : null })
            .then(function (r) { if (r && r.qaytarildi > 0) toast('Bemorga ' + pul(r.qaytarildi) + " so'm qaytaring.", 'ogoh'); });
        }, 'Otkaz saqlandi.');
      }));
    });
    var chf = $('#chf');
    if (chf) chf.addEventListener('submit', function (e) {
      e.preventDefault();
      jim(bajar($('button', chf), function () { return qayta(function () { return rpc('chegirma_berish', { p_buyurtma: id, p_summa: num($('#chs').value) }); }, 'Chegirma saqlandi.'); }));
    });
    var shs = $('#shs');
    if (shs) shs.addEventListener('change', function () {
      jim(bajar(shs, function () { return qayta(function () { return rpc('shifokor_belgilash', { p_buyurtma: id, p_shifokor: shs.value ? +shs.value : null }); }, 'Saqlandi.'); }));
    });
    var bkf = $('#bkf');
    if (bkf) bkf.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = $('#sabab').value.trim();
      if (!s) { toast('Bekor qilish sababini yozing.', 'ogoh'); $('#sabab').focus(); return; }
      if (!confirm('Buyurtma bekor qilinsinmi?')) return;
      jim(bajar($('button', bkf), function () { return qayta(function () { return rpc('bekor_qilish', { p_buyurtma: id, p_sabab: s }); }, 'Buyurtma bekor qilindi.'); }));
    });
  }
  chiz();
  if (yangi && huquq('qabul') && ME.klinika.auto_chek === '1') setTimeout(function () { jim(chekChop(id).catch(function (e) { toast(xatoMatn(e), 'xato'); })); }, 350);
};

/* ---------- chop etiladigan hujjatlar ---------- */
async function chekChop(id) {
  var d = await rpc('chek', { p_id: id }), b = d.b, k = ME.klinika || {};
  var qator = function (bo, t) {
    var gr = d.items.filter(function (x) { return x.bolim === bo; });
    return gr.length ? '<tr class="g"><td colspan="2">' + t + '</td></tr>' + gr.map(function (x) { return '<tr><td>' + esc(x.nom) + '</td><td class="r">' + pul(x.narx) + '</td></tr>'; }).join('') : '';
  };
  chopEt('<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Chek № ' + b.raqam + '</title><style>' +
    '@page{size:80mm auto;margin:3mm}body{font-family:"Segoe UI",Arial,sans-serif;width:72mm;margin:0 auto;font-size:12.5px;color:#000}' +
    'h1{font-size:16px;text-align:center;margin:2px 0}.c{text-align:center}.sm{font-size:11px}' +
    '.nr{font-size:34px;font-weight:800;text-align:center;border:2px solid #000;border-radius:8px;margin:4px 0 8px;padding:2px}' +
    'table{width:100%;border-collapse:collapse}td{padding:2px 0;vertical-align:top}td.r{text-align:right;white-space:nowrap;padding-left:6px}' +
    'hr{border:0;border-top:1px dashed #000;margin:7px 0}.big td{font-size:15px;font-weight:700}.g td{font-weight:700;padding-top:5px;font-size:11.5px}</style></head><body>' +
    '<h1>' + esc(k.nom) + '</h1>' + (klinikaInfo() ? '<div class="c sm">' + esc(klinikaInfo()) + '</div>' : '') +
    '<hr><div class="c sm">NAVBAT RAQAMI</div><div class="nr">№ ' + b.raqam + '</div>' +
    '<div>Sana: ' + esc(b.sana) + ' ' + esc(b.vaqt) + '</div><div>Bemor: <b>' + esc(b.fio) + '</b></div>' + (b.shifokor ? '<div class="sm">Yo\'llagan: ' + esc(b.shifokor) + '</div>' : '') +
    '<hr><table>' + qator('lab', 'LABORATORIYA') + qator('utt', 'UTT') + '</table>' +
    '<hr><table><tr><td>Jami</td><td class="r">' + pul(b.jami) + '</td></tr>' + (b.chegirma ? '<tr><td>Chegirma</td><td class="r">-' + pul(b.chegirma) + '</td></tr>' : '') +
    '<tr class="big"><td>To\'lanadi</td><td class="r">' + pul(b.net) + ' so\'m</td></tr><tr><td>To\'landi</td><td class="r">' + pul(b.tolangan) + '</td></tr>' +
    (b.qarz > 0 ? '<tr class="big"><td>QARZ</td><td class="r">' + pul(b.qarz) + '</td></tr>' : '') + '</table>' +
    '<hr><div class="c sm">' + (k.chek_izoh ? esc(k.chek_izoh).replace(/\n/g, '<br>') : 'Natijani olishda ushbu chekni ko\'rsating.<br>Sog\'ligingiz uchun rahmat!') + '</div></body></html>');
}

async function natijaChop(id) {
  var d = await rpc('natija_blank', { p_id: id }), b = d.b, k = ME.klinika || {};
  if (!d.lab.length && !d.utt.length) throw new Error('Hali birorta natija tayyor emas.');
  var logo = new URL('logo.png', location.href).href;
  var info = [k.manzil, k.telefon].filter(Boolean).map(esc).join('<br>');
  var bosh = function (tur, nom) {
    return '<div class="hd"><img src="' + logo + '" alt="' + esc(k.nom) + '"><div class="i">' + info + '</div></div>' +
      '<div class="tt"><small>' + tur + '</small>' + esc(nom) + '</div>' +
      '<div class="pt"><div class="w"><span>Bemor (F.I.Sh.)</span><b>' + esc(b.fio) + '</b></div><div><span>Yoshi</span><b>' + (yosh(b.tug_yil) || '—') + '</b></div>' +
      '<div><span>Jinsi</span><b>' + (jinsN(b.jins) || '—') + '</b></div><div><span>Sana</span><b>' + esc(sanaF(b.sana)) + '</b></div>' +
      '<div><span>Buyurtma №</span><b>' + b.raqam + '</b></div><div class="w"><span>Yo\'llagan shifokor</span><b>' + esc(b.shifokor || '—') + '</b></div></div>';
  };
  var oxir = function (kim, ism) {
    return '<div class="sp"></div><div class="sig"><div>' + kim + ': <i></i> <b>' + esc(ism || '') + '</b></div><div class="mo">M.O.</div></div>' +
      (k.natija_izoh ? '<div class="ft">' + esc(k.natija_izoh) + '</div>' : '');
  };
  var matn = function (t) {
    return esc(t || '').split('\n').map(function (l) {
      return l.replace(/^((?:ЗАКЛЮЧЕНИЕ|Заключение|Рекомендовано|Рекомендация|XULOSA|Xulosa|Tavsiya)[^:]*:?|[А-ЯЁ][А-ЯЁ ,.\-()]{3,}:)/, '<b>$1</b>');
    }).join('\n');
  };
  var sahifa = d.lab.map(function (x) {
    var bitta = x.qatorlar.length === 1;
    return '<section class="pg">' + bosh('Laboratoriya tahlili', x.nom) +
      '<table><thead><tr><th>' + (bitta ? 'Tahlil' : 'Ko\'rsatkich') + '</th><th>Natija</th><th></th><th>Birlik</th><th>Me\'yor</th></tr></thead><tbody>' +
      x.qatorlar.map(function (r) {
        var fl = chegara(r.qiymat, r.meyor, b.jins);
        return '<tr class="' + (fl ? 'o' : '') + '"><td>' + esc(r.nom) + '</td><td class="v">' + esc(r.qiymat) + '</td><td class="f">' + fl + '</td><td>' + esc(r.birlik) +
          '</td><td class="m">' + esc(r.meyor) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      (x.qatorlar.some(function (r) { return chegara(r.qiymat, r.meyor, b.jins); }) ? '<p class="iz">↑ / ↓ — me\'yordan yuqori / past</p>' : '') +
      oxir('Laborant', x.bajardi_ism) + '</section>';
  }).concat(d.utt.map(function (x) {
    return '<section class="pg">' + bosh('Ultratovush tekshiruvi (UTT)', x.nom) + '<div class="x">' + matn(x.xulosa) + '</div>' + oxir('UTT shifokori', x.bajardi_ism) + '</section>';
  }));
  var P = '#e0157c';
  chopEt('<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Natija — ' + esc(b.fio) + '</title><style>' +
    '@page{size:A4;margin:7mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'body{font-family:"Segoe UI",Arial,sans-serif;color:#111;font-size:13px;margin:0}' +
    '.ram{position:fixed;top:0;left:0;right:0;bottom:0;border:2px solid ' + P + ';border-radius:10px;outline:1px solid ' + P + ';outline-offset:-6px}' +
    '.pg{padding:9mm 10mm 7mm;min-height:281mm;display:flex;flex-direction:column;' +
      'break-after:page;page-break-after:always;-webkit-box-decoration-break:clone;box-decoration-break:clone}.pg:last-child{break-after:auto;page-break-after:auto}' +
    '.hd{display:flex;justify-content:space-between;align-items:center;gap:20px;border-bottom:2.5px solid ' + P + ';padding-bottom:8px}' +
    '.hd img{height:19mm;width:auto}.hd .i{text-align:right;font-size:11.5px;color:#333;line-height:1.5}' +
    '.tt{text-align:center;margin:12px 0 10px;font-size:18px;font-weight:800;color:#1a1a1a}.tt small{display:block;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:' + P + ';font-weight:700;margin-bottom:2px}' +
    '.pt{display:grid;grid-template-columns:repeat(4,1fr);gap:6px 14px;background:#fdf0f6;border:1px solid #f6c4dc;border-radius:8px;padding:9px 12px;margin-bottom:14px}' +
    '.pt .w{grid-column:span 2}.pt span{display:block;font-size:9.5px;color:#777;text-transform:uppercase;letter-spacing:.05em}.pt b{font-size:13px}' +
    'table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;color:#fff;background:' + P + ';padding:6px 8px;text-transform:uppercase;letter-spacing:.04em}' +
    'td{padding:5px 8px;border-bottom:1px solid #e6e6e6}tbody tr:nth-child(even) td{background:#fafafa}td.v{font-weight:700;width:16%}td.m{color:#444}' +
    'tr.o td.v,td.f{color:#c01048}td.f{width:16px;font-weight:800}.iz{font-size:10.5px;color:#777;margin:6px 0 0}' +
    '.x{white-space:pre-wrap;line-height:1.5;font-size:12.8px}.x b{color:#000}.sp{flex:1;min-height:10mm}' +
    '.sig{display:flex;justify-content:space-between;align-items:flex-end;font-size:12.5px;margin-top:8mm}.sig i{display:inline-block;width:45mm;border-bottom:1px solid #000;margin:0 6px}' +
    '.mo{color:#999;font-size:11px}.ft{margin-top:5mm;font-size:10.5px;color:#666;border-top:1px solid #eee;padding-top:5px;text-align:center}</style></head><body><div class="ram"></div>' +
    sahifa.join('') + '</body></html>');
  if (d.kutilmoqda.length) toast('Hali tayyor emas: ' + d.kutilmoqda.join(', ') + '. Blankada faqat tayyorlari chiqadi.', 'ogoh');
}

/* =====================================================================
   SAHIFALAR — 2-qism: laboratoriya, UTT, bemorlar, kassa, hisobot
   ===================================================================== */
function navbat(bolim) {
  return async function (V, p, q) {
    var k = q.get('k') === 'tayyor' ? 'tayyor' : 'kut';
    async function chiz() {
      var d = await rpc('ish_navbati', { p_bolim: bolim, p_k: k });
      V.innerHTML = sarlavha(bolim === 'lab' ? 'Laboratoriya' : 'UTT — ultratovush', "Bemorni tanlab, natijani kiriting. Ro'yxat o'zi yangilanib turadi.") +
        '<div class="flt"><a href="#/' + bolim + '" class="' + (k === 'kut' ? 'on' : '') + '">Kutayotganlar<i>' + d.soni_kut + '</i></a>' +
        '<a href="#/' + bolim + '?k=tayyor" class="' + (k === 'tayyor' ? 'on' : '') + '">Tayyor (oxirgi 7 kun) — tuzatish<i>' + d.soni_tay + '</i></a></div>' +
        (d.rows.length ? '<div class="jobs">' + d.rows.map(function (r) {
          return '<div class="job ' + bolim + '"><div class="jh"><span class="nr">' + r.raqam + '</span><div style="flex:1;min-width:0"><b>' + esc(r.fio) + '</b><span>' +
            (r.tug_yil ? yosh(r.tug_yil) + ' yosh · ' : '') + (r.jins ? jinsN(r.jins) + ' · ' : '') + (r.sana !== bugun() ? esc(sanaF(r.sana)) + ' ' : '') + esc(r.vaqt) + '</span></div>' +
            (r.qarz > 0 ? '<span class="tag r">to\'lanmagan</span>' : '') + '</div>' +
            '<div class="chips">' + (r.ishlar || []).map(function (i) { return '<span class="chip ' + (i.holat === 'tayyor' ? 'ok' : '') + '">' + esc(i.nom) + '</span>'; }).join('') + '</div>' +
            '<div class="row"><a class="btn ' + bolim + '" href="#/natija/' + r.id + '/' + bolim + '">' + ic('edit', 16) + ' ' + (k === 'tayyor' ? "Ko'rish / tuzatish" : 'Natijani kiritish') + '</a>' +
            (ME.admin && k !== 'tayyor' ? '<a class="btn g auto" title="Faqat administrator" href="#/b/' + r.id + '?otkaz=1">' + ic('undo', 16) + ' Otkaz</a>' : '') + '</div></div>';
        }).join('') + '</div>' : '<div class="card">' + bosh(k === 'tayyor' ? "Oxirgi 7 kunda tayyor natija yo'q" : "Hozircha kutayotgan bemor yo'q. Yangi bemor kelsa shu yerda chiqadi.") + '</div>');
      ME.nav = ME.nav || {}; ME.nav[bolim] = d.soni_kut; badgeYangila();
    }
    await chiz();
    yangilab(V, chiz, 8);
  };
}
VIEWS.lab = navbat('lab');
VIEWS.utt = navbat('utt');

/* ---------- natija kiritish ---------- */
VIEWS.natija = async function (V, p) {
  var id = +p[0], bolim = p[1] === 'utt' ? 'utt' : 'lab';
  if (!huquq(bolim)) { V.innerHTML = xatoBlok("Sizda bu bo'lim uchun ruxsat yo'q."); return; }
  var d = await rpc('natija_ochish', { p_id: id, p_bolim: bolim }), b = d.b;
  var chopMumkin = b.qarz <= 0 || ME.admin;
  if (!d.items.length) { V.innerHTML = xatoBlok("Bu buyurtmada bu bo'lim tekshiruvi yo'q."); return; }
  V.innerHTML = sarlavha(esc(b.fio),
      '№ ' + b.raqam + ' · ' + esc(sanaF(b.sana)) + (b.tug_yil ? ' · ' + yosh(b.tug_yil) + ' yosh' : '') + (b.jins ? ' · ' + jinsN(b.jins) : '') + (b.shifokor ? " · yo'llagan: " + esc(b.shifokor) : ''),
      '<a class="btn g" href="#/b/' + b.id + '">' + ic('list', 16) + ' Buyurtma</a>' + (ME.admin && !b.bekor ? ' <a class="btn g" href="#/b/' + b.id + '?otkaz=1">' + ic('undo', 16) + ' Otkaz</a>' : ''),
      '<a href="#/' + bolim + '">' + (bolim === 'lab' ? 'Laboratoriya' : 'UTT') + '</a> / № ' + b.raqam) +
    (b.bekor ? '<div class="next r"><div class="ni">' + ic('x', 22) + '</div><div class="nt"><b>Buyurtma bekor qilingan.</b> Natija kiritilmaydi.</div></div>' : '') +
    (b.qarz > 0 ? '<div class="msg ogoh">' + ic('alert') + '<span>Bemor hali to\'liq to\'lamagan (' + pul(b.qarz) + ' so\'m). Natijani kiritavering — qabulxona to\'lovdan keyin beradi.</span></div>' : '') +
    '<form id="nf">' + d.items.map(function (x) {
      return '<div class="nb ' + bolim + '"><div class="nh"><h2>' + esc(x.nom) + '</h2>' + (x.holat === 'tayyor' ? '<span class="tag y">' + ic('check', 13) + ' Tayyor' +
        (x.bajardi_ism ? ' · ' + esc(x.bajardi_ism) : '') + '</span>' : '<span class="tag o">' + ic('clock', 13) + ' Kutilmoqda</span>') + '</div>' +
        (bolim === 'lab' ? '<div class="tw"><table class="nt"><thead><tr><th>Ko\'rsatkich</th><th>Natija</th><th>Birlik</th><th>Me\'yor</th><th></th></tr></thead><tbody>' +
          x.qatorlar.map(function (r) {
            var fl = chegara(r.qiymat, r.meyor, b.jins);
            return '<tr class="' + (fl ? 'out' : '') + '" data-n="' + r.id + '"><td class="pn">' + esc(r.nom) + '</td><td><input class="nv" value="' + esc(r.qiymat) + '" autocomplete="off"></td>' +
              '<td style="width:100px"><input class="ms mb" tabindex="-1" value="' + esc(r.birlik) + '" placeholder="birlik"></td><td style="width:260px"><input class="ms mm" tabindex="-1" title="' + esc(r.meyor) + '" value="' + esc(r.meyor) +
              '" placeholder="me\'yor"></td><td class="fl">' + fl + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<textarea data-x="' + x.id + '" rows="11" placeholder="UTT xulosasini yozing…">' + esc(x.xulosa) + '</textarea>' +
          (x.shablonlar && x.shablonlar.length ? '<div class="row" style="margin-top:8px">' +
            (x.shablonlar.length > 1 ? '<select data-shs="' + x.id + '">' + x.shablonlar.map(function (h, i) { return '<option value="' + i + '">' + esc(h.nom) + '</option>'; }).join('') + '</select>' : '') +
            '<button type="button" class="g sm auto" data-sh="' + x.id + '">' + ic('file', 14) + ' Shablonni qo\'yish</button></div>' : '')) + '</div>';
    }).join('') +
    (b.bekor ? '' : '<div class="savebar"><span class="muted sm" style="margin-right:auto;align-self:center">' + (bolim === 'lab' ? '<b>Enter</b> yoki <b>↓</b> — keyingi ko\'rsatkich, <b>↑</b> — oldingisi. Sichqoncha shart emas. ' : 'Tayyor natijani ham o\'zgartirib, qayta «Saqlash» bosish mumkin. ') +
      'Hamma joy to\'ldirilsa — «Tayyor» bo\'ladi.</span>' + (chopMumkin ? '<button type="button" class="g" id="svp">' + ic('printer', 16) + ' Saqlash va chop etish</button>' : '') +
      '<button class="' + bolim + '" id="sv">' + ic('check') + ' Saqlash</button></div>') + '</form>';
  var SH = {}; d.items.forEach(function (x) { SH[x.id] = x.shablonlar || []; });
  var inputs = $$('input.nv', V);
  inputs.forEach(function (inp, i) {
    inp.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); n = inputs[i + 1]; if (!n) { var s = $('#sv'); if (s) s.focus(); return; } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); n = inputs[i - 1]; }
      if (n) { n.focus(); n.select(); n.scrollIntoView({ block: 'nearest' }); }
    });
    inp.addEventListener('focus', function () { inp.select(); });
  });
  $$('input.ms', V).forEach(function (m) { m.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); }); });
  $$('.nt tbody tr', V).forEach(function (tr) {
    var v = $('input.nv', tr), m = $('input.mm', tr), f = $('.fl', tr);
    function u() { var r = chegara(v.value, m.value, b.jins); f.textContent = r; tr.classList.toggle('out', !!r); }
    v.addEventListener('input', u); m.addEventListener('input', u);
  });
  $$('[data-sh]', V).forEach(function (bt) {
    bt.addEventListener('click', function () {
      var t = $('textarea[data-x="' + bt.dataset.sh + '"]', V);
      if (t.value.trim() && !confirm('Yozilgan matn shablon bilan almashtirilsinmi?')) return;
      var sl = $('select[data-shs="' + bt.dataset.sh + '"]', V), h = SH[bt.dataset.sh][sl ? +sl.value : 0];
      if (!h) return;
      t.value = h.matn; t.focus(); OZGARGAN = true;
    });
  });
  var nf = $('#nf');
  nf.addEventListener('input', function () { OZGARGAN = true; });
  function yigish() {
    var data = { q: {}, x: {} };
    $$('.nt tbody tr', V).forEach(function (tr) {
      data.q[tr.dataset.n] = { q: $('input.nv', tr).value, b: $('input.mb', tr).value, m: $('input.mm', tr).value };
    });
    $$('textarea[data-x]', V).forEach(function (t) { data.x[t.dataset.x] = t.value; });
    return data;
  }
  async function saqla(chop) {
    var r = await rpc('natija_saqlash', { p_id: id, p_bolim: bolim, p_data: yigish() });
    OZGARGAN = false;
    toast('Saqlandi: ' + r.tayyor + ' / ' + r.jami + ' tayyor.' + (r.tayyor < r.jami ? " Bo'sh joylar qolgan." : ''), r.tayyor < r.jami ? 'ogoh' : 'ok');
    if (chop && r.tayyor > 0) await natijaChop(id);
    if (!chop && r.tayyor === r.jami) { location.hash = '#/' + bolim; return; }
    await yonalish();
  }
  nf.addEventListener('submit', function (e) { e.preventDefault(); jim(bajar($('#sv'), function () { return saqla(false); })); });
  var svp = $('#svp');
  if (svp) svp.addEventListener('click', function () { jim(bajar(svp, function () { return saqla(true); })); });
  var bo = inputs.filter(function (i) { return !i.value; })[0] || inputs[0];
  if (bo) bo.focus(); else { var ta = $('#nf textarea'); if (ta) ta.focus(); }
};

/* ---------- bemorlar ---------- */
VIEWS.bemorlar = async function (V, p, q) {
  var s = (q.get('q') || '').trim();
  var rows = await rpc('bemorlar', { p_q: s });
  V.innerHTML = sarlavha('Bemorlar', s ? 'Qidiruv: «' + esc(s) + '» — ' + rows.length + ' ta' : "Oxirgi ro'yxatga olinganlar",
      '<form class="srch" id="bsf" style="min-width:300px"><input id="bsi" value="' + esc(s) + '" placeholder="Ism, familiya yoki telefon">' + ic('search') + '</form>') +
    '<div class="card"><div class="tw"><table><thead><tr><th>Bemor</th><th>Telefon</th><th>Yosh</th><th>Tashrif</th><th>Oxirgi</th><th></th></tr></thead><tbody>' +
    (rows.length ? rows.map(function (r) {
      return '<tr class="cl" data-href="#/bemor/' + r.id + '"><td><b>' + esc(r.fio) + '</b>' + (r.jins ? ' <span class="muted sm">· ' + jinsN(r.jins) + '</span>' : '') +
        (r.qarz > 0 && huquq('qabul') ? ' <span class="tag r">qarz ' + pul(r.qarz) + '</span>' : '') + '</td><td class="n">' + esc(telf(r.telefon)) + '</td><td>' + yosh(r.tug_yil) +
        '</td><td>' + r.tashrif + '</td><td class="muted">' + esc(r.oxirgi ? sanaF(r.oxirgi) : '') + '</td><td class="right">' +
        (huquq('qabul') ? '<a class="btn g sm" href="#/qabul?bemor=' + r.id + '">' + ic('plus', 14) + ' Qabul</a>' : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="6">' + bosh('Bemor topilmadi', 'users') + '</td></tr>') + '</tbody></table></div></div>';
  var i = $('#bsi'); i.focus(); i.setSelectionRange(i.value.length, i.value.length);
  $('#bsf').addEventListener('submit', function (e) { e.preventDefault(); location.hash = '#/bemorlar' + (i.value.trim() ? '?q=' + encodeURIComponent(i.value.trim()) : ''); });
};

VIEWS.bemor = async function (V, p) {
  var id = +p[0];
  var d = await rpc('bemor_karta', { p_id: id }), b = d.p;
  V.innerHTML = sarlavha(esc(b.fio),
      '<a href="tel:' + esc(b.telefon) + '">' + esc(telf(b.telefon)) + '</a>' + (b.tug_yil ? ' · ' + b.tug_yil + ' y.t. (' + yosh(b.tug_yil) + ' yosh)' : '') +
        (b.jins ? ' · ' + jinsN(b.jins) : '') + (b.manzil ? ' · ' + esc(b.manzil) : '') + " · ro'yxatga olingan: " + esc(sanaF(b.royxat_sana)),
      huquq('qabul') ? '<a class="btn" href="#/qabul?bemor=' + b.id + '">' + ic('plus', 16) + ' Yangi qabul</a>' : '',
      '<a href="#/bemorlar">Bemorlar</a> / ' + esc(b.fio)) +
    (b.qarz > 0 && huquq('qabul') ? '<div class="msg xato">' + ic('alert') + '<span>Bemorning to\'lanmagan qarzi: <b>' + pul(b.qarz) + ' so\'m</b></span></div>' : '') +
    '<div class="cols"><div class="card"><h2>Tashriflar tarixi</h2>' + (d.rows.length ? d.rows.map(function (r) {
      return '<div class="lrow"><span class="nr">' + r.raqam + '</span><div class="grow"><b>' + esc(sanaF(r.sana)) + ', ' + esc(r.vaqt) + '</b><span>' + esc(r.nomlar) + '</span></div>' +
        holat(r) + qarzTag(r) + '<a class="btn g sm" href="#/b/' + r.id + '">Ochish</a></div>';
    }).join('') : bosh("Hali tashrif yo'q", 'clock')) + '</div>' +
    (huquq('qabul') ? '<div class="card"><h2>Ma\'lumotlarni tuzatish</h2><form id="bf"><label style="margin-top:0">Familiya va ism</label><input name="fio" value="' + esc(b.fio) + '" required>' +
      '<label>Telefon</label><input name="telefon" value="' + esc(telf(b.telefon)) + '" required>' +
      '<div class="r2"><div><label>Tug\'ilgan yil</label><input name="tug_yil" value="' + esc(b.tug_yil || '') + '" maxlength="4" inputmode="numeric"></div>' +
      '<div><label>Jinsi</label><div class="seg"><input type="radio" name="jins" value="E" id="e1"' + (b.jins === 'E' ? ' checked' : '') + '><label for="e1">Erkak</label>' +
      '<input type="radio" name="jins" value="A" id="a1"' + (b.jins === 'A' ? ' checked' : '') + '><label for="a1">Ayol</label></div></div></div>' +
      '<label>Manzil</label><input name="manzil" value="' + esc(b.manzil || '') + '"><button style="margin-top:16px">' + ic('check', 16) + ' Saqlash</button></form></div>' : '') + '</div>';
  var bf = $('#bf');
  if (bf) bf.addEventListener('submit', function (e) {
    e.preventDefault();
    var j = $('input[name=jins]:checked', bf);
    jim(bajar($('button', bf), async function () {
      await rpc('bemor_saqla', { p_id: id, p_fio: bf.fio.value, p_telefon: bf.telefon.value, p_tug_yil: bf.tug_yil.value, p_jins: j ? j.value : '', p_manzil: bf.manzil.value });
      await yonalish();
    }, 'Saqlandi.'));
  });
};

/* ---------- kassa ---------- */
VIEWS.kassa = async function (V, p, q) {
  var d = await rpc('kassa', { p_sana: ME.admin ? (q.get('sana') || bugun()) : null }), sana = d.sana;
  var tol = d.tolovlar;
  var h = sarlavha('Kassa', esc(sanaF(sana)) + (d.admin ? '' : " · faqat siz qabul qilgan to'lovlar"),
    '<span class="np">' + (d.admin ? '<input type="date" id="ksana" value="' + esc(sana) + '" style="width:auto"> ' : '') +
    '<button type="button" class="g" onclick="window.print()">' + ic('printer', 16) + ' Chop etish</button></span>');
  if (d.admin) {
    h += '<div class="stats"><div class="st"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(d.naqd) + '</b><span>Naqd tushum</span></div></div>' +
      '<div class="st utt"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(d.karta) + '</b><span>Karta tushum</span></div></div>' +
      '<div class="st lab"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(d.otkazma) + '</b><span>O\'tkazma tushum</span></div></div>' +
      '<div class="st er"><div class="si">' + ic('receipt', 22) + '</div><div><b>' + pul(d.xnaqd) + '</b><span>Naqd xarajat</span></div></div>' +
      '<div class="st ok"><div class="si">' + ic('check', 22) + '</div><div><b>' + pul(d.naqd - d.xnaqd) + '</b><span>Kassada bo\'lishi kerak (naqd)</span></div></div></div>';
  }
  h += '<div class="cols"><div><div class="card"><h2>To\'lovlar</h2><div class="tw"><table><thead><tr><th>Vaqt</th><th>№</th><th>Bemor</th><th class="right">Summa</th><th>Turi</th>' +
    (d.admin ? '<th>Kim</th>' : '') + '</tr></thead><tbody>' +
    (tol.length ? tol.map(function (t) {
      return '<tr class="cl"' + (t.buyurtma_id ? ' data-href="#/b/' + t.buyurtma_id + '"' : '') + '><td class="muted n">' + esc(t.vaqt) + '</td><td>' + (t.raqam ? '<span class="nr">' + t.raqam + '</span>' : '') +
        '</td><td>' + esc(t.fio) + (t.izoh ? '<br><span class="muted sm">' + esc(t.izoh) + '</span>' : '') + '</td><td class="right n"><b class="' + (t.summa < 0 ? 'qarz' : '') + '">' + pul(t.summa) +
        '</b></td><td class="nowrap">' + turiN(t.turi) + '</td>' + (d.admin ? '<td>' + esc(t.kim_ism) + '</td>' : '') + '</tr>';
    }).join('') : '<tr><td colspan="6">' + bosh("To'lov yo'q", 'cash') + '</td></tr>') + '</tbody></table></div></div></div><div>';
  h += '<div class="card"><h2>' + ic('calc') + ' Kunni yopish — kassani topshirish</h2>';
  if (d.admin) {
    h += (d.topshirish.length ? d.topshirish.map(function (t) {
      var farq = t.sanalgan - t.kutilgan;
      return '<div class="lrow"><div class="grow"><b>' + esc(t.kim_ism) + ' · ' + esc(t.vaqt) + '</b><span>Hisob: ' + pul(t.kutilgan) + ' · Sanalgan: ' + pul(t.sanalgan) +
        (t.izoh ? ' · ' + esc(t.izoh) : '') + '</span></div>' + (farq === 0 ? '<span class="tag y">to\'g\'ri</span>' : '<span class="tag r">farq ' + pul(farq) + '</span>') +
        '<button type="button" class="ib" data-kt="' + t.id + '" title="O\'chirish (xodim qayta topshira oladi)" style="color:var(--mu2)">' + ic('trash', 16) + '</button></div>';
    }).join('') : bosh('Bu kuni kassa topshirilmagan', 'clock')) +
    (d.kim.length ? '<hr><div class="muted sm" style="font-weight:600;margin-bottom:4px">Kim qancha oldi</div>' + d.kim.map(function (k) {
      return '<div class="kv"><span>' + esc(k.kim) + '</span><b>' + pul((k.naqd || 0) + (k.karta || 0) + (k.otkazma || 0)) + ' <span class="muted sm">(naqd ' + pul(k.naqd) + ')</span></b></div>';
    }).join('') : '') + '</div>';
    h += '<div class="card np"><h2>Xarajat yozish (bugun)</h2>' + xarajatForma() +
      d.xarajatlar.map(function (x) { return '<div class="lrow"><div class="grow"><b>' + pul(x.summa) + ' so\'m</b><span>' + esc(x.kategoriya || '') + ' ' + esc(x.izoh || '') + ' · ' + turiN(x.turi) + '</span></div></div>'; }).join('') + '</div>';
  } else if (d.topshirgan) {
    h += '<div class="msg ok">' + ic('check') + '<span>Bugungi kassa topshirilgan (' + esc(d.topshirgan) + '). Rahmat!</span></div></div>' + qabulXarajat(d);
  } else {
    h += '<p class="muted" style="margin-top:0">Ish kuni oxirida kassadagi <b>naqd pulni sanang</b> va miqdorini yozing. Karta to\'lovlarini qo\'shmang.</p>' +
      '<form id="ktf"><label>Kassadagi naqd pul (so\'m)</label><input id="knaqd" class="pulinp" inputmode="numeric" style="font-size:20px;font-weight:700">' +
      '<label>Izoh (ixtiyoriy)</label><input id="kizoh"><button class="ok" style="margin-top:14px;width:100%">' + ic('check', 16) + ' Kassani topshirish</button></form></div>' + qabulXarajat(d);
  }
  h += '</div></div>';
  V.innerHTML = h;
  var ks = $('#ksana'); if (ks) ks.addEventListener('change', function () { if (this.value) location.hash = '#/kassa?sana=' + this.value; });
  $$('[data-kt]', V).forEach(function (b) {
    b.onclick = function () {
      if (confirm("Yozuv o'chirilsinmi? Xodim qayta topshira oladi."))
        jim(bajar(b, async function () { await rpc('kassa_topshirish_ochir', { p_id: +b.dataset.kt }); await yonalish(); }, "O'chirildi."));
    };
  });
  var ktf = $('#ktf');
  if (ktf) ktf.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#knaqd').value.trim();
    if (v === '') { toast("Naqd pul miqdorini yozing (pul bo'lmasa 0).", 'ogoh'); return; }
    if (!confirm('Kassada ' + pul(num(v)) + " so'm naqd pul bor. Topshiramizmi?")) return;
    jim(bajar($('button', ktf), async function () { await rpc('kassa_topshirish', { p_naqd: num(v), p_izoh: $('#kizoh').value }); await yonalish(); }, 'Kassa topshirildi. Rahmat!'));
  });
  xarajatFormaBogla(V);
  $$('[data-xo]', V).forEach(function (bt) {
    bt.onclick = function () {
      if (confirm("Xarajat o'chirilsinmi?")) jim(bajar(bt, async function () { await rpc('xarajat_ochir', { p_id: +bt.dataset.xo }); await yonalish(); }, "O'chirildi."));
    };
  });
};
function qabulXarajat(d) {
  var naqdT = d.tolovlar.filter(function (t) { return t.turi === 'naqd'; }).reduce(function (s, t) { return s + Number(t.summa || 0); }, 0);
  return '<div class="card np"><h2>' + ic('receipt') + ' Kassadan chiqqan pul (xarajat)</h2>' +
    '<p class="muted sm" style="margin-top:-6px">Kassadan biror narsaga pul ishlatsangiz shu yerga yozing (summa va nimaga). Kun oxirida kassadan shu summa ayirib hisoblanadi.</p>' +
    xarajatForma(true) +
    (d.xarajatlar && d.xarajatlar.length ? '<hr>' + d.xarajatlar.map(function (x) {
      return '<div class="lrow"><div class="grow"><b>' + pul(x.summa) + ' so\'m</b><span>' + esc([x.kategoriya, x.izoh].filter(Boolean).join(' — ')) + ' · ' + turiN(x.turi) + '</span></div>' +
        '<button type="button" class="ib" data-xo="' + x.id + '" title="O\'chirish (xato yozilgan bo\'lsa)" style="color:var(--mu2)">' + ic('trash', 16) + '</button></div>';
    }).join('') : '') +
    '<div class="kv" style="margin-top:10px"><span>Naqd olindi</span><b>' + pul(naqdT) + '</b></div>' +
    '<div class="kv"><span>Naqd xarajat</span><b>− ' + pul(d.xnaqd || 0) + '</b></div>' +
    '<div class="kv"><span><b>Kassada bo\'lishi kerak</b></span><b style="font-size:17px">' + pul(naqdT - (d.xnaqd || 0)) + '</b></div></div>';
}

function xarajatForma(qabul) {
  return '<form id="xf"><div class="row"><input id="xsum" class="pulinp" inputmode="numeric" placeholder="Summa"><select id="xtur" class="auto"><option value="naqd">Naqd</option><option value="karta">Karta</option><option value="otkazma">O\'tkazma</option></select></div>' +
    '<div class="row" style="margin-top:8px"><input id="xkat" list="katl" placeholder="Kategoriya"><input id="xiz" placeholder="' + (qabul ? 'Nimaga? (masalan: suv, qog\'oz, taksi)' : 'Izoh') + '"></div>' +
    (qabul ? '<datalist id="katl"><option>Xo\'jalik</option><option>Oziq-ovqat</option><option>Kanstovar</option><option>Transport</option><option>Tozalash</option><option>Boshqa</option></datalist>' :
    '<datalist id="katl"><option>Reagentlar</option><option>Ijara</option><option>Maosh</option><option>Kommunal</option><option>Shifokor ulushi</option><option>Xodim ulushi</option><option>Boshqa</option></datalist>') +
    '<button class="g" style="margin-top:10px">' + ic('plus', 16) + ' Yozish</button></form>';
}
function xarajatFormaBogla(V) {
  var xf = $('#xf', V); if (!xf) return;
  xf.addEventListener('submit', function (e) {
    e.preventDefault();
    var s = num($('#xsum').value);
    if (!s) { toast('Xarajat summasini kiriting.', 'ogoh'); return; }
    jim(bajar($('button', xf), async function () {
      await rpc('xarajat_qosh', { p_summa: s, p_turi: $('#xtur').value, p_kategoriya: $('#xkat').value, p_izoh: $('#xiz').value, p_xodim: null, p_shifokor: null });
      await yonalish();
    }, 'Xarajat yozildi.'));
  });
}

/* ---------- qarzdorlar ---------- */
VIEWS.qarzdorlar = async function (V) {
  var d = await rpc('qarzdorlar');
  V.innerHTML = sarlavha('Qarzdorlar', "To'liq to'lamagan bemorlar" + (d.jami != null ? ' · jami <b class="qarz">' + pul(d.jami) + " so'm</b>" : '')) +
    '<div class="card"><div class="tw"><table><thead><tr><th>№</th><th>Sana</th><th>Bemor</th><th>Telefon</th><th>Tekshiruvlar</th><th class="right">Qarz</th></tr></thead><tbody>' +
    (d.rows.length ? d.rows.map(function (r) {
      return '<tr class="cl" data-href="#/b/' + r.id + '"><td><span class="nr">' + r.raqam + '</span></td><td class="muted">' + esc(sanaF(r.sana)) + '</td><td><b>' + esc(r.fio) + '</b></td>' +
        '<td><a href="tel:' + esc(r.telefon) + '">' + ic('phone', 14) + ' ' + esc(telf(r.telefon)) + '</a></td><td class="muted sm">' + esc(String(r.nomlar || '').slice(0, 60)) +
        '</td><td class="right"><b class="qarz">' + pul(r.qarz) + '</b></td></tr>';
    }).join('') : '<tr><td colspan="6">' + bosh("Qarzdor yo'q") + '</td></tr>') + '</tbody></table></div></div>';
};

/* ---------- davr tanlash (hisobot, xarajatlar, ulush) ---------- */
function davrlar() {
  var t = bugun(), y = t.slice(0, 4), m = t.slice(0, 7);
  var d = new Date(t + 'T12:00:00Z'), hd = (d.getUTCDay() + 6) % 7;
  var om = new Date(Date.UTC(+y, +t.slice(5, 7) - 2, 1)).toISOString().slice(0, 10);
  var omOxir = kunQosh(m + '-01', -1);
  return [['Bugun', t, t], ['Kecha', kunQosh(t, -1), kunQosh(t, -1)], ['Shu hafta', kunQosh(t, -hd), t], ['Shu oy', m + '-01', t],
          ["O'tgan oy", om, omOxir], ['Shu yil', y + '-01-01', t]];
}
function davrForma(yol, b, e) {
  return '<div class="card np"><form class="row" id="davr"><div><label style="margin-top:0">Dan</label><input type="date" id="db" value="' + b + '"></div>' +
    '<div><label style="margin-top:0">Gacha</label><input type="date" id="de" value="' + e + '"></div><button class="auto">Ko\'rsatish</button></form>' +
    '<div class="pres" style="margin-top:12px">' + davrlar().map(function (x) {
      return '<a class="btn ' + (x[1] === b && x[2] === e ? '' : 'g ') + 'sm" href="#/' + yol + (yol.indexOf('?') >= 0 ? '&' : '?') + 'b=' + x[1] + '&e=' + x[2] + '">' + x[0] + '</a>';
    }).join('') + '</div></div>';
}
function davrBogla(V, yol) {
  $('#davr', V).addEventListener('submit', function (e) {
    e.preventDefault();
    var b = $('#db').value, en = $('#de').value;
    if (!b || !en) return;
    if (b > en) { var t = b; b = en; en = t; }
    location.hash = '#/' + yol + (yol.indexOf('?') >= 0 ? '&' : '?') + 'b=' + b + '&e=' + en;
  });
}
function davrOl(q) {
  var b = q.get('b') || bugun().slice(0, 7) + '-01', e = q.get('e') || bugun();
  if (!/^\d{4}-\d\d-\d\d$/.test(b)) b = bugun().slice(0, 7) + '-01';
  if (!/^\d{4}-\d\d-\d\d$/.test(e)) e = bugun();
  return b > e ? [e, b] : [b, e];
}

/* ---------- Oylik va foizlar (ikkalasi alohida) ---------- */
var OYLAR = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
VIEWS.maosh = async function (V, p, q) {
  var oy = /^\d{4}-\d\d$/.test(q.get('oy') || '') ? q.get('oy') : bugun().slice(0, 7);
  if (q.get('t') === 'foiz') { location.hash = '#/hisobot?tur=ulush'; return; }
  var tab = q.get('t') === 'tarix' ? 'tarix' : 'oylik';
  var d = await rpc('maosh', { p_oy: oy + '-01' });
  var oyN = OYLAR[+oy.slice(5) - 1] + ' ' + oy.slice(0, 4);
  function oyQosh(n) { var y = +oy.slice(0, 4), m = +oy.slice(5) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + (m < 9 ? '0' : '') + (m + 1); }
  function yig(a, k) { return a.reduce(function (t, x) { return t + Number(x[k] || 0); }, 0); }
  function url(o, t) { return '#/maosh?oy=' + o + '&t=' + t; }
  var oyl = d.oylik, xf = d.xodimlar, sf = d.shifokorlar, tl = d.tolovlar;
  var jO = yig(oyl, 'oylik'), bO = yig(oyl, 'berildi'), qO = yig(oyl, 'qoldi');
  var jF = yig(xf, 'ulush') + yig(sf, 'ulush'), qF = yig(xf, 'qoldiq') + yig(sf, 'qoldiq'), bF = yig(xf, 'berildi') + yig(sf, 'berildi');
  var rol = function (x) { return x.admin ? 'Administrator' : [x.qabul ? 'Qabul' : '', x.lab ? 'Laboratoriya' : '', x.utt ? 'UTT' : ''].filter(Boolean).join(' · ') || '—'; };
  var berBtn = function (tur, x, s, kimga) {
    return '<button type="button" class="ok sm auto" data-ber="' + tur + '" data-' + kimga + '="' + esc(x.id) + '" data-sum="' + s + '" data-nom="' + esc(x.ism || x.fio) + '">' +
      ic('cash', 15) + ' Berish</button>';
  };

  var h = sarlavha('Xodimlar oyligi', oyN + ' · belgilangan maosh. Foizlar — Hisobotlar → «Foizlar» da',
      '<a class="btn g sm" href="' + url(oyQosh(-1), tab) + '">‹ ' + OYLAR[+oyQosh(-1).slice(5) - 1] + '</a>' +
      '<input type="month" id="moy" value="' + oy + '" style="width:auto">' +
      '<a class="btn g sm" href="' + url(oyQosh(1), tab) + '">' + OYLAR[+oyQosh(1).slice(5) - 1] + ' ›</a>') +
    '<div class="stats">' +
      '<a class="st ok" href="' + url(oy, 'oylik') + '"><div class="si">' + ic('wallet', 22) + '</div><div><b>' + pul(jO) + '</b><span>Oylik (belgilangan) · berildi ' +
        pul(bO) + ' · qoldi <b style="display:inline;font-size:inherit">' + pul(qO) + '</b></span></div></a>' +
      '<a class="st lab" href="#/hisobot?tur=ulush"><div class="si">' + ic('trend', 22) + '</div><div><b>Foizlar</b><span>Kim qancha foiz oladi — Hisobotlar bo\'limida (sana bo\'yicha)</span></div></a>' +
    '</div>' +
    '<div class="flt"><a href="' + url(oy, 'oylik') + '" class="' + (tab === 'oylik' ? 'on' : '') + '">Oylik (maosh)<i>' + oyl.length + '</i></a>' +
      '<a href="' + url(oy, 'tarix') + '" class="' + (tab === 'tarix' ? 'on' : '') + '">Berilganlar<i>' + tl.length + '</i></a></div>';

  if (tab !== 'tarix') h += '<div class="card" style="padding:12px 16px"><div class="row" style="align-items:center;margin:0"><span class="muted">«Berish» bosilganda pul shu tur bilan xarajatga yoziladi:</span>' +
    '<div style="flex:1;min-width:260px">' + turiSeg('mt', 'naqd') + '</div></div></div>';

  if (tab === 'oylik') {
    h += '<div class="card"><div class="msg info">' + ic('help') + '<span><b>Oylik</b> — xodimga har oy beriladigan belgilangan maosh. Bajargan ishiga bog\'liq emas. ' +
      'Summani yozib «Saqlash» bosing — keyingi oylarda ham shu summa turadi. Avans bersangiz ham shu yerdan bering, «Qoldi» o\'zi kamayadi.</span></div>' +
      (oyl.length ? '<div class="tw"><table><thead><tr><th>Xodim</th><th style="width:230px">Oylik miqdori</th><th class="right">' + esc(OYLAR[+oy.slice(5) - 1]) +
        ' uchun berildi</th><th class="right">Qoldi</th><th></th></tr></thead><tbody>' + oyl.map(function (x) {
          return '<tr><td><b>' + esc(x.ism) + '</b><br><span class="muted sm">' + esc(rol(x)) + (x.faol ? '' : ' · faol emas') + '</span></td>' +
            '<td><div class="payrow" style="margin:0"><input class="pulinp oyinp" data-id="' + esc(x.id) + '" inputmode="numeric" value="' + (x.oylik ? pul(x.oylik) : '') +
            '" placeholder="0"><button type="button" class="g sm auto" data-oys="' + esc(x.id) + '">Saqlash</button></div></td>' +
            '<td class="right n">' + pul(x.berildi) + '</td><td class="right n"><b class="' + (x.qoldi > 0 ? 'qarz' : '') + '">' + pul(x.qoldi) + '</b></td>' +
            '<td class="right">' + (x.oylik > 0 || x.berildi > 0 ? berBtn('oylik', x, x.qoldi, 'x') : '') + '</td></tr>';
        }).join('') + '</tbody><tfoot><tr><td><b>Jami</b></td><td class="n"><b>' + pul(jO) + '</b></td><td class="right n"><b>' + pul(bO) + '</b></td><td class="right n"><b>' + pul(qO) +
        '</b></td><td></td></tr></tfoot></table></div>' : bosh("Faol xodim yo'q. Sozlamalar → Xodimlar.", 'users')) + '</div>';
  } else if (tab === 'foiz') {
    h += '<div class="card"><h2>' + ic('users') + ' Klinika xodimlari — bajargan ishidan foiz</h2><div class="msg info">' + ic('help') + '<span><b>Foiz</b> — laborant yoki UTT shifokori ' +
      'natijani «Tayyor» qilgan ishidan oladigan ulush. Oylikka qo\'shilmaydi, alohida beriladi. «Hozir berish kerak» — bemor to\'lagan ishlar uchun, avval berilgan foizlar ayirilgan holda.</span></div>' +
      (xf.length ? '<div class="tw"><table><thead><tr><th>Xodim</th><th>Ishlar</th><th class="right">Ishlar summasi</th><th class="right">Shu oy foizi</th><th class="right">Shu oy berildi</th>' +
        '<th class="right">Hozir berish kerak</th><th></th></tr></thead><tbody>' + xf.map(function (x) {
          return '<tr><td><b>' + esc(x.ism) + '</b><br><span class="muted sm">lab ' + Number(x.lab_foiz) + '% · UTT ' + Number(x.utt_foiz) + '% · <a href="#/xodim/' + esc(x.id) +
            '">foizni sozlash</a></span></td><td>' + x.soni + '</td><td class="right n">' + pul(x.summa) + '</td><td class="right n"><b>' + pul(x.ulush) + '</b></td>' +
            '<td class="right n">' + pul(x.berildi) + '</td><td class="right n"><b class="' + (x.qoldiq > 0 ? 'qarz' : '') + '">' + pul(x.qoldiq) + '</b></td>' +
            '<td class="right">' + (x.qoldiq > 0 ? berBtn('foiz', x, x.qoldiq, 'x') : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : bosh("Xodimlarga foiz belgilanmagan. Sozlamalar → Xodimlar va foizlar.", 'users')) + '</div>' +
      '<div class="card"><h2>' + ic('steth') + ' Yo\'llagan shifokorlar — foiz</h2>' +
      (sf.length ? '<div class="tw"><table><thead><tr><th>Shifokor</th><th>Bemor</th><th class="right">Yo\'llanma summasi</th><th class="right">Shu oy foizi</th><th class="right">Shu oy berildi</th>' +
        '<th class="right">Hozir berish kerak</th><th></th></tr></thead><tbody>' + sf.map(function (x) {
          return '<tr><td><b>' + esc(x.fio) + '</b><br><span class="muted sm">lab ' + Number(x.lab_foiz) + '% · UTT ' + Number(x.utt_foiz) + '%</span></td><td>' + x.buyurtma +
            '</td><td class="right n">' + pul(x.summa) + '</td><td class="right n"><b>' + pul(x.ulush) + '</b></td><td class="right n">' + pul(x.berildi) +
            '</td><td class="right n"><b class="' + (x.qoldiq > 0 ? 'qarz' : '') + '">' + pul(x.qoldiq) + '</b></td><td class="right">' + (x.qoldiq > 0 ? berBtn('foiz', x, x.qoldiq, 'sh') : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : bosh("Bu oyda yo'llanma bilan kelgan bemor yo'q.", 'steth')) + '</div>';
  } else {
    h += '<div class="card"><h2>' + esc(oyN) + ' — berilgan pullar</h2>' + (tl.length ? '<div class="tw"><table><thead><tr><th>Sana</th><th>Kimga</th><th>Turi</th>' +
      '<th class="right">Summa</th><th>To\'lov</th><th>Kim berdi</th><th></th></tr></thead><tbody>' + tl.map(function (t) {
        var oylik = t.kategoriya === 'Oylik';
        return '<tr><td class="nowrap">' + esc(sanaF(t.sana)) + '</td><td><b>' + esc(t.ism || '') + '</b>' + (t.izoh && t.izoh !== t.ism ? '<br><span class="muted sm">' + esc(t.izoh) + '</span>' : '') +
          '</td><td><span class="tag ' + (oylik ? 'y' : 'lab') + '">' + (oylik ? 'Oylik' : 'Foiz') + '</span></td><td class="right n"><b>' + pul(t.summa) + '</b></td><td class="nowrap">' + turiN(t.turi) +
          '</td><td>' + esc(t.kim || '') + '</td><td class="right"><button type="button" class="ib" data-xo="' + t.id + '" title="O\'chirish (xato yozilgan bo\'lsa)" style="color:var(--mu2)">' +
          ic('trash', 16) + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : bosh("Bu oyda hali hech kimga pul berilmagan.", 'wallet')) +
      '<p class="muted sm">Oylik — qaysi oy uchun berilgan bo\'lsa, o\'sha oyda ko\'rinadi. Foiz — berilgan kunga qarab.</p></div>';
  }
  V.innerHTML = h;

  $('#moy', V).addEventListener('change', function () { if (/^\d{4}-\d\d$/.test(this.value)) location.hash = url(this.value, tab); });
  $$('[data-oys]', V).forEach(function (bt) {
    bt.onclick = function () {
      var inp = $('.oyinp[data-id="' + bt.dataset.oys + '"]', V);
      jim(bajar(bt, async function () {
        await rpc('oylik_saqla', { p_xodim: bt.dataset.oys, p_summa: num(inp.value) });
        inp.defaultValue = inp.value; await yonalish();
      }, 'Oylik saqlandi.'));
    };
  });
  $$('[data-ber]', V).forEach(function (bt) {
    bt.onclick = function () {
      var tur = bt.dataset.ber, nom = bt.dataset.nom, s = +bt.dataset.sum;
      var tr = $('input[name=mt]:checked', V), turi = tr ? tr.value : 'naqd';
      var k = prompt(nom + ' — ' + (tur === 'oylik' ? oyN + ' oyligi' : 'foiz (ulush)') + '\nQancha berasiz? (so\'m)' + (s > 0 ? '\nQolgan: ' + pul(s) : ''), s > 0 ? String(s) : '');
      if (k == null) return;
      var summa = num(k); if (!summa) return;
      jim(bajar(bt, async function () {
        await rpc('maosh_berish', { p_tur: tur, p_xodim: bt.dataset.x || null, p_shifokor: bt.dataset.sh ? +bt.dataset.sh : null,
          p_oy: oy + '-01', p_summa: summa, p_turi: turi, p_izoh: '' });
        await yonalish();
      }, nom + ' ga ' + pul(summa) + " so'm berildi (" + (tur === 'oylik' ? 'oylik' : 'foiz') + ').'));
    };
  });
  $$('[data-xo]', V).forEach(function (bt) {
    bt.onclick = function () {
      if (!confirm("Bu yozuv o'chirilsinmi? (faqat xato yozilgan bo'lsa)")) return;
      jim(bajar(bt, async function () { await rpc('xarajat_ochir', { p_id: +bt.dataset.xo }); await yonalish(); }, "O'chirildi."));
    };
  });
};

/* ---------- mening ulushim (xodim o'z ishidan foizi) ---------- */
VIEWS.mening = async function (V, p, q) {
  var dv = davrOl(q), b = dv[0], e = dv[1];
  var d = await rpc('mening_ulushim', { p_b: b, p_e: e });
  var jamiS = 0, jamiU = 0, jamiN = 0;
  d.rows.forEach(function (r) { jamiS += r.summa; jamiU += r.ulush; jamiN += r.soni; });
  V.innerHTML = sarlavha('Mening ulushim', esc(sanaF(b)) + ' — ' + esc(sanaF(e)) + ' · men bajargan ishlar') + davrForma('mening', b, e) +
    '<div class="stats"><div class="st lab"><div class="si">' + ic('check', 22) + '</div><div><b>' + jamiN + '</b><span>Bajarilgan tekshiruv</span></div></div>' +
    '<div class="st ok"><div class="si">' + ic('wallet', 22) + '</div><div><b>' + pul(jamiU) + '</b><span>Shu davrdagi ulushim</span></div></div>' +
    '<div class="st wa"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(d.qoldiq) + '</b><span>Hozir olishim kerak (to\'langan ishlar bo\'yicha)</span></div></div>' +
    '<div class="st"><div class="si">' + ic('receipt', 22) + '</div><div><b>' + pul(d.berilgan) + '</b><span>Shu paytgacha berilgan</span></div></div></div>' +
    '<div class="card"><h2>Tekshiruvlar bo\'yicha</h2><div class="tw"><table><thead><tr><th>Tekshiruv</th><th>Soni</th><th class="right">Summa</th><th>Foiz</th><th class="right">Ulush</th></tr></thead><tbody>' +
    (d.rows.length ? d.rows.map(function (r) {
      return '<tr><td><span class="tag ' + r.bolim + '">' + (r.bolim === 'lab' ? 'Lab' : 'UTT') + '</span> ' + esc(r.nom) + '</td><td>' + r.soni + '</td><td class="right n">' + pul(r.summa) +
        '</td><td>' + Number(r.foiz) + '%</td><td class="right n"><b>' + pul(r.ulush) + '</b></td></tr>';
    }).join('') + '<tr><td><b>Jami</b></td><td><b>' + jamiN + '</b></td><td class="right n"><b>' + pul(jamiS) + '</b></td><td></td><td class="right n"><b>' + pul(jamiU) + '</b></td></tr>'
      : '<tr><td colspan="5">' + bosh("Bu davrda siz bajargan ish yo'q") + '</td></tr>') + '</tbody></table></div>' +
    '<p class="muted sm">Umumiy foizim: laboratoriya ' + Number(d.lab_foiz) + '%, UTT ' + Number(d.utt_foiz) + '%. Ulush chegirmadan keyingi narxdan hisoblanadi. ' +
    '«Olishim kerak» — bemor to\'lagan ishlar uchun, berilganlari ayirilgan holda.</p></div>';
  davrBogla(V, 'mening');
};

/* ---------- hisobotlar (administrator) ---------- */
var HTUR = [
  ['umumiy', 'Asosiy hisobot', 'chart'], ['ulush', 'Foizlar (kim qancha oladi)', 'wallet'], ['batafsil', 'Batafsil ▾', 'list'], ['foyda', 'Foyda', 'trend'], ['qabullar', 'Qabullar', 'users'], ['xizmatlar', 'Tekshiruvlar', 'flask'],
  ['bolimlar', 'Bo\'limlar', 'tag'], ['kassirlar', 'Kassirlar', 'cash'], ['otkazlar', 'Otkazlar', 'undo'], ['qarzdorlar', 'Qarzdorlar', 'wallet'],
  ['qarz_tolovlar', 'Qarz to\'lovlari', 'receipt'], ['kirimlar', 'Reagent kirimi', 'truck'], ['sarf', 'Reagent sarfi', 'minus'],
  ['kam_qolgan', 'Buyurtma ro\'yxati', 'box'], ['muddat', 'Muddati yaqin', 'clock'], ['audit', 'Audit jurnali', 'shield']];
var BOLIMN = { lab: 'Laboratoriya', utt: 'UTT' };
var HKODN = { bekor: 'Bekor', berildi: 'Berilgan', tayyor: 'Tayyor', jarayon: 'Jarayonda' };
// ustun: [kalit, sarlavha, format, jamlansinmi]
var HUSTUN = {
  qabullar: [['sana', 'Sana', 'sana'], ['raqam', '№', 'nr'], ['fio', 'Bemor'], ['telefon', 'Telefon', 'tel'], ['nomlar', 'Tekshiruvlar', 'uzun'],
    ['jami', 'Jami', 'pul', 1], ['chegirma', 'Chegirma', 'pul', 1], ['otkaz', 'Otkaz', 'pul', 1], ['net', "To'lanadi", 'pul', 1], ['tolangan', "To'landi", 'pul', 1],
    ['qarz', 'Qarz', 'pul', 1], ['shifokor', "Yo'llagan"], ['hkod', 'Holat', 'hkod'], ['yaratgan_ism', 'Qabul qildi']],
  xizmatlar: [['bolim', "Bo'lim", 'bolim'], ['nom', 'Tekshiruv'], ['soni', 'Soni', 'son', 1], ['tayyor', 'Tayyor', 'son', 1], ['summa', 'Narx bo\'yicha', 'pul', 1],
    ['net', 'Chegirmadan keyin', 'pul', 1], ['xodim', 'Xodim ulushi', 'pul', 1], ['shifokor', 'Shifokor ulushi', 'pul', 1]],
  foyda: [['sana', 'Sana', 'sana'], ['soni', 'Buyurtma', 'son', 1], ['net', 'Xizmatlar', 'pul', 1], ['xodim', 'Xodim ulushi', 'pul', 1], ['shifokor', 'Shifokor ulushi', 'pul', 1],
    ['xarajat', 'Xarajatlar', 'pul', 1], ['foyda', 'Foyda', 'pul', 1], ['tushum', 'Kassaga tushgan', 'pul', 1]],
  bolimlar: [['bolim', "Bo'lim", 'bolim'], ['buyurtma', 'Buyurtma', 'son', 1], ['soni', 'Tekshiruv', 'son', 1], ['net', 'Summa (chegirmadan keyin)', 'pul', 1]],
  kassirlar: [['kim', 'Xodim'], ['qabul', 'Qabul', 'son', 1], ['chegirma', 'Chegirma', 'pul', 1], ['naqd', 'Naqd', 'pul', 1], ['karta', 'Karta', 'pul', 1],
    ['otkazma', "O'tkazma", 'pul', 1], ['qaytardi', 'Qaytardi', 'pul', 1], ['jami', 'Sof', 'pul', 1], ['otkaz', 'Otkaz', 'son', 1]],
  otkazlar: [['sana', 'Sana', 'sana'], ['vaqt', 'Vaqt'], ['raqam', '№', 'nr'], ['fio', 'Bemor'], ['telefon', 'Ishlayotgan tel.', 'tel'], ['nom', 'Tekshiruv'],
    ['narx', 'Narx', 'pul', 1], ['sabab', 'Sabab', 'uzun'], ['qaytarildi', 'Qaytarildi', 'pul', 1], ['qaytarish_turi', 'Qanday', 'turi'], ['kim_ism', 'Kim']],
  qarzdorlar: [['sana', 'Sana', 'sana'], ['kun', 'Kun', 'son'], ['raqam', '№', 'nr'], ['fio', 'Bemor'], ['telefon', 'Telefon', 'tel'], ['nomlar', 'Tekshiruvlar', 'uzun'],
    ['net', "To'lanadi", 'pul', 1], ['tolangan', "To'landi", 'pul', 1], ['qarz', 'Qarz', 'pul', 1]],
  qarz_tolovlar: [['sana', "To'lov sanasi", 'sana'], ['vaqt', 'Vaqt'], ['raqam', '№', 'nr'], ['b_sana', 'Qabul sanasi', 'sana'], ['fio', 'Bemor'], ['telefon', 'Telefon', 'tel'],
    ['summa', 'Summa', 'pul', 1], ['turi', 'Turi', 'turi'], ['kim_ism', 'Qabul qildi']],
  kirimlar: [['sana', 'Sana', 'sana'], ['nom', 'Reagent'], ['miqdor', 'Miqdor', 'son'], ['birlik', 'Birlik'], ['narx', 'Narx', 'pul'], ['summa', 'Summa', 'pul', 1],
    ['yetkazuvchi', 'Yetkazuvchi'], ['hujjat', 'Hujjat'], ['kim_ism', 'Kim']],
  sarf: [['sana', 'Sana', 'sana'], ['vaqt', 'Vaqt'], ['nom', 'Reagent'], ['miqdor', 'Miqdor', 'son'], ['birlik', 'Birlik'], ['izoh', 'Izoh', 'uzun'], ['kim_ism', 'Kim']],
  kam_qolgan: [['nom', 'Reagent'], ['kategoriya', 'Kategoriya'], ['qoldiq', 'Qoldiq', 'son'], ['min_qoldiq', 'Minimum', 'son'], ['sarf30', '30 kunlik sarf', 'son'],
    ['kerak', 'Tavsiya: olish', 'son'], ['birlik', 'Birlik'], ['yetkazuvchi', 'Yetkazuvchi']],
  muddat: [['nom', 'Reagent'], ['kategoriya', 'Kategoriya'], ['qoldiq', 'Qoldiq', 'son'], ['birlik', 'Birlik'], ['muddat', 'Yaroqlilik', 'sana'], ['kun', 'Qolgan kun', 'kun'],
    ['qiymat', 'Qiymati', 'pul', 1]],
  audit: [['vaqt', 'Vaqt'], ['kim', 'Xodim'], ['amal', 'Amal'], ['tafsilot', 'Tafsilot', 'uzun']]
};
var HDAVRSIZ = { qarzdorlar: 1, kam_qolgan: 1, muddat: 1 };

function hisobotTablar(tur, b, e) {
  var asos = tur === 'umumiy' || tur === 'ulush';
  return '<div class="htab np">' + HTUR.map(function (t) {
    if (t[0] === 'batafsil') return asos ? '<a href="#/hisobot?tur=foyda&b=' + b + '&e=' + e + '" class="bt">' + ic('list', 15) + ' Batafsil hisobotlar ›</a>' : '<span class="hsep"></span>';
    if (asos && t[0] !== 'umumiy' && t[0] !== 'ulush') return '';
    return '<a class="' + (t[0] === tur ? 'on' : '') + '" href="#/hisobot?tur=' + t[0] + '&b=' + b + '&e=' + e + '">' + ic(t[2], 15) + ' ' + t[1] + '</a>';
  }).join('') + '</div>';
}
function hFormat(v, f, matn) {
  if (f === 'pul') return pul(v || 0);
  if (f === 'son') return v == null ? '' : String(Number(v)).replace('.', ',');
  if (f === 'sana') return v ? (matn ? v : esc(sanaF(v))) : '';
  if (f === 'tel') return matn ? telf(v) : esc(telf(v));
  if (f === 'bolim') return BOLIMN[v] || (v || '');
  if (f === 'hkod') return HKODN[v] || '';
  if (f === 'turi') return v ? turiMatn(v) : '';
  if (f === 'kun') return v == null ? '' : (v < 0 ? 'o\'tgan (' + (-v) + ')' : String(v));
  if (f === 'nr') return v == null ? '' : String(v);
  return matn ? (v == null ? '' : String(v)) : esc(v == null ? '' : v);
}

VIEWS.hisobot = async function (V, p, q) {
  var dv = davrOl(q), b = dv[0], e = dv[1], tur = q.get('tur') || 'umumiy';
  if (tur === 'ulush') return hisobotUlush(V, b, e);
  if (!HUSTUN[tur]) tur = 'umumiy';
  if (tur === 'umumiy') return hisobotUmumiy(V, b, e);
  var nom = HTUR.filter(function (t) { return t[0] === tur; })[0][1];
  var d = await rpc('hisobot_tur', { p_tur: tur, p_b: b, p_e: e });
  var rows = d.rows || [], cols = HUSTUN[tur];
  if (tur === 'kam_qolgan') rows.forEach(function (r) {
    r.kerak = Math.max(Math.ceil(Math.max(r.min_qoldiq * 2, r.sarf30) - r.qoldiq), 0);
  });
  var jami = {};
  cols.forEach(function (c) { if (c[3]) jami[c[0]] = rows.reduce(function (s, r) { return s + (+r[c[0]] || 0); }, 0); });
  var davrMatn = HDAVRSIZ[tur] ? 'hozirgi holat' : sanaF(b) + ' — ' + sanaF(e);
  var link = function (r) {
    if (r.buyurtma_id) return '#/b/' + r.buyurtma_id;
    if ((tur === 'qabullar' || tur === 'qarzdorlar') && r.id) return '#/b/' + r.id;
    if ((tur === 'kam_qolgan' || tur === 'muddat') && r.id) return '#/ombor/' + r.id;
    return '';
  };
  var jadval = function (matn) {
    return '<table' + (matn ? '' : ' class="ht"') + '><thead><tr>' + cols.map(function (c) {
      return '<th' + (c[2] === 'pul' || c[2] === 'son' ? ' class="right"' : '') + '>' + esc(c[1]) + '</th>';
    }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.map(function (r) {
      var l = matn ? '' : link(r);
      return '<tr' + (l ? ' class="cl" data-href="' + l + '"' : '') + '>' + cols.map(function (c) {
        var v = hFormat(r[c[0]], c[2]), cl = [];
        if (c[2] === 'pul' || c[2] === 'son') cl.push('right n');
        if (c[2] === 'uzun') cl.push('sm');
        if (c[2] === 'nr' && v && !matn) v = '<span class="nr">' + v + '</span>';
        if (c[0] === 'qarz' && r.qarz > 0) v = '<b class="qarz">' + v + '</b>';
        if (c[0] === 'foyda' && r.foyda < 0) v = '<b class="qarz">' + v + '</b>';
        if (c[2] === 'kun' && r.kun != null && r.kun <= 7) v = '<b class="qarz">' + v + '</b>';
        return '<td' + (cl.length ? ' class="' + cl.join(' ') + '"' : '') + '>' + v + '</td>';
      }).join('') + '</tr>';
    }).join('') + (Object.keys(jami).length ? '<tr class="jami">' + cols.map(function (c, i) {
      return '<td' + (c[3] ? ' class="right n"' : '') + '>' + (c[3] ? '<b>' + hFormat(jami[c[0]], c[2]) + '</b>' : (i === 0 ? '<b>Jami (' + rows.length + ')</b>' : '')) + '</td>';
    }).join('') + '</tr>' : '') : '<tr><td colspan="' + cols.length + '">' + (matn ? "Ma'lumot yo'q" : bosh("Bu davrda ma'lumot yo'q", 'chart')) + '</td></tr>') + '</tbody></table>';
  };
  var kartalar = '';
  if (tur === 'foyda') {
    var f = d.jami;
    kartalar = '<div class="stats"><div class="st"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(f.net) + '</b><span>Xizmatlar (chegirma, otkazdan keyin) · ' + f.soni + ' buyurtma</span></div></div>' +
      '<div class="st er"><div class="si">' + ic('users', 22) + '</div><div><b>' + pul(f.xodim + f.shifokor) + '</b><span>Ulushlar (xodim ' + pul(f.xodim) + ' · shifokor ' + pul(f.shifokor) + ')</span></div></div>' +
      '<div class="st wa"><div class="si">' + ic('receipt', 22) + '</div><div><b>' + pul(f.xarajat) + '</b><span>Boshqa xarajatlar</span></div></div>' +
      '<div class="st ok"><div class="si">' + ic('trend', 22) + '</div><div><b class="' + (f.foyda < 0 ? 'qarz' : '') + '">' + pul(f.foyda) + '</b><span>Sof foyda</span></div></div></div>' +
      (rows.length > 1 ? '<div class="card"><h2>Kunlik foyda</h2>' + chiziqGrafik(rows.map(function (r) { return r.sana.slice(5); }), rows.map(function (r) { return Math.max(r.foyda, 0); })) + '</div>' : '');
  } else if (Object.keys(jami).length && rows.length) {
    var pk = cols.filter(function (c) { return c[3] && c[2] === 'pul'; }).slice(0, 3);
    kartalar = '<div class="stats"><div class="st"><div class="si">' + ic('file', 22) + '</div><div><b>' + rows.length + '</b><span>Qatorlar soni</span></div></div>' +
      pk.map(function (c, i) {
        return '<div class="st ' + ['ok', 'wa', 'utt'][i] + '"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(jami[c[0]]) + '</b><span>' + esc(c[1]) + '</span></div></div>';
      }).join('') + '</div>';
  }
  V.innerHTML = sarlavha('Hisobot: ' + nom, esc(davrMatn),
      '<span class="np"><button type="button" class="g" id="hcsv">' + ic('download', 16) + ' Excel</button> <button type="button" class="g" id="hpdf">' + ic('file', 16) + ' PDF</button> ' +
      '<button type="button" class="g" id="hchop">' + ic('printer', 16) + ' Chop</button></span>') +
    hisobotTablar(tur, b, e) + (HDAVRSIZ[tur] ? '' : davrForma('hisobot?tur=' + tur, b, e)) + kartalar +
    '<div class="card"><div class="tw">' + jadval(false) + '</div>' +
    (tur === 'kam_qolgan' ? '<p class="muted sm">Tavsiya = (minimumning 2 baravari yoki 30 kunlik sarfdan kattasi) − qoldiq. Yetkazuvchiga shu ro\'yxatni chop etib bering.</p>' : '') +
    (tur === 'otkazlar' ? '<p class="muted sm">Bemor natija chiqmasidan oldin voz kechgan tekshiruvlar. «Butun buyurtma bekor» — administrator bekor qilganlari.</p>' : '') + '</div>';
  if (!HDAVRSIZ[tur]) davrBogla(V, 'hisobot?tur=' + tur);
  var fayl = 'hisobot_' + tur + (HDAVRSIZ[tur] ? '_' + bugun() : '_' + b + '_' + e);
  $('#hcsv').onclick = function () {
    csvYukla(fayl + '.csv', [cols.map(function (c) { return c[1]; })].concat(rows.map(function (r) {
      return cols.map(function (c) { return c[2] === 'pul' || c[2] === 'son' ? (r[c[0]] == null ? '' : r[c[0]]) : hFormat(r[c[0]], c[2], true); });
    })));
  };
  var chop = function () {
    var k = ME.klinika || {};
    chopEt('<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>' + esc(fayl) + '</title><style>' +
      '@page{size:A4 landscape;margin:10mm}body{font-family:"Segoe UI",Arial,sans-serif;font-size:11.5px;color:#111}h1{font-size:17px;margin:0}' +
      '.hd{display:flex;justify-content:space-between;border-bottom:2px solid #3355ff;padding-bottom:6px;margin-bottom:10px}' +
      'table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10px;text-transform:uppercase;border-bottom:1.5px solid #333;padding:4px 5px}' +
      'td{padding:3px 5px;border-bottom:1px solid #ddd;vertical-align:top}.right{text-align:right;white-space:nowrap}.sm{font-size:10.5px}tr.jami td{border-top:1.5px solid #333;font-weight:700}' +
      '.st{display:flex;gap:18px;margin:0 0 10px;font-size:12px}</style></head><body>' +
      '<div class="hd"><div><h1>' + esc(nom) + '</h1><div>' + esc(davrMatn) + '</div></div><div style="text-align:right"><b>' + esc(k.nom || '') + '</b><br>Chop etildi: ' + esc(sanaF(bugun())) + '</div></div>' +
      (tur === 'foyda' ? '<div class="st"><span>Xizmatlar: <b>' + pul(d.jami.net) + '</b></span><span>Xodim ulushi: <b>' + pul(d.jami.xodim) + '</b></span><span>Shifokor ulushi: <b>' +
        pul(d.jami.shifokor) + '</b></span><span>Xarajatlar: <b>' + pul(d.jami.xarajat) + '</b></span><span>Sof foyda: <b>' + pul(d.jami.foyda) + '</b></span></div>' : '') +
      jadval(true) + '</body></html>');
  };
  $('#hchop').onclick = chop;
  $('#hpdf').onclick = function () { toast('Chop etish oynasida «Printer» o\'rniga «PDF sifatida saqlash»ni tanlang.', 'ogoh'); setTimeout(chop, 400); };
};

async function hisobotUlush(V, b, e) {
  var h = await rpc('hisobot', { p_b: b, p_e: e });
  var xf = h.xodimlar.filter(function (x) { return x.soni > 0 || x.qoldiq > 0; }), sf = h.shifokorlar;
  var yig = function (a, k) { return a.reduce(function (t, x) { return t + Number(x[k] || 0); }, 0); };
  var davr = esc(sanaF(b)) + (b === e ? '' : ' — ' + esc(sanaF(e)));
  var berBtn = function (tur, id, s, nom) {
    return s > 0 ? '<button type="button" class="ok sm auto" data-ber="' + tur + '" data-id="' + esc(id) + '" data-s="' + s + '" data-nom="' + esc(nom) + '">' + ic('cash', 15) + ' Berish</button>' : '';
  };
  var korBtn = function (tur, id) { return '<button type="button" class="g sm auto" data-kor="' + tur + '" data-id="' + esc(id) + '">' + ic('list', 15) + ' Ro\'yxat</button>'; };
  V.innerHTML = sarlavha('Foizlar — kim qancha oladi', davr, '<span class="np"><button type="button" class="g" onclick="window.print()">' + ic('printer', 16) + ' Chop / PDF</button></span>') +
    hisobotTablar('ulush', b, e) + davrForma('hisobot?tur=ulush', b, e) +
    '<div class="stats"><div class="st utt"><div class="si">' + ic('wave', 22) + '</div><div><b>' + pul(yig(xf, 'ulush')) + '</b><span>UTT shifokori / laborant — shu davrdagi ishidan</span></div></div>' +
    '<div class="st lab"><div class="si">' + ic('steth', 22) + '</div><div><b>' + pul(yig(sf, 'ulush')) + '</b><span>Yo\'llagan shifokorlar — shu davrda yuborgan bemorlaridan</span></div></div>' +
    '<div class="st wa"><div class="si">' + ic('alert', 22) + '</div><div><b>' + pul(yig(xf, 'qoldiq') + yig(sf, 'qoldiq')) + '</b><span>Hozir berilishi kerak (hali berilmagan, hammasi)</span></div></div></div>' +

    '<div class="card"><h2>' + ic('wave') + ' 1. UTT shifokori va laborantlar — o\'zi bajargan tekshiruvdan</h2>' +
    '<p class="muted sm" style="margin-top:-6px">Natijani «Tayyor» qilgan xodim o\'sha tekshiruv narxidan o\'z foizini oladi. Foizni Sozlamalar → Xodimlar va foizlar da qo\'yasiz.</p>' +
    (xf.length ? '<div class="tw"><table><thead><tr><th>Xodim</th><th>Tekshiruv</th><th class="right">Summasi</th><th class="right">Shu davrda oladi</th><th class="right">Hozir berish kerak</th><th></th></tr></thead><tbody>' +
      xf.map(function (x) {
        return '<tr><td><b>' + esc(x.ism) + '</b><br><span class="muted sm">UTT ' + Number(x.utt_foiz) + '% · lab ' + Number(x.lab_foiz) + '%</span></td><td>' + x.soni + ' ta</td>' +
          '<td class="right n">' + pul(x.summa) + '</td><td class="right n"><b style="font-size:16px">' + pul(x.ulush) + '</b></td>' +
          '<td class="right n"><b class="' + (x.qoldiq > 0 ? 'qarz' : '') + '">' + pul(x.qoldiq) + '</b></td><td class="right nowrap">' + korBtn('x', x.id) + ' ' + berBtn('x', x.id, x.qoldiq, x.ism) + '</td></tr>' +
          '<tr class="tf" data-tf="x' + esc(x.id) + '" hidden><td colspan="6"></td></tr>';
      }).join('') + '</tbody><tfoot><tr><td><b>Jami</b></td><td>' + yig(xf, 'soni') + ' ta</td><td class="right n">' + pul(yig(xf, 'summa')) + '</td><td class="right n"><b>' + pul(yig(xf, 'ulush')) +
      '</b></td><td class="right n"><b>' + pul(yig(xf, 'qoldiq')) + '</b></td><td></td></tr></tfoot></table></div>' : bosh("Bu davrda foizli xodim bajargan ish yo'q.", 'wave')) + '</div>' +

    '<div class="card"><h2>' + ic('steth') + ' 2. Yo\'llagan shifokorlar — yuborgan bemorlaridan</h2>' +
    '<p class="muted sm" style="margin-top:-6px">Qabulda «Yo\'llagan shifokor» tanlangan bemorlar. Foizni Sozlamalar → Yo\'llovchi shifokorlar da qo\'yasiz.</p>' +
    (sf.length ? '<div class="tw"><table><thead><tr><th>Shifokor</th><th>Bemor</th><th class="right">Lab</th><th class="right">UTT</th><th class="right">Shu davrda oladi</th><th class="right">Hozir berish kerak</th><th></th></tr></thead><tbody>' +
      sf.map(function (x) {
        return '<tr><td><b>' + esc(x.fio) + '</b><br><span class="muted sm">lab ' + Number(x.lab_foiz) + '% · UTT ' + Number(x.utt_foiz) + '%</span></td><td>' + x.buyurtma + ' ta</td>' +
          '<td class="right n">' + pul(x.lab) + '</td><td class="right n">' + pul(x.utt) + '</td><td class="right n"><b style="font-size:16px">' + pul(x.ulush) + '</b></td>' +
          '<td class="right n"><b class="' + (x.qoldiq > 0 ? 'qarz' : '') + '">' + pul(x.qoldiq) + '</b></td><td class="right nowrap">' + korBtn('sh', x.id) + ' ' + berBtn('sh', x.id, x.qoldiq, x.fio) + '</td></tr>' +
          '<tr class="tf" data-tf="sh' + esc(x.id) + '" hidden><td colspan="7"></td></tr>';
      }).join('') + '</tbody><tfoot><tr><td><b>Jami</b></td><td>' + yig(sf, 'buyurtma') + ' ta</td><td class="right n">' + pul(yig(sf, 'lab')) + '</td><td class="right n">' + pul(yig(sf, 'utt')) +
      '</td><td class="right n"><b>' + pul(yig(sf, 'ulush')) + '</b></td><td class="right n"><b>' + pul(yig(sf, 'qoldiq')) + '</b></td><td></td></tr></tfoot></table></div>' :
      bosh("Bu davrda yo'llanma bilan kelgan bemor yo'q.", 'steth')) + '</div>' +
    '<div class="msg info np">' + ic('help') + '<span><b>Shu davrda oladi</b> — tanlangan kunlardagi ishlar uchun. <b>Hozir berish kerak</b> — bemor to\'lagan ishlar uchun, ' +
      'oldin berilgan pullar ayirilgan holda (sanadan qat\'i nazar). «Berish» bosilsa pul xarajatga yoziladi.</span></div>';
  davrBogla(V, 'hisobot?tur=ulush');
  $$('[data-kor]', V).forEach(function (bt) {
    bt.onclick = function () {
      var tr = $('[data-tf="' + bt.dataset.kor + bt.dataset.id + '"]', V);
      if (!tr.hidden) { tr.hidden = true; return; }
      jim(bajar(bt, async function () {
        var rows = await rpc('ulush_tafsilot', { p_tur: bt.dataset.kor, p_id: String(bt.dataset.id), p_b: b, p_e: e });
        var x = bt.dataset.kor === 'x';
        tr.firstChild.innerHTML = rows.length ? '<table class="ich"><thead><tr><th>Sana</th><th>№</th><th>Bemor</th><th>' + (x ? 'Tekshiruv' : 'Tekshiruvlar') + '</th><th class="right">Summa</th>' +
          (x ? '<th class="right">Foiz</th>' : '') + '<th class="right">Ulushi</th></tr></thead><tbody>' + rows.map(function (r) {
            return '<tr class="cl" data-href="#/b/' + r.id + '"><td class="nowrap">' + esc(sanaF(r.sana)) + '</td><td><span class="nr">' + r.raqam + '</span></td><td>' + esc(r.fio) + '</td><td class="muted sm">' +
              esc(x ? r.nom : r.nomlar) + '</td><td class="right n">' + pul(r.summa) + '</td>' + (x ? '<td class="right n">' + Number(r.foiz) + '%</td>' : '') + '<td class="right n"><b>' + pul(r.ulush) + '</b></td></tr>';
          }).join('') + '</tbody></table>' : '<span class="muted">Bu davrda yo\'q.</span>';
        tr.hidden = false;
      }));
    };
  });
  $$('[data-ber]', V).forEach(function (bt) {
    bt.onclick = function () {
      var s = +bt.dataset.s, nom = bt.dataset.nom, x = bt.dataset.ber === 'x';
      var k = prompt(nom + ' — foiz\nQancha berasiz? (so\'m)\nHozir berish kerak: ' + pul(s), String(s));
      if (k == null) return;
      var summa = num(k); if (!summa) return;
      var naqd = confirm(pul(summa) + " so'm NAQD beriladimi?\n«OK» — naqd, «Bekor» — karta / o'tkazma");
      jim(bajar(bt, async function () {
        await rpc('maosh_berish', { p_tur: 'foiz', p_xodim: x ? bt.dataset.id : null, p_shifokor: x ? null : +bt.dataset.id,
          p_oy: bugun().slice(0, 7) + '-01', p_summa: summa, p_turi: naqd ? 'naqd' : 'karta', p_izoh: '' });
        await yonalish();
      }, nom + ' ga ' + pul(summa) + " so'm berildi (xarajatga yozildi)."));
    };
  });
}

async function hisobotUmumiy(V, b, e) {
  var h = await rpc('hisobot_oddiy', { p_b: b, p_e: e });
  var keldi = h.naqd + h.karta + (h.otkazma || 0), ketdi = h.xarajat, f = h.foyda || {};
  var yig = function (a, k) { return a.reduce(function (t, x) { return t + Number(x[k] || 0); }, 0); };
  var xf = h.xodimlar.filter(function (x) { return x.ulush > 0 || x.qoldiq > 0; }), sf = h.shifokorlar;
  var foizBer = yig(xf, 'qoldiq') + yig(sf, 'qoldiq');
  var tk = h.tekshiruvlar || [], tl = tk.filter(function (t) { return t.bolim === 'lab'; }), tu = tk.filter(function (t) { return t.bolim === 'utt'; });
  var davr = esc(sanaF(b)) + (b === e ? '' : ' — ' + esc(sanaF(e)));
  var tRo = function (a, nom, cls) {
    return '<h3 class="hh ' + cls + '">' + nom + ' <span>' + yig(a, 'soni') + ' ta · ' + pul(yig(a, 'summa')) + '</span></h3>' + (a.length ? a.map(function (t) {
      return '<div class="kv"><span>' + esc(t.nom) + '</span><b>' + t.soni + ' ta <span class="muted sm">· ' + pul(t.summa) + '</span></b></div>';
    }).join('') : '<p class="muted sm">Yo\'q</p>');
  };
  var qator = function (nom, sub, ulush, qoldiq, tur, id) {
    return '<tr><td><b>' + esc(nom) + '</b><br><span class="muted sm">' + sub + '</span></td><td class="right n"><b>' + pul(ulush) + '</b></td><td class="right n"><b class="' + (qoldiq > 0 ? 'qarz' : '') + '">' +
      pul(qoldiq) + '</b></td><td class="right">' + (qoldiq > 0 ? '<button type="button" class="ok sm" data-ber="' + tur + '" data-id="' + esc(id) + '" data-s="' + qoldiq + '" data-nom="' + esc(nom) + '">' +
      ic('cash', 14) + ' Berish</button>' : '<span class="muted sm">berilgan</span>') + '</td></tr>';
  };
  V.innerHTML = sarlavha('Hisobot', davr,
      '<span class="np"><button type="button" class="g" id="csv">' + ic('download', 16) + ' Excel</button> <button type="button" class="g" onclick="window.print()">' + ic('printer', 16) + ' Chop etish</button></span>') +
    hisobotTablar('umumiy', b, e) + davrForma('hisobot', b, e) +
    '<div class="stats s4">' +
      '<div class="st ok"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(keldi) + '</b><span>1. Keldi (tushum)</span></div></div>' +
      '<div class="st er"><div class="si">' + ic('receipt', 22) + '</div><div><b>' + pul(ketdi) + '</b><span>2. Ketdi (xarajatlar)</span></div></div>' +
      '<div class="st"><div class="si">' + ic('wallet', 22) + '</div><div><b class="' + (keldi - ketdi < 0 ? 'qarz' : '') + '">' + pul(keldi - ketdi) + '</b><span>3. Qoldi (keldi − ketdi)</span></div></div>' +
      '<div class="st wa"><div class="si">' + ic('trend', 22) + '</div><div><b class="' + (f.foyda < 0 ? 'qarz' : '') + '">' + pul(f.foyda) + '</b><span>4. Sof foyda (foizlar ayirilgan, bemor qarzlari ham hisobda)</span></div></div>' +
    '</div>' +
    '<div class="cols eq"><div class="card"><h2>' + ic('cash') + ' 1. Qancha pul keldi</h2>' +
      '<div class="kv"><span>Naqd</span><b>' + pul(h.naqd) + '</b></div><div class="kv"><span>Karta</span><b>' + pul(h.karta) + '</b></div>' +
      '<div class="kv"><span>O\'tkazma</span><b>' + pul(h.otkazma || 0) + '</b></div><div class="kv tot"><span>Jami keldi</span><b>' + pul(keldi) + '</b></div>' +
      '<div class="kv"><span>Bemorlar</span><b>' + h.bemor + ' ta (' + h.yangi + ' yangi)</b></div>' +
      (h.chegirma ? '<div class="kv"><span>Berilgan chegirma</span><b>' + pul(h.chegirma) + '</b></div>' : '') +
      (h.qarz ? '<div class="kv"><span>Bemorlarning hozirgi qarzi</span><b class="qarz">' + pul(h.qarz) + '</b></div>' : '') + '</div>' +
    '<div class="card"><h2>' + ic('receipt') + ' 2. Pul nimalarga ketdi</h2>' + ((h.xkat || []).length ? h.xkat.map(function (x) {
        return '<div class="kv"><span>' + esc(x.kat) + ' <span class="muted sm">(' + x.soni + ')</span></span><b>' + pul(x.jami) + '</b></div>';
      }).join('') + '<div class="kv tot"><span>Jami ketdi</span><b>' + pul(ketdi) + '</b></div>' : bosh("Bu davrda xarajat yo'q", 'receipt')) +
      '<a class="btn g sm auto np" href="#/xarajatlar?b=' + b + '&e=' + e + '">' + ic('list', 14) + ' Har bir xarajat</a></div></div>' +
    '<div class="card"><h2>' + ic('flask') + ' 3. Qilingan tekshiruvlar — ' + yig(tk, 'soni') + ' ta</h2><div class="cols eq">' +
      '<div>' + tRo(tl, 'Laboratoriya', 'lab') + '</div><div>' + tRo(tu, 'UTT', 'utt') + '</div></div></div>' +
    '<div class="card"><h2>' + ic('users') + ' 4. Foizlar — kimga qancha berish kerak</h2>' +
      '<p class="muted sm" style="margin-top:-6px">«Shu davrda» — tanlangan kunlardagi ish uchun. «Berish kerak» — hali berilmagan jami pul. «Berish» bosilsa pul xarajatga yoziladi.</p>' +
      (xf.length || sf.length ? '<div class="tw"><table><thead><tr><th>Kim</th><th class="right">Shu davrda</th><th class="right">Berish kerak</th><th></th></tr></thead><tbody>' +
        xf.map(function (x) { return qator(x.ism, 'Xodim (UTT / lab) · ' + x.soni + ' ta tekshiruv', x.ulush, x.qoldiq, 'x', x.id); }).join('') +
        sf.map(function (x) { return qator(x.fio, 'Yo\'llagan shifokor · ' + x.buyurtma + ' ta bemor', x.ulush, x.qoldiq, 'sh', x.id); }).join('') +
        '</tbody><tfoot><tr><td><b>Jami</b></td><td class="right n"><b>' + pul(yig(xf, 'ulush') + yig(sf, 'ulush')) + '</b></td><td class="right n"><b>' + pul(foizBer) + '</b></td><td></td></tr></tfoot></table></div>' +
        '<a class="btn g sm auto np" href="#/hisobot?tur=ulush&b=' + b + '&e=' + e + '">' + ic('list', 14) + ' Qaysi bemorlardan — ro\'yxat</a>'
      : bosh("Bu davrda foiz yo'q", 'users')) + '</div>';
  davrBogla(V, 'hisobot');
  $$('[data-ber]', V).forEach(function (bt) {
    bt.onclick = function () {
      var s = +bt.dataset.s, nom = bt.dataset.nom, x = bt.dataset.ber === 'x';
      var k = prompt(nom + ' — foiz\nQancha berasiz? (so\'m)\nBerish kerak: ' + pul(s), String(s));
      if (k == null) return;
      var summa = num(k); if (!summa) return;
      var naqd = confirm(pul(summa) + " so'm NAQD beriladimi?\n«OK» — naqd, «Bekor» — karta / o'tkazma");
      jim(bajar(bt, async function () {
        await rpc('maosh_berish', { p_tur: 'foiz', p_xodim: x ? bt.dataset.id : null, p_shifokor: x ? null : +bt.dataset.id,
          p_oy: bugun().slice(0, 7) + '-01', p_summa: summa, p_turi: naqd ? 'naqd' : 'karta', p_izoh: '' });
        await yonalish();
      }, nom + ' ga ' + pul(summa) + " so'm berildi."));
    };
  });
  $('#csv').onclick = function () {
    jim(bajar(this, async function () {
      var rows = await rpc('eksport', { p_b: b, p_e: e });
      var bosh = ['Sana', 'Vaqt', '№', 'Bemor', 'Telefon', "Tug'ilgan yil", 'Tekshiruvlar', 'Jami', 'Chegirma', "To'lanadi", "To'landi", 'Qarz', "Yo'llagan", 'Holat', 'Qabul qildi'];
      var qator = rows.map(function (r) {
        return [r.sana, r.vaqt, r.raqam, r.fio, telf(r.telefon), r.tug_yil || '', r.nomlar, r.jami, r.chegirma, r.net, r.tolangan, r.qarz, r.shifokor || '', HKODN[r.hkod] || '', r.yaratgan_ism || ''];
      });
      csvYukla('hisobot_' + b + '_' + e + '.csv', [bosh].concat(qator));
    }));
  };
}
function yuklabBer(nom, matn, tur) {
  var blob = new Blob([matn], { type: tur || 'text/plain;charset=utf-8' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function csvYukla(nom, qatorlar) {
  var c = qatorlar.map(function (r) {
    return r.map(function (v) { v = v == null ? '' : String(v); return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';');
  }).join('\r\n');
  yuklabBer(nom, '﻿' + c, 'text/csv;charset=utf-8');
}

/* ---------- xarajatlar ---------- */
VIEWS.xarajatlar = async function (V, p, q) {
  var dv = davrOl(q), b = dv[0], e = dv[1];
  var d = await rpc('xarajatlar', { p_b: b, p_e: e });
  V.innerHTML = sarlavha('Xarajatlar', esc(sanaF(b)) + ' — ' + esc(sanaF(e)) + ' · jami <b>' + pul(d.jami) + " so'm</b>") +
    '<div class="cols"><div>' + davrForma('xarajatlar', b, e) +
    '<div class="card"><div class="tw"><table><thead><tr><th>Sana</th><th>Kategoriya</th><th>Izoh</th><th class="right">Summa</th><th>Turi</th><th>Kim</th><th></th></tr></thead><tbody>' +
    (d.rows.length ? d.rows.map(function (x) {
      return '<tr><td class="muted">' + esc(x.sana) + '</td><td>' + esc(x.kategoriya || '—') + '</td><td>' + esc(x.izoh || '') + '</td><td class="right n"><b>' + pul(x.summa) + '</b></td><td class="nowrap">' +
        turiN(x.turi) + '</td><td class="muted sm">' + esc(x.kim_ism || '') + '</td><td class="right"><button type="button" class="ib" data-xo="' + x.id + '" title="O\'chirish" style="color:var(--mu2)">' + ic('trash', 16) + '</button></td></tr>';
    }).join('') : '<tr><td colspan="7">' + bosh("Xarajat yo'q", 'receipt') + '</td></tr>') + '</tbody></table></div></div></div>' +
    '<div><div class="card"><h2>Yangi xarajat (bugungi sana bilan)</h2>' + xarajatForma() + '</div>' +
    '<div class="card"><h2>Kategoriyalar</h2>' + (d.kat.length ? d.kat.map(function (k) { return '<div class="kv"><span>' + esc(k.kat) + '</span><b>' + pul(k.jami) + '</b></div>'; }).join('') : bosh('—')) + '</div></div></div>';
  davrBogla(V, 'xarajatlar');
  xarajatFormaBogla(V);
  $$('[data-xo]', V).forEach(function (bt) {
    bt.onclick = function () {
      if (confirm("Xarajat o'chirilsinmi?")) jim(bajar(bt, async function () { await rpc('xarajat_ochir', { p_id: +bt.dataset.xo }); await yonalish(); }, "O'chirildi."));
    };
  });
};

/* ---------- jurnal ---------- */
VIEWS.jurnal = async function (V, p, q) {
  var s = (q.get('q') || '').trim();
  var rows = await rpc('jurnal', { p_q: s });
  V.innerHTML = sarlavha('Amallar jurnali', 'Kim, qachon, nima qilgani (oxirgi 400 ta)',
      '<form class="srch" id="jf" style="min-width:280px"><input id="ji" value="' + esc(s) + '" placeholder="Qidirish: xodim, amal…">' + ic('search') + '</form>') +
    '<div class="card"><div class="tw"><table><thead><tr><th>Vaqt</th><th>Xodim</th><th>Amal</th><th>Tafsilot</th></tr></thead><tbody>' +
    (rows.length ? rows.map(function (r) {
      return '<tr><td class="muted n" style="white-space:nowrap">' + esc(r.vaqt) + '</td><td><b>' + esc(r.kim) + '</b></td><td>' + esc(r.amal) + '</td><td class="muted">' + esc(r.tafsilot) + '</td></tr>';
    }).join('') : '<tr><td colspan="4">' + bosh("Bo'sh", 'book') + '</td></tr>') + '</tbody></table></div></div>';
  $('#jf').addEventListener('submit', function (e) { e.preventDefault(); var v = $('#ji').value.trim(); location.hash = '#/jurnal' + (v ? '?q=' + encodeURIComponent(v) : ''); });
};

/* =====================================================================
   SAHIFALAR — 4-qism: reagentlar ombori, kirim
   ===================================================================== */
function sonK(v) { return v == null || v === '' ? '' : String(Number(v)).replace('.', ','); }
var OMBOR_FILTR = 'hammasi';

VIEWS.ombor = async function (V, p, q) {
  if (p[0]) return omborTarix(V, +p[0]);
  var d = await rpc('ombor_royxat'), A = d.admin, rows = d.rows;
  var faol = rows.filter(function (r) { return r.faol; });
  var kamN = faol.filter(function (r) { return r.kam; }).length, mudN = faol.filter(function (r) { return r.yaqin || r.tugagan; }).length;
  var tahrir = null;
  V.innerHTML = sarlavha('Ombor — reagentlar va sarf materiallari', faol.length + ' ta pozitsiya',
      '<span class="np">' + (d.kirim ? '<a class="btn" href="#/kirim">' + ic('truck', 16) + ' Kirim</a> ' : '') +
      (A ? '<button type="button" class="g" id="oyangi">' + ic('plus', 16) + ' Yangi pozitsiya</button> ' : '') +
      '<button type="button" class="g" id="ocsv">' + ic('download', 16) + ' Excel</button></span>') +
    '<div class="stats"><div class="st"><div class="si">' + ic('box', 22) + '</div><div><b>' + faol.length + '</b><span>Pozitsiya</span></div></div>' +
    '<div class="st er"><div class="si">' + ic('alert', 22) + '</div><div><b>' + kamN + '</b><span>Kam qolgan</span></div></div>' +
    '<div class="st wa"><div class="si">' + ic('clock', 22) + '</div><div><b>' + mudN + '</b><span>Muddati yaqin / o\'tgan (' + d.ogoh_kun + ' kun)</span></div></div>' +
    (A ? '<div class="st ok"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(d.qiymat) + '</b><span>Ombordagi qiymat</span></div></div>' : '') + '</div>' +
    (A ? '<div class="card" id="ofk" hidden><h2 id="oft">Yangi pozitsiya</h2><form id="of"><div class="g3">' +
      '<div><label>Nomi *</label><input name="nom" required></div>' +
      '<div><label>Kategoriya</label><input name="kategoriya" list="okat" placeholder="Biokimyo, Gematologiya…"></div>' +
      '<div><label>Birlik</label><input name="birlik" list="obir" placeholder="dona"></div>' +
      '<div><label>Eng kam qoldiq (ogohlantirish)</label><input name="min_qoldiq" inputmode="decimal"></div>' +
      '<div><label>Narxi (1 birlik, so\'m)</label><input name="narx" class="pulinp" inputmode="numeric"></div>' +
      '<div><label>Yaroqlilik muddati</label><input name="muddat" type="date"></div>' +
      '<div><label>Yetkazuvchi</label><input name="yetkazuvchi" list="oyet"></div>' +
      '<div id="oqw" hidden><label>Hozirgi qoldiq (sanab to\'g\'rilash)</label><input name="qoldiq" inputmode="decimal"></div></div>' +
      '<div class="row" style="margin-top:14px"><button class="auto">' + ic('check', 16) + ' Saqlash</button><button type="button" class="g auto" id="ofy">Yopish</button>' +
      '<button type="button" class="rg auto" id="oarx" hidden>Arxivga olish</button></div>' +
      '<p class="muted sm">Qoldiqni bu yerda o\'zgartirsangiz «tuzatish» sifatida jurnalga yoziladi. Yangi kelgan reagentni «Kirim» orqali kiriting.</p></form></div>' : '') +
    '<datalist id="okat">' + d.kategoriyalar.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</datalist>' +
    '<datalist id="obir"><option>dona</option><option>ml</option><option>l</option><option>g</option><option>quti</option><option>to\'plam</option><option>test</option><option>flakon</option></datalist>' +
    '<datalist id="oyet">' + d.yetkazuvchilar.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</datalist>' +
    '<div class="card"><div class="ofl np"><input id="oq" placeholder="Qidirish…" value="' + esc(q.get('q') || '') + '">' +
    '<div class="pres">' + [['hammasi', 'Hammasi'], ['kam', 'Kam qolgan (' + kamN + ')'], ['muddat', 'Muddati (' + mudN + ')'], ['arxiv', 'Arxiv']].map(function (f) {
      return '<button type="button" class="sm ' + (f[0] === OMBOR_FILTR ? '' : 'g') + '" data-of="' + f[0] + '">' + f[1] + '</button>';
    }).join('') + '</div></div><div class="tw" id="otw"></div></div>';

  function filtrla() {
    var s = $('#oq').value.trim().toLowerCase();
    return rows.filter(function (r) {
      if (OMBOR_FILTR === 'arxiv' ? r.faol : !r.faol) return false;
      if (OMBOR_FILTR === 'kam' && !r.kam) return false;
      if (OMBOR_FILTR === 'muddat' && !(r.yaqin || r.tugagan)) return false;
      return !s || (r.nom + ' ' + (r.kategoriya || '') + ' ' + (r.yetkazuvchi || '')).toLowerCase().indexOf(s) >= 0;
    });
  }
  function jadval() {
    var f = filtrla();
    $('#otw').innerHTML = '<table><thead><tr><th>Nomi</th><th class="right">Qoldiq</th><th class="right">Eng kami</th><th class="right">30 kun sarf</th><th>Muddat</th>' +
      (A ? '<th class="right">Narx</th>' : '') + '<th></th></tr></thead><tbody>' + (f.length ? f.map(function (r) {
        return '<tr class="cl" data-href="#/ombor/' + r.id + '"><td><b>' + esc(r.nom) + '</b>' + (r.kategoriya ? '<br><span class="muted sm">' + esc(r.kategoriya) + '</span>' : '') + '</td>' +
          '<td class="right n nowrap"><b class="' + (r.kam ? 'qarz' : '') + '">' + sonK(r.qoldiq) + '</b> ' + esc(r.birlik) + '</td><td class="right n muted">' + sonK(r.min) + '</td>' +
          '<td class="right n muted">' + sonK(r.sarf30) + '</td><td class="nowrap">' + (r.muddat ? '<span class="tag ' + (r.tugagan ? 'r' : r.yaqin ? 'o' : 'y') + '">' + esc(sanaF(r.muddat)) + '</span>' : '<span class="muted">—</span>') + '</td>' +
          (A ? '<td class="right n">' + pul(r.narx) + '</td>' : '') + '<td class="right nowrap">' +
          (r.faol ? '<button type="button" class="g sm" data-sarf="' + r.id + '">' + ic('minus', 14) + ' Sarf</button>' : '') +
          (A ? ' <button type="button" class="ib" data-tah="' + r.id + '" title="Tahrirlash">' + ic('edit', 16) + '</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="7">' + bosh(rows.length ? 'Topilmadi' : "Ombor bo'sh. «Kirim» orqali reagentlarni kiriting.", 'box') + '</td></tr>') + '</tbody></table>';
    $$('[data-sarf]', V).forEach(function (b) {
      b.onclick = function () {
        var r = rows.filter(function (x) { return x.id === +b.dataset.sarf; })[0];
        var m = prompt(r.nom + '\nQancha ishlatildi? (' + r.birlik + ', omborda ' + sonK(r.qoldiq) + ')', '1');
        if (m == null || !m.trim()) return;
        var iz = prompt('Izoh (ixtiyoriy): masalan, qaysi analizator yoki nima uchun', '');
        if (iz == null) return;
        jim(bajar(b, async function () { await rpc('ombor_sarf', { p_id: r.id, p_miqdor: m, p_izoh: iz }); await yonalish(); }, 'Sarf yozildi.'));
      };
    });
    $$('[data-tah]', V).forEach(function (b) { b.onclick = function () { formaOch(rows.filter(function (x) { return x.id === +b.dataset.tah; })[0]); }; });
  }
  function formaOch(r) {
    var k = $('#ofk'), f = $('#of'); tahrir = r || null;
    k.hidden = false; f.reset();
    $('#oft').textContent = r ? 'Tahrirlash: ' + r.nom : 'Yangi pozitsiya';
    $('#oqw').hidden = !r; $('#oarx').hidden = !r;
    if (r) {
      f.nom.value = r.nom; f.kategoriya.value = r.kategoriya || ''; f.birlik.value = r.birlik || ''; f.min_qoldiq.value = sonK(r.min);
      f.narx.value = r.narx ? pul(r.narx) : ''; f.muddat.value = r.muddat || ''; f.yetkazuvchi.value = r.yetkazuvchi || ''; f.qoldiq.value = sonK(r.qoldiq);
      $('#oarx').textContent = r.faol ? 'Arxivga olish' : 'Arxivdan qaytarish';
    }
    k.scrollIntoView({ behavior: 'smooth', block: 'start' });
    f.nom.focus();
  }
  jadval();
  $('#oq').addEventListener('input', jadval);
  $$('[data-of]', V).forEach(function (b) {
    b.onclick = function () {
      OMBOR_FILTR = b.dataset.of;
      $$('[data-of]', V).forEach(function (x) { x.classList.toggle('g', x !== b); });
      jadval();
    };
  });
  $('#ocsv').onclick = function () {
    csvYukla('ombor_' + bugun() + '.csv', [['Nomi', 'Kategoriya', 'Qoldiq', 'Birlik', 'Eng kami', '30 kun sarf', 'Muddat', 'Yetkazuvchi'].concat(A ? ['Narx'] : [])].concat(
      filtrla().map(function (r) { return [r.nom, r.kategoriya || '', r.qoldiq, r.birlik, r.min, r.sarf30, r.muddat || '', r.yetkazuvchi || ''].concat(A ? [r.narx] : []); })));
  };
  if (A) {
    $('#oyangi').onclick = function () { formaOch(null); };
    $('#ofy').onclick = function () { $('#ofk').hidden = true; };
    $('#oarx').onclick = function () {
      var r = tahrir; if (!r) return;
      jim(bajar(this, async function () { await rpc('ombor_saqla', { p: { id: r.id, faol: !r.faol } }); await yonalish(); }, r.faol ? 'Arxivga olindi.' : 'Qaytarildi.'));
    };
    $('#of').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this, pp = { nom: f.nom.value, kategoriya: f.kategoriya.value, birlik: f.birlik.value, min_qoldiq: f.min_qoldiq.value.replace(',', '.'),
        narx: String(num(f.narx.value) || ''), muddat: f.muddat.value, yetkazuvchi: f.yetkazuvchi.value };
      if (tahrir) { pp.id = tahrir.id; pp.qoldiq = f.qoldiq.value.trim(); }
      jim(bajar($('button', f), async function () { await rpc('ombor_saqla', { p: pp }); await yonalish(); }, 'Saqlandi.'));
    });
  }
};

async function omborTarix(V, id) {
  var d = await rpc('ombor_tarix', { p_id: id }), o = d.o;
  if (!o) throw new Error('Topilmadi.');
  var TN = { kirim: ['Kirim', 'y'], sarf: ['Sarf', 'o'], tuzatish: ['Tuzatish', 'r'] };
  V.innerHTML = sarlavha(esc(o.nom), esc(o.kategoriya || 'Reagent') + (o.faol ? '' : ' · arxivda'), '', '<a href="#/ombor">Ombor</a> / ' + esc(o.nom)) +
    '<div class="stats"><div class="st ' + (o.qoldiq <= o.min_qoldiq ? 'er' : 'ok') + '"><div class="si">' + ic('box', 22) + '</div><div><b>' + sonK(o.qoldiq) + ' ' + esc(o.birlik) +
    '</b><span>Qoldiq (eng kami ' + sonK(o.min_qoldiq) + ')</span></div></div>' +
    '<div class="st wa"><div class="si">' + ic('clock', 22) + '</div><div><b>' + (o.muddat ? esc(sanaF(o.muddat)) : '—') + '</b><span>Yaroqlilik muddati</span></div></div>' +
    (o.narx != null ? '<div class="st"><div class="si">' + ic('cash', 22) + '</div><div><b>' + pul(o.narx) + '</b><span>1 ' + esc(o.birlik) + ' narxi · ' + esc(o.yetkazuvchi || '') + '</span></div></div>' : '') + '</div>' +
    '<div class="card"><h2>Harakatlar tarixi</h2><div class="tw"><table><thead><tr><th>Sana</th><th>Turi</th><th class="right">Miqdor</th>' + (o.narx != null ? '<th class="right">Summa</th>' : '') +
    '<th>Hujjat / yetkazuvchi</th><th>Izoh</th><th>Kim</th></tr></thead><tbody>' + (d.rows.length ? d.rows.map(function (r) {
      var t = TN[r.tur] || [r.tur, ''];
      return '<tr><td class="muted nowrap">' + esc(sanaF(r.sana)) + ' ' + esc(r.vaqt || '') + '</td><td><span class="tag ' + t[1] + '">' + t[0] + '</span></td>' +
        '<td class="right n"><b>' + (r.miqdor > 0 ? '+' : '') + sonK(r.miqdor) + '</b></td>' + (o.narx != null ? '<td class="right n">' + (r.summa ? pul(r.summa) : '') + '</td>' : '') +
        '<td class="sm">' + esc([r.hujjat, r.yetkazuvchi].filter(Boolean).join(' · ')) + '</td><td class="sm">' + esc(r.izoh || '') + '</td><td>' + esc(r.kim || '') + '</td></tr>';
    }).join('') : '<tr><td colspan="7">' + bosh("Harakat yo'q", 'clock') + '</td></tr>') + '</tbody></table></div></div>' +
    '<div class="row"><a class="btn g auto" href="#/ombor">Orqaga</a></div>';
}

/* ---------- kirim (yangi kelgan reagentlar) ---------- */
VIEWS.kirim = async function (V) {
  var d = await rpc('ombor_royxat'), A = d.admin;
  var BY = {}; d.rows.forEach(function (r) { BY[r.nom.toLowerCase()] = r; });
  var oxirgi = A ? await rpc('hisobot_tur', { p_tur: 'kirimlar', p_b: kunQosh(bugun(), -30), p_e: bugun() }) : null;
  var qator = function () {
    return '<tr><td><input class="kn" list="kirl" placeholder="Reagent nomi"></td><td><input class="km" inputmode="decimal" placeholder="0"></td>' +
      '<td><input class="kb" list="obir" placeholder="dona" style="max-width:90px"></td><td><input class="kp pulinp" inputmode="numeric" placeholder="0"></td>' +
      '<td><input class="kd" type="date"></td><td class="right n ks">0</td><td><button type="button" class="ib" data-del title="Olib tashlash" style="color:var(--mu2)">' + ic('trash', 15) + '</button></td></tr>';
  };
  V.innerHTML = sarlavha('Omborga kirim', 'Yetkazuvchidan kelgan reagentlar va sarf materiallari', '', '<a href="#/ombor">Ombor</a> / Kirim') +
    '<div class="card"><div class="g3"><div><label style="margin-top:0">Yetkazuvchi</label><input id="kyet" list="oyet" placeholder="Firma nomi"></div>' +
    '<div><label style="margin-top:0">Hujjat (nakladnoy) №</label><input id="khuj"></div><div><label style="margin-top:0">Izoh</label><input id="kiz"></div></div>' +
    '<div class="tw" style="margin-top:14px"><table class="kirt"><thead><tr><th>Nomi</th><th style="width:110px">Miqdor</th><th style="width:100px">Birlik</th><th style="width:140px">Narx (1 birlik)</th>' +
    '<th style="width:150px">Muddat</th><th class="right" style="width:120px">Summa</th><th style="width:40px"></th></tr></thead><tbody id="kt">' + qator() + qator() + qator() + '</tbody>' +
    '<tfoot><tr><td colspan="5"><button type="button" class="g sm" id="kq">' + ic('plus', 14) + ' Qator qo\'shish</button></td><td class="right n"><b id="kjami">0</b></td><td></td></tr></tfoot></table></div>' +
    '<datalist id="kirl">' + d.rows.map(function (r) { return '<option value="' + esc(r.nom) + '">' + esc(r.kategoriya || '') + ' · ' + sonK(r.qoldiq) + ' ' + esc(r.birlik) + '</option>'; }).join('') + '</datalist>' +
    '<datalist id="obir"><option>dona</option><option>ml</option><option>l</option><option>g</option><option>quti</option><option>to\'plam</option><option>test</option><option>flakon</option></datalist>' +
    '<datalist id="oyet">' + d.yetkazuvchilar.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</datalist>' +
    (A ? '<label class="cb" style="margin-top:14px"><input type="checkbox" id="kxar" checked> Summani xarajatga yozish («Reagentlar»)</label><div id="kturw" style="max-width:420px">' + turiSeg('ktur', 'otkazma') + '</div>' : '') +
    '<p class="muted sm">Omborda bor nomni tanlasangiz — qoldig\'iga qo\'shiladi. Yangi nom yozsangiz — yangi pozitsiya ochiladi. Narx bo\'sh qolsa — oldingi narx olinadi.</p>' +
    '<div class="row"><button type="button" class="auto" id="ksv">' + ic('check', 16) + ' Kirimni saqlash</button><a class="btn g auto" href="#/ombor">Orqaga</a></div></div>' +
    (oxirgi ? '<div class="card"><h2>Oxirgi 30 kundagi kirimlar</h2><div class="tw"><table><thead><tr><th>Sana</th><th>Nomi</th><th class="right">Miqdor</th><th class="right">Summa</th><th>Yetkazuvchi / hujjat</th><th>Kim</th></tr></thead><tbody>' +
      (oxirgi.rows.length ? oxirgi.rows.slice(0, 60).map(function (r) {
        return '<tr><td class="muted nowrap">' + esc(sanaF(r.sana)) + '</td><td>' + esc(r.nom) + '</td><td class="right n">' + sonK(r.miqdor) + ' ' + esc(r.birlik) + '</td><td class="right n">' + pul(r.summa) +
          '</td><td class="sm">' + esc([r.yetkazuvchi, r.hujjat].filter(Boolean).join(' · ')) + '</td><td>' + esc(r.kim_ism || '') + '</td></tr>';
      }).join('') : '<tr><td colspan="6">' + bosh("Kirim yo'q", 'truck') + '</td></tr>') + '</tbody></table></div></div>' : '');
  var kt = $('#kt');
  function hisob() {
    var j = 0;
    $$('tr', kt).forEach(function (tr) {
      var m = parseFloat(($('.km', tr).value || '0').replace(',', '.')) || 0, n = num($('.kp', tr).value), s = Math.round(m * n);
      $('.ks', tr).textContent = pul(s); j += s;
    });
    $('#kjami').textContent = pul(j);
  }
  kt.addEventListener('input', function (e) {
    OZGARGAN = true;
    if (e.target.classList.contains('kn')) {
      var tr = e.target.closest('tr'), r = BY[e.target.value.trim().toLowerCase()];
      if (r) {
        if (!$('.kb', tr).value) $('.kb', tr).value = r.birlik;
        if (!$('.kp', tr).value && r.narx) $('.kp', tr).value = pul(r.narx);
        if (tr === kt.lastElementChild) kt.insertAdjacentHTML('beforeend', qator());
      }
    }
    hisob();
  });
  kt.addEventListener('click', function (e) { if (e.target.closest('[data-del]')) { e.target.closest('tr').remove(); if (!kt.children.length) kt.insertAdjacentHTML('beforeend', qator()); hisob(); } });
  $('#kq').onclick = function () { kt.insertAdjacentHTML('beforeend', qator()); $('tr:last-child .kn', kt).focus(); };
  var kx = $('#kxar'); if (kx) kx.onchange = function () { $('#kturw').hidden = !kx.checked; };
  $('#ksv').onclick = function () {
    var qs = $$('tr', kt).map(function (tr) {
      var nom = $('.kn', tr).value.trim(), r = BY[nom.toLowerCase()];
      return { id: r ? r.id : null, nom: nom, miqdor: $('.km', tr).value, birlik: $('.kb', tr).value, narx: String(num($('.kp', tr).value) || ''), muddat: $('.kd', tr).value };
    }).filter(function (x) { return x.nom && x.miqdor; });
    if (!qs.length) { toast('Kamida bitta nom va miqdor kiriting.', 'ogoh'); return; }
    jim(bajar(this, async function () {
      var r = await rpc('ombor_kirim', { p: { yetkazuvchi: $('#kyet').value, hujjat: $('#khuj').value, izoh: $('#kiz').value,
        xarajat: !!(kx && kx.checked), turi: A ? turiOl('ktur', V) : 'naqd', qatorlar: qs } });
      OZGARGAN = false;
      toast('Kirim saqlandi: ' + r.soni + ' ta pozitsiya' + (r.yangi ? ' (' + r.yangi + ' yangi)' : '') + (r.jami ? ', ' + pul(r.jami) + " so'm" : '') + '.', 'ok');
      location.hash = '#/ombor';
    }));
  };
};

/* =====================================================================
   SAHIFALAR — 3-qism: sozlamalar, xodimlar, parol, yordam
   ===================================================================== */
var STABS = [['narxlar', 'list', 'Narxlar'], ['xodimlar', 'users', 'Xodimlar va foizlar'], ['shifokorlar', 'steth', "Yo'llovchi shifokorlar"],
             ['klinika', 'home', 'Klinika va chek'], ['qoidalar', 'shield', 'Qoidalar'], ['zaxira', 'db', 'Zaxira'], ['tozalash', 'trash', 'Tozalash'],
             ['tizim', 'help', 'Tizim haqida']];
function kunFarq(d) { return Math.max(1, Math.round((Date.parse(bugun() + 'T00:00:00Z') - Date.parse(d + 'T00:00:00Z')) / 864e5)); }
function foizK(v) { return v == null || v === '' ? '' : String(Number(v)); }
function qiymatFoiz(inp) { var v = String(inp.value).replace(',', '.').trim(); return v === '' ? '' : v; }

VIEWS.sozlamalar = async function (V, p) {
  var tab = p[0] || 'narxlar';
  if (!STABS.some(function (t) { return t[0] === tab; })) tab = 'narxlar';
  var d = await rpc('sozlamalar_olish'), s = d.s || {};
  var h = sarlavha('Sozlamalar', "Narxlar, xodimlar, foizlar, qoidalar, zaxira") +
    '<div class="stabs">' + STABS.map(function (t) {
      return '<a href="#/sozlamalar/' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + ic(t[1], 16) + ' ' + t[2] + '</a>';
    }).join('') + '</div>';

  if (tab === 'narxlar') {
    h += '<div class="msg info">' + ic('help') + '<span>Nom yoki narxni o\'zgartiring va «Saqlash»ni bosing. Eski qabullardagi narx o\'zgarmaydi. ' +
      '«Ko\'rsatkichlar» — laboratoriya blankasidagi qatorlar, birlik va me\'yor. «Shablonlar» — UTT xulosasi uchun tayyor matnlar (bir tekshiruvga bir nechta bo\'lishi mumkin).</span>' +
      (s.narx_tekshirildi !== '1' ? '<button type="button" class="ok sm" id="ntek">Narxlar to\'g\'ri ✓</button>' : '') + '</div>';
    [['lab', 'Laboratoriya', 'flask'], ['utt', 'UTT', 'wave']].forEach(function (g) {
      var items = d.xizmatlar.filter(function (x) { return x.bolim === g[0]; });
      h += '<div class="card"><h2>' + ic(g[2]) + ' ' + g[1] + ' <span class="muted sm">(' + items.filter(function (x) { return x.faol; }).length + ' ta faol)</span></h2>' +
        items.map(function (x) {
          return '<div class="xrow' + (x.faol ? '' : ' off') + '"><form class="xf" data-xid="' + x.id + '"><input name="nom" value="' + esc(x.nom) + '"><input name="narx" class="pulinp" inputmode="numeric" value="' +
            pul(x.narx) + '"><button class="g sm">Saqlash</button></form>' +
            '<a class="btn g sm" href="#/xizmat/' + x.id + '">' + (g[0] === 'lab' ? "Ko'rsatkichlar (" + x.par_soni + ')' : 'Shablonlar (' + x.sh_soni + ')') + '</a>' +
            '<button type="button" class="' + (x.faol ? 'rg' : 'ok') + ' sm" data-xh="' + x.id + '" title="' + (x.faol ? "Qabul ro'yxatidan olib tashlash" : 'Qayta yoqish') + '">' +
            (x.faol ? "O'chirish" : 'Yoqish') + '</button></div>';
        }).join('') +
        '<form class="row yx" data-b="' + g[0] + '" style="margin-top:14px"><input name="nom" placeholder="Yangi ' + (g[0] === 'lab' ? 'tahlil' : 'UTT') + ' nomi">' +
        '<input name="narx" class="pulinp" inputmode="numeric" placeholder="Narx" style="max-width:140px"><button class="auto">' + ic('plus', 16) + ' Qo\'shish</button></form></div>';
    });
  }

  if (tab === 'xodimlar') {
    h += '<div class="msg info">' + ic('help') + '<span>Har bir xodimga <b>alohida hisob</b> (email + parol) oching va qaysi bo\'limda ishlashini belgilang. ' +
      '<b>Qabul</b> — bemor qabul qilish, to\'lov, kassa. <b>Laboratoriya</b> / <b>UTT</b> — natija kiritish. Pul hisobotini faqat <b>administrator</b> ko\'radi.<br>' +
      '<b>Foiz</b> — xodim o\'zi bajargan ishning necha foizini oladi (masalan UTT shifokori 40%). Natijani «Tayyor» qilganda avtomatik hisoblanadi. ' +
      'Har bir tekshiruvga alohida foiz — «Foizlar» tugmasi.</span></div><div class="card">';
    h += d.xodimlar.map(function (u) {
      var men = u.id === ME.id;
      return '<div class="xrow' + (u.faol ? '' : ' off') + '" style="flex-wrap:wrap"><form class="xf xod" data-uid="' + u.id + '" style="flex-wrap:wrap;gap:8px">' +
        '<div style="min-width:190px"><input name="ism" value="' + esc(u.ism || '') + '" placeholder="Ismi" style="max-width:220px"><div class="muted sm">' + esc(u.email) +
        (!u.faol ? ' · <b class="qarz">faol emas</b>' : '') + (men ? ' · siz' : '') + '</div></div>' +
        '<label class="cb"><input type="checkbox" name="p_qabul"' + (u.p_qabul ? ' checked' : '') + '> Qabul</label>' +
        '<label class="cb"><input type="checkbox" name="p_lab"' + (u.p_lab ? ' checked' : '') + '> Laboratoriya</label>' +
        '<label class="cb"><input type="checkbox" name="p_utt"' + (u.p_utt ? ' checked' : '') + '> UTT</label>' +
        '<label class="cb"><input type="checkbox" name="admin"' + (u.admin ? ' checked' : '') + (men ? ' disabled' : '') + '> Administrator</label>' +
        '<label class="cb sm" style="margin:0">Lab %<input class="foiz" name="lab_foiz" inputmode="decimal" value="' + foizK(u.lab_foiz) + '"></label>' +
        '<label class="cb sm" style="margin:0">UTT %<input class="foiz" name="utt_foiz" inputmode="decimal" value="' + foizK(u.utt_foiz) + '"></label>' +
        '<button class="g sm">Saqlash</button></form>' +
        '<a class="btn g sm" href="#/xodim/' + u.id + '">' + ic('wallet', 14) + ' Foizlar</a>' +
        '<button type="button" class="g sm" data-pb="' + u.id + '" data-nom="' + esc(u.ism || u.email) + '">' + ic('key', 14) + ' Parol berish</button>' +
        (men ? '' : '<button type="button" class="' + (u.faol ? 'rg' : 'ok') + ' sm" data-xf="' + u.id + '" data-f="' + (u.faol ? '0' : '1') + '">' + (u.faol ? "O'chirish" : 'Faollashtirish') + '</button>') + '</div>';
    }).join('');
    h += '<h2 style="margin-top:22px">Yangi xodim qo\'shish</h2><form id="yxf"><div class="row">' +
      '<input name="ism" placeholder="Ismi (masalan: Gulnora opa)"><input name="email" type="email" placeholder="Email (masalan: gulnora@gmail.com)">' +
      '<input name="parol" placeholder="Vaqtinchalik parol (6+ belgi)"></div>' +
      '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center"><label class="cb"><input type="checkbox" name="p_qabul" checked> Qabul (registratura)</label>' +
      '<label class="cb"><input type="checkbox" name="p_lab"> Laboratoriya</label><label class="cb"><input type="checkbox" name="p_utt"> UTT</label>' +
      '<label class="cb"><input type="checkbox" name="admin"> Administrator</label>' +
      '<label class="cb sm" style="margin:0">Lab %<input class="foiz" name="lab_foiz" inputmode="decimal" placeholder="0"></label>' +
      '<label class="cb sm" style="margin:0">UTT %<input class="foiz" name="utt_foiz" inputmode="decimal" placeholder="0"></label>' +
      '<button class="auto">' + ic('plus', 16) + ' Xodim qo\'shish</button></div>' +
      '<p class="muted sm">Email haqiqiy bo\'lishi shart emas — faqat kirish uchun ishlatiladi (masalan: <b>gulnora@klinika.uz</b>). Xodim birinchi kirishda o\'z parolini o\'zi o\'rnatadi.</p></form></div>';
  }

  if (tab === 'shifokorlar') {
    h += '<div class="msg info">' + ic('help') + '<span>Bemorni <b>tashqaridan yo\'llagan</b> shifokorga beriladigan foiz. Masalan, laboratoriyadan 10%, UTT dan 20%. ' +
      'Qabulda «Yo\'llagan shifokor» tanlansa — avtomatik hisoblanadi. Hisob «Hisobot» sahifasida.</span></div><div class="card">' +
      (d.shifokorlar.length ? d.shifokorlar.map(function (x) {
        return '<div class="xrow' + (x.faol ? '' : ' off') + '"><form class="xf shf" data-sid="' + x.id + '" style="flex-wrap:wrap"><input name="fio" value="' + esc(x.fio) + '" placeholder="F.I.Sh.">' +
          '<input name="joy" value="' + esc(x.joy || '') + '" placeholder="Ish joyi" style="max-width:180px"><input name="telefon" value="' + esc(telf(x.telefon)) + '" placeholder="Telefon" style="max-width:160px">' +
          '<label class="cb sm" style="margin:0">Lab %<input class="foiz" name="lab_foiz" inputmode="decimal" value="' + foizK(x.lab_foiz) + '"></label>' +
          '<label class="cb sm" style="margin:0">UTT %<input class="foiz" name="utt_foiz" inputmode="decimal" value="' + foizK(x.utt_foiz) + '"></label><button class="g sm">Saqlash</button></form>' +
          '<button type="button" class="' + (x.faol ? 'rg' : 'ok') + ' sm" data-sh="' + x.id + '" data-f="' + (x.faol ? '0' : '1') + '">' + (x.faol ? "O'chirish" : 'Yoqish') + '</button></div>';
      }).join('') : bosh("Hali shifokor qo'shilmagan", 'steth')) +
      '<h2 style="margin-top:20px">Yangi shifokor</h2><form class="row" id="ysf" style="flex-wrap:wrap"><input name="fio" placeholder="F.I.Sh."><input name="joy" placeholder="Ish joyi (ixtiyoriy)">' +
      '<input name="telefon" placeholder="Telefon"><input class="foiz" name="lab_foiz" inputmode="decimal" placeholder="Lab %" style="max-width:100px">' +
      '<input class="foiz" name="utt_foiz" inputmode="decimal" placeholder="UTT %" style="max-width:100px"><button class="auto">' + ic('plus', 16) + ' Qo\'shish</button></form></div>';
  }

  if (tab === 'klinika') {
    h += '<div class="card" style="max-width:720px"><form id="kf"><label style="margin-top:0">Klinika nomi</label><input name="nom" value="' + esc(s.nom || '') + '">' +
      '<label>Manzil</label><input name="manzil" value="' + esc(s.manzil || '') + '" placeholder="Samarqand sh., ...">' +
      '<label>Telefon</label><input name="telefon" value="' + esc(s.telefon || '') + '" placeholder="+998 66 ...">' +
      '<label>Natija blankasi ostidagi yozuv</label><input name="natija_izoh" maxlength="300" value="' + esc(s.natija_izoh || '') + '">' +
      '<label>Chek ostidagi yozuv</label><textarea name="chek_izoh" rows="2" maxlength="300" placeholder="Natijani olishda ushbu chekni ko\'rsating. Sog\'ligingiz uchun rahmat!">' + esc(s.chek_izoh || '') + '</textarea>' +
      '<p class="hint">Bo\'sh qolsa — standart yozuv chiqadi. Masalan: ish vaqti, Telegram kanal, «Natija 24 soatda tayyor».</p>' +
      '<label class="cb" style="margin-top:14px"><input type="checkbox" name="auto_chek"' + (s.auto_chek !== '0' ? ' checked' : '') + '> Qabul saqlangach chekni avtomatik chop etish</label>' +
      '<div class="row"><button style="margin-top:14px" class="auto">' + ic('check', 16) + ' Saqlash</button><button type="button" class="g auto" id="chsin" style="margin-top:14px">' + ic('printer', 16) + ' Namuna chek</button></div></form></div>';
  }

  if (tab === 'qoidalar') {
    var qd = function (nom, matn, izoh) {
      return '<label class="qd"><input type="checkbox" name="' + nom + '"' + (s[nom] !== '0' ? ' checked' : '') + '><span><b>' + matn + '</b><small>' + izoh + '</small></span></label>';
    };
    h += '<div class="card" style="max-width:760px"><form id="qf"><h2>Qabulxona uchun qoidalar</h2>' +
      qd('qarzga_qabul', 'Qarzga (to\'liq to\'lamasdan) qabul qilish mumkin', "O'chirilsa — qabulxona faqat to'liq to'lov bilan qabul qiladi. Administratorga cheklov yo'q.") +
      '<label>Qabulxona bera oladigan eng katta chegirma (%)</label><input name="max_chegirma" type="number" min="0" max="100" value="' + esc(s.max_chegirma || '10') + '" style="max-width:120px">' +
      '<h2 style="margin-top:22px">Ombor va zaxira</h2>' +
      '<label>Reagent yaroqlilik muddati necha kun qolganda ogohlantirsin</label><input name="ombor_ogoh_kun" type="number" min="1" max="365" value="' + esc(s.ombor_ogoh_kun || '30') + '" style="max-width:120px">' +
      qd('auto_zaxira', 'Har kuni avtomatik zaxira', "Administrator kuniga birinchi marta kirganda zaxira fayli kompyuterga o'zi yuklab olinadi.") +
      '<div><button style="margin-top:16px">' + ic('check', 16) + ' Saqlash</button></div></form></div>';
  }

  if (tab === 'tozalash') {
    h += '<div class="card dz" style="max-width:760px"><h2>' + ic('trash') + ' Ma\'lumotlarni tozalash</h2>' +
      '<div class="msg xato">' + ic('help') + '<span>Bu amalni <b>ortga qaytarib bo\'lmaydi</b>. Shuning uchun avval zaxira fayli avtomatik yuklab olinadi — ' +
      'kerak bo\'lsa «Zaxira» bo\'limidan qayta tiklaysiz.</span></div>' +
      '<label class="qd"><input type="radio" name="ttur" value="sinov" checked><span><b>Sinov ma\'lumotlarini o\'chirish</b><small>Bemorlar, qabullar, natijalar, to\'lovlar, otkazlar, xarajatlar, kassa, jurnal o\'chadi. ' +
      'Narxlar, xodimlar, foizlar, shifokorlar, ombor va sozlamalar qoladi. Ishga tushirishdan oldin sinab ko\'rgan bo\'lsangiz — shuni tanlang.</small></span></label>' +
      '<label class="qd"><input type="radio" name="ttur" value="hammasi"><span><b>To\'liq tozalash (boshlang\'ich holat)</b><small>Yuqoridagilar + narxlar boshlang\'ich ro\'yxatga qaytadi, ' +
      'shifokorlar va ombor o\'chadi. Xodimlar hisoblari qoladi.</small></span></label>' +
      '<label>Tasdiqlash uchun <b>TASDIQLAYMAN</b> deb yozing</label><input id="ttas" autocomplete="off" placeholder="TASDIQLAYMAN" style="max-width:260px">' +
      '<div><button type="button" class="r" id="tbtn" style="margin-top:14px">' + ic('trash', 16) + ' Zaxira olib, tozalash</button></div></div>';
  }

  if (tab === 'tizim') {
    var ti = await rpc('tizim_info'), mb = ti.hajm / 1048576, foiz = Math.min(100, mb / 500 * 100);
    h += '<div class="cols eq"><div class="card"><h2>' + ic('db') + ' Baza hajmi</h2>' +
      '<div class="big n">' + mb.toFixed(1) + ' MB <span class="muted sm">/ 500 MB (bepul tarif)</span></div>' +
      '<div class="hbar' + (foiz > 80 ? ' r' : foiz > 60 ? ' y' : '') + '"><i style="width:' + Math.max(foiz, 1).toFixed(1) + '%"></i></div>' +
      '<p class="muted sm">' + (foiz > 80 ? "Joy tugab qolyapti: zaxira olib, eski jurnalni tozalash yoki Pro tarifga o'tish kerak." :
        (ti.birinchi && kunFarq(ti.birinchi) > 20 ? 'Hozirgi sur\'atda taxminan ' + Math.min(50, Math.max(1, Math.round((500 - mb) / (mb / kunFarq(ti.birinchi)) / 365))) + ' yilga yetadi.' : 'Joy yetarli.')) + '</p></div>' +
      '<div class="card"><h2>' + ic('help') + ' Ma\'lumotlar</h2>' +
      [['Dastur versiyasi', esc(ti.versiya)], ['Bemorlar', pul(ti.bemorlar)], ['Buyurtmalar', pul(ti.buyurtmalar)], ['Natijalar', pul(ti.natijalar)], ["To'lovlar", pul(ti.tolovlar)],
       ['Faol xodimlar', ti.xodimlar], ['Ombordagi reagentlar', ti.ombor], ['Jurnal yozuvlari', pul(ti.jurnal)],
       ['Birinchi qabul', ti.birinchi ? esc(sanaF(ti.birinchi)) : '—'], ['Oxirgi zaxira', ti.oxirgi_zaxira ? esc(sanaF(ti.oxirgi_zaxira)) : '<b class="qarz">olinmagan</b>'],
       ['Brauzer', esc((navigator.userAgent.match(/(Edg|Chrome|Firefox|Safari)\/[\d.]+/) || [''])[0])]].map(function (r) {
        return '<div class="kv"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
      }).join('') + '</div></div>';
  }

  if (tab === 'zaxira') {
    var oz = s.oxirgi_zaxira;
    h += '<div class="cols eq"><div class="card"><h2>' + ic('download') + ' Zaxira olish</h2>' +
      '<p>Bepul tarifda Supabase o\'zi zaxira olmaydi. ' + (s.auto_zaxira !== '0' ? '<b>Avtomatik zaxira yoqilgan</b>: administrator har kuni birinchi kirganda fayl o\'zi yuklab olinadi.' :
        'Avtomatik zaxira o\'chirilgan («Qoidalar» bo\'limida yoqing).') + ' Haftada bir marta faylni <b>fleshka, Google Drive yoki Telegram</b>ga ham saqlang.</p>' +
      '<p class="muted">Oxirgi zaxira: <b' + (oz === bugun() ? '' : ' class="qarz"') + '>' + (oz ? esc(sanaF(oz)) : 'hali olinmagan') + '</b></p>' +
      '<div class="row"><button type="button" class="auto" id="zx">' + ic('download', 16) + ' Zaxirani hozir yuklab olish</button></div>' +
      '<p class="muted sm">Ikkita fayl tushadi: <b>.json</b> (to\'liq nusxa, shu yerdan tiklash uchun) va <b>.sql</b> (yangi Supabase loyihasiga SQL Editor orqali yuklash uchun). ' +
      'Fayllarda bemorlar ma\'lumoti bor — begonalarga bermang.</p></div>' +
      '<div class="card"><h2>' + ic('upload') + ' Zaxiradan tiklash</h2>' +
      '<p>Avval olingan <b>.json</b> zaxira faylini tanlang. Hozirgi barcha ma\'lumot o\'sha fayldagi holatga qaytadi.</p>' +
      '<div class="msg info">' + ic('help') + '<span>Xavfsizlik uchun tiklashdan oldin <b>hozirgi holat ham zaxiraga yuklab olinadi</b>. Xodimlar hisoblari o\'zgarmaydi.</span></div>' +
      '<input type="file" id="zf" accept=".json,application/json"><div id="zinfo" class="muted sm" style="margin-top:8px"></div>' +
      '<div><button type="button" class="r" id="ztb" style="margin-top:12px" disabled>' + ic('upload', 16) + ' Tiklash</button></div></div></div>';
  }
  V.innerHTML = h;
  sozlamaBogla(V, tab, d);
};

function sozlamaBogla(V, tab, d) {
  var qayta = function () { return yonalish(); };
  var nt = $('#ntek', V);
  if (nt) nt.onclick = function () { jim(bajar(nt, async function () { await rpc('sozlama_saqla', { p: { narx_tekshirildi: '1' } }); await qayta(); }, 'Belgilandi.')); };
  $$('form[data-xid]', V).forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      jim(bajar($('button', f), function () { return rpc('xizmat_tahrir', { p_id: +f.dataset.xid, p_nom: f.nom.value, p_narx: num(f.narx.value) }); }, 'Saqlandi.'));
    });
  });
  $$('[data-xh]', V).forEach(function (b) {
    b.onclick = function () { jim(bajar(b, async function () { await rpc('xizmat_holat', { p_id: +b.dataset.xh }); await qayta(); })); };
  });
  $$('form.yx', V).forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      jim(bajar($('button', f), async function () { await rpc('xizmat_qosh', { p_bolim: f.dataset.b, p_nom: f.nom.value, p_narx: num(f.narx.value) }); await qayta(); }, "Qo'shildi."));
    });
  });
  // xodimlar
  $$('form.xod', V).forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      jim(bajar($('button', f), async function () {
        await rpc('xodim_saqla', { p: { id: f.dataset.uid, ism: f.ism.value, p_qabul: f.p_qabul.checked, p_lab: f.p_lab.checked, p_utt: f.p_utt.checked,
          admin: f.admin.disabled ? null : f.admin.checked, lab_foiz: qiymatFoiz(f.lab_foiz), utt_foiz: qiymatFoiz(f.utt_foiz) } });
        await qayta();
      }, 'Saqlandi.'));
    });
  });
  $$('[data-xf]', V).forEach(function (b) {
    b.onclick = function () {
      var yoq = b.dataset.f === '1';
      if (!yoq && !confirm("Xodim o'chirilsinmi? U tizimga kira olmaydi (ma'lumotlari saqlanadi).")) return;
      jim(bajar(b, async function () { await rpc('xodim_saqla', { p: { id: b.dataset.xf, faol: yoq } }); await qayta(); }, yoq ? 'Faollashtirildi.' : "O'chirildi."));
    };
  });
  $$('[data-pb]', V).forEach(function (b) {
    b.onclick = function () {
      var pr = prompt(b.dataset.nom + ' uchun vaqtinchalik parol (kamida 6 belgi).\nXodim kirgach o\'zi yangisini o\'rnatadi:', '');
      if (pr == null) return;
      jim(bajar(b, function () { return rpc('admin_parol_ber', { p_id: b.dataset.pb, p_parol: pr }); }, 'Parol berildi. Xodimga ayting: ' + pr));
    };
  });
  var yxf = $('#yxf', V);
  if (yxf) yxf.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = yxf, email = f.email.value.trim().toLowerCase(), parol = f.parol.value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast("Emailni to'g'ri yozing (masalan: gulnora@klinika.uz).", 'ogoh'); return; }
    if (parol.length < 6) { toast('Parol kamida 6 belgi bo\'lsin.', 'ogoh'); return; }
    jim(bajar($('button', f), async function () {
      var bor = d.xodimlar.filter(function (u) { return (u.email || '').toLowerCase() === email; })[0], uid = bor && bor.id;
      if (!uid) {
        // ikkinchi (vaqtinchalik) ulanish — administrator o'z hisobidan chiqib ketmasligi uchun
        var sb2 = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY,
          { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'klinika-yangi-xodim' } });
        var r = await sb2.auth.signUp({ email: email, password: parol, options: { data: { ism: f.ism.value.trim() } } });
        if (r.error) throw r.error;
        if (!r.data.user || (r.data.user.identities && r.data.user.identities.length === 0))
          throw new Error("Bu email bilan hisob allaqachon bor. Ro'yxatdan uni toping yoki boshqa email yozing.");
        uid = r.data.user.id;
        try { await sb2.auth.signOut(); } catch (x) { /* muhim emas */ }
      }
      await rpc('xodim_saqla', { p: { id: uid, ism: f.ism.value, faol: true, p_qabul: f.p_qabul.checked, p_lab: f.p_lab.checked, p_utt: f.p_utt.checked,
        admin: f.admin.checked, lab_foiz: qiymatFoiz(f.lab_foiz), utt_foiz: qiymatFoiz(f.utt_foiz) } });
      if (bor) await rpc('admin_parol_ber', { p_id: uid, p_parol: parol });
      await qayta();
      toast("Xodim qo'shildi. Unga ayting — email: " + email + ', parol: ' + parol, 'ok');
    }));
  });
  // shifokorlar
  $$('form.shf', V).forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      jim(bajar($('button', f), function () {
        return rpc('shifokor_saqla', { p: { id: f.dataset.sid, fio: f.fio.value, joy: f.joy.value, telefon: f.telefon.value, lab_foiz: qiymatFoiz(f.lab_foiz), utt_foiz: qiymatFoiz(f.utt_foiz) } });
      }, 'Saqlandi.'));
    });
  });
  $$('[data-sh]', V).forEach(function (b) {
    b.onclick = function () { jim(bajar(b, async function () { await rpc('shifokor_saqla', { p: { id: b.dataset.sh, faol: b.dataset.f === '1' } }); await qayta(); })); };
  });
  var ysf = $('#ysf', V);
  if (ysf) ysf.addEventListener('submit', function (e) {
    e.preventDefault();
    jim(bajar($('button', ysf), async function () {
      await rpc('shifokor_saqla', { p: { fio: ysf.fio.value, joy: ysf.joy.value, telefon: ysf.telefon.value, lab_foiz: qiymatFoiz(ysf.lab_foiz), utt_foiz: qiymatFoiz(ysf.utt_foiz) } });
      await qayta();
    }, "Shifokor qo'shildi."));
  });
  // klinika
  var kf = $('#kf', V);
  if (kf) kf.addEventListener('submit', function (e) {
    e.preventDefault();
    jim(bajar($('button', kf), async function () {
      await rpc('sozlama_saqla', { p: { nom: kf.nom.value, manzil: kf.manzil.value, telefon: kf.telefon.value, natija_izoh: kf.natija_izoh.value,
        chek_izoh: kf.chek_izoh.value, auto_chek: kf.auto_chek.checked ? '1' : '0' } });
      ME = await rpc('men'); qobiq(); await yonalish();
    }, 'Saqlandi.'));
  });
  var zx = $('#zx', V);
  if (zx) zx.onclick = function () { jim(bajar(zx, zaxiraYukla, 'Zaxira yuklab olindi. Faylni xavfsiz joyga saqlang.').then(function () { return yonalish(); })); };
  var chsin = $('#chsin', V);
  if (chsin) chsin.onclick = function () {
    var k = ME.klinika || {}, iz = $('#kf').chek_izoh.value.trim();
    chopEt('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:80mm auto;margin:3mm}body{font-family:Arial,sans-serif;width:72mm;margin:0 auto;font-size:12.5px}' +
      '.c{text-align:center}hr{border:0;border-top:1px dashed #000}</style></head><body><h3 class="c">' + esc($('#kf').nom.value || k.nom) + '</h3><div class="c">' +
      esc([$('#kf').manzil.value, $('#kf').telefon.value].filter(Boolean).join(' · ')) + '</div><hr><div class="c">NAMUNA CHEK</div><hr><div class="c">' +
      (iz ? esc(iz).replace(/\n/g, '<br>') : 'Natijani olishda ushbu chekni ko\'rsating.<br>Sog\'ligingiz uchun rahmat!') + '</div></body></html>');
  };
  var qf = $('#qf', V);
  if (qf) qf.addEventListener('submit', function (e) {
    e.preventDefault();
    jim(bajar($('button', qf), async function () {
      await rpc('sozlama_saqla', { p: { qarzga_qabul: qf.qarzga_qabul.checked ? '1' : '0',
        auto_zaxira: qf.auto_zaxira.checked ? '1' : '0', max_chegirma: qf.max_chegirma.value, ombor_ogoh_kun: qf.ombor_ogoh_kun.value } });
      ME = await rpc('men'); qobiq(); await yonalish();
    }, 'Qoidalar saqlandi.'));
  });
  // zaxiradan tiklash
  var zf = $('#zf', V), ztb = $('#ztb', V), zdata = null;
  if (zf) zf.addEventListener('change', function () {
    zdata = null; ztb.disabled = true;
    var fl = zf.files[0]; if (!fl) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var z = JSON.parse(r.result), j = z.jadvallar || z;
        if (!j.bemorlar || !j.buyurtmalar || !j.xizmatlar) throw 0;
        zdata = z; ztb.disabled = false;
        $('#zinfo').innerHTML = 'Zaxira sanasi: <b>' + esc(z.sana ? sanaF(z.sana) : '?') + '</b> · bemorlar: <b>' + j.bemorlar.length + '</b> · buyurtmalar: <b>' + j.buyurtmalar.length +
          '</b> · to\'lovlar: <b>' + (j.tolovlar || []).length + '</b>';
      } catch (x) { $('#zinfo').innerHTML = '<b class="qarz">Bu fayl klinika zaxirasi emas.</b>'; }
    };
    r.readAsText(fl);
  });
  if (ztb) ztb.onclick = function () {
    if (!zdata) return;
    if (!confirm('Hozirgi BARCHA ma\'lumot ' + (zdata.sana ? sanaF(zdata.sana) : '') + ' sanadagi zaxira bilan almashtiriladi.\nAvval hozirgi holat yuklab olinadi. Davom etamizmi?')) return;
    jim(bajar(ztb, async function () {
      await zaxiraYukla();
      var n = await rpc('zaxira_tiklash', { p: zdata });
      ME = await rpc('men'); qobiq(); await yonalish();
      toast('Tiklandi: ' + (n.bemorlar || 0) + ' bemor, ' + (n.buyurtmalar || 0) + ' buyurtma.', 'ok');
    }));
  };
  // tozalash
  var tbtn = $('#tbtn', V);
  if (tbtn) tbtn.onclick = function () {
    var tas = $('#ttas').value.trim().toUpperCase(), tur = $('input[name=ttur]:checked', V).value;
    if (tas !== 'TASDIQLAYMAN') { toast('Tasdiqlash uchun TASDIQLAYMAN deb yozing.', 'ogoh'); $('#ttas').focus(); return; }
    if (!confirm(tur === 'hammasi' ? "To'liq tozalansinmi? Narxlar boshlang'ich holatga qaytadi." : "Bemorlar, qabullar va to'lovlar o'chirilsinmi?")) return;
    jim(bajar(tbtn, async function () {
      await zaxiraYukla();
      await rpc('tozalash', { p_tur: tur, p_tasdiq: tas });
      ME = await rpc('men'); qobiq(); location.hash = '#/';
    }, 'Tozalandi. Oldingi holat zaxira faylida saqlandi.'));
  };
}

/* zaxira: JSON va SQL fayl */
async function zaxiraYukla() {
  var z = await rpc('zaxira'), nom = 'klinika_zaxira_' + z.sana;
  yuklabBer(nom + '.json', JSON.stringify(z), 'application/json');
  var lit = function (v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'object') v = JSON.stringify(v);
    return "'" + String(v).replace(/'/g, "''") + "'";
  };
  var tartib = ['sozlamalar', 'xizmatlar', 'parametrlar', 'shifokorlar', 'profiles', 'xodim_foiz', 'bemorlar', 'buyurtmalar', 'bx', 'natijalar', 'tolovlar',
                'otkazlar', 'xarajatlar', 'kassa_topshirish', 'ombor', 'ombor_harakat', 'jurnal'];
  var out = ['-- Klinika zaxirasi: ' + z.sana, '-- Qayta yuklash: avval supabase.sql ni ishga tushiring, keyin shu faylni SQL Editor ga qo\'yib Run bosing.',
             "-- Eslatma: xodimlar (profiles) hisoblari yangi loyihada qayta ochilishi kerak; ularning ishlari ism bilan saqlanib qoladi.",
             'begin;', 'set local session_replication_role = replica;'];
  tartib.forEach(function (t) {
    var rows = (z.jadvallar || {})[t] || [];
    if (!rows.length) return;
    var cols = Object.keys(rows[0]);
    out.push('-- ' + t + ' (' + rows.length + ')');
    for (var i = 0; i < rows.length; i += 200) {
      out.push('insert into public.' + t + ' (' + cols.map(function (c) { return '"' + c + '"'; }).join(', ') + ') values\n' +
        rows.slice(i, i + 200).map(function (r) { return '(' + cols.map(function (c) { return lit(r[c]); }).join(', ') + ')'; }).join(',\n') + '\non conflict do nothing;');
    }
    if (t !== 'sozlamalar' && t !== 'profiles' && t !== 'xodim_foiz')
      out.push("select setval(pg_get_serial_sequence('public." + t + "', 'id'), greatest((select max(id) from public." + t + "), 1));");
  });
  out.push('commit;');
  yuklabBer(nom + '.sql', out.join('\n') + '\n', 'application/sql;charset=utf-8');
}

/* ---------- bitta xizmat (ko'rsatkichlar yoki UTT shablon) ---------- */
VIEWS.xizmat = async function (V, p) {
  var id = +p[0];
  var d = await rpc('xizmat_tafsilot', { p_id: id }), x = d.x;
  if (!x) throw new Error('Xizmat topilmadi.');
  var qator = function (r) {
    return '<tr' + (r.id ? ' data-id="' + r.id + '"' : '') + '><td><input class="pn" value="' + esc(r.nom) + '" placeholder="Ko\'rsatkich nomi"></td><td><input class="pb" value="' + esc(r.birlik) +
      '"></td><td><input class="pm" value="' + esc(r.meyor) + '" placeholder="masalan 3.5-5.5"></td><td style="white-space:nowrap"><button type="button" class="ib" data-u="1" title="Yuqoriga">↑</button>' +
      '<button type="button" class="ib" data-d="1" title="O\'chirish" style="color:var(--mu2)">' + ic('trash', 15) + '</button></td></tr>';
  };
  var shq = function (h, ochiq) {
    return '<details class="shd"' + (ochiq ? ' open' : '') + (h.id ? ' data-id="' + h.id + '"' : '') + '><summary><b class="shnom">' + esc(h.nom || 'Yangi shablon') + '</b>' +
      '<button type="button" class="ib" data-sd="1" title="O\'chirish" style="color:var(--mu2)">' + ic('trash', 15) + '</button></summary>' +
      '<label>Nomi</label><input class="shn" value="' + esc(h.nom || '') + '" placeholder="Masalan: Homiladorlik 20 hafta">' +
      '<label>Matn</label><textarea class="shm" rows="14">' + esc(h.matn || '') + '</textarea></details>';
  };
  V.innerHTML = sarlavha(esc(x.nom), (x.bolim === 'lab' ? 'Laboratoriya' : 'UTT') + ' · ' + pul(x.narx) + " so'm", '',
      '<a href="#/sozlamalar/narxlar">Sozlamalar</a> / ' + esc(x.nom)) +
    (x.bolim === 'lab' ? '<div class="card"><div class="msg info">' + ic('help') + '<span>Bu — natija blankasidagi qatorlar. <b>Me\'yor</b>ni «3.5-5.5», «&lt;5» yoki «&gt;10» ' +
      'ko\'rinishida yozsangiz, me\'yordan chiqqan natija avtomatik qizil va ↑↓ belgisi bilan chiqadi. Erkak va ayolda har xil bo\'lsa: «Erkak: 53–97; Ayol: 44–80» — ' +
      'bemorning jinsiga qarab tekshiriladi. «Manfiy», «Och sariq» kabi matnli me\'yorlar blankada shundayligicha chiqadi.</span></div>' +
      '<div class="tw"><table><thead><tr><th>Ko\'rsatkich nomi</th><th style="width:120px">Birlik</th><th style="width:38%">Me\'yor</th><th style="width:90px"></th></tr></thead><tbody id="pt">' +
      d.par.map(qator).join('') + '</tbody></table></div><div class="row" style="margin-top:10px"><button type="button" class="g auto" id="pq">' + ic('plus', 16) + ' Qator qo\'shish</button></div>' +
      '<p class="muted sm">O\'zgarishlar faqat yangi qabullarda ishlaydi. Oldingi natijalar o\'zgarmaydi.</p></div>'
    : '<div class="card"><div class="msg info">' + ic('help') + '<span>Bu tekshiruv uchun tayyor matnlar (shablonlar). UTT shifokori natija sahifasida kerakligini tanlab «Shablonni qo\'yish»ni bosadi va faqat o\'zgaruvchi joylarni tahrirlaydi. Masalan, bachadon uchun: «Homilador emas», «Homiladorlik 20 hafta»… ' +
      'Raqamlar (o\'lcham, me\'yor) shu yerda yozilganidek chiqadi — o\'zingizga moslab o\'zgartiring.</span></div>' +
      '<div id="shl">' + (d.sh || []).map(function (h) { return shq(h); }).join('') + '</div>' +
      '<div class="row" style="margin-top:10px"><button type="button" class="g auto" id="shq">' + ic('plus', 16) + ' Shablon qo\'shish</button></div></div>') +
    '<div class="row"><button type="button" class="auto" id="xsv">' + ic('check', 16) + ' Saqlash</button><a class="btn g auto" href="#/sozlamalar/narxlar">Orqaga</a></div>';
  var pt = $('#pt');
  if (pt) {
    pt.addEventListener('click', function (e) {
      var tr = e.target.closest('tr'); if (!tr) return;
      if (e.target.closest('[data-d]')) { tr.remove(); OZGARGAN = true; }
      if (e.target.closest('[data-u]') && tr.previousElementSibling) { pt.insertBefore(tr, tr.previousElementSibling); OZGARGAN = true; }
    });
    $('#pq').onclick = function () { pt.insertAdjacentHTML('beforeend', qator({ nom: '', birlik: '', meyor: '' })); $('tr:last-child .pn', pt).focus(); };
  }
  var shl = $('#shl');
  if (shl) {
    shl.addEventListener('click', function (e) {
      var dl = e.target.closest('[data-sd]');
      if (!dl) return;
      e.preventDefault(); e.stopPropagation();
      if (confirm("Bu shablon o'chirilsinmi?")) { dl.closest('details').remove(); OZGARGAN = true; }
    });
    shl.addEventListener('input', function (e) {
      if (e.target.classList.contains('shn')) $('.shnom', e.target.closest('details')).textContent = e.target.value || 'Yangi shablon';
    });
    $('#shq').onclick = function () {
      shl.insertAdjacentHTML('beforeend', shq({ nom: '', matn: '' }, true));
      var dl = shl.lastElementChild; dl.scrollIntoView({ block: 'center' }); $('.shn', dl).focus(); OZGARGAN = true;
    };
  }
  V.addEventListener('input', function () { OZGARGAN = true; });
  $('#xsv').onclick = function () {
    var par = pt ? $$('tr', pt).map(function (tr) {
      return { id: tr.dataset.id ? +tr.dataset.id : null, nom: $('.pn', tr).value, birlik: $('.pb', tr).value, meyor: $('.pm', tr).value };
    }) : [];
    jim(bajar(this, async function () {
      var shr = pt ? null : $$('details.shd', shl).map(function (dt) {
        return { id: dt.dataset.id ? +dt.dataset.id : null, nom: $('.shn', dt).value, matn: $('.shm', dt).value };
      });
      await rpc('xizmat_parametr_saqla', { p_id: id, p_par: par, p_shablonlar: shr });
      OZGARGAN = false; await yonalish();
    }, 'Saqlandi.'));
  };
};

/* ---------- xodim foizlari (har bir tekshiruvga alohida) ---------- */
VIEWS.xodim = async function (V, p) {
  var d = await rpc('xodim_foizlari', { p_id: p[0] }), x = d.x;
  if (!x) throw new Error('Xodim topilmadi.');
  var bl = function (bo, t) {
    var r = d.xizmatlar.filter(function (s) { return s.bolim === bo; });
    if (!r.length) return '';
    var umumiy = bo === 'lab' ? x.lab_foiz : x.utt_foiz;
    return '<div class="card"><h2>' + ic(bo === 'lab' ? 'flask' : 'wave') + ' ' + t + '</h2><div class="tw"><table><thead><tr><th>Tekshiruv</th><th class="right">Narx</th>' +
      '<th style="width:150px">Alohida foiz</th><th class="right">Xodim oladi</th></tr></thead><tbody>' + r.map(function (s) {
        var f = s.foiz != null ? Number(s.foiz) : Number(umumiy);
        return '<tr><td>' + esc(s.nom) + '</td><td class="right n">' + pul(s.narx) + '</td><td><input class="foiz xf1" data-id="' + s.id + '" data-b="' + bo + '" data-narx="' + s.narx +
          '" inputmode="decimal" value="' + foizK(s.foiz) + '" placeholder="' + foizK(umumiy) + '"> %</td><td class="right n" data-ol="' + s.id + '">' + pul(s.narx * f / 100) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  };
  V.innerHTML = sarlavha(esc(x.ism || x.email) + ' — foizlar', 'Xodim o\'zi bajargan (natijasini «Tayyor» qilgan) ishidan qancha oladi', '',
      '<a href="#/sozlamalar/xodimlar">Sozlamalar</a> / ' + esc(x.ism || x.email)) +
    '<div class="card"><div class="msg info">' + ic('help') + '<span>Avval <b>umumiy foiz</b>ni yozing — u hamma tekshiruvga qo\'llanadi. Qaysidir tekshiruvga boshqacha foiz kerak bo\'lsa ' +
      '(masalan konsultatsiya 80%, EKG 30%) — jadvalda shu qatorga yozing. Bo\'sh qoldirilsa — umumiy foiz. Yangi foiz faqat bundan keyingi ishlarga ta\'sir qiladi.</span></div>' +
    '<div class="foizgrid"><label>Laboratoriya umumiy foizi<input class="foiz" id="ulab" inputmode="decimal" value="' + foizK(x.lab_foiz) + '"> %</label>' +
    '<label>UTT umumiy foizi<input class="foiz" id="uutt" inputmode="decimal" value="' + foizK(x.utt_foiz) + '"> %</label></div></div>' +
    bl('lab', 'Laboratoriya') + bl('utt', 'UTT') +
    '<div class="row"><button type="button" class="auto" id="fsv">' + ic('check', 16) + ' Saqlash</button><a class="btn g auto" href="#/sozlamalar/xodimlar">Orqaga</a></div>';
  function hisobla() {
    var u = { lab: $('#ulab').value, utt: $('#uutt').value };
    $$('.xf1', V).forEach(function (i) {
      i.placeholder = u[i.dataset.b] || '0';
      var f = parseFloat(String(i.value || u[i.dataset.b] || 0).replace(',', '.')) || 0;
      $('[data-ol="' + i.dataset.id + '"]', V).textContent = pul(i.dataset.narx * f / 100);
    });
  }
  V.addEventListener('input', function () { OZGARGAN = true; hisobla(); });
  $('#fsv').onclick = function () {
    var xm = {};
    $$('.xf1', V).forEach(function (i) { xm[i.dataset.id] = qiymatFoiz(i); });
    jim(bajar(this, async function () {
      await rpc('xodim_foiz_saqla', { p_id: x.id, p_data: { lab_foiz: qiymatFoiz($('#ulab')), utt_foiz: qiymatFoiz($('#uutt')), xizmat: xm } });
      OZGARGAN = false;
      if (x.id === ME.id) { ME = await rpc('men'); qobiq(); }
      await yonalish();
    }, 'Foizlar saqlandi.'));
  };
};

/* ---------- parol ---------- */
VIEWS.parol = async function (V) {
  V.innerHTML = sarlavha("Parolni o'zgartirish", ME.majbur ? "Birinchi kirish: o'zingiz eslab qoladigan yangi parol o'ylab toping." : 'Parolni hech kimga aytmang.') +
    '<div class="card" style="max-width:460px"><form id="pf"><label style="margin-top:0">Hozirgi (vaqtinchalik) parol</label><input type="password" name="eski" required autocomplete="current-password">' +
    '<label>Yangi parol (kamida 6 belgi)</label><input type="password" name="yangi" required minlength="6" autocomplete="new-password">' +
    '<label>Yangi parol (yana bir marta)</label><input type="password" name="takror" required autocomplete="new-password">' +
    '<button style="margin-top:16px;width:100%">' + ic('check', 16) + ' Saqlash</button></form>' +
    (ME.majbur ? '<p class="muted sm" style="text-align:center"><a href="#" id="lo2">Chiqish</a></p>' : '') + '</div>';
  var lo = $('#lo2'); if (lo) lo.onclick = function (e) { e.preventDefault(); chiqish(); };
  var f = $('#pf');
  f.eski.focus();
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (f.yangi.value.length < 6) { toast("Yangi parol kamida 6 belgi bo'lsin.", 'ogoh'); return; }
    if (f.yangi.value !== f.takror.value) { toast('Yangi parollar bir xil emas.', 'ogoh'); f.takror.focus(); return; }
    if (f.yangi.value === f.eski.value) { toast('Yangi parol eskisidan farq qilsin.', 'ogoh'); return; }
    jim(bajar($('button', f), async function () {
      var t = await sb.auth.signInWithPassword({ email: ME.email, password: f.eski.value });
      if (t.error) throw new Error("Hozirgi parol noto'g'ri.");
      var r = await sb.auth.updateUser({ password: f.yangi.value });
      if (r.error) throw r.error;
      await rpc('parol_ozgardi');
      ME.majbur = false;
      location.hash = '#/';
    }, "Parol o'zgartirildi."));
  });
};

/* ---------- yordam ---------- */
VIEWS.yordam = async function (V) {
  var qs = function (n, b, t) { return '<div class="qs"><div class="n">' + n + '</div><div><b>' + b + '</b><p>' + t + '</p></div></div>'; };
  var lr = function (b, t) { return '<div class="lrow"><div class="grow"><b>' + b + '</b><span>' + t + '</span></div></div>'; };
  V.innerHTML = sarlavha("Qo'llanma va yordam", "Chop etib, monitor yoniga yopishtirib qo'ying", '<button type="button" class="g np" onclick="window.print()">' + ic('printer', 16) + ' Chop etish</button>') +
    '<div class="cols eq"><div class="card"><h2>Qabulxona — har kuni</h2>' +
    qs(1, '«Yangi qabul» (yoki F2 tugmasi)', "Bemorning ismi yoki telefonini yozing. Ro'yxatda chiqsa — ustiga bosing. Chiqmasa — pastda familiya-ism va telefonni yozing.") +
    qs(2, 'Tahlil va UTT ni bosing', "Kerakli kartochkalarni bosing — o'ng tomonda hisob o'zi chiqadi. Noto'g'ri bosilsa, yana bir marta bossangiz olib tashlanadi.") +
    qs(3, 'Pulni oling → «Saqlash va chek»', 'Naqd yoki karta tanlang. Chek o\'zi chiqadi. Bemorga <b>navbat raqamini</b> ayting.') +
    qs(4, "Natija tayyor bo'lsa", "Bosh sahifada «Natijasi tayyor» ro'yxatida chiqadi. Ochib, «Chop etish» → bemorga bering → «Bemorga berildi ✓». Qarzi bo'lsa — avval to'lovni oling.") +
    qs(5, 'Kun oxirida', '«Kassa» → kassadagi naqd pulni sanang → yozing → «Kassani topshirish».') + '</div>' +
    '<div><div class="card"><h2>Laborant va UTT shifokori</h2>' +
    qs(1, '«Laboratoriya» yoki «UTT» bo\'limi', "Kutayotgan bemorlar navbat raqami bilan chiqadi. Ro'yxat o'zi yangilanadi.") +
    qs(2, '«Natijani kiritish»', "Raqamni yozing, <b>Enter</b> — keyingi katak. Me'yordan chiqsa qizil bo'ladi. UTT da xulosani yozing yoki «Shablonni qo'yish».") +
    qs(3, '«Saqlash»', "Hammasi to'ldirilsa — «Tayyor» bo'ladi va qabulxonaga ko'rinadi. Foizingiz bo'lsa — «Mening ulushim» bo'limida avtomatik hisoblanadi.") +
    qs(4, 'Reagentlar (Ombor)', "Reagent yangi kelsa — «Ombor» → «Kirim». Ishlatganda — reagent yonidagi «Sarf». Kam qolsa yoki muddati yaqinlashsa, bosh sahifada ogohlantirish chiqadi.") + '</div>' +
    '<div class="card"><h2>Xato qildim — nima qilaman?</h2>' +
    lr("Noto'g'ri tahlil tanladim", "Buyurtmani oching → tahlil yonidagi «Otkaz» → sabab va telefonni yozing. Yetishmasa — pastdan «Qo'shish».") +
    lr("Summani noto'g'ri oldim", "To'lovlar ro'yxatida «Qaytarish» (faqat o'zingiz bugun olgan to'lov), keyin to'g'risini oling.") +
    lr('Bemor tekshiruvdan voz kechdi (otkaz)', "Faqat administrator qila oladi. Natija chiqmasidan oldin: buyurtma → «Otkaz» → tekshiruvlarni belgilang, <b>sababini</b> va bemorning <b>ishlayotgan telefon raqamini</b> yozing. Ortiqcha pul bo'lsa — qanday qaytarishni tanlang, summa o'zi hisoblanadi.") +
    lr("Bemorning ismi yoki telefoni xato", "Bemor kartasi → «Ma'lumotlarni tuzatish».") +
    lr('Natija xato kiritildi', "Laboratoriya → «Bugun tayyor bo'lganlar» → «Ko'rish / tuzatish».") +
    lr('Parolni unutdim', 'Administrator Sozlamalar → Xodimlar bo\'limida «Parol berish» ni bosadi.') +
    lr('Sahifa ochilmayapti', "Internetni tekshiring. Keyin sahifani yangilang (F5). Saytning manzilini brauzerda «Sevimlilar»ga qo'shib qo'ying.") +
    '<p class="muted sm" style="margin-bottom:0">Hech narsadan qo\'rqmang: har bir amal jurnalga yoziladi.</p></div></div></div>';
};

/* ---------------- lotin / kirill yozuvi ----------------
   Sayt lotinda yozilgan. «Кирилл» tanlansa, ekrandagi matn avtomatik kirillga o'giriladi.
   Kiritiladigan maydonlar, qisqartmalar (HGB, ALT...), birliklar (g/L) va raqamli so'zlar o'zgarmaydi. */
var KRILL = false;
try { KRILL = localStorage.getItem('yozuv') === 'kr'; } catch (e) {}
var KR_MAP = { a: 'а', b: 'б', c: 'ц', d: 'д', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п',
  q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'х', y: 'й', z: 'з' };
var KR_IST = { UTT: 'УТТ', EChT: 'ЭЧТ', SOE: 'СОЭ', SRB: 'СРБ', ASLO: 'АСЛО', MNO: 'МНО', PTI: 'ПТИ', AChTV: 'АЧТВ', TTG: 'ТТГ',
  EKG: 'ЭКГ', BTSA: 'БЦА', ME: 'МЕ', mME: 'мМЕ', mkME: 'мкМЕ', AT: 'АТ', TPO: 'ТПО', KG: 'КГ', SMS: 'СМС', CSV: 'CSV', PDF: 'PDF' };
var KR_AP = /[ʻʼ’'`‘]/;
function lat2kr(w) {
  var low = w.toLowerCase(), L = w.length, o = '', i = 0;
  var unli = function (c) { return /[aeiouаеиоуўэ]/.test(c || ''); };
  while (i < L) {
    var c = low[i], n = low[i + 1], r, k = 1;
    if ((c === 'o' || c === 'g') && KR_AP.test(n || '')) { r = c === 'o' ? 'ў' : 'ғ'; k = 2; }
    else if (c === 's' && n === 'h') { r = 'ш'; k = 2; }
    else if (c === 'c' && n === 'h') { r = 'ч'; k = 2; }
    else if (c === 'y' && n === 'o' && !KR_AP.test(low[i + 2] || '')) { r = 'ё'; k = 2; }
    else if (c === 'y' && n === 'u') { r = 'ю'; k = 2; }
    else if (c === 'y' && n === 'a') { r = 'я'; k = 2; }
    else if (c === 'y' && n === 'e') { r = 'е'; k = 2; }
    else if (c === 't' && n === 's') { r = 'ц'; k = 2; }
    else if (c === 'e') { r = i === 0 || unli(low[i - 1]) ? 'э' : 'е'; }
    else if (KR_AP.test(c)) { r = i > 0 && i < L - 1 ? 'ъ' : w[i]; }
    else r = KR_MAP[c] !== undefined ? KR_MAP[c] : w[i];
    if (w[i] !== low[i]) r = r.toUpperCase();
    o += r; i += k;
  }
  return o;
}
function trMatn(s) {
  if (!s || !/[A-Za-z]/.test(s)) return s;
  return s.replace(/\S+/g, function (ch) {
    if (/@|:\/\/|www\.|\.(uz|com|ru|io|org|net|co)\b/i.test(ch)) return ch;
    return ch.replace(/[A-Za-z0-9ʻʼ’'`‘]+/g, function (t, off, all) {
      var m = t.match(/^([ʻʼ’'`‘]*)(.*?)([ʻʼ’'`‘]*)$/), pre = m[1], w = m[2], suf = m[3];
      if (!w) return t;
      if ((w.slice(-1) === 'o' || w.slice(-1) === 'g') && suf) { w += suf.charAt(0); suf = suf.slice(1); }
      if (KR_IST[w]) return pre + KR_IST[w] + suf;
      if (/\d/.test(w) || !/[A-Za-z]/.test(w)) return t;
      if (all.charAt(off - 1) === '/' || all.charAt(off + t.length) === '/') return t;
      var katta = (w.match(/[A-Z]/g) || []).length;
      if (w.length === 1 && katta) return t;
      if (katta >= 2 && w === w.toUpperCase() && w.length <= 6) return t;
      if (/[A-Z]/.test(w.slice(1)) && w !== w.toUpperCase()) return t;
      return pre + lat2kr(w) + suf;
    });
  });
}
function trYopiq(el) { return !!(el && el.closest && el.closest('script,style,textarea,code,[translate="no"]')); }
function trAttr(el) {
  if (!KRILL || !el.getAttribute) return;
  ['placeholder', 'title', 'aria-label'].forEach(function (a) {
    var v = el.getAttribute(a); if (v) { var t = trMatn(v); if (t !== v) el.setAttribute(a, t); }
  });
}
function trTugun(root) {
  if (!KRILL || !root) return;
  if (root.nodeType === 3) {
    if (root.parentNode && !trYopiq(root.parentNode)) { var v = root.nodeValue, t = trMatn(v); if (t !== v) root.nodeValue = t; }
    return;
  }
  if (root.nodeType !== 1 || trYopiq(root)) return;
  var doc = root.ownerDocument || document;
  var w = doc.createTreeWalker(root, 5, { acceptNode: function (n) {
    if (n.nodeType === 1 && (/^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(n.tagName) || n.getAttribute('translate') === 'no')) return 2;
    return 1;
  } });
  var n = root;
  do {
    if (n.nodeType === 3) { var v2 = n.nodeValue, t2 = trMatn(v2); if (t2 !== v2) n.nodeValue = t2; } else trAttr(n);
  } while ((n = w.nextNode()));
}
function yozuvTugma(id) {
  return '<button type="button" class="g sm" id="' + id + '" translate="no" title="' + (KRILL ? 'Lotin yozuviga o\'tish' : 'Кирилл ёзувига ўтиш') + '">' +
    (KRILL ? 'Lotin' : 'Кирилл') + '</button>';
}
function yozuvAlmash() { try { localStorage.setItem('yozuv', KRILL ? 'lot' : 'kr'); } catch (e) {} location.reload(); }
if (KRILL) {
  document.documentElement.lang = 'uz-Cyrl';
  ['alert', 'confirm', 'prompt'].forEach(function (f) {
    var asl = window[f];
    window[f] = function (m, d) { return d === undefined ? asl.call(window, trMatn(String(m == null ? '' : m))) : asl.call(window, trMatn(String(m)), d); };
  });
  trTugun(document.body);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'childList') m.addedNodes.forEach(trTugun);
      else if (m.type === 'characterData') trTugun(m.target);
      else trAttr(m.target);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
}

/* ---------------- ishga tushirish ---------------- */
(async function () {
  if (!sozlangan) { sozlanmaganSahifa(); return; }
  APP.innerHTML = '<div class="ldg" style="grid-column:1/-1;min-height:60vh"><div class="spin"></div> Yuklanmoqda…</div>';
  try {
    var s = await sb.auth.getSession();
    if (s.data && s.data.session) await boshlash();
    else kirishSahifasi();
  } catch (e) {
    kirishSahifasi();
    toast(xatoMatn(e), 'xato');
  }
  sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT' && ME) { ME = null; kirishSahifasi(); } });
})();

})();

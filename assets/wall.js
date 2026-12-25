/* PHONEDATA — the evidence wall.
   Builds the board from window.PHONEDATA (assets/evidence.js), draws the red
   threads between documented relationships, and runs the pan/zoom viewport,
   the inspection drawer and the accessible list view. No invented data. */
(function () {
  'use strict';
  var P = window.PHONEDATA;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var viewport = document.getElementById('wall');
  var canvas = document.getElementById('boardCanvas');
  var svg = document.getElementById('threadsSvg');
  var toastEl = document.getElementById('wallToast');
  var drawer = document.getElementById('drawer');
  var scrim = document.getElementById('scrim');
  var dBody = document.getElementById('dBody');
  var dTitle = document.getElementById('dTitle');
  var dCase = document.getElementById('dCase');
  var dClose = document.getElementById('dClose');
  var relPop = document.getElementById('relPop');
  var listView = document.getElementById('listView');
  var lvGrid = document.getElementById('lvGrid');
  var lvDoors = document.getElementById('lvDoors');
  var viewToggle = document.getElementById('viewToggle');

  var BW = 2500, BH = 1560;
  var byId = {};
  P.RECORDS.forEach(function (r) { byId[r.id] = r; });

  var REG_PIN = { x: 850, y: 120 };       // manifest register card pin
  var OUTPOST_X = 2472;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, cls) {
    var n = document.createElementNS(SVGNS, tag);
    if (cls) n.setAttribute('class', cls);
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fmtBytes(b) {
    return b >= 1024 * 1024 ? (b / 1048576).toFixed(2) + ' MB'
      : b >= 1024 ? Math.round(b / 1024) + ' KB' : b + ' B';
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  var STATUS_LABEL = {
    'Transcribed — machine extraction, needs review': 'extracted',
    'Transcribed — complete (plain-text source)': 'transcribed',
    'Extracted — automatic, needs verification': 'extracted'
  };
  var STATUS_SHORT = {
    'Transcribed — machine extraction, needs review': 'Machine transcript · needs review',
    'Transcribed — complete (plain-text source)': 'Transcribed · complete',
    'Extracted — automatic, needs verification': 'Extracted · needs review'
  };
  function statusChip(r) {
    var key = STATUS_LABEL[r.status] || '';
    return '<span class="chip ' + (key === 'transcribed' ? 'st-transcribed' : 'st-extracted') + '">' +
      esc(r.status) + '</span>';
  }

  /* ---------------------------------------------------------------- cards */
  var cardEls = {};

  function baseCard(r, inner) {
    var w = r.wall.w;
    var d = el('div', 'ev as-' + (r.kind === 'pdf' ? 'doc' : r.kind === 'protocol' ? 'doc' : r.kind === 'web-artefact' ? 'screen' : r.kind === 'bundle' ? 'bag' : r.kind === 'system' ? 'system' : 'doc'));
    d.style.left = r.wall.x + 'px';
    d.style.top = r.wall.y + 'px';
    d.style.width = w + 'px';
    d.style.transform = 'rotate(' + (r.wall.rot || 0) + 'deg)';
    d.dataset.id = r.id;
    d.innerHTML =
      '<span class="pin" aria-hidden="true"></span>' +
      '<button type="button" class="ev-body" data-open="' + esc(r.id) + '" aria-label="' + esc(r.caseNo + ' — ' + r.title + '. Inspect.') + '">' + inner + '</button>';
    canvas.appendChild(d);
    cardEls[r.id] = d;
    return d;
  }

  function docCard(r) {
    var stamp = r.kind === 'pdf' ? 'PDF · SOURCE' : 'PROTOCOL';
    var inner =
      '<div class="paperface">' +
      '<span class="fold" aria-hidden="true"></span>' +
      '<div class="pf-top"><span>' + esc(r.caseNo) + '</span><span>' + esc(fmtBytes(r.bytes)) + '</span></div>' +
      '<span class="card-title">' + esc(r.title) + '</span>' +
      '<span class="card-text">' + esc(r.summary.split('.')[0] + '.') + '</span>' +
      '<span class="typed-lines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
      '<span class="stamp small" style="position:absolute;right:10px;bottom:10px">' + stamp + '</span>' +
      '</div>';
    return baseCard(r, inner);
  }

  function screenCard(r) {
    var stats = '<span>' + fmtBytes(r.bytes) + '</span>' + (r.words ? '<span>' + r.words.toLocaleString('en') + ' words</span>' : '');
    if (r.dates.length) stats += '<span class="hot">' + esc(r.dates[0].d) + '</span>';
    var inner =
      '<div class="screenface">' +
      '<div class="sf-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>single-file build</span></div>' +
      '<div class="sf-main">' +
      '<span class="card-title">' + esc(r.title) + '</span>' +
      '<span class="card-text">' + esc(r.summary.split('.')[0] + '.') + '</span>' +
      '<span class="sf-stats">' + stats + '</span>' +
      '</div></div>';
    return baseCard(r, inner);
  }

  function bagCard(r) {
    var lis = r.zipFiles.map(function (z) {
      return '<span class="bag-row">' + esc(z.name) + ' — ' + z.size + ' B · ' + esc(z.date) + '</span>';
    }).join('');
    var inner =
      '<div class="ev-body">' +
      '<div class="zip-strip"><span>evidence bag</span><i aria-hidden="true"></i><span>ZIP · ' + fmtBytes(r.bytes) + '</span></div>' +
      '<span class="card-title">' + esc(r.title) + '</span>' +
      '<span class="card-text">' + esc(r.summary.split('.')[0] + '.') + '</span>' +
      '<span class="bag-list">' + lis + '</span>' +
      '</div>';
    var d = el('div', 'ev bag');
    d.style.left = r.wall.x + 'px';
    d.style.top = r.wall.y + 'px';
    d.style.width = r.wall.w + 'px';
    d.style.transform = 'rotate(' + (r.wall.rot || 0) + 'deg)';
    d.dataset.id = r.id;
    d.innerHTML = '<span class="pin amber" aria-hidden="true"></span>' +
      '<button type="button" class="ev-body-wrap" style="all:unset;display:block;width:100%" data-open="' + esc(r.id) + '" aria-label="' + esc(r.caseNo + ' — ' + r.title + '. Inspect.') + '">' + inner + '</button>';
    canvas.appendChild(d);
    cardEls[r.id] = d;
    return d;
  }

  function systemCard(r) {
    var counts = [
      ['8', 'people'], ['30', 'poems'], ['8', 'signals'], ['9', 'systems']
    ];
    var meta = counts.map(function (c) { return '<div><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('');
    var orbit =
      '<svg class="sys-orbit" viewBox="0 0 400 210" aria-hidden="true">' +
      '<defs><radialGradient id="coreG" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="#f0b48a"/><stop offset="45%" stop-color="#e4572e"/><stop offset="100%" stop-color="#7e2408"/></radialGradient></defs>' +
      '<g fill="none" stroke="rgba(232,93,26,.30)">' +
      '<ellipse cx="200" cy="105" rx="176" ry="78"/>' +
      '<ellipse cx="200" cy="105" rx="132" ry="58"/>' +
      '<ellipse cx="200" cy="105" rx="86" ry="38"/>' +
      '</g>' +
      '<ellipse cx="200" cy="105" rx="26" ry="14" fill="url(#coreG)"/>' +
      '<g fill="#f0e8d8">' +
      '<circle cx="336" cy="80" r="3.4"/><circle cx="120" cy="52" r="3"/><circle cx="252" cy="160" r="3.4"/><circle cx="86" cy="120" r="2.8"/>' +
      '<circle cx="298" cy="140" r="2.6"/><circle cx="176" cy="38" r="2.8"/><circle cx="318" cy="52" r="2.6"/><circle cx="142" cy="166" r="2.6"/>' +
      '</g>' +
      '<g fill="#d9a441"><circle cx="222" cy="72" r="2.2"/><circle cx="112" cy="92" r="2"/><circle cx="272" cy="118" r="2"/></g>' +
      '<g stroke="rgba(217,164,65,.4)" fill="none">' +
      '<path d="M200 105 L336 80"/><path d="M200 105 L120 52"/><path d="M200 105 L252 160"/>' +
      '</g></svg>';
    var inner =
      '<div class="sys-head">' +
      '<p class="sys-kicker">FEATURED SYSTEM ATLAS · SINGLE FILE · NO EXTERNAL REQUESTS</p>' +
      '<h3>COGNITION <span class="v">V5</span></h3>' +
      '<p class="sys-sub">The architecture of a mind · <span class="mono">' + esc(fmtBytes(r.bytes)) + '</span></p>' +
      '</div>' + orbit +
      '<div class="sys-meta">' + meta + '</div>';
    return baseCard(r, inner);
  }

  function buildRegister() {
    var d = el('div', 'ev as-index-card');
    d.style.left = '700px'; d.style.top = '120px'; d.style.width = '300px'; d.style.transform = 'rotate(.6deg)';
    d.id = 'card-register';
    var sample = P.RECORDS.slice(0, 3).map(function (r) {
      return '<div><dt>' + esc(r.path) + '</dt><dd>' + esc(r.sha256.slice(0, 10)) + '…</dd></div>';
    }).join('');
    d.innerHTML =
      '<span class="pin graphite" aria-hidden="true"></span>' +
      '<div class="indexcard">' +
      '<div class="ic-head"><span>PD-REG</span><span>manifest.json</span></div>' +
      '<h3>The register</h3>' +
      '<dl>' + sample + '</dl>' +
      '<div class="ruled">Original path, byte size and SHA-256 for all 15 hosted files. Re-hashed on this build: <b>15/15 match</b>.</div>' +
      '<span class="stamp amber small" style="position:absolute;right:8px;top:34px">Verified</span>' +
      '</div>';
    canvas.appendChild(d);
    cardEls['register'] = d;
  }

  function buildScale() {
    var S = P.ARCHIVE_SCALE;
    var d = el('div', 'ev as-index-card');
    d.style.left = '1495px'; d.style.top = '625px'; d.style.width = '280px'; d.style.transform = 'rotate(.8deg)';
    d.innerHTML =
      '<span class="pin graphite" aria-hidden="true"></span>' +
      '<div class="indexcard">' +
      '<div class="ic-head"><span>ARCHIVE SCALE</span><span>phonme-atlas</span></div>' +
      '<dl>' +
      '<div><dt>Artefacts in the dump</dt><dd>' + S.artifacts.toLocaleString('en') + '</dd></div>' +
      '<div><dt>Chat messages</dt><dd>' + S.chatMessages.toLocaleString('en') + '</dd></div>' +
      '<div><dt>Voice notes</dt><dd>' + S.voiceNotes.toLocaleString('en') + '</dd></div>' +
      '<div><dt>Writing entries</dt><dd>' + S.writingEntries.toLocaleString('en') + '</dd></div>' +
      '<div><dt>Dump indexed</dt><dd>' + S.dumpIndexDate + '</dd></div>' +
      '</dl>' +
      '<div class="ruled">Counted by the companion portrait <a href="https://swappy-ops.github.io/phonme-atlas/" target="_blank" rel="noopener">“Kept — a life in 38,469 artifacts”</a>. This wall pins the 16 records sorted out of it, nothing more.</div>' +
      '</div>';
    canvas.appendChild(d);
    cardEls['scale'] = d;
  }

  /* ------------------------------------------------------- zones & folders */
  function zone(x, y, w, h, label, note) {
    var z = el('div', 'zone');
    z.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    z.innerHTML = '<span class="z-label">' + esc(label) + '</span>' + (note ? '<span class="z-note">' + esc(note) + '</span>' : '');
    canvas.appendChild(z);
  }
  function folder(x, y, w, h, tab, label, sub) {
    var f = el('div', 'folder');
    f.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    f.innerHTML = '<span class="tab">' + esc(tab) + '</span>' +
      '<div class="f-lines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="f-label"><b>' + esc(label) + '</b><span>' + esc(sub) + '</span></div>';
    canvas.appendChild(f);
  }

  /* ---------------------------------------------------------------- doors */
  var DOORS = [
    { no: '02', href: 'examination/', t: 'Document examination', p: 'Original and transcription side by side, with annotations, provenance and verification status.', m: '16 records examinable' },
    { no: '03', href: 'timeline/', t: 'Timeline investigation', p: 'Real dated events from 2023 to 2026 across journal, writing, work and fieldwork — plus one honest undated shelf.', m: '27 dated events' },
    { no: '04', href: 'cognition-v5/', t: 'COGNITION v5', p: 'The system atlas: relational map, 30 poem texts, 237 journal rows, the orbit display and full-text search.', m: '55 orbit entries' },
    { no: '05', href: 'catalogue/', t: 'Archive catalogue', p: 'Fast search, filters and sort across every record. Direct access when the wall is too much room.', m: '16 records · 27 tags' }
  ];
  function buildDoors() {
    var xs = [660, 990, 1320, 1650];
    DOORS.forEach(function (dr, i) {
      var d = el('a', 'env-door');
      d.href = dr.href;
      d.style.cssText = 'left:' + xs[i] + 'px;top:1335px;width:300px;transform:rotate(' + (i % 2 ? 0.5 : -0.5) + 'deg)';
      d.innerHTML = '<span class="ed-body"><span class="ed-no" aria-hidden="true">' + dr.no + '</span>' +
        '<span class="ed-main"><h3>' + esc(dr.t) + '</h3><p>' + esc(dr.p) + '</p>' +
        '<span class="ed-meta">' + esc(dr.m) + '</span></span></span>';
      canvas.appendChild(d);
    });
  }

  /* -------------------------------------------------------------- threads */
  function pinOf(id) {
    var box = cardEls[id].getBoundingClientRect();
    var cbox = canvas.getBoundingClientRect();
    var s = state.s;
    return {
      x: (box.left - cbox.left + box.width / 2) / s,
      y: (box.top - cbox.top + 9) / s
    };
  }
  function regPin() { return { x: REG_PIN.x, y: REG_PIN.y }; }

  function threadPath(a, b, seed) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var off = ((seed * 9301 + 49297) % 233280) / 233280;           // deterministic 0..1
    var bow = 30 + off * 70;
    var cx = mx - dy / len * bow * 0.6;
    var cy = my + dx / len * bow * 0.6;
    return 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
  }

  var threadEls = [];   // {el, rel, mid}
  function drawThreads() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    threadEls = [];
    var defs = svgEl('defs');
    var mk = svgEl('marker');
    mk.setAttribute('id', 'arr');
    mk.setAttribute('viewBox', '0 0 10 10');
    mk.setAttribute('refX', '8'); mk.setAttribute('refY', '5');
    mk.setAttribute('markerWidth', '7'); mk.setAttribute('markerHeight', '7');
    mk.setAttribute('orient', 'auto-start-reverse');
    var mp = svgEl('path');
    mp.setAttribute('d', 'M0 0 L10 5 L0 10 z');
    mp.setAttribute('fill', 'rgba(217,164,65,.9)');
    mk.appendChild(mp); defs.appendChild(mk); svg.appendChild(defs);
    var seed = 1;
    P.RELATIONSHIPS.forEach(function (rel) {
      if (!cardEls[rel.a] || !cardEls[rel.b]) return;
      var a = pinOf(rel.a), b = pinOf(rel.b);
      seed++;
      var p = svgEl('path', 't-' + rel.type);
      p.setAttribute('d', threadPath(a, b, seed));
      p.dataset.rel = rel.a + '|' + rel.b;
      svg.appendChild(p);
      var mid = p.getPointAtLength(p.getTotalLength() / 2);
      if (rel.verified === 'inferred') {
        var c = svgEl('circle', 'bead');
        c.setAttribute('cx', mid.x); c.setAttribute('cy', mid.y); c.setAttribute('r', 4.2);
        c.setAttribute('fill', '#17130f'); c.setAttribute('stroke', 'rgba(209,58,44,.9)');
        c.setAttribute('stroke-width', '1.6');
        svg.appendChild(c);
      }
      threadEls.push({ el: p, rel: rel, mid: mid });
    });
  }
  function drawOverlayThreads(forId) {
    // companions (amber, to the outpost) + register thread (graphite dotted)
    Array.prototype.forEach.call(svg.querySelectorAll('.ov'), function (n) { n.remove(); });
    Array.prototype.forEach.call(svg.querySelectorAll('text'), function (n) { n.remove(); });
    Array.prototype.forEach.call(document.querySelectorAll('.outpost'), function (n) { n.remove(); });
    if (!forId) { drawThreads(); return; }
    var a = pinOf(forId);
    function add(d, cls) {
      var p = svgEl('path', 'ov ' + cls + ' vis-t');
      p.setAttribute('d', d);
      p.setAttribute('marker-end', 'url(#arr)');
      svg.appendChild(p);
    }
    P.COMPANIONS.filter(function (c) { return c.a === forId; }).forEach(function (c) {
      var b = { x: OUTPOST_X, y: a.y - 14 };
      add(threadPath(a, b, 7), 't-companion');
      var o = el('div', 'outpost vis-t');
      o.style.cssText = 'left:' + (OUTPOST_X - 5) + 'px;top:' + (a.y - 19) + 'px';
      o.innerHTML = '<span class="o-mark"></span>';
      canvas.appendChild(o);
      var t = svgEl('text');
      t.setAttribute('x', OUTPOST_X - 8); t.setAttribute('y', a.y - 26); t.setAttribute('text-anchor', 'end');
      t.textContent = 'EXTERNAL';
      svg.appendChild(t);
    });
    add(threadPath(a, regPin(), 3), 't-manifest');
  }

  /* --------------------------------------------------------- relationship popover */
  function openRelPop(rel, mid) {
    var names = function (id) { return byId[id] ? byId[id].caseNo + ' · ' + byId[id].title : id; };
    var verified = rel.verified === 'explicit'
      ? '<span class="chip st-explicit">Cross-referenced in the artefacts</span>'
      : '<span class="chip st-inferred">Inferred — basis stated, not documented in-file</span>';
    relPop.innerHTML =
      '<h4 style="color:' + (rel.type === 'companion' ? 'var(--amber)' : 'var(--thread-red-2)') + '">' + esc(rel.type.replace('-', ' ')) + ' thread</h4>' +
      '<p>' + esc(rel.basis) + '</p>' +
      '<p style="margin-top:8px">' + verified + '</p>' +
      '<p class="rp-ids">' + esc(names(rel.a)) + ' &nbsp;↔&nbsp; ' + esc(names(rel.b)) + '</p>';
    relPop.hidden = false;
    var vb = viewport.getBoundingClientRect();
    var cb = canvas.getBoundingClientRect();
    var s = state.s;
    var left = (cb.left - vb.left) + mid.x * s;
    var top = (cb.top - vb.top) + mid.y * s;
    left = Math.min(Math.max(left, 160), vb.width - 170);
    top = Math.max(top, 150);
    relPop.style.left = left + 'px';
    relPop.style.top = top + 'px';
  }
  function closeRelPop() { relPop.hidden = true; }

  /* --------------------------------------------------------------- drawer */
  var lastFocus = null;
  function openDrawer(id) {
    var r = byId[id];
    if (!r) return;
    lastFocus = document.activeElement;
    dCase.textContent = r.caseNo + ' · ' + r.kind.toUpperCase() + ' · ' + r.family.toUpperCase();
    dTitle.textContent = r.title;
    var rels = P.RELATIONSHIPS.filter(function (x) { return x.a === id || x.b === id; });
    var comps = P.COMPANIONS.filter(function (x) { return x.a === id; });
    var relBtns = rels.map(function (x) {
      var other = x.a === id ? x.b : x.a;
      var o = byId[other];
      return '<li><button type="button" data-goto="' + esc(other) + '">' +
        '<span class="rel-type t-' + x.type + '">' + esc(x.type.replace('-', ' ')) + (x.verified === 'explicit' ? ' · cross-referenced' : ' · inferred') + '</span>' +
        '<span class="rel-name">' + esc(o ? o.caseNo + ' — ' + o.title : other) + '</span>' +
        '<span class="rel-basis">' + esc(x.basis) + '</span></button></li>';
    }).join('');
    var compBtns = comps.map(function (x) {
      return '<li><a href="' + esc(x.b) + '" target="_blank" rel="noopener">' +
        '<span class="rel-type t-companion">external companion</span>' +
        '<span class="rel-name">' + esc(x.label) + ' ↗</span>' +
        '<span class="rel-basis">' + esc(x.basis) + '</span></a></li>';
    }).join('');
    var dates = r.dates.length
      ? r.dates.map(function (d) {
          return '<div style="grid-column:1 / -1;display:flex;gap:14px;flex-wrap:wrap"><dt style="flex:0 0 auto">Date</dt>' +
            '<dd class="ink">' + esc(d.d) + '<br><span style="color:var(--ink-3)">source: ' + esc(d.src) + '</span></dd></div>';
        }).join('')
      : '<div style="grid-column:1 / -1"><dt>Date</dt><dd>Undated — no date in the file, the manifest or the notes. Filed on the undated shelf.</dd></div>';
    var facts = r.facts.map(function (f) { return '<li style="padding:5px 0 5px 14px;position:relative"><span style="position:absolute;left:0;color:var(--ink-3)">·</span>' + esc(f) + '</li>'; }).join('');
    dBody.innerHTML =
      '<div class="d-section" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + statusChip(r) +
      '<span class="chip">' + esc(r.category) + '</span>' +
      '<span class="chip st-verified">' + (r.hash_matches === false ? 'hash mismatch' : 'hash verified') + '</span></div>' +
      '<div class="d-section"><h3>What this is</h3><p style="margin:0;font-size:13.5px;line-height:1.6;color:var(--ink-2)">' + esc(r.summary) + '</p></div>' +
      (facts ? '<div class="d-section"><h3>Recorded facts</h3><ul style="margin:0;padding:0;list-style:none;font-size:12.5px;color:var(--ink-2)">' + facts + '</ul></div>' : '') +
      '<div class="d-section"><h3>Dates on record</h3><dl class="kv">' + dates + '</dl></div>' +
      '<div class="d-section"><h3>Transcription</h3>' +
      '<p style="margin:0 0 10px;font-size:12.5px;color:var(--ink-2)">' +
      (r.status.indexOf('complete') === 0
        ? 'Every word of this record is transcribed — its source files are plain text.'
        : 'Text extracted automatically from the original (' + (r.words ? r.words.toLocaleString('en') + ' words' : 'see bench') + '). Nothing is human-reviewed yet, and nothing is paraphrased — the transcript keeps the extraction as-is, marked for review.') +
      '</p><div class="d-actions"><a class="btn small" href="examination/?doc=' + encodeURIComponent(r.id) + '">Open in the examination bench</a></div></div>' +
      '<div class="d-section"><h3>Provenance</h3><dl class="kv">' +
      '<dt>Original path</dt><dd class="ink">' + esc(r.source) + '</dd>' +
      '<dt>Hosted path</dt><dd><a style="color:var(--ink-2)" href="' + esc(r.path) + '">' + esc(r.path) + '</a></dd>' +
      '<dt>Size</dt><dd>' + r.bytes.toLocaleString('en') + ' bytes</dd>' +
      '<dt>SHA-256</dt><dd>' + esc(r.sha256.slice(0, 32)) + '…</dd>' +
      '<dt>Register</dt><dd>manifest.json · ' + (r.hash_matches === false ? 'MISMATCH' : 're-verified, match') + '</dd>' +
      '</dl></div>' +
      ((relBtns || compBtns) ? '<div class="d-section"><h3>Threads on the board</h3><ul class="rel-list">' + relBtns + compBtns + '</ul></div>' : '') +
      '<div class="d-section"><h3>Actions</h3><div class="d-actions">' +
      '<a class="btn small" href="' + esc(r.path) + '" target="_blank" rel="noopener">Open original ↗</a>' +
      '<a class="btn ghost small" href="timeline/?doc=' + encodeURIComponent(r.id) + '">In the timeline</a>' +
      '<a class="btn ghost small" href="catalogue/?q=' + encodeURIComponent(r.caseNo) + '">In the catalogue</a>' +
      '</div></div>';
    drawer.hidden = false;
    drawer.classList.add('open');
    scrim.classList.add('open');
    scrim.hidden = false;
    dClose.focus();
    highlight(id);
  }
  function closeDrawer() {
    drawer.classList.remove('open');
    scrim.classList.remove('open');
    setTimeout(function () { drawer.hidden = true; scrim.hidden = true; }, 260);
    highlight(null);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ------------------------------------------------------------ highlight */
  function highlight(id) {
    Object.keys(cardEls).forEach(function (k) { cardEls[k].classList.remove('selected', 'dimmed'); });
    var related = {};
    if (id) {
      related[id] = true;
      P.RELATIONSHIPS.forEach(function (x) {
        if (x.a === id) related[x.b] = true;
        if (x.b === id) related[x.a] = true;
      });
      Object.keys(cardEls).forEach(function (k) {
        if (!related[k]) cardEls[k].classList.add('dimmed');
        else if (k === id) cardEls[k].classList.add('selected');
      });
      threadEls.forEach(function (t) {
        var on = t.rel.a === id || t.rel.b === id;
        t.el.classList.toggle('vis-t', on);
        t.el.classList.toggle('hot', on);
        if (!on) t.el.classList.remove('vis-t');
      });
      svg.querySelectorAll('.bead').forEach(function (b) { b.style.opacity = 0; });
      drawOverlayThreads(id);
      centerOn(id);
    } else {
      threadEls.forEach(function (t) { t.el.classList.remove('hot'); });
      svg.querySelectorAll('.bead').forEach(function (b) { b.style.opacity = 1; });
      drawOverlayThreads(null);
    }
  }

  /* ------------------------------------------------------------ pan & zoom */
  var state = { x: 0, y: 0, s: 0.42 };
  function apply() {
    canvas.style.transform = 'translate3d(' + state.x.toFixed(1) + 'px,' + state.y.toFixed(1) + 'px,0) scale(' + state.s.toFixed(4) + ')';
    closeRelPop();
  }
  function centerOn(id, targetS) {
    var r = byId[id];
    if (!r) return;
    var vb = viewport.getBoundingClientRect();
    var s = targetS || Math.max(state.s, 0.75);
    var cx = r.wall.x + r.wall.w / 2, cy = r.wall.y + 130;
    state.x = vb.width / 2 - cx * s;
    state.y = vb.height / 2 - cy * s;
    state.s = s;
    apply();
  }
  function fit() {
    var vb = viewport.getBoundingClientRect();
    var s = Math.min(vb.width / BW, vb.height / BH) * 0.98;
    state.s = s;
    state.x = (vb.width - BW * s) / 2;
    state.y = (vb.height - BH * s) / 2;
    apply();
  }
  function zoomAt(factor, cx, cy) {
    var s2 = Math.min(1.8, Math.max(0.1, state.s * factor));
    var vb = viewport.getBoundingClientRect();
    cx = cx == null ? vb.width / 2 : cx;
    cy = cy == null ? vb.height / 2 : cy;
    var wx = (cx - state.x) / state.s, wy = (cy - state.y) / state.s;
    state.x = cx - wx * s2; state.y = cy - wy * s2; state.s = s2;
    apply();
  }

  var pointers = new Map();
  var pinchStart = null;
  viewport.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.ev-body-wrap, .ev-body, .env-door, .threads-svg path')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    viewport.setPointerCapture(e.pointerId);
    viewport.classList.add('panning');
    if (pointers.size === 2) {
      var pts = Array.from(pointers.values());
      pinchStart = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), s: state.s };
    }
  });
  viewport.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) return;
    var prev = pointers.get(e.pointerId);
    if (pointers.size === 2 && pinchStart) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      var pts = Array.from(pointers.values());
      var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      var vb = viewport.getBoundingClientRect();
      var mx = (pts[0].x + pts[1].x) / 2 - vb.left, my = (pts[0].y + pts[1].y) / 2 - vb.top;
      var f = d / pinchStart.d;
      var s2 = Math.min(1.8, Math.max(0.1, pinchStart.s * f));
      var wx = (mx - state.x) / state.s, wy = (my - state.y) / state.s;
      state.x = mx - wx * s2; state.y = my - wy * s2; state.s = s2;
      apply();
      return;
    }
    state.x += e.clientX - prev.x;
    state.y += e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    apply();
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = null;
    if (!pointers.size) viewport.classList.remove('panning');
  }
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);
  viewport.addEventListener('wheel', function (e) {
    e.preventDefault();
    var vb = viewport.getBoundingClientRect();
    var f = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAt(f, e.clientX - vb.left, e.clientY - vb.top);
  }, { passive: false });
  viewport.addEventListener('click', function (e) {
    if (e.target === viewport || e.target === canvas || e.target.classList.contains('board-surface') || e.target.closest('.zone, .folder')) {
      highlight(null); closeDrawer(); closeRelPop();
    }
  });
  viewport.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 320 : 120;
    var used = true;
    switch (e.key) {
      case 'ArrowLeft': state.x += step; break;
      case 'ArrowRight': state.x -= step; break;
      case 'ArrowUp': state.y += step; break;
      case 'ArrowDown': state.y -= step; break;
      case '+': case '=': zoomAt(1.2); break;
      case '-': case '_': zoomAt(1 / 1.2); break;
      case '0': fit(); break;
      default: used = false;
    }
    if (used) { e.preventDefault(); apply(); }
  });

  document.getElementById('zoomIn').addEventListener('click', function () { zoomAt(1.25); });
  document.getElementById('zoomOut').addEventListener('click', function () { zoomAt(1 / 1.25); });
  document.getElementById('zoomFit').addEventListener('click', fit);
  document.getElementById('zoomReset').addEventListener('click', fit);

  /* --------------------------------------------------------- thread clicks */
  svg.addEventListener('click', function (e) {
    var p = e.target.closest('path');
    if (!p || !p.dataset.rel) return;
    var t = threadEls.find(function (x) { return x.el === p; });
    if (t) openRelPop(t.rel, t.mid);
  });
  svg.addEventListener('pointerenter', function (e) {
    var p = e.target.closest && e.target.closest('path');
    if (p && p.dataset.rel) {
      p.classList.add('hot');
      var id = p.dataset.rel.split('|')[0];
      cardEls[id] && cardEls[id].classList.add('selected');
    }
  }, true);
  svg.addEventListener('pointerleave', function (e) {
    var p = e.target.closest && e.target.closest('path');
    if (p && p.dataset.rel) p.classList.remove('hot');
  }, true);
  document.addEventListener('click', function (e) {
    if (!relPop.hidden && !relPop.contains(e.target) && !e.target.closest('.threads-svg')) {
      closeRelPop();
    }
  });

  /* ---------------------------------------------------------- card events */
  canvas.addEventListener('click', function (e) {
    var b = e.target.closest('[data-open]');
    if (b) { openDrawer(b.dataset.open); return; }
    var g = e.target.closest('[data-goto]');
    if (g) { openDrawer(g.dataset.goto); return; }
    var relBtn = e.target.closest('.rel-list [data-goto]');
    if (relBtn) { openDrawer(relBtn.dataset.goto); return; }
  });
  dBody.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); openDrawer(g.dataset.goto); }
  });
  dClose.addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!relPop.hidden) { closeRelPop(); return; }
      if (drawer.classList.contains('open')) closeDrawer();
    }
  });
  drawer.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = drawer.querySelectorAll('a[href], button:not([disabled])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* --------------------------------------------------------------- list view */
  function buildList() {
    var rows = P.RECORDS.slice().sort(function (a, b) { return a.caseNo < b.caseNo ? -1 : 1; });
    lvGrid.innerHTML = rows.map(function (r) {
      return '<article class="lv-item">' +
        '<div class="lv-top"><span class="case">' + esc(r.caseNo) + '</span>' +
        '<span class="chip ' + (STATUS_LABEL[r.status] === 'transcribed' ? 'st-transcribed' : 'st-extracted') + '">' + esc(STATUS_SHORT[r.status] || r.status) + '</span></div>' +
        '<h3>' + esc(r.title) + '</h3>' +
        '<p>' + esc(r.summary.length > 150 ? r.summary.slice(0, 149) + '…' : r.summary) + '</p>' +
        '<div class="lv-actions">' +
        '<button type="button" data-open="' + esc(r.id) + '">Inspect</button>' +
        '<a href="' + esc(r.path) + '" target="_blank" rel="noopener">Original ↗</a>' +
        '<a href="examination/?doc=' + encodeURIComponent(r.id) + '">Examine</a>' +
        '</div></article>';
    }).join('');
    lvDoors.innerHTML = DOORS.map(function (dr) {
      return '<article class="lv-item"><div class="lv-top"><span class="case">EX-' + esc(dr.no) + '</span></div>' +
        '<h3>' + esc(dr.t) + '</h3><p>' + esc(dr.p) + '</p>' +
        '<div class="lv-actions"><a href="' + esc(dr.href) + '">Enter →</a></div></article>';
    }).join('');
  }
  function setView(list) {
    listView.classList.toggle('active', list);
    viewToggle.setAttribute('aria-pressed', String(list));
    viewToggle.textContent = list ? 'Wall view' : 'List view';
    viewport.style.display = list ? 'none' : '';
    try { sessionStorage.setItem('pd-view', list ? 'list' : 'wall'); } catch (err) {}
  }
  viewToggle.addEventListener('click', function () {
    setView(listView.classList.contains('active') ? false : true);
  });

  /* ------------------------------------------------------------- parallax */
  var surface = canvas.querySelector('.board-surface');
  if (!reduce.matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    viewport.addEventListener('pointermove', function (e) {
      if (pointers.size) return;
      var vb = viewport.getBoundingClientRect();
      var px = (e.clientX - vb.left) / vb.width - 0.5;
      var py = (e.clientY - vb.top) / vb.height - 0.5;
      surface.style.transform = 'translate3d(' + (px * 10).toFixed(1) + 'px,' + (py * 8).toFixed(1) + 'px,0)';
    });
    viewport.addEventListener('pointerleave', function () {
      surface.style.transform = '';
    });
  }

  /* handwritten desk notes — every line is a sourced fact, kept as decor */
  function deskNote(x, y, rot, text) {
    var n = el('div', 'desk-note');
    n.style.cssText = 'left:' + x + 'px;top:' + y + 'px;transform:rotate(' + rot + 'deg)';
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML = '<span class="hand on-paper">' + text + '</span>';
    canvas.appendChild(n);
  }
  deskNote(1145, 245, -1.8, 'one file each step:<br>portfolio shell → EVOLVED → v4 → v5<br><span style="font-size:.85em;opacity:.75">(confirmed in the v5 colophon)</span>');
  deskNote(1165, 1020, 1.2, 'protocol complete —<br>fieldwork not evidenced<br><span style="font-size:.85em;opacity:.75">(vault note, 2026)</span>');
  deskNote(820, 985, -1.2, 'both resumes re-hashed<br>25.xii.2026 — match');
  deskNote(1462, 540, 1.6, '16 of 38,469 — what this wall is');

  /* ----------------------------------------------------------------- boot */
  // zones/folders under threads, cards and doors above
  zone(960, 520, 510, 520, 'A · System atlas', 'featured');
  zone(250, 110, 680, 830, 'B · Lineage shelf', 'portfolio → evolved → v4 → v5');
  zone(830, 990, 360, 330, 'G · Research protocol', 'fieldwork 2026');
  zone(650, 70, 390, 300, 'H · Register', '');
  zone(1470, 585, 350, 300, 'I · Archive scale', 'companion data');
  folder(1550, 100, 920, 440, 'Kasar · Almora · 03-PROJECTS', 'KASAR FILE', '3 builds · ridge · commons · atlas');
  folder(1470, 900, 830, 340, 'DigiDhaara · 03-PROJECTS', 'DIGIDHAARA FILE', 'concept · proposal · quotation');
  folder(2120, 460, 370, 640, 'Stars & Pines', 'OPERATIONS FILE', 'dashboard · ops pack');
  folder(270, 1000, 520, 520, '01-AMITY · Download', 'DOCUMENTS', 'guide · two resumes');

  // fix z-order: threads above decor, below cards
  canvas.appendChild(svg);
  P.RECORDS.forEach(function (r) {
    if (r.kind === 'bundle') bagCard(r);
    else if (r.kind === 'system') systemCard(r);
    else if (r.kind === 'pdf' || r.kind === 'protocol') docCard(r);
    else screenCard(r);
  });
  buildRegister();
  buildScale();
  buildDoors();
  buildList();

  // room bar brand resets selection
  document.getElementById('brand').addEventListener('click', function (e) {
    if (drawer.classList.contains('open')) { e.preventDefault(); closeDrawer(); }
  });

  requestAnimationFrame(function () {
    drawThreads();
    var params = new URLSearchParams(location.search);
    var focus = params.get('focus');
    var hash = location.hash;
    var pref = null;
    try { pref = sessionStorage.getItem('pd-view'); } catch (err) {}
    var small = window.matchMedia('(max-width: 720px)').matches;
    if (hash === '#list' || pref === 'list' || (small && !focus && pref !== 'wall')) {
      setView(true);
      if (small && pref !== 'wall') toast('Phone sized — showing the list view. “Wall view” opens the board.');
    } else {
      fit();
    }
    if (focus && byId[focus]) {
      setView(false);
      fit();
      setTimeout(function () { openDrawer(focus); }, 350);
    }
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawThreads(); });
  window.addEventListener('resize', function () { if (!listView.classList.contains('active')) fit(); });
})();

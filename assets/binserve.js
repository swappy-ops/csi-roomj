/* PHONEDATA artefact integrity service.
   ------------------------------------------------------------------
   The four byte-level artefacts in this build (three PDFs and the
   Stars & Pines operations-pack ZIP) are byte-identical to the
   canonical public archive (swappy-ops/PHONEDATA). Their SHA-256
   values are recorded in manifest.json and in assets/evidence.js.
   This shim re-verifies identity at load time: it fetches the file,
   digests it with WebCrypto, compares against the manifest value,
   and only then serves it (Blob URL for the examination bench's
   original pane; intercepted "Open original" links). If the bytes
   do not match, the artefact is refused and the canonical copy is
   offered instead. manifest.json stays the identity document;
   nothing is modified. */
(function () {
  'use strict';

  var CANON = 'https://swappy-ops.github.io/PHONEDATA/';

  var ART = {
    'academic/scratch-games-guide.pdf': {
      mime: 'application/pdf',
      sha256: 'b74c1d1e17c4ab8a8596ac919690b76c1c37db1c9670da7ad3ceca9227c86680'
    },
    'experience/resume.pdf': {
      mime: 'application/pdf',
      sha256: '2ae6c7056bc3da189601861bb6e401e27d0f92a0d50dd9953884ad5811834018'
    },
    'experience/resume-internshala.pdf': {
      mime: 'application/pdf',
      sha256: 'cadf3237e03d0b1823ac86afcb5e13e45044c934eaa2c41390dc8ff31ddff627'
    },
    'web-artefacts/stars-and-pines/stars-and-pines-operations-pack.zip': {
      mime: 'application/zip',
      sha256: '3b87c711b10ba03c846afafb499c780296f2cb4023aca857fdb232a38101fc43'
    }
  };

  function norm(p) {
    return String(p || '').split('#')[0].split('?')[0]
      .replace(/^(\.\.\/)+/, '').replace(/^\.\//, '');
  }

  function toHex(buf) {
    var v = new Uint8Array(buf), s = '';
    for (var i = 0; i < v.length; i++) s += ('0' + v[i].toString(16)).slice(-2);
    return s;
  }

  var cache = {};

  function resolveBinary(path, cb) {
    var key = norm(path);
    if (cache[key]) { cb(null, cache[key]); return; }
    var meta = ART[key];
    if (!meta) { cb(new Error('not a verified artefact: ' + key)); return; }
    fetch(path).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      return crypto.subtle.digest('SHA-256', buf).then(function (d) {
        var hex = toHex(d);
        if (hex !== meta.sha256) {
          throw new Error('SHA-256 mismatch (' + hex.slice(0, 12) + '…)');
        }
        var url = URL.createObjectURL(new Blob([buf], { type: meta.mime }));
        cache[key] = url;
        cb(null, url);
      });
    }).catch(function (e) { cb(e); });
  }

  function iframeSrc(frame, url) {
    var key = norm(url);
    if (!ART[key]) { frame.src = url; return; }
    resolveBinary(url, function (err, blobUrl) {
      if (err) {
        var d = frame.ownerDocument;
        var note = d.createElement('div');
        note.style.cssText = 'padding:18px;font-family:monospace;font-size:12px;color:#b45309';
        note.textContent = 'Integrity check failed (' + err.message + '). Canonical copy: ';
        var a = d.createElement('a');
        a.href = CANON + key;
        a.textContent = key;
        a.target = '_blank';
        a.rel = 'noopener';
        note.appendChild(a);
        frame.parentNode.insertBefore(note, frame);
        frame.removeAttribute('src');
      } else {
        frame.src = blobUrl;
      }
    });
  }

  function openVerified(key) {
    resolveBinary(key, function (err, blobUrl) {
      if (err) { window.open(CANON + key, '_blank', 'noopener'); return; }
      if (ART[key].mime === 'application/zip') {
        var a = document.createElement('a');
        a.href = blobUrl;
        a.download = key.split('/').pop();
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        window.open(blobUrl, '_blank', 'noopener');
      }
    });
  }

  function rewrite() {
    var as = document.querySelectorAll('a[href]');
    [].forEach.call(as, function (a) {
      if (a.getAttribute('data-pdbin')) return;
      var key = norm(a.getAttribute('href'));
      if (!ART[key]) return;
      a.setAttribute('data-pdbin', '1');
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        openVerified(key);
      });
    });
  }

  window.PDBin = {
    binaries: Object.keys(ART).map(function (k) {
      return { path: k, mime: ART[k].mime, sha256: ART[k].sha256 };
    }),
    norm: norm,
    resolveBinary: resolveBinary,
    iframeSrc: iframeSrc,
    rewrite: rewrite
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', rewrite);
  } else {
    rewrite();
  }
})();

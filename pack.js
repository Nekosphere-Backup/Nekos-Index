/* Pack Builder — Ninite-style "pick apps, get one installer" for Neko's Index.
   Adds a + picker to every item, a floating pack bar, and a modal that builds:
   a Windows .bat installer, a themed .html launcher, an open-all action, and a
   shareable ?pack= link. Picks persist in localStorage ('nkPack'). */
(function () {
    'use strict';

    var KEY = 'nkPack';
    function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
    function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
    var picks = load();

    /* ---------- styles ---------- */
    var css = document.createElement('style');
    css.textContent =
        '.pack-btn{width:26px;height:26px;flex-shrink:0;border-radius:50%;border:1px solid var(--bg-tertiary,#1c1c1f);' +
        'background:var(--bg-card,#1f1f23);color:var(--text-secondary,#a1a1aa);cursor:pointer;font-size:14px;line-height:1;' +
        'display:inline-flex;align-items:center;justify-content:center;transition:all .18s;margin-left:4px}' +
        '.pack-btn:hover{border-color:var(--accent-secondary,#f472b6);color:var(--accent-secondary,#f472b6)}' +
        '.pack-btn.on{background:var(--accent-secondary,#f472b6);border-color:var(--accent-secondary,#f472b6);color:#fff}' +
        '.pack-bar{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translate(-50%,140%);z-index:900;display:flex;' +
        'align-items:center;gap:12px;padding:10px 16px;border-radius:999px;background:var(--bg-card,#1f1f23);' +
        'border:1px solid var(--accent-secondary,#f472b6);box-shadow:0 8px 30px rgba(0,0,0,.5);font-size:.9rem;' +
        'max-width:calc(100vw - 20px);white-space:nowrap;' +
        'transition:transform .3s cubic-bezier(.22,1.28,.36,1)}' +
        '.pack-bar.show{transform:translate(-50%,0)}' +
        '.pack-bar b{color:var(--accent-secondary,#f472b6)}' +
        '.pack-bar button{border:none;border-radius:999px;cursor:pointer;font-weight:600;font-size:.82rem;padding:7px 14px}' +
        '.pack-bar .go{background:var(--accent-secondary,#f472b6);color:#fff}' +
        '.pack-bar .clr{background:transparent;color:var(--text-secondary,#a1a1aa);border:1px solid var(--bg-tertiary,#1c1c1f)}' +
        '.pack-ov{position:fixed;inset:0;z-index:950;background:rgba(6,2,10,.7);backdrop-filter:blur(4px);' +
        'display:none;align-items:center;justify-content:center;padding:20px}' +
        '.pack-ov.show{display:flex}' +
        '.pack-box{width:min(560px,100%);max-height:86vh;overflow:auto;background:var(--bg-primary,#0a0a0b);' +
        'border:1px solid var(--accent-secondary,#f472b6);border-radius:16px;padding:24px;box-shadow:0 30px 80px rgba(0,0,0,.6)}' +
        '.pack-box h2{font-size:1.25rem;margin-bottom:4px}' +
        '.pack-box .sub{color:var(--text-secondary,#a1a1aa);font-size:.85rem;margin-bottom:16px}' +
        '.pack-items{max-height:180px;overflow:auto;margin-bottom:16px;display:flex;flex-direction:column;gap:6px}' +
        '.pack-item{display:flex;align-items:center;gap:8px;font-size:.86rem;padding:6px 10px;' +
        'background:var(--bg-card,#1f1f23);border-radius:8px;border:1px solid var(--bg-tertiary,#1c1c1f)}' +
        '.pack-item span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
        '.pack-item button{border:none;background:none;color:var(--text-secondary,#a1a1aa);cursor:pointer;font-size:14px}' +
        '.pack-item button:hover{color:#ff5c7a}' +
        '.pack-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
        '@media(max-width:520px){.pack-actions{grid-template-columns:1fr}}' +
        '.pack-actions button{padding:13px;border-radius:10px;border:1px solid var(--bg-tertiary,#1c1c1f);' +
        'background:var(--bg-card,#1f1f23);color:var(--text-primary,#ffffff);cursor:pointer;font-size:.85rem;' +
        'font-weight:600;text-align:left;transition:border-color .2s,background .2s}' +
        '.pack-actions button:hover{border-color:var(--accent-secondary,#f472b6);background:rgba(167,139,250,.08)}' +
        '.pack-actions button small{display:block;font-weight:400;color:var(--text-secondary,#a1a1aa);margin-top:3px;font-size:.74rem}' +
        '.pack-close{position:absolute;top:14px;right:14px;width:30px;height:30px;border-radius:50%;border:none;' +
        'background:var(--bg-card,#1f1f23);color:var(--text-secondary,#a1a1aa);cursor:pointer;font-size:15px}' +
        '.pack-box{position:relative}' +
        '.pack-toast{position:fixed;top:16px;left:50%;transform:translate(-50%,-80px);z-index:960;' +
        'background:var(--bg-card,#1f1f23);border:1px solid var(--accent-secondary,#f472b6);border-radius:999px;' +
        'padding:9px 20px;font-size:.85rem;transition:transform .3s;box-shadow:0 8px 24px rgba(0,0,0,.4)}' +
        '.pack-toast.show{transform:translate(-50%,0)}' +
        'body.pack-open footer{padding-bottom:96px}body.pack-open .back-to-top{bottom:96px}';
    document.head.appendChild(css);

    /* ---------- item pick buttons ---------- */
    function syncButtons() {
        document.querySelectorAll('.pack-btn').forEach(function (b) {
            var on = picks.some(function (p) { return p.url === b.dataset.url; });
            var t = on ? '✓' : '+';
            b.classList.toggle('on', on);
            if (b.textContent !== t) b.textContent = t;
            b.title = on ? 'Remove from pack' : 'Add to pack';
        });
        bar.classList.toggle('show', picks.length > 0);
        document.body.classList.toggle('pack-open', picks.length > 0);
        bar.querySelector('b').textContent = picks.length;
    }
    function toggle(url, name) {
        var i = picks.findIndex(function (p) { return p.url === url; });
        if (i > -1) picks.splice(i, 1); else picks.push({ name: name, url: url });
        save(picks); syncButtons();
        if (ov.classList.contains('show')) renderItems();
    }

    function addButtons() {
        document.querySelectorAll('.category li, .favorites-list li').forEach(function (li) {
            var a = li.querySelector('a');
            if (!a || li.querySelector('.pack-btn')) return;
            var b = document.createElement('button');
            b.className = 'pack-btn'; b.type = 'button';
            b.dataset.url = a.href; b.dataset.name = a.textContent.trim();
            b.textContent = '+'; b.title = 'Add to pack';
            b.addEventListener('click', function (e) {
                e.preventDefault(); e.stopPropagation();
                toggle(b.dataset.url, b.dataset.name);
            });
            li.appendChild(b);
        });
        syncButtons();
    }

    /* ---------- bar ---------- */
    var bar = document.createElement('div');
    bar.className = 'pack-bar';
    bar.innerHTML = '<span>📦 <b>0</b> picked</span>' +
        '<button class="go" type="button">Get your pack</button>' +
        '<button class="clr" type="button">Clear</button>';
    bar.querySelector('.go').addEventListener('click', openModal);
    bar.querySelector('.clr').addEventListener('click', function () { picks = []; save(picks); syncButtons(); });

    /* ---------- modal ---------- */
    var ov = document.createElement('div');
    ov.className = 'pack-ov';
    ov.innerHTML =
        '<div class="pack-box">' +
        '<button class="pack-close" type="button" aria-label="Close">×</button>' +
        '<h2>📦 Your pack</h2>' +
        '<p class="sub">Ninite-style: one installer for everything you picked.</p>' +
        '<div class="pack-items"></div>' +
        '<div class="pack-actions">' +
        '<button data-a="bat">⬇ Download installer (.bat)<small>Windows — opens each pick to install/download it</small></button>' +
        '<button data-a="html">⬇ Download launcher (.html)<small>A page with all your picks as install buttons</small></button>' +
        '<button data-a="open">↗ Open all in tabs<small>Opens every pick — allow pop-ups if asked</small></button>' +
        '<button data-a="share">🔗 Copy share link<small>A link that loads this exact pack for anyone</small></button>' +
        '</div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('show'); });
    ov.querySelector('.pack-close').addEventListener('click', function () { ov.classList.remove('show'); });
    ov.querySelector('[data-a="bat"]').addEventListener('click', dlBat);
    ov.querySelector('[data-a="html"]').addEventListener('click', dlHtml);
    ov.querySelector('[data-a="open"]').addEventListener('click', openAll);
    ov.querySelector('[data-a="share"]').addEventListener('click', share);

    function renderItems() {
        var box = ov.querySelector('.pack-items');
        box.innerHTML = picks.length ? '' : '<p style="color:var(--text-secondary,#a1a1aa);font-size:.85rem">Nothing picked yet — tap + on any item.</p>';
        picks.forEach(function (p) {
            var d = document.createElement('div');
            d.className = 'pack-item';
            d.innerHTML = '<span></span><button type="button" title="Remove">✕</button>';
            d.querySelector('span').textContent = p.name;
            d.querySelector('button').addEventListener('click', function () { toggle(p.url, p.name); });
            box.appendChild(d);
        });
    }
    function openModal() { renderItems(); ov.classList.add('show'); }

    /* ---------- actions ---------- */
    function dl(name, text, mime) {
        var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        toast('Downloaded ' + name);
    }
    function dlBat() {
        var t = '@echo off\r\nrem Neko\'s Index pack — ' + picks.length + ' picks\r\n' +
            picks.map(function (p) { return 'start "" "' + p.url + '"'; }).join('\r\n') + '\r\n';
        dl('neko-pack.bat', t);
    }
    function dlHtml() {
        var t = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
            '<title>Neko\'s Pack — ' + picks.length + ' picks</title>' +
            '<style>body{font-family:system-ui;background:#0c0508;color:#f3eefc;margin:0;padding:40px 20px;display:flex;justify-content:center}' +
            '.w{max-width:560px;width:100%}h1{font-size:1.4rem}p{color:#ab9fc7;font-size:.9rem}' +
            'a{display:block;margin-top:12px;padding:14px 18px;border-radius:12px;background:#161022;border:1px solid #2a2140;' +
            'color:#f3eefc;text-decoration:none;font-weight:600;transition:border-color .2s}a:hover{border-color:#a78bfa}' +
            'small{display:block;font-weight:400;color:#ab9fc7;margin-top:2px}</style></head><body><div class="w">' +
            '<h1>📦 Neko\'s Pack</h1><p>' + picks.length + ' picks &middot; generated ' + new Date().toLocaleDateString() +
            ' — click each to open its page &amp; install.</p>' +
            picks.map(function (p) {
                var n = p.name.replace(/</g, '&lt;'), u = p.url.replace(/"/g, '&quot;');
                return '<a href="' + u + '" target="_blank" rel="noopener">' + n + '<small>' + u + '</small></a>';
            }).join('') +
            '</div></body></html>';
        dl('neko-pack.html', t, 'text/html;charset=utf-8');
    }
    function openAll() {
        picks.forEach(function (p) { window.open(p.url, '_blank', 'noopener'); });
        toast('Opening ' + picks.length + ' tabs — allow pop-ups if asked');
    }
    function share() {
        var raw = JSON.stringify(picks);
        var b = btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        var u = location.origin + location.pathname + '?pack=' + b;
        (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () {
            toast('Share link copied — anyone opening it gets this pack');
        }).catch(function () { prompt('Copy your pack link:', u); });
    }
    function toast(msg) {
        var t = document.createElement('div');
        t.className = 'pack-toast'; t.textContent = msg;
        document.body.appendChild(t);
        requestAnimationFrame(function () { t.classList.add('show'); });
        setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 350); }, 3200);
    }

    /* ---------- shared pack link ---------- */
    function fromLink() {
        var m = location.search.match(/[?&]pack=([A-Za-z0-9_-]+)/);
        if (!m) return;
        try {
            var raw = m[1].replace(/-/g, '+').replace(/_/g, '/');
            while (raw.length % 4) raw += '=';
            var list = JSON.parse(decodeURIComponent(escape(atob(raw))));
            if (!Array.isArray(list)) return;
            var added = 0;
            list.forEach(function (p) {
                if (p && p.url && !picks.some(function (x) { return x.url === p.url; })) {
                    picks.push({ name: String(p.name || p.url), url: String(p.url) }); added++;
                }
            });
            save(picks); syncButtons();
            if (added) { toast('Shared pack loaded — ' + added + ' item' + (added === 1 ? '' : 's')); openModal(); }
            history.replaceState(null, '', location.pathname);
        } catch (e) {}
    }

    /* ---------- boot ---------- */
    document.addEventListener('DOMContentLoaded', function () {
        document.body.appendChild(bar);
        document.body.appendChild(ov);
        addButtons();
        syncButtons();
        fromLink();
        // Re-tag buttons when the favorites list re-renders (scoped to the
        // favorites container — observing all of body caused an infinite
        // mutation loop and froze the page)
        var favList = document.querySelector('.favorites-list');
        if (favList) {
            new MutationObserver(addButtons).observe(favList, { childList: true, subtree: true });
        }
    });
})();

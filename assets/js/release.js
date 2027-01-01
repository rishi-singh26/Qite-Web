// Downloads, for the releases page and every "Try for Free" button.
// Versions, files, notes and signatures all come from appcast.xml, the same feed the app uses for updates.
// A new release needs no change here or in the HTML.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const SPARKLE = 'http://www.andymatuschak.org/xml-namespaces/sparkle';
  // Makes an element. Text is always set as text, never as HTML
  const make = (tag, set = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(set)) k in el ? el[k] = v : el.setAttribute(k, v);
    el.append(...kids);
    return el;
  };

  // Read the feed
  const compare = (a, b) => {
    const x = a.split('.'), y = b.split('.');
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
      if (d) return d;
    }
    return 0;
  };
  const read = item => {
    const kids = [...item.children];  // direct children only, so the small update files inside sparkle:deltas are left out
    const text = name => (kids.find(k => k.localName === name && k.namespaceURI === SPARKLE) || { textContent: '' }).textContent.trim();
    const plain = name => kids.find(k => k.localName === name && !k.namespaceURI);
    const file = plain('enclosure'), notes = plain('description'), date = plain('pubDate');
    if (!file || !/^https:\/\//.test(file.getAttribute('url') || '')) return null;
    const attr = name => file.getAttributeNS(SPARKLE, name) || '';
    const build = text('version') || attr('version'), title = plain('title');
    const when = new Date(date ? date.textContent : NaN), size = +file.getAttribute('length');
    const system = text('minimumSystemVersion').replace(/(\.0)+$/, '');
    return {
      build, url: file.getAttribute('url'), signature: attr('edSignature'),
      version: text('shortVersionString') || attr('shortVersionString') || (title && title.textContent.trim()) || build,
      channel: text('channel'),
      date: isNaN(when) ? '' : when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
      size: size ? (size / 1e6).toFixed(1) + ' MB' : '',
      system: system && `macOS ${system} or later`,
      notes: notes ? notes.textContent : '',
      html: !notes || !/plain|markdown/.test(notes.getAttributeNS(SPARKLE, 'format') || '')
    };
  };
  let feed;
  const load = () => feed = feed || fetch('appcast.xml', { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error('appcast.xml: ' + r.status);
    return r.text();
  }).then(t => {
    const xml = new DOMParser().parseFromString(t, 'text/xml');
    const list = [...xml.getElementsByTagName('item')].map(read).filter(Boolean).sort((a, b) => compare(b.build, a.build));
    if ($('parsererror', xml) || !list.length) throw new Error('appcast.xml has no releases');
    // A beta channel is listed, but it is never the version people get by default
    (list.find(r => !r.channel) || list[0]).latest = true;
    return list;
  }).catch(e => { feed = null; throw e; });  // the next click tries again

  // Signature with a copy button
  const signature = r => {
    if (!r.signature) return make('p', { className: 'sig none', textContent: 'This release has no signature.' });
    const code = make('code', { textContent: r.signature });
    const copy = make('button', { type: 'button', textContent: 'Copy' });
    copy.setAttribute('aria-label', `Copy the signature of Qite ${r.version}`);
    let wait;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(r.signature); copy.textContent = 'Copied'; }
      catch { getSelection().selectAllChildren(code); copy.textContent = 'Selected'; }
      clearTimeout(wait); wait = setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
    });
    return make('div', { className: 'sig' }, make('span', { textContent: 'Signature' }), copy, code);
  };

  // The note in the corner. It stays until it is closed, so there is time to copy the signature
  const corner = make('div', { className: 'corner' });
  corner.setAttribute('role', 'status');
  document.body.append(corner);
  const close = () => corner.replaceChildren();
  const announce = r => {
    const shut = make('button', { type: 'button', className: 'shut-x', innerHTML: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 6 8 8m0-8-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' });
    shut.setAttribute('aria-label', 'Close');
    shut.addEventListener('click', close);
    const links = make('p', { className: 'next' }, make('a', { href: r.url, textContent: 'Download again' }));
    if (r.signature) links.prepend(make('a', { href: $('#verify') ? '#verify' : 'release.html#verify', textContent: 'Verify the file' }));
    corner.replaceChildren(make('div', { className: 'toast' },
      make('img', { className: 'icon', src: 'assets/img/icons/icon-blue.webp', alt: '', width: 40, height: 40 }),
      make('div', { className: 'what' }, make('b', { textContent: `Downloading Qite ${r.version}` }),
        make('span', { textContent: [decodeURIComponent(r.url.split('/').pop()), r.size].filter(Boolean).join(' · ') })),
      shut, signature(r), links));
  };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // A download button is a plain link to the file. GitHub sends it as an attachment, so the page stays open
  const button = (r, el) => { el.href = r.url; el.onclick = () => announce(r); return el; };

  // "Try for Free" gets the newest version. Until the feed is read, or if it can't be, the link leads to the releases page
  const tries = $$('[data-latest]');
  if (tries.length) {
    const ready = list => tries.forEach(b => button(list.find(r => r.latest), b));
    tries.forEach(b => {
      b.onclick = async e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        try { ready(await load()); b.click(); } catch { location.href = 'release.html'; }
      };
    });
    load().then(ready, () => {});
  }

  // Releases page
  const page = $('.releases');
  if (!page) return;

  // Release notes keep their headings, lists, links and emphasis. Everything else becomes plain text
  const keep = { H1: 'h4', H2: 'h4', H3: 'h4', H4: 'h4', H5: 'h4', H6: 'h4', P: 'p', UL: 'ul', OL: 'ol', LI: 'li', STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', CODE: 'code', PRE: 'pre', BR: 'br', A: 'a' };
  const clean = (from, to) => {
    from.childNodes.forEach(n => {
      if (n.nodeType === 3) return to.append(n.textContent);
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEMPLATE)$/i.test(n.tagName)) return;
      const tag = keep[n.tagName];
      if (!tag) return clean(n, to);
      const el = make(tag), href = n.getAttribute('href') || '';
      if (tag === 'a' && /^(https:|mailto:)/.test(href)) el.href = href;
      clean(n, el); to.append(el);
    });
    return to;
  };
  const notes = r => {
    const box = make('div', { className: 'notes' });
    if (!r.notes.trim()) box.append(make('p', { textContent: 'No release notes for this version.' }));
    else if (r.html) clean(new DOMParser().parseFromString(r.notes, 'text/html').body, box);
    else box.append(...r.notes.trim().split(/\n\s*\n/).map(p => make('p', { className: 'pre', textContent: p })));
    return box;
  };
  const tag = r => r.latest ? 'Latest' : r.channel ? r.channel[0].toUpperCase() + r.channel.slice(1) : '';
  const facts = r => [r.date, r.size, r.system].filter(Boolean);

  const get = $('.get'), select = $('select', get), main = $('.btn', get);
  const show = list => {
    const choose = () => {
      const r = list[select.selectedIndex];
      button(r, main);
      $('.facts', get).textContent = facts(r).join(' · ');
      $('.sig', get).replaceWith(signature(r));
    };
    select.replaceChildren(...list.map(r => make('option', { textContent: `Version ${r.version}${tag(r) && ` (${tag(r).toLowerCase()})`}`, selected: !!r.latest })));
    select.disabled = false;
    main.removeAttribute('aria-disabled');
    select.onchange = choose;
    choose();

    page.replaceChildren(...list.map(r => {
      const name = make('h3', { textContent: r.version });
      if (tag(r)) name.append(' ', make('span', { className: 'tag', textContent: tag(r) }));
      const down = button(r, make('a', { className: 'btn sub', textContent: 'Download' }));
      down.setAttribute('aria-label', `Download Qite ${r.version}`);
      return make('li', { id: 'v' + r.version },
        make('div', { className: 'about' }, name, ...facts(r).map(t => make('p', { textContent: t })), down),
        make('div', {}, notes(r), signature(r)));
    }));
    page.removeAttribute('aria-busy');
    const to = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (to) to.scrollIntoView();  // the list has just changed the height of the page
  };
  const fail = () => {
    const again = make('button', { type: 'button', className: 'btn sub', textContent: 'Try Again' });
    again.onclick = start;
    page.replaceChildren(make('li', { className: 'empty' }, make('p', { textContent: 'The list of releases couldn’t be loaded. Check your connection and try again.' }), again));
    page.removeAttribute('aria-busy');
    $('.facts', get).textContent = 'The list of versions couldn’t be loaded.';
  };
  const start = () => load().then(show).catch(fail);
  main.addEventListener('click', e => { if (!main.href) e.preventDefault(); });
  start();

  // Verify a download. The file is read and checked here, in the browser, and is never uploaded
  const drop = $('.drop-file'), input = $('input', drop), result = $('.result');
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const say = (state, title, text) => {
    result.dataset.state = state;
    result.replaceChildren(make('b', { textContent: title }), make('span', { textContent: text }));
  };
  let turn = 0;
  const check = async file => {
    const mine = ++turn, tell = (...a) => { if (mine === turn) say(...a); };
    tell('busy', 'Checking…', file.name);
    let list, key;
    try { list = await load(); } catch { return tell('warn', 'The signatures couldn’t be loaded', 'Check your connection and try again.'); }
    try { key = await crypto.subtle.importKey('raw', bytes(drop.dataset.key), 'Ed25519', false, ['verify']); }
    catch { return tell('warn', 'This browser can’t check signatures', 'Update it, or open this page in another browser.'); }
    try {
      if (file.size > 5e8) return tell('bad', 'This file is not a Qite release', `${file.name} is too large. Choose the .dmg file you downloaded.`);
      const data = await file.arrayBuffer();
      for (const r of list) {
        if (r.signature && await crypto.subtle.verify('Ed25519', key, bytes(r.signature), data).catch(() => false))
          return tell('good', `This is Qite ${r.version}`, 'The signature matches. The file is complete and unchanged.');
      }
      tell('bad', 'The signature doesn’t match', `${file.name} is not one of the releases on this page, or it was changed or cut short. Delete it and download Qite again.`);
    } catch { tell('warn', 'The file couldn’t be read', 'Choose it again.'); }
  };
  input.addEventListener('change', () => { if (input.files[0]) check(input.files[0]); input.value = ''; });
  // A file dropped beside the box would otherwise replace the page
  addEventListener('dragover', e => { e.preventDefault(); drop.classList.toggle('over', drop.contains(e.target)); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) drop.classList.remove('over'); });
  addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('over');
    if (drop.contains(e.target) && e.dataTransfer.files[0]) check(e.dataTransfer.files[0]);
  });
})();

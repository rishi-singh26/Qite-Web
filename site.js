// Qite website. Nothing here is stored or sent anywhere.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Fade sections in once, as they arrive
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(el => seen.observe(el));

  // Hero: press ⌘Q
  const stage = $('.demo');
  if (stage) {
    const say = $('.say', stage), keys = $$('.key', stage);
    let timer;
    const set = (state, text) => { stage.dataset.state = state; say.textContent = text; };
    const press = () => {
      clearTimeout(timer);
      keys.forEach(k => k.classList.add('down'));
      timer = setTimeout(() => {
        keys.forEach(k => k.classList.remove('down'));
        set('ask', 'Qite asks for confirmation.');
      }, still ? 0 : 220);
    };
    const answer = quit => {
      clearTimeout(timer);
      set(quit ? 'quit' : 'idle', quit ? 'TextEdit has quit.' : 'Canceled. TextEdit stays open.');
      timer = setTimeout(() => set('idle', 'TextEdit is open.'), quit ? 2200 : 3200);
    };
    keys.forEach(k => k.addEventListener('click', press));
    $('.no', stage).addEventListener('click', () => answer(false));
    $('.yes', stage).addEventListener('click', () => answer(true));
    if (!still) {
      set('idle', 'TextEdit is open.');
      const once = new IntersectionObserver(l => {
        if (l[0].isIntersecting) { once.disconnect(); timer = setTimeout(press, 900); }
      }, { threshold: .45 });
      once.observe(stage);
    }
  }

  // Scroll: the story's three steps, and --p (0 to 1) for anything marked data-p
  const story = $('.story'), moving = still ? [] : $$('[data-p]');
  const kQ = $('.keys .q'), kW = $('.keys .w'), kC = $('.keys .cmd');
  if (story && !still) story.classList.remove('flat');
  let queued = false;
  const frame = () => {
    queued = false;
    const vh = innerHeight;
    if (story && !still) {
      const r = story.getBoundingClientRect();
      const step = Math.max(0, Math.min(2, Math.floor(-r.top / (r.height - vh) * 3)));
      story.dataset.step = step;
      const on = r.top < vh * .4;
      kC.classList.toggle('down', on); kW.classList.toggle('down', on && step === 0); kQ.classList.toggle('down', step > 0);
    }
    for (const el of moving) {
      const r = el.getBoundingClientRect(), end = +el.dataset.p;
      el.style.setProperty('--p', Math.max(0, Math.min(1, (vh - r.top) / (vh * end))).toFixed(3));
      // The privacy band also opens at the bottom, once its bottom edge comes into view
      if (el.matches('.dark')) el.style.setProperty('--e', Math.max(0, Math.min(1, (vh * 1.08 - r.bottom) / (vh * .36))).toFixed(3));
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();

  // Phone menu: close it after a choice, a click elsewhere or Esc
  const more = $('.more');
  if (more) {
    addEventListener('click', e => { if (!more.contains(e.target) || e.target.closest('nav a')) more.open = false; });
    addEventListener('keydown', e => { if (e.key === 'Escape') more.open = false; });
  }

  // Carousel
  const rail = $('.rail');
  if (rail) {
    const slides = $$('.slide', rail), dots = $$('.dots button'), [prev, next] = $$('.arrows button');
    let at = 0;
    const mark = i => {
      at = i;
      slides.forEach((s, n) => s.classList.toggle('on', n === i));
      dots.forEach((d, n) => d.setAttribute('aria-current', n === i));
      prev.disabled = i === 0; next.disabled = i === slides.length - 1;
    };
    const go = i => {
      const s = slides[Math.max(0, Math.min(slides.length - 1, i))];
      rail.scrollTo({ left: s.offsetLeft - (rail.clientWidth - s.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    };
    let wait = false;
    rail.addEventListener('scroll', () => {
      if (wait) return; wait = true;
      requestAnimationFrame(() => {
        wait = false;
        const mid = rail.scrollLeft + rail.clientWidth / 2;
        const gap = s => Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
        const i = slides.reduce((b, s, n) => gap(s) < gap(slides[b]) ? n : b, 0);
        if (i !== at) mark(i);
      });
    }, { passive: true });
    prev.addEventListener('click', () => go(at - 1));
    next.addEventListener('click', () => go(at + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    rail.addEventListener('keydown', e => {
      if (e.target !== rail) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    });
    mark(0);
  }

  // Menu switches
  const main = $('#sw-main'), all = $('#sw-all'), count = $('.menu .s');
  if (main) {
    const show = () => {
      const on = main.getAttribute('aria-checked') === 'true';
      count.textContent = !on ? 'Protection is off' : all.getAttribute('aria-checked') === 'true' ? 'Protecting All Apps' : 'Protecting 18 Apps';
    };
    [main, all].forEach(b => b.addEventListener('click', () => {
      b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); show();
    }));
  }

  // Alert icon choice
  const pick = $('.pick');
  if (pick) pick.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = b.dataset.c, panel = pick.closest('.panel');
    $$('button', pick).forEach(x => x.setAttribute('aria-pressed', x === b));
    $('.alert img', panel).src = `img/icon-${c}.webp`;
    $('.wall', panel).setAttribute('class', `wall w-${c}`);
  });
})();

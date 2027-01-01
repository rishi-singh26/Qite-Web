// Qite website. Nothing here is stored or sent anywhere.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  // Fade sections in once, as they arrive
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.see').forEach(el => seen.observe(el));
  $$('.rv').forEach(el => {
    seen.observe(el);
    el.addEventListener('animationend', e => { if (e.target === el) el.classList.remove('rv'); });
  });

  // The cursor in each hint moves only while it is on screen
  const near = new IntersectionObserver(list => list.forEach(e => e.target.classList.toggle('seen', e.isIntersecting)));
  $$('.hint').forEach(el => near.observe(el));

  // Hero: press ⌘Q
  const stage = $('.demo');
  if (stage) {
    const say = $('.say', stage), keys = $$('.key', stage);
    let timer, from = keys[1];
    const set = (state, text) => { stage.dataset.state = state; say.textContent = text; };
    const press = e => {
      clearTimeout(timer);
      if (e) from = e.currentTarget;
      keys.forEach(k => k.classList.add('down'));
      timer = setTimeout(() => {
        keys.forEach(k => k.classList.remove('down'));
        set('ask', 'Qite asks for confirmation.');
      }, still ? 0 : 220);
    };
    const answer = quit => {
      clearTimeout(timer);
      // The alert is about to hide, so send keyboard focus back to the key that opened it
      if ($('.alert', stage).contains(document.activeElement)) from.focus({ preventScroll: true });
      set(quit ? 'quit' : 'idle', quit ? 'TextEdit has quit.' : 'Canceled. TextEdit stays open.');
      timer = setTimeout(() => set('idle', 'TextEdit is open.'), quit ? 2200 : 3200);
    };
    keys.forEach(k => k.addEventListener('click', press));
    $('.no', stage).addEventListener('click', () => answer(false));
    $('.yes', stage).addEventListener('click', () => answer(true));
    if (!still) {
      set('idle', 'TextEdit is open.');
      const once = new IntersectionObserver(l => {
        if (l[0].isIntersecting) { once.disconnect(); timer = setTimeout(() => press(), 900); }
      }, { threshold: .45 });
      once.observe(stage);
    }
  }

  // Movement that follows the scroll position. Only transform and opacity change, because the browser can move and fade
  // a finished picture without drawing it again. Keep backdrop-filter and mix-blend-mode away from these parts: they make Safari drop frames.
  // The story runs on the browser's own scroll clock (a ViewTimeline). The smaller sections after it are moved by frame() below:
  // their ranges need vh units, which Safari can refuse in animate(), and that error would stop the rest of this script.
  let native = 'ViewTimeline' in window && CSS.supports('animation-timeline: view()');
  let running = [], clocks = [];
  // Start and end are written as in CSS animation-range. at(rect, window height) gives the same progress, 0 to 1, for older browsers
  const scene = (subject, start, end, at) => {
    const timeline = native && new ViewTimeline({ subject, axis: 'block', inset: '0px 0px' });
    return (el, frames) => {
      const a = el.animate(frames, native ? { timeline, rangeStart: start, rangeEnd: end, fill: 'both' } : { duration: 1000, fill: 'both' });
      if (!native) { a.pause(); clocks.push([a, subject, at]); }
      running.push(a);
    };
  };
  const ease = 'ease-in-out';
  const clamp = n => Math.max(0, Math.min(1, n));
  const story = $('.story'), steps = $('.steps'), dark = $('.dark'), macs = $('.macs');
  if (story && !still) story.classList.remove('flat');

  const build = () => {
    running.forEach(a => a.cancel()); running = []; clocks = [];

    if (story) {
      const move = scene(story, 'contain 0%', 'contain 100%', (r, vh) => -r.top / (r.height - vh));
      // Each list is [how far through the section, opacity, transform]. It eases from one line to the next
      const play = (el, list) => move(el, list.map(([offset, opacity, transform]) => ({ offset, opacity, transform, easing: ease })));
      const fade = (el, list) => move(el, list.map(([offset, opacity]) => ({ offset, opacity, easing: ease })));
      const low = 'translateY(22px)', high = 'translateY(-22px)', flat = 'translateY(0px)';
      const small = 'translateY(14px) scale(.95)', full = 'translateY(0px) scale(1)';
      const [, red, blue] = $$('.hue i', story), [one, two, three] = $$('.lines li', story), [back, mid, front] = $$('.desk .win', story);
      fade(red, [[0, 0], [.27, 0], [.41, 1], [1, 1]]);
      fade(blue, [[0, 0], [.60, 0], [.74, 1], [1, 1]]);
      // The old text leaves before the new text arrives
      play(one, [[0, 1, flat], [.27, 1, flat], [.335, 0, high], [1, 0, high]]);
      play(two, [[0, 0, low], [.335, 0, low], [.41, 1, flat], [.60, 1, flat], [.665, 0, high], [1, 0, high]]);
      play(three, [[0, 0, low], [.665, 0, low], [.74, 1, flat], [1, 1, flat]]);
      // ⌘W closes the front window, ⌘Q closes the others, and all three return in the last step
      play(front, [[0, 1, full], [.02, 1, full], [.12, 0, small], [.67, 0, small], [.77, 1, full], [1, 1, full]]);
      play(mid, [[0, 1, full], [.28, 1, full], [.37, 0, small], [.65, 0, small], [.75, 1, full], [1, 1, full]]);
      play(back, [[0, 1, full], [.305, 1, full], [.395, 0, small], [.63, 0, small], [.73, 1, full], [1, 1, full]]);
      $$('.gone', story).forEach(g => fade(g, [[0, 0], [.36, 0], [.43, 1], [.58, 1], [.63, 0], [1, 0]]));
      play($('.desk .alert', story), [[0, 0, small], [.76, 0, small], [.84, 1, full], [1, 1, full]]);
    }

  };

  // The setup line, the privacy band and the three Macs. Each gets its position on screen and the window height
  const ramp = (n, from, to) => { const t = clamp((n - from) / (to - from)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => +(a + (b - a) * t).toFixed(5);
  const scenes = [];
  if (steps) {
    const line = $('.line', steps), narrow = matchMedia('(max-width: 820px)');
    scenes.push([steps, (r, vh) => {
      const t = mix(0, 1, clamp((vh * .92 - r.top) / (vh * .55)));
      line.style.transform = narrow.matches ? `scaleY(${t})` : `scaleX(${t})`;  // across on a wide window, down on a phone
    }]);
  }
  // .band grows to the full width and upward, .grow extends it downward. Both end a little past .dark, which hides the round corners
  if (dark) {
    const band = $('.band', dark), grow = $('.grow', dark), hold = $('.hold', dark), drop = $('.drop', dark), over = 16;
    scenes.push([dark, (r, vh) => {
      const w = r.width, h = r.height, tall = Math.max(48, Math.min(108, innerWidth * .075));
      const side = Math.max(16, (innerWidth - 1160) / 2 + 12, innerWidth * .05);
      const q = ramp((vh - r.top) / vh, .2, .75), e = ramp((vh * 1.08 - r.bottom) / vh, 0, .36);
      band.style.transform = `scale(${mix((w - 2 * side) / w, (w + 2 * over) / w, q)}, ${mix((h - tall) / h, (h + over) / h, q)})`;
      grow.style.transform = `scaleY(${mix((h - tall) / h, (h + over) / h, e)})`;
      // .hold cuts off the keyboard at the band's lower edge. .drop moves the other way, so the keys stay still
      const y = mix(-tall, over, e);
      hold.style.transform = `translateY(${y}px)`; drop.style.transform = `translateY(${-y}px)`;
    }]);
  }
  if (macs) {
    const all = $$('.mac', macs), icons = all.map(m => $('.scr>.icon', m)), names = all.map(m => $('p', m));
    scenes.push([macs, (r, vh) => {
      const t = ramp((vh - r.top) / vh, .08, .68);
      all[0].style.transform = `translateX(${mix(82, 0, t)}%)`; all[2].style.transform = `translateX(${mix(-82, 0, t)}%)`;
      icons.forEach(i => { i.style.transform = `translate(-50%,-50%) scale(${mix(.8, 1, t)})`; });
      names.forEach(n => { n.style.opacity = mix(0, 1, ramp(t, .5, 1)); });
    }]);
  }

  // On each scrolled frame: press the story's keys, move the sections above, and set the clocks in browsers without scroll timelines
  const kQ = $('.keys .q'), kW = $('.keys .w'), kC = $('.keys .cmd');
  let queued = false, first = true;
  const frame = () => {
    queued = false;
    const vh = innerHeight, r = story.getBoundingClientRect();
    if (r.bottom > 0 && r.top < vh) {
      const p = clamp(-r.top / (r.height - vh)), on = r.top < vh * .25, quit = p > .28;
      kC.classList.toggle('down', on); kW.classList.toggle('down', on && !quit); kQ.classList.toggle('down', on && quit);
      story.classList.toggle('late', p > .5);
    }
    clocks.forEach(([a, , at]) => { a.currentTime = clamp(at(r, vh)) * 1000; });
    // Measure first, then move, so the browser works out the layout only once. Skip sections far from the screen
    const rects = scenes.map(([el]) => el.getBoundingClientRect());
    scenes.forEach(([, draw], i) => { if (first || (rects[i].top < vh * 1.5 && rects[i].bottom > -vh * .5)) draw(rects[i], vh); });
    first = false;
  };
  if (story && !still) {
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
    let wide = 0, wait;
    const fit = () => { if (innerWidth !== wide) {
        wide = innerWidth;
        try { build(); } catch { native = false; build(); }  // if the browser refuses the scroll clock, set it from frame()
      }
      first = true; ask(); };
    fit();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(fit, 120); });
  }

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

  // Questions open and close smoothly, and can be reversed halfway
  if (!still) $$('.faq details').forEach(d => {
    const head = $('summary', d), body = $('p', d);
    let run = null, closing = false;
    head.addEventListener('click', e => {
      e.preventDefault();
      const from = d.offsetHeight;
      closing = d.open && !closing;
      if (run) run.cancel();
      d.open = true;
      d.classList.toggle('shut', closing);
      const edge = d.offsetHeight - d.clientHeight;
      const to = head.offsetHeight + edge + (closing ? 0 : body.offsetHeight);
      d.style.overflow = 'hidden';
      run = d.animate({ height: [from + 'px', to + 'px'] }, { duration: 320, easing: 'cubic-bezier(.3,0,.2,1)' });
      run.onfinish = () => {
        if (closing) d.open = false;
        d.classList.remove('shut'); d.style.overflow = ''; run = null; closing = false;
      };
    });
  });

  // Alert icon choice
  const pick = $('.pick');
  if (pick) pick.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const c = b.dataset.c, panel = pick.closest('.panel');
    $$('button', pick).forEach(x => x.setAttribute('aria-pressed', x === b));
    const icon = $('.alert img', panel), wall = $('.wall', panel);
    if (wall.classList.contains(`w-${c}`)) return;
    if (!still) {
      // Fade the old wallpaper out over the new one
      const old = wall.cloneNode(true);
      wall.after(old);
      old.animate({ opacity: [1, 0] }, { duration: 380, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => old.remove();
      icon.animate({ opacity: [.3, 1], transform: ['scale(.94)', 'none'] }, { duration: 260, easing: 'ease-out' });
    }
    icon.src = `assets/img/icons/icon-${c}.webp`;
    wall.setAttribute('class', `wall w-${c}`);
  });
})();

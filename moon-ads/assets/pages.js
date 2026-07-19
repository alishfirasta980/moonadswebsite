/* Moon Ads — shared page runtime (inherited from the approved homepage) */
(function(){
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || new URLSearchParams(location.search).has('static');
  gsap.registerPlugin(ScrollTrigger);
  const vw = () => document.documentElement.clientWidth || window.innerWidth;

  /* smooth scroll */
  let lenis = null;
  if(!reduced){
    lenis = new Lenis({ duration: 1.35, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* same-page anchors */
  document.querySelectorAll('[data-scroll]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if(!target) return;
      e.preventDefault();
      closeMenu();
      if(lenis) lenis.scrollTo(target, { offset: 0, duration: 1.6 });
      else target.scrollIntoView();
    });
  });

  /* menu */
  const menu = document.getElementById('menu');
  const btn = document.getElementById('menu-btn');
  let menuOpen = false;
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: 'visible' })
    .to(menu, { clipPath: 'inset(0 0 0% 0)', duration: reduced ? 0 : .9, ease: 'power4.inOut' })
    .fromTo(menu.querySelectorAll('nav a'),
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, stagger: .06, duration: reduced ? 0 : .6, ease: 'power3.out', immediateRender: false, clearProps: 'opacity,transform' },
      reduced ? '>' : '-=.35');
  function openMenu(){ menuOpen = true; btn.textContent = 'Close'; btn.setAttribute('aria-expanded','true'); if(lenis) lenis.stop(); menuTl.play(); }
  function closeMenu(){ if(!menuOpen) return; menuOpen = false; btn.textContent = 'Menu'; btn.setAttribute('aria-expanded','false'); if(lenis) lenis.start(); menuTl.reverse(); }
  btn.addEventListener('click', () => menuOpen ? closeMenu() : openMenu());
  document.addEventListener('keydown', e => { if(e.key === 'Escape') closeMenu(); });

  /* svg draw helpers */
  function pathLen(el){
    try{ return el.getTotalLength(); }
    catch(e){
      if(el.tagName === 'line'){
        const dx = el.x2.baseVal.value - el.x1.baseVal.value, dy = el.y2.baseVal.value - el.y1.baseVal.value;
        return Math.hypot(dx, dy);
      }
      if(el.tagName === 'circle') return 2 * Math.PI * el.r.baseVal.value;
      return 300;
    }
  }
  function prepDraw(el){ const len = pathLen(el); el.style.strokeDasharray = len; el.style.strokeDashoffset = len; return len; }
  function clearDraw(el){ el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; }
  window.__moon = { prepDraw, clearDraw, isReduced: () => reduced, vw };

  /* split-line reveals */
  const revealItems = [];
  function splitOne(el){
    el.dataset.orig = el.dataset.orig || el.innerHTML;
    el.innerHTML = el.dataset.orig;
    const split = new SplitType(el, { types: 'lines', lineClass: 'line-inner' });
    split.lines.forEach(line => {
      const wrap = document.createElement('div');
      wrap.className = 'line';
      line.parentNode.insertBefore(wrap, line);
      wrap.appendChild(line);
    });
    return split;
  }
  function makeReveal(item){
    if(reduced || item.el.dataset.revealed) return;
    item.tween = gsap.from(item.el.querySelectorAll('.line-inner'), {
      yPercent: 115, duration: 1.1, stagger: .08, ease: 'power4.out',
      scrollTrigger: { trigger: item.el, start: 'top 85%', once: true,
        onEnter: () => { item.el.dataset.revealed = '1'; } }
    });
  }
  function buildReveals(){
    document.querySelectorAll('[data-reveal]').forEach(el => {
      splitOne(el);
      const item = { el, tween: null };
      makeReveal(item);
      revealItems.push(item);
    });
  }
  function resplitReveals(){
    revealItems.forEach(item => {
      if(item.tween){ item.tween.scrollTrigger && item.tween.scrollTrigger.kill(); item.tween.kill(); item.tween = null; }
      splitOne(item.el);
      makeReveal(item);
    });
  }

  /* gentle fades */
  function buildFades(){
    if(reduced) return;
    document.querySelectorAll('[data-fade]').forEach(el => {
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'opacity,transform' });
      if(el.dataset.faded) return;
      gsap.from(el, {
        opacity: 0, y: 24, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true,
          onEnter: () => { el.dataset.faded = '1'; } }
      });
    });
  }

  /* spine + chapter nodes */
  function buildSpine(){
    const fill = document.querySelector('#spine .fill');
    const metas = document.querySelectorAll('.meta');
    if(fill) gsap.killTweensOf(fill);
    if(reduced){
      if(fill) fill.style.transform = 'scaleY(1)';
      metas.forEach(m => m.classList.add('lit'));
      return;
    }
    if(fill){
      gsap.fromTo(fill, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: true }
      });
    }
    metas.forEach(m => {
      ScrollTrigger.create({
        trigger: m, start: 'top 62%',
        onEnter: () => m.classList.add('lit'),
        onLeaveBack: () => m.classList.remove('lit')
      });
    });
  }

  /* conduits */
  function buildConduits(){
    document.querySelectorAll('.conduit').forEach(c => {
      const bar = c.querySelector('i'), tip = c.querySelector('b');
      gsap.killTweensOf([bar, tip]);
      if(reduced){ bar.style.transform = 'scaleX(1)'; tip.style.opacity = .8; return; }
      gsap.timeline({
        scrollTrigger: { trigger: c.parentElement, start: 'top 85%', end: 'top 25%', scrub: true }
      })
      .fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 })
      .fromTo(tip, { opacity: 0 }, { opacity: .8, duration: .12 }, '>-.05');
    });
  }

  /* assemblies: any svg marked data-assemble draws itself on approach */
  function buildAssemblies(){
    document.querySelectorAll('[data-assemble]').forEach(el => {
      const parts = el.querySelectorAll('[data-draw]');
      parts.forEach(p => gsap.killTweensOf(p));
      if(reduced){ parts.forEach(clearDraw); return; }
      parts.forEach(prepDraw);
      gsap.to(parts, {
        strokeDashoffset: 0, ease: 'none', stagger: .12,
        scrollTrigger: { trigger: el.dataset.assemble ? el.dataset.assemble : el, start: 'top 90%', end: 'top 40%', scrub: true }
      });
    });
  }

  /* counters */
  function buildCounters(){
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = +el.dataset.count;
      if(reduced || el.dataset.counted){ el.textContent = target; return; }
      const obj = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: () => { el.dataset.counted = '1'; gsap.to(obj, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: () => el.textContent = Math.round(obj.v) }); }
      });
    });
  }

  /* broken → solid rules */
  function buildPrinciples(){
    document.querySelectorAll('.principle').forEach(el => {
      const solid = el.querySelector('.p-rule b');
      if(!solid) return;
      gsap.killTweensOf(solid);
      if(reduced || el.dataset.solid){ gsap.set(solid, { scaleX: 1 }); return; }
      gsap.set(solid, { scaleX: 0 });
      gsap.to(solid, {
        scaleX: 1, duration: 1.1, ease: 'power3.inOut',
        scrollTrigger: { trigger: el, start: 'top 82%', once: true, onEnter: () => { el.dataset.solid = '1'; } }
      });
    });
  }

  /* mouse parallax */
  let parallaxOn = false;
  function buildParallax(){
    if(reduced || parallaxOn || !window.matchMedia('(pointer:fine)').matches) return;
    parallaxOn = true;
    const items = [...document.querySelectorAll('[data-depth]')].map(el => ({
      el, d: +el.dataset.depth || 10,
      qx: gsap.quickTo(el, 'x', { duration: .9, ease: 'power3.out' }),
      qy: gsap.quickTo(el, 'y', { duration: .9, ease: 'power3.out' })
    }));
    window.addEventListener('mousemove', e => {
      const nx = (e.clientX / vw()) - .5;
      const ny = (e.clientY / window.innerHeight) - .5;
      items.forEach(it => { it.qx(nx * it.d); it.qy(ny * it.d); });
    }, { passive: true });
  }

  /* progress moon */
  function buildProgress(){
    const fill = document.querySelector('#moon-progress .fill');
    if(!fill) return;
    ScrollTrigger.create({
      start: 0, end: () => document.documentElement.scrollHeight - window.innerHeight,
      onUpdate: self => { fill.style.strokeDashoffset = 113 * (1 - self.progress); }
    });
  }

  /* boot & rebuild — never boot into a 0-sized viewport */
  let booted = false, lastW = -1;
  function buildAll(){
    buildSpine();
    buildConduits();
    buildAssemblies();
    buildCounters();
    buildPrinciples();
    buildFades();
    buildParallax();
    buildProgress();
    if(window.__pageBuild) window.__pageBuild({ reduced, prepDraw, clearDraw });
  }
  function boot(){
    if(booted) return;
    booted = true;
    lastW = vw();
    buildReveals();
    buildAll();
    ScrollTrigger.refresh();
  }
  function rebuildAll(){
    lastW = vw();
    ScrollTrigger.getAll().forEach(t => t.kill());
    resplitReveals();
    buildAll();
    ScrollTrigger.refresh();
  }
  const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  function tryBoot(){ if(!booted && vw() > 0) setTimeout(boot, 50); }
  if(document.readyState === 'complete'){ fontsReady.then(tryBoot); }
  else { window.addEventListener('load', () => fontsReady.then(tryBoot)); }
  setTimeout(tryBoot, 3000);
  const bootPoll = setInterval(() => { if(booted){ clearInterval(bootPoll); return; } tryBoot(); }, 300);

  let resizeT;
  function onSizeChange(){
    if(!booted) return;
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      if(vw() !== lastW && vw() > 0){ rebuildAll(); }
      else { ScrollTrigger.refresh(); }
    }, 200);
  }
  window.addEventListener('resize', onSizeChange);
  setInterval(() => { if(booted && vw() !== lastW && vw() > 0) onSizeChange(); }, 600);
})();

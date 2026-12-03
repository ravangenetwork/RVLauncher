(() => {
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = String(new Date().getFullYear());
  });

  const filters = document.querySelectorAll('.filter');
  const items = [...document.querySelectorAll('.gallery-item')];
  filters.forEach(btn => {
    btn.addEventListener('click', () => {
      filters.forEach(b => b.classList.toggle('active', b === btn));
      const cat = btn.dataset.filter;
      items.forEach(item => {
        const show = cat === 'all' || (item.dataset.cat || '').split(' ').includes(cat);
        item.classList.toggle('hidden', !show);
      });
    });
  });

  const dialog = document.getElementById('lightbox');
  if (!dialog) return;

  const lbImg = dialog.querySelector('img');
  const lbTitle = dialog.querySelector('[data-lb-title]');
  const lbDesc = dialog.querySelector('[data-lb-desc]');
  const lbCount = dialog.querySelector('[data-lb-count]');
  const prev = dialog.querySelector('[data-lb-prev]');
  const next = dialog.querySelector('[data-lb-next]');
  let current = 0;
  let visible = [];

  const refreshVisible = () => {
    visible = items.filter(item => !item.classList.contains('hidden'));
  };

  const render = index => {
    if (!visible.length) return;
    current = (index + visible.length) % visible.length;
    const item = visible[current];
    lbImg.src = item.dataset.img;
    lbImg.alt = item.dataset.alt || item.dataset.title || '';
    lbTitle.textContent = item.dataset.title || '';
    lbDesc.textContent = item.dataset.desc || '';
    lbCount.textContent = `${current + 1} / ${visible.length}`;
  };

  const open = item => {
    refreshVisible();
    render(visible.indexOf(item));
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.documentElement.style.overflow = 'hidden';
    next.focus();
  };

  const close = () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    document.documentElement.style.overflow = '';
  };

  items.forEach(item => {
    item.addEventListener('click', () => open(item));
  });

  prev.addEventListener('click', () => render(current - 1));
  next.addEventListener('click', () => render(current + 1));

  dialog.addEventListener('click', event => {
    if (event.target === dialog) close();
  });
  dialog.querySelectorAll('[data-lb-close]').forEach(btn => btn.addEventListener('click', close));
  dialog.addEventListener('close', () => { document.documentElement.style.overflow = ''; });

  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); render(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); render(current - 1); }
  });

  [prev, next].forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      const dir = btn === next ? 1 : -1;
      const target = visible[(current + dir + visible.length) % visible.length];
      if (!target) return;
      const pre = new Image();
      pre.src = target.dataset.img;
    });
  });
})();

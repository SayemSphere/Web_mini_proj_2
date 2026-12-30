document.querySelectorAll('.heart').forEach(b => b.addEventListener('click', () =>
  b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));

document.querySelectorAll('.js-form').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  const status = form.querySelector('.status') || form.parentElement.querySelector('.status');
  if (form.classList.contains('js-search')) {
    const q = form.querySelector('input').value.trim().toLowerCase();
    let found = 0;
    document.querySelectorAll('.entry').forEach(a => {
      a.hidden = !a.textContent.toLowerCase().includes(q);
      a.style.display = a.hidden ? 'none' : '';
      if (!a.hidden) found++;
    });
    status.textContent = found ? '' : 'No articles match. Try another word.';
    return;
  }
  status.textContent = form.dataset.msg;
  form.reset();
}));

document.querySelector('.js-share')?.addEventListener('click', () =>
  navigator.share ? navigator.share({ title: document.title, url: location.href })
                  : navigator.clipboard?.writeText(location.href));

// Effects: scroll progress, compact navbar, reveal on scroll
(() => {
  const bar = document.body.appendChild(document.createElement('div'));
  bar.className = 'progress-line';
  const nav = document.querySelector('.navbar');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    // two thresholds stop the navbar flickering as its height changes
    if (scrollY > 80) nav?.classList.add('scrolled');
    else if (scrollY < 10) nav?.classList.remove('scrolled');
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
    // hand transitions back to the hover styles once the entrance is done
    setTimeout(() => e.target.classList.remove('reveal', 'in'), 900);
  }), { threshold: 0.08 });
  document.querySelectorAll('main h2, .hero, .cat, .recipe, .post, .entry, .step, .nutri, .news, .video')
    .forEach(el => { el.classList.add('reveal'); io.observe(el); });
})();

// Smart features: back to top, saved hearts, cooking progress, timer
(() => {
  const add = (parent, tag, cls, text = '') => {
    const el = parent.appendChild(document.createElement(tag));
    el.className = cls; el.textContent = text; return el;
  };
  const load = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const save = (key, data) => { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} };

  const top = add(document.body, 'button', 'to-top', '↑');
  top.setAttribute('aria-label', 'Back to top');
  top.onclick = () => scrollTo({ top: 0 });
  addEventListener('scroll', () => top.classList.toggle('show', scrollY > 600), { passive: true });

  const hearts = load('cz-hearts');
  document.querySelectorAll('.heart').forEach(b => {
    const card = b.closest('.recipe');
    const id = card?.querySelector('h3')?.textContent.trim();
    if (!id) return;
    if (hearts[id]) b.setAttribute('aria-pressed', 'true');
    // runs after the toggle handler above
    b.addEventListener('click', () => { hearts[id] = b.getAttribute('aria-pressed') === 'true'; save('cz-hearts', hearts); });
  });

  const boxes = [...document.querySelectorAll('.check input')];
  if (!boxes.length) return;
  const done = load('cz-checks');
  const heading = boxes[0].closest('.col-lg-8')?.querySelector('h2');
  const label = heading && add(heading.parentElement, 'small', 'd-block mb-2');
  const bar = label && add(heading.parentElement, 'div', 'cook-bar');
  if (label) heading.after(label, bar);
  const fill = bar && add(bar, 'i', '');
  const update = () => {
    const n = boxes.filter(x => x.checked).length;
    if (label) { label.textContent = `${n} of ${boxes.length} completed`; fill.style.width = `${n / boxes.length * 100}%`; }
  };
  boxes.forEach((x, i) => {
    x.checked = !!done[i];
    x.onchange = () => { done[i] = x.checked; save('cz-checks', done); update(); };
  });
  update();

  const chip = add(document.body, 'button', 'timer-chip', 'Start 25 min timer');
  let id = null;
  chip.onclick = () => {
    if (id) { clearInterval(id); id = null; chip.textContent = 'Start 25 min timer'; return; }
    const end = Date.now() + 25 * 60000;
    const tick = () => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      chip.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}  ✕` : 'Akhni ready!';
      if (!s) { clearInterval(id); id = null; }
    };
    tick(); id = setInterval(tick, 500);
  };
})();

// Advanced UX layer: toast notifications, category filter chips, quick-guide modal
(() => {
  // Toast helper
  const toast = document.body.appendChild(document.createElement('div'));
  toast.className = 'cz-toast';
  let toastTimer = null;
  const showToast = (msg, icon = 'bi-check-circle-fill') => {
    toast.innerHTML = `<i class="bi ${icon}"></i><span>${msg}</span>`;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  };

  // Enhance hearts with toast feedback
  document.querySelectorAll('.heart').forEach(b => {
    b.addEventListener('click', () => {
      const saved = b.getAttribute('aria-pressed') === 'true';
      const title = b.closest('.recipe')?.querySelector('h3')?.textContent.trim() || 'Recipe';
      showToast(saved ? `Saved "${title}"` : `Removed "${title}"`, saved ? 'bi-heart-fill' : 'bi-heart');
    });
  });

  // Enhance share & forms with toast feedback
  document.querySelectorAll('.js-share').forEach(btn =>
    btn.addEventListener('click', () => showToast('Recipe link copied!', 'bi-share-fill')));
  document.querySelectorAll('.js-form').forEach(form => {
    if (form.classList.contains('js-search')) return;
    form.addEventListener('submit', () => {
      if (form.dataset.msg) showToast(form.dataset.msg, 'bi-envelope-check-fill');
    });
  });

  // Interactive filter bar on "Simple and tasty recipes" grid (when present)
  const tastyHeading = [...document.querySelectorAll('main h2')]
    .find(h => h.textContent.toLowerCase().includes('simple and tasty'));
  const grid = tastyHeading?.closest('section')?.querySelector('.row');
  if (grid) {
    const cards = [...grid.children];
    const tags = ['All', 'Beef', 'Fish', 'Pitha', 'Meat', 'Rice', 'Bhorta'];
    const bar = document.createElement('div');
    bar.className = 'cz-filter-bar';
    tags.forEach((tag, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cz-chip' + (idx === 0 ? ' on' : '');
      chip.textContent = tag;
      chip.onclick = () => {
        bar.querySelectorAll('.cz-chip').forEach(c => c.classList.remove('on'));
        chip.classList.add('on');
        cards.forEach(col => {
          const isAd = col.querySelector('.ad');
          if (tag === 'All' || isAd) { col.style.display = ''; return; }
          const text = col.textContent.toLowerCase();
          col.style.display = text.includes(tag.toLowerCase()) ? '' : 'none';
        });
      };
      bar.appendChild(chip);
    });
    tastyHeading.parentElement.after(bar);

    // Clicking top category cards activates matching filter smoothly
    document.querySelectorAll('.cat').forEach(cat => {
      cat.addEventListener('click', e => {
        const label = cat.textContent.trim().toLowerCase();
        const match = [...bar.querySelectorAll('.cz-chip')]
          .find(c => label.includes(c.textContent.toLowerCase()) && c.textContent !== 'All');
        if (match) {
          e.preventDefault();
          match.click();
          grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
          showToast(`Showing ${match.textContent} recipes`, 'bi-funnel-fill');
        }
      });
    });
  }

  // Interactive quick-guide modal for recipe video play button
  document.querySelectorAll('.video').forEach(v => {
    v.addEventListener('click', () => {
      let bd = document.querySelector('.cz-modal-backdrop');
      if (!bd) {
        bd = document.body.appendChild(document.createElement('div'));
        bd.className = 'cz-modal-backdrop';
        bd.innerHTML = `<div class="cz-modal">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <h3>Quick Cook Guide: Dim Sobji Akhni</h3>
            <button type="button" class="btn-close" aria-label="Close"></button>
          </div>
          <p class="small mb-2">No video embed attached — follow this fast 4-step recap:</p>
          <ol class="mb-4">
            <li>Wash and drain 3 cups chinigura rice completely.</li>
            <li>Fry sliced onions golden in mustard oil & ghee, then bloom whole spices.</li>
            <li>Toast rice & vegetables 3 min, add hot water + whole naga morich, steam 25 min low.</li>
            <li>Top with golden-fried boiled eggs, crispy beresta & jara lebu wedges.</li>
          </ol>
          <div class="d-flex gap-2 justify-content-end">
            <button type="button" class="btn btn-soft cz-close">Close</button>
            <button type="button" class="btn btn-dark cz-start-timer">Start 25m Timer</button>
          </div>
        </div>`;
        bd.addEventListener('click', e => {
          if (e.target === bd || e.target.closest('.btn-close,.cz-close')) bd.classList.remove('show');
          if (e.target.closest('.cz-start-timer')) {
            bd.classList.remove('show');
            document.querySelector('.timer-chip')?.click();
            showToast('25-minute cooking timer started!', 'bi-stopwatch-fill');
          }
        });
      }
      bd.classList.add('show');
    });
  });
})();

// Advanced Motion & Effects Engine (GPU-accelerated, respects reduced-motion)
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  // 1. Staggered reveal delays per grid row
  document.querySelectorAll('.row').forEach(row => {
    row.querySelectorAll('.reveal').forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i, 5) * 65}ms`;
    });
  });

  // 2. Subtle 3D tilt on desktop cards (.recipe, .cat, .post)
  const isTouch = matchMedia('(pointer: coarse)').matches;
  if (!isTouch) {
    document.querySelectorAll('.recipe, .cat, .post').forEach(card => {
      const maxTilt = card.classList.contains('cat') ? 8 : 5;
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add('tilt-active');
        card.style.transform = `perspective(900px) rotateX(${(-py * maxTilt).toFixed(2)}deg) rotateY(${(px * maxTilt).toFixed(2)}deg) translateY(-8px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.classList.remove('tilt-active');
        card.style.transform = '';
      });
    });

    // Subtle magnetic pull on hero badge
    const badge = document.querySelector('.badge-round');
    if (badge) {
      badge.addEventListener('mousemove', e => {
        const r = badge.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.16;
        badge.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(1.06)`;
      });
      badge.addEventListener('mouseleave', () => { badge.style.transform = ''; });
    }
  }

  // 3. Tactile click ripple on buttons & filter chips
  document.addEventListener('click', e => {
    const target = e.target.closest('.btn, .cz-chip');
    if (!target) return;
    const r = target.getBoundingClientRect();
    const size = Math.max(r.width, r.height);
    const rip = document.createElement('span');
    rip.className = 'cz-ripple';
    rip.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size/2}px;top:${e.clientY - r.top - size/2}px`;
    target.appendChild(rip);
    rip.addEventListener('animationend', () => rip.remove());
  });

  // 4. Heart burst ring animation
  document.querySelectorAll('.heart').forEach(h => {
    h.addEventListener('click', () => {
      h.classList.remove('burst');
      void h.offsetWidth;
      if (h.getAttribute('aria-pressed') === 'true') h.classList.add('burst');
    });
  });

  // 5. Scroll-linked gentle parallax on floating chef & newsletter decorations
  const floaters = [...document.querySelectorAll('.f, .news>.deco')];
  if (floaters.length) {
    let ticking = false;
    const updateParallax = () => {
      const sy = scrollY;
      floaters.forEach((el, i) => {
        const speed = (i % 2 === 0 ? 0.04 : -0.035);
        el.style.transform = `translate3d(0, ${(Math.sin(sy * 0.002 + i) * 10 + (sy % 900) * speed).toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(updateParallax); ticking = true; }
    }, { passive: true });
  }
})();

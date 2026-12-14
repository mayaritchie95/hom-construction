// HOM Construction — interactions
(function () {
  var prefersReduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Enable animation styles only when motion is allowed.
  if (!prefersReduced) {
    document.documentElement.classList.add('js-anim');
  }

  // Year
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // --- Scroll reveals ---
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (!prefersReduced && 'IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px 4% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    // Fallback: show everything
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // --- Header elevates once the hero scrolls past ---
  var header = document.getElementById('site-header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 80) {
        header.classList.add('scrolled');
        header.classList.remove('header-overlay');
      } else {
        header.classList.remove('scrolled');
        header.classList.add('header-overlay');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Mobile nav
  var toggle = document.querySelector('.menu-toggle');
  var mnav = document.querySelector('.mobile-nav');
  if (toggle && mnav) {
    toggle.addEventListener('click', function () {
      var open = mnav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
      mnav.setAttribute('aria-hidden', !open);
    });
    mnav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mnav.classList.remove('open');
        toggle.setAttribute('aria-expanded', false);
      });
    });
  }

  // --- Formspree-powered forms (hero quick form + main contact form) ---
  // Both post to the same Formspree endpoint set in each form's `action`.
  // Replace YOUR_FORM_ID in the HTML with your real Formspree form ID.
  function wireForm(formId, successId) {
    var form = document.getElementById(formId);
    if (!form) return;
    var success = successId ? document.getElementById(successId) : null;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Custom email + phone validation (sets a friendly message, then native UI shows it)
      var emailField = form.querySelector('input[type="email"]');
      var phoneField = form.querySelector('input[type="tel"]');
      if (emailField) {
        var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        emailField.setCustomValidity(
          emailField.value && !emailRe.test(emailField.value.trim())
            ? 'Please enter a valid email address, e.g. name@example.com'
            : ''
        );
      }
      if (phoneField) {
        var digits = (phoneField.value || '').replace(/\D/g, '');
        phoneField.setCustomValidity(
          phoneField.value && (digits.length < 10 || digits.length > 11)
            ? 'Please enter a valid phone number (10 digits)'
            : ''
        );
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var submitBtn = form.querySelector('button[type="submit"]');
      var originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }

      var endpoint = form.getAttribute('action');
      // If the Formspree endpoint hasn't been set yet, just show success locally.
      if (!endpoint || endpoint.indexOf('YOUR_FORM_ID') !== -1) {
        showSuccess();
        return;
      }

      fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      }).then(function (res) {
        if (res.ok) {
          showSuccess();
        } else {
          res.json().then(function (data) {
            var msg = (data && data.errors)
              ? data.errors.map(function (x) { return x.message; }).join(', ')
              : 'Something went wrong. Please try again, or call us directly.';
            resetButton();
            alert(msg);
          }).catch(function () {
            resetButton();
            alert('Something went wrong. Please try again, or call us directly.');
          });
        }
      }).catch(function () {
        resetButton();
        alert('Network error. Please try again, or call us directly.');
      });

      function showSuccess() {
        if (success) {
          success.hidden = false;
          success.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        form.reset();
        if (submitBtn) submitBtn.textContent = 'Sent';
      }
      function resetButton() {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
      }
    });
  }

  // --- Alternating hero headline ---
  (function () {
    var phrases = document.querySelectorAll('.hero-rotator .hero-phrase');
    if (phrases.length < 2) return;
    var i = 0;
    setInterval(function () {
      phrases[i].classList.remove('is-active');
      i = (i + 1) % phrases.length;
      phrases[i].classList.add('is-active');
    }, 4500);
  })();

  // --- Gallery lightbox ---
  (function () {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var lbImg = document.getElementById('lbImg');
    var lbCap = document.getElementById('lbCaption');
    var items = Array.prototype.slice.call(document.querySelectorAll('.gallery-item'));
    if (!items.length) return;
    var figures = items.map(function (fig) {
      var img = fig.querySelector('img');
      var cap = fig.querySelector('figcaption');
      return { src: img ? img.src : '', alt: img ? img.alt : '', cap: cap ? cap.textContent : '' };
    });
    var current = 0;

    function show(i) {
      current = (i + figures.length) % figures.length;
      var f = figures[current];
      lbImg.src = f.src; lbImg.alt = f.alt; lbCap.textContent = f.cap;
    }
    function open(i) {
      show(i);
      lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    items.forEach(function (fig, i) {
      fig.setAttribute('role', 'button');
      fig.setAttribute('tabindex', '0');
      fig.addEventListener('click', function () { open(i); });
      fig.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });

    // Model floor-plan / interior thumbnails open in the same lightbox (single image, no prev/next)
    var singleMode = false;
    document.querySelectorAll('.model-thumb').forEach(function (btn) {
      btn.addEventListener('click', function () {
        singleMode = true;
        lbImg.src = btn.getAttribute('data-full');
        lbImg.alt = btn.getAttribute('data-cap') || '';
        lbCap.textContent = btn.getAttribute('data-cap') || '';
        lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        lb.classList.add('lb-single');
      });
    });

    document.getElementById('lbClose').addEventListener('click', function () { lb.classList.remove('lb-single'); singleMode = false; close(); });
    document.getElementById('lbPrev').addEventListener('click', function (e) { e.stopPropagation(); if (!singleMode) show(current - 1); });
    document.getElementById('lbNext').addEventListener('click', function (e) { e.stopPropagation(); if (!singleMode) show(current + 1); });
    function fullClose(){ lb.classList.remove('lb-single'); singleMode = false; close(); }
    lb.addEventListener('click', function (e) { if (e.target === lb) fullClose(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') fullClose();
      else if (!singleMode && e.key === 'ArrowLeft') show(current - 1);
      else if (!singleMode && e.key === 'ArrowRight') show(current + 1);
    });
  })();

  // --- Reviews carousel (auto-rotate, responsive, pause on hover) ---
  (function () {
    var track = document.getElementById('reviewsTrack');
    var dotsWrap = document.getElementById('reviewsDots');
    if (!track || !dotsWrap) return;
    var viewport = track.parentElement;
    var slides = Array.prototype.slice.call(track.children);
    var total = slides.length;
    var GAP = 22.4; // 1.4rem in px (approx; recalculated from computed style below)
    var page = 0, timer = null;

    function gapPx() {
      var g = parseFloat(getComputedStyle(track).gap);
      return isNaN(g) ? 22.4 : g;
    }
    function perView() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 980) return 2;
      return 3;
    }
    function pageCount() { return Math.ceil(total / perView()); }

    function sizeSlides() {
      var pv = perView();
      var gap = gapPx();
      var vpW = viewport.clientWidth;
      var slideW = (vpW - gap * (pv - 1)) / pv;
      slides.forEach(function (s) { s.style.flex = '0 0 ' + slideW + 'px'; s.style.width = slideW + 'px'; });
      return { slideW: slideW, gap: gap, pv: pv };
    }

    function render() {
      var m = sizeSlides();
      var n = pageCount();
      if (page >= n) page = n - 1;
      if (page < 0) page = 0;
      var step = (m.slideW + m.gap) * m.pv;
      track.style.transform = 'translateX(-' + (page * step) + 'px)';
      Array.prototype.forEach.call(dotsWrap.children, function (d, i) {
        d.classList.toggle('active', i === page);
      });
    }

    function buildDots() {
      dotsWrap.innerHTML = '';
      var n = pageCount();
      for (var i = 0; i < n; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Go to review set ' + (i + 1));
        (function (idx) { b.addEventListener('click', function () { page = idx; render(); restart(); }); })(i);
        dotsWrap.appendChild(b);
      }
    }

    function next() { page = (page + 1) % pageCount(); render(); }
    function start() { if (!prefersReduced) timer = setInterval(next, 5000); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    buildDots();
    render();
    start();

    viewport.addEventListener('mouseenter', stop);
    viewport.addEventListener('mouseleave', start);

    var rT;
    window.addEventListener('resize', function () {
      clearTimeout(rT);
      rT = setTimeout(function () { buildDots(); render(); }, 150);
    });
  })();

  // Clear custom validation messages as the user types
  document.querySelectorAll('input[type="email"], input[type="tel"]').forEach(function (el) {
    el.addEventListener('input', function () { el.setCustomValidity(''); });
  });


  // --- Matterport 3D tours open in an on-page viewer ---
  (function () {
    var modal = document.getElementById('tourModal');
    if (!modal) return;
    var frame = document.getElementById('tourFrame');
    var title = document.getElementById('tourTitle');
    var full = document.getElementById('tourFull');
    var closeBtn = document.getElementById('tourClose');
    var lastFocus = null;
    function open(url, name) {
      lastFocus = document.activeElement;
      var sep = url.indexOf('?') > -1 ? '&' : '?';
      frame.src = url + sep + 'play=1&qs=1';
      full.href = url;
      title.textContent = name || '3D Tour';
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }
    function close() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      frame.src = 'about:blank';
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll('a[data-tour]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let "open in new tab" still work
        e.preventDefault();
        var t = a.getAttribute('data-tour-title');
        var pm = document.getElementById('planModal');
        if (pm && pm.classList.contains('open')) { pm.classList.remove('open'); pm.setAttribute('aria-hidden', 'true'); }
        open(a.href, t ? t + ' \u00b7 3D Tour' : '3D Tour');
      });
    });
    closeBtn.addEventListener('click', close);
    full.addEventListener('click', function () { setTimeout(close, 50); });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
  })();


  // --- Floor plan viewer (captured from the Matterport scans) ---
  (function () {
    var modal = document.getElementById('planModal');
    if (!modal) return;
    var img = document.getElementById('planImg');
    var title = document.getElementById('planTitle');
    var tabs = document.getElementById('planTabs');
    var tourBtn = document.getElementById('planTour');
    var closeBtn = document.getElementById('planClose');
    var lastFocus = null, name = '';
    img.addEventListener('click', function () { img.classList.toggle('zoomed'); });
    function show(p, i) {
      img.classList.remove('zoomed');
      img.src = p.src;
      img.alt = name + ' floor plan, ' + p.label;
      [].forEach.call(tabs.children, function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    }
    function open(btn) {
      var plans = JSON.parse(btn.getAttribute('data-plans'));
      name = btn.getAttribute('data-plan-title');
      lastFocus = btn;
      title.textContent = name + ' \u00b7 Floor Plan';
      var note = document.getElementById('planNote');
      if (note) note.textContent = btn.getAttribute('data-plan-note') || 'Layout captured from the 3D scan. Not to scale.';
      var turl = btn.getAttribute('data-tour-url');
      tourBtn.hidden = !turl;
      if (turl) tourBtn.href = turl;
      tourBtn.setAttribute('data-tour-title', name);
      tabs.innerHTML = '';
      tabs.hidden = plans.length < 2;
      plans.forEach(function (p, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'plan-tab'; b.setAttribute('role', 'tab'); b.textContent = p.label;
        b.addEventListener('click', function () { show(p, i); });
        tabs.appendChild(b);
      });
      show(plans[0], 0);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }
    function close() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll('.tour-plan[data-plans]').forEach(function (b) {
      b.addEventListener('click', function () { open(b); });
    });
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
  })();


  // --- Past project albums (data in js/projects.js) ---
  (function () {
    var grid = document.getElementById('albums');
    var data = window.HOM_PROJECTS || [];
    if (!grid || !data.length) return;
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
    function facts(p) {
      var f = [];
      if (p.size) f.push(['Size', p.size]);
      if (p.year) f.push(['Completed', p.year]);
      if (p.cost) f.push(['Final cost', p.cost]);
      return f;
    }
    data.forEach(function (p, i) {
      var f = facts(p);
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'album-card';
      card.setAttribute('data-stagger', '');
      card.innerHTML =
        '<span class="album-cover"><img src="' + esc(p.cover) + '" alt="' + esc(p.title + ', ' + p.where) + '" loading="lazy">' +
        '<span class="album-badge">' + p.photos.length + ' photos</span>' +
        (p.status ? '<span class="album-status">' + esc(p.status) + '</span>' : '') + '</span>' +
        '<span class="album-info"><span class="album-type">' + esc(p.type) + '</span>' +
        '<span class="album-name">' + esc(p.title) + '</span>' +
        '<span class="album-where">' + esc(p.where) + '</span>' +
        (f.length ? '<span class="album-meta">' + f.map(function (x) { return '<span><em>' + esc(x[0]) + '</em> ' + esc(x[1]) + '</span>'; }).join('') + '</span>' : '') +
        '<span class="album-open">View album <span aria-hidden="true">&rarr;</span></span></span>';
      card.addEventListener('click', function () { open(i); });
      grid.appendChild(card);
    });

    var modal = document.getElementById('albumModal');
    var img = document.getElementById('albumImg');
    var title = document.getElementById('albumTitle');
    var sub = document.getElementById('albumSub');
    var count = document.getElementById('albumCount');
    var strip = document.getElementById('albumStrip');
    var factsEl = document.getElementById('albumFacts');
    var closeBtn = document.getElementById('albumClose');
    var cur = null, idx = 0, lastFocus = null;

    function show(k) {
      var ph = cur.photos;
      idx = (k + ph.length) % ph.length;
      img.src = ph[idx][0];
      img.alt = cur.title + ', ' + cur.where + (ph[idx][4] ? ', ' + ph[idx][4] : '') + ', photo ' + (idx + 1) + ' of ' + ph.length;
      count.innerHTML = (ph[idx][4] ? '<span class="album-cap">' + esc(ph[idx][4]) + ' \u00b7 </span>' : '') + (idx + 1) + ' / ' + ph.length;
      [].forEach.call(strip.children, function (t, n) {
        t.setAttribute('aria-selected', n === idx ? 'true' : 'false');
        if (n === idx) t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      });
      // preload neighbours
      [idx + 1, idx - 1].forEach(function (n) { var p = ph[(n + ph.length) % ph.length]; (new Image()).src = p[0]; });
    }
    function open(i) {
      cur = data[i];
      lastFocus = document.activeElement;
      title.textContent = cur.title;
      sub.textContent = cur.where + ' · ' + cur.type;
      var f = facts(cur);
      factsEl.innerHTML = f.map(function (x) { return '<span><em>' + esc(x[0]) + '</em>' + esc(x[1]) + '</span>'; }).join('') +
        (cur.cost && cur.cost_note ? '<span class="album-note">' + esc(cur.cost_note) + '</span>' : '') +
        (cur.tour ? '<a href="' + esc(cur.tour) + '" class="btn btn-sm" data-album-tour>Take the 3D tour</a>' : '') +
        '<a href="#contact" class="btn btn-sm btn-outline-light" data-album-close>Start a project like this</a>';
      strip.innerHTML = '';
      cur.photos.forEach(function (p, n) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'album-thumb'; b.setAttribute('role', 'option');
        b.setAttribute('aria-label', 'Photo ' + (n + 1));
        b.innerHTML = '<img src="' + esc(p[1]) + '" alt="" loading="lazy">';
        b.addEventListener('click', function () { show(n); });
        strip.appendChild(b);
      });
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      var startAt = cur.photos.findIndex(function (p) { return p[1] === cur.cover; });
      show(startAt < 0 ? 0 : startAt);
      closeBtn.focus();
    }
    function close() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      img.src = '';
      if (lastFocus) lastFocus.focus();
    }
    document.getElementById('albumPrev').addEventListener('click', function () { show(idx - 1); });
    document.getElementById('albumNext').addEventListener('click', function () { show(idx + 1); });
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
      if (e.target.closest('[data-album-close]')) close();
      var t = e.target.closest('[data-album-tour]');
      if (t) {
        e.preventDefault(); close();
        var proxy = document.querySelector('a[data-tour][href="' + t.getAttribute('href') + '"]');
        if (proxy) proxy.click(); else window.open(t.href, '_blank', 'noopener');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    var sx = null;
    img.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    img.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    });
  })();

  wireForm('leadForm', 'formSuccess');
  wireForm('heroForm', 'heroFormSuccess');
})();

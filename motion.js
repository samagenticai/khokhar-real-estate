/* Framer-Motion-inspired smooth scroll reveal & subtle parallax engine (vanilla JS, zero deps) */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* Auto-close mobile <details> navigation after tapping a section link */
  var mobileNav = document.querySelector('.mobile-nav');
  if (mobileNav) {
    mobileNav.querySelectorAll('nav a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.removeAttribute('open');
      });
    });
  }

  if (prefersReduced) {
    root.classList.remove('motion-ready');
    return;
  }

  root.classList.add('motion-ready');

  /* Assign subtle staggered delays to items inside [data-motion-group] containers */
  document.querySelectorAll('[data-motion-group]').forEach(function (group) {
    var step = parseInt(group.getAttribute('data-stagger') || '85', 10);
    var items = group.querySelectorAll('[data-motion-item]');
    items.forEach(function (item, idx) {
      var delay = Math.min(idx * step, 380);
      item.style.setProperty('--m-delay', delay + 'ms');
    });
  });

  function markDoneLater(el, waitMs) {
    window.setTimeout(function () {
      el.classList.add('motion-done');
    }, waitMs);
  }

  function reveal(el) {
    if (el.classList.contains('is-visible')) return;
    el.classList.add('is-visible');
    markDoneLater(el, 1150);
  }

  /* Trigger hero choreography cleanly on initial paint */
  var heroTargets = document.querySelectorAll('[data-motion-hero]');
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      heroTargets.forEach(function (el) {
        reveal(el);
      });
    });
  });

  /* Scroll-triggered reveals (once: true, restrained viewport threshold) */
  var revealNodes = Array.prototype.slice.call(
    document.querySelectorAll('[data-motion], [data-motion-group]')
  );

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            reveal(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -3% 0px'
      }
    );

    revealNodes.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        reveal(el);
      } else {
        io.observe(el);
      }
    });
  } else {
    revealNodes.forEach(reveal);
  }

  /* Scroll-linked progress hairline, header elevation & subtle text/hero drift */
  var header = document.querySelector('.site-header');
  var progressBar = document.querySelector('.scroll-progress');
  var heroPhoto = document.querySelector('.hero-photo');
  var heroSection = document.querySelector('.hero');
  var driftNodes = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-drift]'));
  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    var vh = window.innerHeight || 1;
    var docHeight = document.documentElement.scrollHeight - vh;

    /* 1. Hairline scroll progress indicator (Framer useScroll style) */
    if (progressBar && docHeight > 0) {
      var progress = Math.min(Math.max(y / docHeight, 0), 1);
      progressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }

    /* Guarantee footer/bottom elements reveal smoothly at page bottom */
    if (docHeight > 0 && y >= docHeight - 48) {
      revealNodes.forEach(reveal);
    }

    /* 2. Sticky header elevation on scroll */
    if (header) {
      header.classList.toggle('is-scrolled', y > 20);
    }

    /* 3. Subtle GPU depth parallax on hero backdrop */
    if (heroPhoto && heroSection && y < heroSection.offsetHeight + 120) {
      var heroShift = Math.min(y * 0.13, 48);
      heroPhoto.style.transform = 'translate3d(0,' + heroShift.toFixed(1) + 'px,0) scale(1.04)';
    }

    /* 4. Restrained scroll-linked vertical glide on headings & editorial text */
    var isCompact = window.innerWidth <= 680;
    driftNodes.forEach(function (el) {
      if (!el.classList.contains('is-visible')) return;
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > vh + 80) return;
      var centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      var maxShift = parseFloat(el.getAttribute('data-scroll-drift') || '10');
      if (isCompact) maxShift = maxShift * 0.55;
      var shift = Math.max(-maxShift, Math.min(maxShift, centerOffset * maxShift));
      el.style.setProperty('--scroll-y', shift.toFixed(2) + 'px');
    });
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick, { passive: true });
  onScrollFrame();
})();

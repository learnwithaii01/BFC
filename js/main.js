/* BFC — Baffa Food Center · Main JS
   Accessible navigation · Scroll reveal · Viewport-aware video playback · Card tilt */

'use strict';

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1. Navbar scroll state
     ---------------------------------------------------------- */
  const nav = document.getElementById('nav');

  function updateNav() {
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 40);
  }

  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();

  /* ----------------------------------------------------------
     2. Mobile navigation
     ---------------------------------------------------------- */
  const navToggle = document.getElementById('navToggle');
  const navMobile = document.getElementById('navMobile');

  function openMenu() {
    if (!navMobile || !navToggle) return;
    navMobile.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    const firstLink = navMobile.querySelector('a');
    if (firstLink) firstLink.focus();
  }

  function closeMenu(returnFocus = false) {
    if (!navMobile || !navToggle) return;
    navMobile.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    if (returnFocus) navToggle.focus();
  }

  if (navToggle && navMobile) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMobile.classList.contains('is-open');
      if (isOpen) closeMenu(false);
      else openMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMobile.classList.contains('is-open')) {
        closeMenu(true);
      }
    });

    navMobile.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    // Prevent the mobile menu remaining open after switching to desktop width.
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && navMobile.classList.contains('is-open')) {
        closeMenu(false);
      }
    }, { passive: true });
  }

  /* ----------------------------------------------------------
     3. Active desktop navigation link
     ---------------------------------------------------------- */
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const navLinks = document.querySelectorAll('.nav__link');

  function setActiveLink() {
    if (!sections.length || !navLinks.length) return;
    const marker = 130;
    let currentId = sections[0].id;

    for (const section of sections) {
      if (section.getBoundingClientRect().top <= marker) {
        currentId = section.id;
      }
    }

    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === `#${currentId}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', setActiveLink, { passive: true });
  window.addEventListener('resize', setActiveLink, { passive: true });
  setActiveLink();

  /* ----------------------------------------------------------
     4. Scroll reveal
     ---------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');

  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((element) => revealObserver.observe(element));
  } else {
    revealEls.forEach((element) => element.classList.add('in-view'));
  }

  /* ----------------------------------------------------------
     5. Video playback and fallback handling
     - Video is shown only after playback actually starts.
     - Hero video is prioritised.
     - Other videos are loaded only near the viewport.
     - Off-screen videos pause.
     - Fallback images remain visible if autoplay fails.
     ---------------------------------------------------------- */
  const videos = Array.from(document.querySelectorAll('video'));
  const activeVideos = new Set();

  videos.forEach((video) => {
    video.addEventListener('playing', () => {
      video.classList.add('is-playing');
    });

    video.addEventListener('error', () => {
      video.classList.remove('is-playing');
      video.hidden = true; // The separate fallback image remains visible.
    });
  });

  function loadLazyVideo(video) {
    if (video.dataset.requested === 'true') return;
    video.preload = 'auto';
    video.load();
    video.dataset.requested = 'true';
  }

  function tryPlay(video) {
    if (reducedMotion || document.hidden || video.hidden) return;

    const playResult = video.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {
        // Keep the fallback image visible when browser autoplay is blocked.
        video.classList.remove('is-playing');
      });
    }
  }

  if (reducedMotion) {
    videos.forEach((video) => {
      video.pause();
      video.removeAttribute('autoplay');
      video.classList.remove('is-playing');
    });
  } else if ('IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;

        if (entry.isIntersecting) {
          activeVideos.add(video);
          if (video.hasAttribute('data-lazy-video')) loadLazyVideo(video);
          tryPlay(video);
        } else {
          activeVideos.delete(video);
          video.pause();
        }
      });
    }, { threshold: 0.12, rootMargin: '120px 0px' });

    videos.forEach((video) => videoObserver.observe(video));

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        videos.forEach((video) => video.pause());
      } else {
        activeVideos.forEach(tryPlay);
      }
    });
  } else {
    // Fallback for older browsers: only the hero video is auto-started.
    const heroVideo = document.querySelector('.hero__video');
    if (heroVideo) tryPlay(heroVideo);
    // Lazy videos keep their static fallback images if IntersectionObserver is unavailable.
  }

  /* ----------------------------------------------------------
     6. Desktop-only subtle 3D card tilt
     ---------------------------------------------------------- */
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const tiltCards = document.querySelectorAll('[data-tilt]');

  if (finePointer && !reducedMotion) {
    tiltCards.forEach((card) => {
      let frameId = 0;

      card.addEventListener('mousemove', (event) => {
        if (frameId) return;

        frameId = window.requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) {
            frameId = 0;
            return;
          }

          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;
          const maxTilt = 4;

          card.style.setProperty('--ry', `${x * maxTilt}deg`);
          card.style.setProperty('--rx', `${-y * maxTilt}deg`);
          frameId = 0;
        });
      });

      card.addEventListener('mouseleave', () => {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
  }
})();

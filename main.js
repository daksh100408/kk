/* =====================================================================
   THE MUSEUM OF US — main.js
   Handles: room/camera navigation, dust particles, parallax, audio,
   easter eggs (owls + cat), reasons overlay, star field, envelope/letter,
   secret room unlock, ocean stats.
   ===================================================================== */

(function () {
  'use strict';

  /* ---------------------------------------------------------------
     EDIT ME: Across the Ocean stats
     --------------------------------------------------------------- */
  const OCEAN_STATS = {
    // Set the date you two started counting from (YYYY-MM-DD)
    startDate: '2023-01-01',
    distanceMiles: '8,000+'
  };

  /* ---------------------------------------------------------------
     EDIT ME: the six reasons — expand the text however you like
     --------------------------------------------------------------- */
  const REASONS = {
    1: { title: 'The way you listen', text: 'Replace with your own words about the way she listens — the full plaque text for this frame.' },
    2: { title: 'Your laugh, unfiltered', text: 'Replace with your own words about her laugh.' },
    3: { title: 'How gently you care', text: 'Replace with your own words about how she cares for people.' },
    4: { title: 'Your quiet strength', text: 'Replace with your own words about her quiet strength.' },
    5: { title: 'The way home follows you', text: 'Replace with your own words about how she feels like home.' },
    6: { title: 'Every ordinary Tuesday', text: 'Replace with your own words about the ordinary days that became your favorite ones.' }
  };

  /* ---------------------------------------------------------------
     EDIT ME: dream stars — add or remove as you like
     --------------------------------------------------------------- */
  const DREAMS = [
    'A quiet house somewhere with too many plants.',
    'Growing old enough to forget what we argued about.',
    'A trip we keep almost booking.',
    'Meeting each other\'s people, properly, in person.',
    'A dog. Maybe two.',
    'Sunday mornings with nowhere to be.',
    'A whole shelf of inside jokes nobody else understands.'
  ];

  const ROOM_ORDER = ['entrance','beginning','reasons','memories','silly','ocean','dreams','letter'];
  let currentIndex = 0;
  let foundOwls = new Set();
  const TOTAL_OWLS = 7;

  const world = document.getElementById('world');
  const navArrowPrev = document.getElementById('nav-prev');
  const navArrowNext = document.getElementById('nav-next');
  const galleryNav = document.getElementById('gallery-nav');
  const cameraTransition = document.getElementById('camera-transition');

  /* ---------------------------------------------------------------
     CAMERA / ROOM NAVIGATION
     --------------------------------------------------------------- */
  function goToRoom(index, { silent } = {}) {
    if (index < 0 || index >= ROOM_ORDER.length) return;
    currentIndex = index;

    if (!silent) {
      cameraTransition.classList.add('active');
    }

    setTimeout(() => {
      world.style.transform = `translateX(-${index * 100}vw)`;
      updateNavState();
    }, silent ? 0 : 180);

    setTimeout(() => {
      cameraTransition.classList.remove('active');
    }, silent ? 0 : 700);

    navArrowPrev.hidden = index === 0;
    navArrowNext.hidden = index === ROOM_ORDER.length - 1;
  }

  function updateNavState() {
    const items = galleryNav.querySelectorAll('li');
    items.forEach((li) => {
      li.classList.toggle('active', li.dataset.room === ROOM_ORDER[currentIndex]);
    });
  }

  navArrowPrev.addEventListener('click', () => goToRoom(currentIndex - 1));
  navArrowNext.addEventListener('click', () => goToRoom(currentIndex + 1));

  galleryNav.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    const idx = ROOM_ORDER.indexOf(li.dataset.room);
    if (idx > -1) goToRoom(idx);
  });

  document.addEventListener('keydown', (e) => {
    if (galleryNav.classList.contains('visible')) {
      if (e.key === 'ArrowRight') goToRoom(currentIndex + 1);
      if (e.key === 'ArrowLeft') goToRoom(currentIndex - 1);
    }
  });

  // basic swipe support
  let touchStartX = null;
  document.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; });
  document.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 60 && galleryNav.classList.contains('visible')) {
      goToRoom(currentIndex + (dx < 0 ? 1 : -1));
    }
    touchStartX = null;
  });

  /* ---------------------------------------------------------------
     ENTRANCE SEQUENCE
     --------------------------------------------------------------- */
  const beginBtn = document.getElementById('begin-tour-btn');
  const doors = document.getElementById('museum-doors');

  beginBtn.addEventListener('click', () => {
    beginBtn.disabled = true;
    doors.classList.add('opening');
    tryPlayAmbience();

    setTimeout(() => {
      galleryNav.classList.add('visible');
      goToRoom(1);
    }, 1300);
  });

  /* ---------------------------------------------------------------
     DUST PARTICLES (canvas, ambient across whole site)
     --------------------------------------------------------------- */
  const canvas = document.getElementById('dust-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function initParticles() {
    particles = [];
    const count = Math.min(60, Math.floor((window.innerWidth * window.innerHeight) / 22000));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.4 + 0.3,
        speedY: Math.random() * 0.15 + 0.03,
        drift: Math.random() * 0.4 - 0.2,
        alpha: Math.random() * 0.5 + 0.1
      });
    }
  }
  initParticles();
  window.addEventListener('resize', initParticles);

  function drawParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#F4EDE4';
    particles.forEach((p) => {
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      p.y -= p.speedY;
      p.x += p.drift * 0.05;
      if (p.y < -5) { p.y = canvas.height + 5; p.x = Math.random() * canvas.width; }
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(drawParticles);
  }
  requestAnimationFrame(drawParticles);

  /* ---------------------------------------------------------------
     MOUSE PARALLAX — subtle camera drift on the active room
     --------------------------------------------------------------- */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion) {
    document.addEventListener('mousemove', (e) => {
      const relX = (e.clientX / window.innerWidth - 0.5) * 2;
      const relY = (e.clientY / window.innerHeight - 0.5) * 2;
      const activeRoom = document.querySelectorAll('.room')[currentIndex];
      if (!activeRoom) return;
      const backdrop = activeRoom.querySelector('.room-backdrop');
      const inner = activeRoom.querySelector('.room-inner');
      if (backdrop) backdrop.style.transform = `translate(${relX * 6}px, ${relY * 4}px) scale(1.03)`;
      if (inner) inner.style.transform = `translate(${relX * -4}px, ${relY * -2}px)`;
    });
  }

  /* ---------------------------------------------------------------
     AUDIO TOGGLE
     --------------------------------------------------------------- */
  const audioEl = document.getElementById('museum-ambience');
  const audioBtn = document.getElementById('audio-toggle');
  const audioLabel = audioBtn.querySelector('.audio-label');
  let audioPlaying = false;

  function tryPlayAmbience() {
    if (audioPlaying) return;
    audioEl.volume = 0.28;
    audioEl.play().then(() => {
      audioPlaying = true;
      audioBtn.classList.add('playing');
      audioLabel.textContent = 'Pause Museum Ambience';
    }).catch(() => {
      // Autoplay may be blocked or file missing — that's fine, user can press the button.
    });
  }

  audioBtn.addEventListener('click', () => {
    if (audioPlaying) {
      audioEl.pause();
      audioPlaying = false;
      audioBtn.classList.remove('playing');
      audioLabel.textContent = 'Play Museum Ambience';
    } else {
      tryPlayAmbience();
    }
  });

  /* ---------------------------------------------------------------
     REASONS OVERLAY (Gallery II)
     --------------------------------------------------------------- */
  const reasonOverlay = document.getElementById('reason-overlay');
  const reasonNumberEl = document.getElementById('reason-overlay-number');
  const reasonTitleEl = document.getElementById('reason-overlay-title');
  const reasonTextEl = document.getElementById('reason-overlay-text');

  document.querySelectorAll('.reason-frame').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.reason;
      const data = REASONS[id];
      if (!data) return;
      reasonNumberEl.textContent = String(id).padStart(2, '0');
      reasonTitleEl.textContent = data.title;
      reasonTextEl.textContent = data.text;
      reasonOverlay.classList.add('visible');
    });
  });
  document.getElementById('reason-close').addEventListener('click', () => reasonOverlay.classList.remove('visible'));
  reasonOverlay.addEventListener('click', (e) => { if (e.target === reasonOverlay) reasonOverlay.classList.remove('visible'); });

  /* ---------------------------------------------------------------
     DREAM STARS (Gallery VI)
     --------------------------------------------------------------- */
  const starField = document.getElementById('star-field');
  const starOverlay = document.getElementById('star-overlay');
  const starTextEl = document.getElementById('star-overlay-text');

  DREAMS.forEach((dream, i) => {
    const star = document.createElement('button');
    star.className = 'star';
    star.setAttribute('aria-label', 'A star holding a dream');
    star.style.left = (6 + Math.random() * 88) + '%';
    star.style.top = (6 + Math.random() * 82) + '%';
    star.style.animationDelay = (Math.random() * 3) + 's';
    star.addEventListener('click', () => {
      starTextEl.textContent = dream;
      starOverlay.classList.add('visible');
    });
    starField.appendChild(star);
  });
  document.getElementById('star-close').addEventListener('click', () => starOverlay.classList.remove('visible'));
  starOverlay.addEventListener('click', (e) => { if (e.target === starOverlay) starOverlay.classList.remove('visible'); });

  /* ---------------------------------------------------------------
     THE LETTER (Gallery VII)
     --------------------------------------------------------------- */
  const envelope = document.getElementById('envelope');
  const letterHint = document.getElementById('letter-hint');
  const letterPaper = document.getElementById('letter-paper');
  const letterEnding = document.getElementById('letter-ending');
  const nextExhibitBtn = document.getElementById('next-exhibit-btn');
  const comingSoon = document.getElementById('coming-soon');

  envelope.addEventListener('click', () => {
    if (envelope.classList.contains('open')) return;
    envelope.classList.add('open');
    letterHint.style.opacity = '0';
    setTimeout(() => {
      letterPaper.hidden = false;
      letterEnding.hidden = false;
    }, 900);
  });

  nextExhibitBtn.addEventListener('click', () => {
    comingSoon.hidden = false;
    nextExhibitBtn.style.display = 'none';
  });

  /* ---------------------------------------------------------------
     ACROSS THE OCEAN — stats
     --------------------------------------------------------------- */
  (function fillOceanStats() {
    const distEl = document.getElementById('stat-distance');
    const daysEl = document.getElementById('stat-days');
    if (distEl) distEl.textContent = OCEAN_STATS.distanceMiles;
    if (daysEl) {
      const start = new Date(OCEAN_STATS.startDate);
      const now = new Date();
      const diffDays = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
      daysEl.textContent = isNaN(diffDays) ? '—' : diffDays.toLocaleString();
    }
  })();

  /* ---------------------------------------------------------------
     EASTER EGGS: owls
     --------------------------------------------------------------- */
  const owlCounterEl = document.getElementById('owl-counter');
  const owlCountText = document.getElementById('owl-count-text');

  document.querySelectorAll('.owl-egg').forEach((owl) => {
    owl.addEventListener('click', () => {
      const id = owl.dataset.owl;
      if (foundOwls.has(id)) return;
      foundOwls.add(id);
      owl.classList.add('found');
      owlCounterEl.hidden = false;
      owlCountText.textContent = `${foundOwls.size} / ${TOTAL_OWLS} owls found`;
      owlCounterEl.classList.remove('pulse');
      void owlCounterEl.offsetWidth; // restart animation
      owlCounterEl.classList.add('pulse');

      if (foundOwls.size >= TOTAL_OWLS) {
        unlockSecretRoom();
      }
    });
  });

  function unlockSecretRoom() {
    const secretRoom = document.getElementById('room-secret');
    if (secretRoom.classList.contains('unlocked')) return;
    secretRoom.classList.add('unlocked');
    ROOM_ORDER.push('secret');

    // add nav entry
    const li = document.createElement('li');
    li.dataset.room = 'secret';
    li.innerHTML = '<span class="nav-dot"></span><span class="nav-label">A Hidden Room</span>';
    galleryNav.querySelector('ul').appendChild(li);

    setTimeout(() => {
      alert('You found every owl. A hidden room has opened at the end of the museum.');
    }, 300);
  }

  /* ---------------------------------------------------------------
     EASTER EGG: sleeping cat
     --------------------------------------------------------------- */
  document.querySelectorAll('.sleeping-cat').forEach((cat) => {
    cat.addEventListener('click', () => {
      cat.classList.remove('purring');
      void cat.offsetWidth;
      cat.classList.add('purring');
    });
  });

  /* ---------------------------------------------------------------
     INIT
     --------------------------------------------------------------- */
  updateNavState();
  navArrowPrev.hidden = true;
})();

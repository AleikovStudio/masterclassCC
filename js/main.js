/**
 * Chase AI — Main interactions
 * Nav · Mobile menu · Scroll reveal · Custom cursor · Form
 */
(function () {
  'use strict';

  // ── CUSTOM CURSOR ────────────────────────────────────────────
  var cursor = document.querySelector('.cursor');

  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cursorX = 0;
    var cursorY = 0;
    var cursorVisible = false;

    document.addEventListener('mousemove', function (e) {
      cursorX = e.clientX;
      cursorY = e.clientY;
      cursor.style.left = cursorX + 'px';
      cursor.style.top  = cursorY + 'px';

      if (!cursorVisible) {
        cursor.classList.add('visible');
        cursorVisible = true;
      }
    });

    document.addEventListener('mouseleave', function () {
      cursor.classList.remove('visible');
      cursorVisible = false;
    });

    // Expand on interactive elements
    var interactives = document.querySelectorAll('a, button, input, textarea, [role="button"]');
    interactives.forEach(function (el) {
      el.addEventListener('mouseenter', function () { cursor.classList.add('expand'); });
      el.addEventListener('mouseleave', function () { cursor.classList.remove('expand'); });
    });
  }

  // ── NAV SCROLL STATE ─────────────────────────────────────────
  const nav = document.getElementById('nav');

  function updateNav() {
    if (window.scrollY > 56) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  }

  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav(); // run on load in case page is pre-scrolled

  // ── SMOOTH SCROLL ────────────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const id = this.getAttribute('href');
      if (id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();

      const navHeight = nav.offsetHeight;
      const top = target.getBoundingClientRect().top + window.scrollY - navHeight;
      window.scrollTo({ top: top, behavior: 'smooth' });

      // Close mobile menu if open
      closeMobileMenu();
    });
  });

  // ── MOBILE MENU ──────────────────────────────────────────────
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');

  function closeMobileMenu() {
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
  }

  hamburger.addEventListener('click', function () {
    const isOpen = mobileMenu.classList.contains('open');
    if (isOpen) {
      closeMobileMenu();
    } else {
      hamburger.classList.add('open');
      hamburger.setAttribute('aria-expanded', 'true');
      mobileMenu.classList.add('open');
      mobileMenu.setAttribute('aria-hidden', 'false');
    }
  });

  // Close on outside click
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) {
      closeMobileMenu();
    }
  });

  // ── SCROLL REVEAL ────────────────────────────────────────────
  var revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);

            // Clear stagger delay after animation so hover states aren't delayed
            setTimeout(function () {
              entry.target.style.transitionDelay = '0s';
            }, 1100);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    // Fallback for old browsers
    revealEls.forEach(function (el) {
      el.classList.add('visible');
    });
  }

  // ── CONTACT FORM ─────────────────────────────────────────────
  var form       = document.getElementById('contact-form');
  var successEl  = document.getElementById('form-success');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;

      var nameInput    = document.getElementById('name');
      var emailInput   = document.getElementById('email');
      var messageInput = document.getElementById('message');
      var nameError    = document.getElementById('name-error');
      var emailError   = document.getElementById('email-error');
      var messageError = document.getElementById('message-error');

      // Reset errors
      [nameInput, emailInput, messageInput].forEach(function (el) {
        el.classList.remove('error');
      });
      [nameError, emailError, messageError].forEach(function (el) {
        el.classList.remove('visible');
      });

      // Validate
      if (!nameInput.value.trim()) {
        nameInput.classList.add('error');
        nameError.classList.add('visible');
        valid = false;
      }

      var emailVal = emailInput.value.trim();
      var emailRe  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailVal || !emailRe.test(emailVal)) {
        emailInput.classList.add('error');
        emailError.classList.add('visible');
        valid = false;
      }

      if (!messageInput.value.trim()) {
        messageInput.classList.add('error');
        messageError.classList.add('visible');
        valid = false;
      }

      if (!valid) return;

      var submitBtn = form.querySelector('.btn-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      // ── POST to Supabase Edge Function ──────────────────────────────────
      // Replace <YOUR-PROJECT-REF> with your Supabase project reference ID
      var EDGE_URL = 'https://<YOUR-PROJECT-REF>.supabase.co/functions/v1/contact';

      fetch(EDGE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:    nameInput.value.trim(),
          email:   emailInput.value.trim(),
          message: messageInput.value.trim(),
        }),
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data.success) {
            form.style.opacity = '0';
            form.style.transition = 'opacity 0.3s ease';
            setTimeout(function () {
              form.style.display = 'none';
              successEl.style.display = 'block';
              setTimeout(function () {
                successEl.classList.add('visible', 'shown');
              }, 20);
            }, 300);
          } else {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send It →';
            nameError.textContent = data.error || 'Something went wrong. Please try again.';
            nameError.classList.add('visible');
          }
        })
        .catch(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send It →';
          nameError.textContent = 'Network error — please check your connection and try again.';
          nameError.classList.add('visible');
        });
    });

    // Clear individual field errors on input
    ['name', 'email', 'message'].forEach(function (id) {
      var el = document.getElementById(id);
      var errEl = document.getElementById(id + '-error');
      if (el && errEl) {
        el.addEventListener('input', function () {
          el.classList.remove('error');
          errEl.classList.remove('visible');
        });
      }
    });
  }

})();

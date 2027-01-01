/* ==========================================================================
   Neon Rope Light landing page interactions
   No dependencies. Orders are posted to the Google Apps Script web app in
   SETTINGS.orderWebhook, which saves them to the private orders sheet and
   emails the team. Instagram and email stay available as alternatives.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Store settings: edit these values to change prices, packs, delivery,
     Instagram handle or email
     ------------------------------------------------------------------------ */
  var SETTINGS = {
    instagram: 'yoyosdevices',
    email: 'yoyosdevices@gmail.com',
    /* Google Apps Script web app (google-apps-script/Code.gs) that saves each
       order to the orders sheet and emails the team. Replace this with your
       own /exec URL if you deploy your own copy of the script. */
    orderWebhook: 'https://script.google.com/macros/s/AKfycbwsfkMfXuQ-J1Vhc_aFmpIEbHCbX9pdrQZ5yfNYMqEnr29tf3h_KzNPQtMwt11zvVfAvQ/exec',
    orderTimeoutMs: 15000,
    currency: '₦',
    packs: {
      1: { qty: 1, name: '1 Kit', desc: 'One room glow-up', price: 20000 },
      3: { qty: 3, name: '3 Kits', desc: 'Whole-house glow', price: 55000 }
    },
    /* Delivery is free in Kano (pay on delivery). Other states pay this flat fee. */
    delivery: {
      homeState: 'Kano',
      homeFee: 0,
      otherFee: 5000
    },
    paletteMap: {
      aurora: { c1: '#24f0e4', c2: '#4d8dff', c3: '#8b5cff', c4: '#ff3ebf', label: 'Aurora' },
      sunset: { c1: '#ffb347', c2: '#ff7a59', c3: '#ff3e9d', c4: '#ff3ebf', label: 'Sunset' },
      candy: { c1: '#ff5cc8', c2: '#a66cff', c3: '#5ce1ff', c4: '#8b5cff', label: 'Candy' },
      lime: { c1: '#c6ff4a', c2: '#24f0e4', c3: '#38bdf8', c4: '#c6ff4a', label: 'Lime' },
      ice: { c1: '#7fe9ff', c2: '#4d8dff', c3: '#e9f7ff', c4: '#7fe9ff', label: 'Ice' }
    }
  };

  /* ------------------------------------------------------------------------
     Pure helpers (also exposed on window.YoyosNeon for testing / reuse)
     ------------------------------------------------------------------------ */
  function formatNaira(amount) {
    var n = Math.round(Number(amount) || 0);
    return SETTINGS.currency + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function normalisePhone(raw) {
    var digits = String(raw == null ? '' : raw).replace(/[^\d+]/g, '');
    if (digits.charAt(0) === '+') {
      digits = digits.slice(1);
    }
    if (digits.indexOf('234') === 0 && digits.length === 13) {
      digits = '0' + digits.slice(3);
    }
    return digits;
  }

  function isValidNigerianMobile(raw) {
    return /^0[789][01]\d{8}$/.test(normalisePhone(raw));
  }

  function formatPhoneForMessage(local) {
    var p = normalisePhone(local);
    if (!/^0\d{10}$/.test(p)) return String(local || '').trim();
    return p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7);
  }

  function getPack(packValue) {
    var key = String(Number(packValue) || 1);
    return SETTINGS.packs[key] || SETTINGS.packs['1'];
  }

  function getPackKey(packValue) {
    var key = String(Number(packValue) || 1);
    return SETTINGS.packs[key] ? key : '1';
  }

  function reference() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    var values = null;
    if (window.crypto && window.crypto.getRandomValues) {
      values = new Uint32Array(6);
      window.crypto.getRandomValues(values);
    }
    for (var i = 0; i < 6; i++) {
      var n = values ? values[i] : Math.floor(Math.random() * 4294967296);
      out += chars.charAt(n % chars.length);
    }
    return 'NR-' + out;
  }

  function cleanLine(value, max) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max || 300);
  }

  function isHomeState(state) {
    return cleanLine(state, 40) === SETTINGS.delivery.homeState;
  }

  /* Delivery is free in Kano. Every other state pays the flat fee. */
  function getDeliveryFee(state) {
    var s = cleanLine(state, 40);
    if (!s) return 0;
    return isHomeState(s) ? SETTINGS.delivery.homeFee : SETTINGS.delivery.otherFee;
  }

  function getTotal(packValue, state) {
    return getPack(packValue).price + getDeliveryFee(state);
  }

  /* Validates the order form fields and returns { valid, errors, firstInvalid, order } */
  function validateOrder(values) {
    var v = values || {};
    var errors = {};
    var name = cleanLine(v.name, 70);
    var phoneRaw = String(v.phone == null ? '' : v.phone).trim();
    var address = cleanLine(v.address, 220);
    var city = cleanLine(v.city, 60);
    var state = cleanLine(v.state, 40);
    var notes = cleanLine(v.notes, 240);

    if (name.length < 2) {
      errors.name = 'Please enter your full name.';
    }
    if (!phoneRaw) {
      errors.phone = 'Please enter your phone number.';
    } else if (!isValidNigerianMobile(phoneRaw)) {
      errors.phone = 'Enter a valid Nigerian mobile number, for example 0803 123 4567.';
    }
    if (address.length < 8) {
      errors.address = 'Please enter your full delivery address, including a landmark if it helps.';
    }
    if (city.length < 2) {
      errors.city = 'Please enter your city or area.';
    }
    if (!state) {
      errors.state = 'Please select your state.';
    }
    if (!v.consent) {
      errors.consent = 'Please tick the box so we can contact you about this order.';
    }

    var orderFields = ['name', 'phone', 'address', 'city', 'state', 'consent'];
    var firstInvalid = null;
    for (var i = 0; i < orderFields.length; i++) {
      if (errors[orderFields[i]]) {
        firstInvalid = orderFields[i];
        break;
      }
    }

    var packKey = getPackKey(v.pack);
    var pack = SETTINGS.packs[packKey];
    var home = isHomeState(state);
    var paymentChoice = cleanLine(v.payment, 30);
    /* Pay on delivery is offered in Kano only. Other states pay by bank transfer. */
    var payment;
    if (!state) payment = paymentChoice === 'Bank transfer' ? 'Bank transfer' : 'Pay on delivery';
    else if (home) payment = paymentChoice === 'Bank transfer' ? 'Bank transfer' : 'Pay on delivery';
    else payment = 'Bank transfer';
    var deliveryFee = state ? getDeliveryFee(state) : 0;

    return {
      valid: !firstInvalid,
      errors: errors,
      firstInvalid: firstInvalid,
      order: {
        packKey: packKey,
        pack: pack,
        name: name,
        phone: normalisePhone(phoneRaw),
        phoneDisplay: formatPhoneForMessage(phoneRaw),
        address: address,
        city: city,
        state: state,
        homeState: home,
        payment: payment,
        deliveryFee: deliveryFee,
        total: pack.price + deliveryFee,
        notes: notes
      }
    };
  }

  function buildOrderMessage(order, ref) {
    var pack = order.pack || getPack(order.packKey);
    var subtotal = formatNaira(pack.price);
    var state = cleanLine(order.state, 40);
    var fee = state ? getDeliveryFee(state) : null;
    var total = pack.price + (fee || 0);
    var deliveryText = fee === null ? 'To be confirmed' : (fee === 0 ? 'Free' : formatNaira(fee));
    var lines = [
      'Hello Yoyos Devices, I want to order the Neon Rope Light.',
      '',
      'Order ref: ' + ref,
      'Pack: ' + pack.name + ' (' + subtotal + ')',
      'Quantity: ' + pack.qty + (pack.qty === 1 ? ' kit' : ' kits'),
      'Subtotal: ' + subtotal,
      'Delivery' + (state ? ' (' + state + ')' : '') + ': ' + deliveryText,
      'Total: ' + formatNaira(total),
      '',
      'Name: ' + order.name,
      'Phone: ' + (order.phoneDisplay || formatPhoneForMessage(order.phone)),
      'Delivery address: ' + order.address,
      'City / Area: ' + order.city,
      'State: ' + state,
      'Payment: ' + order.payment
    ];
    if (order.notes) {
      lines.push('Notes: ' + order.notes);
    }
    lines.push('');
    if (order.payment === 'Bank transfer') {
      lines.push('Please send the bank account details so I can pay. Thank you.');
    } else {
      lines.push('Please confirm my order and delivery time. Thank you.');
    }
    return lines.join('\n');
  }

  /* Fields posted to the Apps Script webhook (doPost). The script validates
     them again and recomputes the totals, so the server is the source of truth. */
  function buildOrderPayload(order, ref, page, extra) {
    var pack = order.pack || getPack(order.packKey);
    return {
      action: 'order',
      ref: ref,
      name: order.name,
      phone: order.phone,
      address: order.address,
      city: order.city,
      state: order.state,
      pack: order.packKey || getPackKey(pack.qty),
      payment: order.payment,
      notes: order.notes || '',
      consent: 'yes',
      page: page || '',
      /* Honeypot: visitors never see or fill this field. */
      website: (extra && extra.website) || ''
    };
  }

  /* ---------- Contact links (Instagram alternative, email as backup) ---------- */
  function instagramProfileUrl() {
    return 'https://www.instagram.com/' + SETTINGS.instagram + '/';
  }

  /* ig.me opens the Instagram app chat directly on phones. It is mobile only. */
  function instagramDmUrl() {
    return 'https://ig.me/m/' + SETTINGS.instagram;
  }

  function buildInstagramUrl() {
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    var mobile = /Android|iPhone|iPad|iPod|IEMobile|Mobile/i.test(ua);
    return mobile ? instagramDmUrl() : instagramProfileUrl();
  }

  function buildEmailUrl(message, ref) {
    var subject = 'Neon Rope Light order' + (ref ? ' ' + ref : '');
    return 'mailto:' + SETTINGS.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message || '');
  }

  var api = {
    SETTINGS: SETTINGS,
    formatNaira: formatNaira,
    normalisePhone: normalisePhone,
    isValidNigerianMobile: isValidNigerianMobile,
    formatPhoneForMessage: formatPhoneForMessage,
    getPack: getPack,
    getDeliveryFee: getDeliveryFee,
    getTotal: getTotal,
    isHomeState: isHomeState,
    reference: reference,
    validateOrder: validateOrder,
    buildOrderMessage: buildOrderMessage,
    buildOrderPayload: buildOrderPayload,
    instagramProfileUrl: instagramProfileUrl,
    instagramDmUrl: instagramDmUrl,
    buildInstagramUrl: buildInstagramUrl,
    buildEmailUrl: buildEmailUrl
  };
  window.YoyosNeon = api;

  /* ------------------------------------------------------------------------
     DOM boot
     ------------------------------------------------------------------------ */
  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  function $(selector, root) { return (root || document).querySelector(selector); }
  function $all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
  function on(el, type, handler, options) { if (el) el.addEventListener(type, handler, options || false); }
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Meta Pixel wrapper: safe when the pixel is blocked, never blocks checkout */
  function track(event, params) {
    try {
      if (typeof window.fbq === 'function') {
        if (params) window.fbq('track', event, params);
        else window.fbq('track', event);
      }
    } catch (err) { /* tracking must never break the page */ }
  }

  ready(function () {
    initYear();
    initHeader();
    initReveal();
    initStudio();
    initVideos();
    initFaq();
    initCheckout();
    initMobileBar();
    initTracking();
  });

  function initYear() {
    var y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  /* ---------- Sticky header state ---------- */
  function initHeader() {
    var head = $('#siteHead');
    if (!head) return;
    var ticking = false;
    function update() {
      ticking = false;
      head.classList.toggle('scrolled', (window.pageYOffset || document.documentElement.scrollTop || 0) > 10);
    }
    on(window, 'scroll', function () {
      if (!ticking) {
        ticking = true;
        if (window.requestAnimationFrame) window.requestAnimationFrame(update);
        else update();
      }
    }, { passive: true });
    update();
  }

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    var items = $all('[data-reveal]');
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
    /* Safety net: never leave content invisible if the observer misbehaves */
    window.setTimeout(function () {
      items.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight) el.classList.add('in');
      });
    }, 1200);
  }

  /* ---------- Colour studio (palettes + music beat) ---------- */
  function initStudio() {
    var stage = $('#studioStage');
    if (!stage) return;
    var palettes = $all('.palette[data-palette]');
    var beat = $('#beatToggle');

    palettes.forEach(function (btn) {
      on(btn, 'click', function () {
        var name = btn.getAttribute('data-palette');
        var p = SETTINGS.paletteMap[name];
        if (!p) return;
        stage.style.setProperty('--c1', p.c1);
        stage.style.setProperty('--c2', p.c2);
        stage.style.setProperty('--c3', p.c3);
        stage.style.setProperty('--c4', p.c4);
        palettes.forEach(function (other) {
          var active = other === btn;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        stage.setAttribute('aria-label', 'Preview of the Neon Rope Light on a wall in the ' + p.label + ' palette');
        stage.setAttribute('data-palette', name);
      });
    });
    stage.setAttribute('data-palette', 'aurora');

    if (beat) {
      on(beat, 'click', function () {
        var next = beat.getAttribute('aria-checked') !== 'true';
        beat.setAttribute('aria-checked', next ? 'true' : 'false');
        stage.classList.toggle('is-beating', next);
      });
    }
  }

  /* ---------- Demo videos: load and play only on tap ---------- */
  function initVideos() {
    var cards = $all('.video-card');
    if (!cards.length) return;

    function pauseAll(except) {
      cards.forEach(function (card) {
        if (card === except) return;
        var v = $('.demo-video', card);
        if (v && !v.paused) v.pause();
        card.classList.remove('is-playing');
      });
    }

    cards.forEach(function (card) {
      var video = $('.demo-video', card);
      var playBtn = $('.video-play', card);
      if (!video) return;
      var small = playBtn ? $('.play-text small', playBtn) : null;
      var smallDefault = small ? small.textContent : '';

      function start() {
        if (!video.getAttribute('src')) {
          var source = video.getAttribute('data-src');
          if (!source) return;
          video.setAttribute('src', source);
          video.load();
        }
        pauseAll(card);
        card.classList.add('is-playing');
        var promise = video.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(function () {
            card.classList.remove('is-playing');
            if (small) small.textContent = 'Tap to try again';
          });
        }
      }

      on(playBtn, 'click', function (event) {
        event.preventDefault();
        start();
      });

      on(video, 'click', function () {
        if (!video.getAttribute('src')) { start(); return; }
        if (video.paused) {
          start();
        } else {
          video.pause();
          card.classList.remove('is-playing');
          if (small) small.textContent = 'Tap to resume';
        }
      });

      on(video, 'play', function () {
        if (small && small.textContent !== smallDefault) small.textContent = smallDefault;
      });

      on(video, 'error', function () {
        card.classList.remove('is-playing');
        if (small) small.textContent = 'Video could not load. Tap to retry';
      });
    });
  }

  /* ---------- FAQ: one answer open at a time ---------- */
  function initFaq() {
    var lists = $all('.faq-list');
    lists.forEach(function (list) {
      on(list, 'toggle', function (event) {
        var opened = event.target;
        if (!opened || opened.tagName !== 'DETAILS' || !opened.open) return;
        $all('details', list).forEach(function (d) {
          if (d !== opened) d.open = false;
        });
      }, true);
    });
  }

  /* ---------- Checkout: pack sync, delivery, validation, order webhook ---------- */
  function initCheckout() {
    var form = $('#orderForm');
    if (!form) return;

    var packInputs = $all('input[name="pack"]');
    var packLabels = $all('.pack');
    var stateSelect = form.elements['state'];
    var payPodOpt = $('#payPodOpt');
    var payGrid = $('#payGrid');
    var payPod = $('#payPod');
    var payBank = $('#payBank');
    var payHint = $('#payHint');
    var sumName = $('#sumName');
    var sumDesc = $('#sumDesc');
    var sumPrice = $('#sumPrice');
    var sumSubtotal = $('#sumSubtotal');
    var sumDeliveryLabel = $('#sumDeliveryLabel');
    var sumDelivery = $('#sumDelivery');
    var sumTotal = $('#sumTotal');
    var btnPrice = $('#btnPrice');
    var barPrice = $('#mobileBarPrice');
    var submitBtn = $('#submitBtn');
    var submitLabel = $('#submitLabel');
    var igOrderBtn = $('#igOrderBtn');
    var status = $('#orderStatus');
    var statusIcon = $('#statusIcon');
    var statusTitle = $('#statusTitle');
    var statusText = $('#statusText');
    var igFallback = $('#igFallback');
    var emailFallback = $('#emailFallback');
    var copyBtn = $('#copyOrder');
    var copyArea = $('#orderCopyText');
    var errorBox = $('#formError');
    var honeypot = form.elements['website'];

    /* Order confirmation popup */
    var modal = $('#orderModal');
    var modalCard = $('#orderModalCard');
    var modalDone = $('#orderModalDone');
    var modalName = $('#modalName');
    var modalPhone = $('#modalPhone');
    var modalRef = $('#modalRef');
    var modalPack = $('#modalPack');
    var modalDeliveryLabel = $('#modalDeliveryLabel');
    var modalDelivery = $('#modalDelivery');
    var modalPayment = $('#modalPayment');
    var modalTotal = $('#modalTotal');
    var modalNext = $('#modalNext');

    var currentPackKey = '1';
    var lastOrder = null;
    var attemptRef = null;
    var submitting = false;
    var modalOpen = false;
    var lastFocused = null;

    function setText(el, value) { if (el) el.textContent = value; }

    function selectedPackValue() {
      var checked = packInputs.filter(function (i) { return i.checked; })[0];
      return checked ? checked.value : '1';
    }

    function selectedState() {
      return stateSelect ? String(stateSelect.value || '') : '';
    }

    /* Refresh the order summary, totals and button label from the chosen pack and state */
    function syncSummary() {
      var pack = SETTINGS.packs[currentPackKey];
      var state = selectedState();
      var fee = getDeliveryFee(state);
      var total = pack.price + fee;
      var priceText = formatNaira(pack.price);
      var totalText = formatNaira(total);

      if (sumName) sumName.textContent = pack.name;
      if (sumDesc) sumDesc.textContent = pack.desc;
      if (sumPrice) sumPrice.textContent = priceText;
      if (sumSubtotal) sumSubtotal.textContent = priceText;
      if (sumDeliveryLabel) sumDeliveryLabel.textContent = state ? 'Delivery (' + state + ')' : 'Delivery';
      if (sumDelivery) sumDelivery.textContent = state ? (fee === 0 ? 'Free' : formatNaira(fee)) : 'Select your state';
      if (sumTotal) sumTotal.textContent = totalText;
      if (btnPrice) btnPrice.textContent = totalText;
      if (barPrice) barPrice.textContent = priceText;
      if (submitBtn) {
        submitBtn.setAttribute('aria-label', state
          ? 'Place order: ' + pack.name + ' to ' + state + ' for ' + totalText
          : 'Place order: ' + pack.name + ' for ' + priceText);
      }
    }

    /* Pay on delivery is offered in Kano only. Other states switch to bank transfer. */
    function syncState() {
      var state = selectedState();
      var home = isHomeState(state);
      if (payPodOpt) payPodOpt.hidden = !!state && !home;
      if (payGrid) payGrid.classList.toggle('single', !!state && !home);
      if (payHint) payHint.hidden = !state || home;
      if (state && !home) {
        if (payBank) payBank.checked = true;
      }
      syncSummary();
    }

    function syncPack(value, announce) {
      var key = getPackKey(value);
      currentPackKey = key;

      packLabels.forEach(function (label) {
        label.classList.toggle('selected', label.getAttribute('data-pack') === key);
      });
      packInputs.forEach(function (input) {
        input.checked = String(input.value) === key;
      });

      syncSummary();
      if (announce) trackInitiateCheckout(key);
    }

    packInputs.forEach(function (input) {
      on(input, 'change', function () {
        if (input.checked) {
          attemptRef = null;
          syncPack(input.value, true);
        }
      });
    });

    on(stateSelect, 'change', function () {
      attemptRef = null;
      syncState();
      trackEngaged();
    });

    syncPack(selectedPackValue(), false);
    syncState();

    /* Error helpers */
    function setFieldError(fieldName, message) {
      var field = form.elements[fieldName];
      if (!field) return;
      if (fieldName === 'consent') {
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
      } else {
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
      }
    }

    function clearErrors() {
      if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
      ['name', 'phone', 'address', 'city', 'state', 'consent'].forEach(function (f) {
        setFieldError(f, null);
      });
    }

    function showErrors(result) {
      clearErrors();
      Object.keys(result.errors).forEach(function (field) {
        setFieldError(field, result.errors[field]);
      });
      if (errorBox) {
        errorBox.textContent = result.errors[result.firstInvalid] || 'Please check the highlighted fields.';
        errorBox.hidden = false;
      }
      var field = form.elements[result.firstInvalid];
      if (field && typeof field.focus === 'function') {
        try { field.focus({ preventScroll: false }); } catch (err) { field.focus(); }
      }
    }

    function collectValues() {
      function val(name) {
        var f = form.elements[name];
        return f ? String(f.value || '') : '';
      }
      var paymentEl = form.querySelector('input[name="payment"]:checked');
      var consentEl = form.elements['consent'];
      return {
        pack: selectedPackValue(),
        name: val('name'),
        phone: val('phone'),
        address: val('address'),
        city: val('city'),
        state: val('state'),
        payment: paymentEl ? paymentEl.value : '',
        notes: val('notes'),
        consent: !!(consentEl && consentEl.checked)
      };
    }

    /* Clear a field's error as soon as the visitor edits it */
    ['input', 'change'].forEach(function (type) {
      on(form, type, function (event) {
        var t = event.target;
        if (!t || !t.name) return;
        /* A changed order is a new attempt: do not reuse the earlier reference. */
        attemptRef = null;
        if (t.getAttribute('aria-invalid') === 'true') {
          setFieldError(t.name, null);
        }
        if (errorBox && !errorBox.hidden) {
          errorBox.hidden = true;
          errorBox.textContent = '';
        }
      });
    });

    /* Optional: fire InitiateCheckout the first time someone engages with the form */
    var engaged = false;
    function trackEngaged() {
      if (engaged) return;
      engaged = true;
      trackInitiateCheckout(currentPackKey);
    }
    on(form, 'focusin', trackEngaged);

    function openLink(url) {
      var link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.display = 'none';
      document.body.appendChild(link);
      try { link.click(); } catch (err) { /* fallback link stays visible */ }
      window.setTimeout(function () {
        if (link.parentNode) link.parentNode.removeChild(link);
      }, 1500);
    }

    /* ---------- Inline status panel (Instagram alternative and order failures) ---------- */
    function hideStatus() {
      if (!status) return;
      status.hidden = true;
      status.classList.remove('is-error', 'is-ig');
    }

    function showStatus(kind, title, text) {
      if (!status) return;
      status.hidden = false;
      status.classList.toggle('is-error', kind === 'error');
      status.classList.toggle('is-ig', kind === 'ig');
      if (statusIcon) statusIcon.textContent = kind === 'error' ? '!' : '✓';
      if (statusTitle) statusTitle.textContent = title;
      if (statusText) statusText.textContent = text;
      if (typeof status.scrollIntoView === 'function') {
        try {
          status.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
        } catch (err) { /* older browsers */ }
      }
    }

    /* ---------- Order confirmation popup ---------- */
    function firstNameOf(name) {
      var first = cleanLine(name, 70).split(' ')[0] || 'there';
      return first.charAt(0).toUpperCase() + first.slice(1);
    }

    function fillModal(order, ref, totals) {
      var phone = order.phoneDisplay || formatPhoneForMessage(order.phone);
      setText(modalName, firstNameOf(order.name));
      setText(modalPhone, phone);
      setText(modalRef, ref);
      setText(modalPack, order.pack.name + ' (' + formatNaira(order.pack.price) + ')');
      setText(modalDeliveryLabel, 'Delivery (' + order.state + ')');
      setText(modalDelivery, totals.deliveryFee === 0 ? 'Free' : formatNaira(totals.deliveryFee));
      setText(modalPayment, order.payment);
      setText(modalTotal, formatNaira(totals.total));
      if (modalNext) {
        modalNext.textContent = order.payment === 'Bank transfer'
          ? 'Next step: we will send our bank account details to ' + phone + ' or on Instagram or email. Your order is confirmed once the transfer is received.'
          : 'Next step: keep your phone nearby. We will call or message you on ' + phone + ' to confirm your order and delivery time. Pay the rider when your kit arrives.';
      }
    }

    function focusableInModal() {
      if (!modal) return [];
      return $all('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(function (el) {
        return !el.disabled && el.getClientRects().length > 0;
      });
    }

    function openModal() {
      if (!modal) return;
      /* Focus always returns to Place order when the popup closes. */
      lastFocused = submitBtn;
      modalOpen = true;
      modal.hidden = false;
      document.body.classList.add('order-modal-open');
      window.setTimeout(function () {
        if (!modalOpen) return;
        var target = modalDone || modalCard;
        if (target && typeof target.focus === 'function') {
          try { target.focus({ preventScroll: true }); } catch (err) { try { target.focus(); } catch (e) { /* ignore */ } }
        }
      }, 30);
    }

    function resetForm() {
      form.reset();
      attemptRef = null;
      clearErrors();
      hideStatus();
      if (copyArea) { copyArea.hidden = true; copyArea.value = ''; }
      if (copyBtn) copyBtn.textContent = 'Copy order';
      syncPack(selectedPackValue(), false);
      syncState();
    }

    function closeModal() {
      if (!modal || !modalOpen) return;
      modalOpen = false;
      modal.hidden = true;
      document.body.classList.remove('order-modal-open');
      resetForm();
      var target = lastFocused && document.body.contains(lastFocused) && typeof lastFocused.focus === 'function' ? lastFocused : submitBtn;
      if (target && typeof target.focus === 'function') {
        try { target.focus({ preventScroll: true }); } catch (err) { try { target.focus(); } catch (e) { /* ignore */ } }
      }
      lastFocused = null;
    }

    on(modal, 'click', function (event) {
      var t = event.target;
      var closer = t && t.closest ? t.closest('[data-order-modal-close]') : null;
      if (closer) closeModal();
    });

    on(document, 'keydown', function (event) {
      if (!modalOpen) return;
      var key = event.key || '';
      if (key === 'Escape' || key === 'Esc' || event.keyCode === 27) {
        event.preventDefault();
        closeModal();
        return;
      }
      if (key === 'Tab' || event.keyCode === 9) {
        var items = focusableInModal();
        if (!items.length) { event.preventDefault(); return; }
        var first = items[0];
        var last = items[items.length - 1];
        var active = document.activeElement;
        var inside = modal.contains(active);
        if (event.shiftKey) {
          if (!inside || active === first) { event.preventDefault(); last.focus(); }
        } else if (!inside || active === last) {
          event.preventDefault(); first.focus();
        }
      }
    });

    /* ---------- Placing an order through the Apps Script webhook ---------- */
    function setSubmitting(busy) {
      submitting = busy;
      if (submitBtn) {
        submitBtn.disabled = busy;
        submitBtn.classList.toggle('is-loading', busy);
      }
      if (submitLabel) submitLabel.textContent = busy ? 'Placing order...' : 'Place order';
    }

    function handleOrderSuccess(order, ref, data, url, emailUrl) {
      var finalRef = data && typeof data.ref === 'string' && /^NR-[A-Z2-9]{6}$/.test(data.ref) ? data.ref : ref;
      var totals = (data && data.totals) || { subtotal: order.pack.price, deliveryFee: order.deliveryFee, total: order.total };
      totals = {
        subtotal: Number(totals.subtotal) || order.pack.price,
        deliveryFee: Number(totals.deliveryFee) || 0,
        total: Number(totals.total) || order.total
      };
      attemptRef = null;
      lastOrder = { ref: finalRef, message: buildOrderMessage(order, finalRef), url: url, emailUrl: emailUrl, packKey: order.packKey, pack: order.pack };
      if (igFallback) igFallback.setAttribute('href', url);
      if (emailFallback) emailFallback.setAttribute('href', emailUrl);
      hideStatus();
      fillModal(order, finalRef, totals);
      openModal();
      setSubmitting(false);

      trackInitiateCheckout(order.packKey);
      track('Purchase', {
        content_name: 'Neon Rope Light',
        content_category: 'Smart Lighting',
        content_ids: ['neon-rope-light'],
        content_type: 'product',
        contents: [{ id: 'neon-rope-light', quantity: order.pack.qty, item_price: order.pack.price }],
        num_items: order.pack.qty,
        value: totals.total,
        currency: 'NGN',
        order_id: finalRef
      });
    }

    function handleOrderFailure(order, ref, errorMessage, message, url, emailUrl) {
      var handle = '@' + SETTINGS.instagram;
      lastOrder = { ref: ref, message: message, url: url, emailUrl: emailUrl, packKey: order.packKey, pack: order.pack };
      if (igFallback) igFallback.setAttribute('href', url);
      if (emailFallback) emailFallback.setAttribute('href', emailUrl);
      if (copyBtn) copyBtn.textContent = 'Copy order';
      if (copyArea) { copyArea.hidden = true; copyArea.value = ''; }
      setSubmitting(false);
      showStatus('error', 'We could not place order ' + ref + ' online',
        (errorMessage ? errorMessage + ' ' : '') + 'Your details are still in the form, so you can tap Place order to try again. Or send the same order to ' + handle + ' on Instagram or by email and we will confirm it by hand.');
    }

    function placeOrder(order) {
      if (submitting) return;
      var ref = attemptRef || reference();
      attemptRef = ref;
      var page = (window.location && window.location.href) || '';
      if (page.length > 280) page = page.slice(0, 280);
      var payload = buildOrderPayload(order, ref, page, { website: honeypot ? honeypot.value : '' });
      var message = buildOrderMessage(order, ref);
      var url = buildInstagramUrl();
      var emailUrl = buildEmailUrl(message, ref);

      hideStatus();
      setSubmitting(true);

      var settled = false;
      var timer = null;
      function finish(ok, data, errorMessage) {
        if (settled) return;
        settled = true;
        if (timer) window.clearTimeout(timer);
        if (ok) handleOrderSuccess(order, ref, data, url, emailUrl);
        else handleOrderFailure(order, ref, errorMessage, message, url, emailUrl);
      }

      if (!SETTINGS.orderWebhook || typeof window.fetch !== 'function') {
        finish(false, null, 'Online ordering is not available right now.');
        return;
      }

      timer = window.setTimeout(function () {
        finish(false, null, 'The order service took too long to answer.');
      }, SETTINGS.orderTimeoutMs || 15000);

      var body = [];
      Object.keys(payload).forEach(function (key) {
        body.push(encodeURIComponent(key) + '=' + encodeURIComponent(payload[key] == null ? '' : payload[key]));
      });

      window.fetch(SETTINGS.orderWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: body.join('&'),
        redirect: 'follow'
      }).then(function (response) {
        if (!response.ok) throw new Error('Server returned ' + response.status);
        return response.text();
      }).then(function (text) {
        var data = null;
        try { data = JSON.parse(text); } catch (err) { data = null; }
        if (!data || typeof data !== 'object') {
          finish(false, null, 'We did not get a clear answer from the order service.');
          return;
        }
        if (data.success === true && data.skipped !== true) { finish(true, data, null); return; }
        if (data.success === false) { finish(false, data, data.error || 'The order was not saved.'); return; }
        finish(false, null, 'We could not save your order right now.');
      }).catch(function () {
        finish(false, null, 'We could not reach the order service. Check your connection and tap Place order again.');
      });
    }

    on(form, 'submit', function (event) {
      event.preventDefault();
      engaged = true;
      if (submitting) return;
      var result = validateOrder(collectValues());
      if (!result.valid) {
        showErrors(result);
        return;
      }
      clearErrors();
      placeOrder(result.order);
    });

    /* ---------- Instagram alternative: open the chat with the order ready to paste ---------- */
    on(igOrderBtn, 'click', function () {
      engaged = true;
      var result = validateOrder(collectValues());
      if (!result.valid) {
        showErrors(result);
        return;
      }
      clearErrors();

      var handle = '@' + SETTINGS.instagram;
      var ref = reference();
      var message = buildOrderMessage(result.order, ref);
      var url = buildInstagramUrl();
      var emailUrl = buildEmailUrl(message, ref);
      lastOrder = { ref: ref, message: message, url: url, emailUrl: emailUrl, packKey: result.order.packKey, pack: result.order.pack };

      if (igFallback) igFallback.setAttribute('href', url);
      if (emailFallback) emailFallback.setAttribute('href', emailUrl);
      if (copyBtn) copyBtn.textContent = 'Copy order';
      if (copyArea) { copyArea.hidden = true; copyArea.value = ''; }
      showStatus('ig', 'Order ' + ref + ' is ready to send',
        'Instagram should have opened in a new tab. Paste your order into the chat with ' + handle + ' and tap send. If nothing opened, tap Open Instagram or copy the order below.');

      trackInitiateCheckout(result.order.packKey);
      track('Contact', {
        content_name: 'Neon Rope Light',
        content_category: 'Instagram Order',
        content_ids: ['neon-rope-light'],
        content_type: 'product',
        value: result.order.total,
        currency: 'NGN'
      });

      /* Open the chat first (needs the click), then copy the order so it is ready to paste */
      openLink(url);
      copyText(message).then(function (ok) {
        if (ok) {
          if (statusText) statusText.textContent = 'Your order is copied. Paste it into the chat with ' + handle + ' on Instagram and tap send.';
        } else {
          showCopyArea(message);
          if (copyBtn) copyBtn.textContent = 'Select the text below';
          if (statusText) statusText.textContent = 'Instagram should have opened in a new tab. Copy your order from the box below, paste it into the chat with ' + handle + ' and send.';
          window.setTimeout(function () {
            if (copyBtn) copyBtn.textContent = 'Copy order';
          }, 3200);
        }
      });
    });

    /* Clipboard blocked: reveal the order text in the box, selected and scrolled to the top */
    function showCopyArea(text) {
      if (!copyArea) return;
      copyArea.value = text;
      copyArea.hidden = false;
      try {
        copyArea.focus();
        copyArea.select();
        copyArea.scrollTop = 0;
      } catch (err) { /* ignore */ }
      window.setTimeout(function () {
        try { copyArea.scrollTop = 0; } catch (err) { /* ignore */ }
      }, 0);
    }

    function copyText(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
      }
      return Promise.resolve(legacyCopy(text));
    }

    function legacyCopy(text) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      document.body.removeChild(area);
      return ok;
    }

    on(copyBtn, 'click', function () {
      if (!lastOrder) return;
      copyText(lastOrder.message).then(function (ok) {
        if (ok) {
          if (copyArea) copyArea.hidden = true;
          if (copyBtn) copyBtn.textContent = 'Copied';
          window.setTimeout(function () {
            if (copyBtn) copyBtn.textContent = 'Copy order';
          }, 2200);
        } else {
          /* Clipboard blocked: show the order text so it can still be copied by hand */
          showCopyArea(lastOrder.message);
          if (copyBtn) copyBtn.textContent = 'Select the text below';
          window.setTimeout(function () {
            if (copyBtn) copyBtn.textContent = 'Copy order';
          }, 3200);
        }
      });
    });

    /* Used by the CTA tracking below */
    window.__neonGetPackKey = function () { return currentPackKey; };
  }

  /* ---------- InitiateCheckout tracking, deduped per pack value ---------- */
  var checkoutTracked = {};
  function trackInitiateCheckout(packKey) {
    var key = getPackKey(packKey);
    if (checkoutTracked[key]) return;
    checkoutTracked[key] = true;
    var pack = SETTINGS.packs[key];
    track('InitiateCheckout', {
      content_name: 'Neon Rope Light',
      content_category: 'Smart Lighting',
      content_ids: ['neon-rope-light'],
      content_type: 'product',
      contents: [{ id: 'neon-rope-light', quantity: pack.qty, item_price: pack.price }],
      num_items: pack.qty,
      value: pack.price,
      currency: 'NGN'
    });
  }

  /* ---------- CTA + contact tracking ---------- */
  function initTracking() {
    var orderCtas = { 'header-order': 1, 'hero-order': 1, 'final-order': 1, 'mobile-bar': 1 };
    var chatCtas = { 'chat-first': 1, 'faq-chat': 1, 'faq-bulk': 1, 'final-chat': 1, 'float-chat': 1, 'footer-chat': 1 };

    on(document, 'click', function (event) {
      var target = event.target && event.target.closest ? event.target.closest('[data-cta]') : null;
      if (!target) return;
      var cta = target.getAttribute('data-cta');
      if (orderCtas[cta]) {
        var key = '1';
        try { key = window.__neonGetPackKey ? window.__neonGetPackKey() : '1'; } catch (err) { key = '1'; }
        trackInitiateCheckout(key);
      } else if (chatCtas[cta]) {
        track('Contact', {
          content_name: 'Neon Rope Light',
          content_category: cta === 'faq-bulk' ? 'Bulk enquiry' : 'Instagram Chat'
        });
      }
    });
  }

  /* ---------- Mobile sticky order bar ---------- */
  function initMobileBar() {
    var bar = $('#mobileBar');
    if (!bar) return;
    var checkout = $('#checkout');
    var ticking = false;

    function visible(height) { return height > 0 && window.getComputedStyle(bar).display !== 'none'; }

    function update() {
      ticking = false;
      var height = window.innerHeight || document.documentElement.clientHeight;
      if (!visible(height)) { bar.classList.remove('show'); return; }
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var pastHero = y > Math.max(420, height * 0.62);
      var nearCheckout = false;
      if (checkout) {
        var rect = checkout.getBoundingClientRect();
        /* Hide the bar while the order form or summary is on screen */
        nearCheckout = rect.top < height * 0.92 && rect.bottom > height * 0.08;
      }
      var doc = document.documentElement;
      var atBottom = (y + height) >= (doc.scrollHeight - 60);
      bar.classList.toggle('show', pastHero && !nearCheckout && !atBottom);
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      if (window.requestAnimationFrame) window.requestAnimationFrame(update);
      else update();
    }

    on(window, 'scroll', requestUpdate, { passive: true });
    on(window, 'resize', requestUpdate);
    update();
  }
})();

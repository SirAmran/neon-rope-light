/* ==========================================================================
   Neon Rope Light landing page interactions
   No dependencies. No data is stored or sent anywhere except the WhatsApp
   message the visitor chooses to send.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Store settings: edit these values to change prices, packs or the number
     ------------------------------------------------------------------------ */
  var SETTINGS = {
    whatsappNumber: '2348036726862',
    currency: '₦',
    packs: {
      1: { qty: 1, name: '1 Kit', desc: 'One room glow-up', price: 16000 },
      2: { qty: 2, name: '2 Kits', desc: 'Two rooms. Double the vibe.', price: 30000 },
      3: { qty: 3, name: '3 Kits', desc: 'Whole-house glow', price: 43000 }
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

  /* Validates the order form fields and returns { valid, errors, firstInvalid, order } */
  function validateOrder(values) {
    var v = values || {};
    var errors = {};
    var name = cleanLine(v.name, 70);
    var phoneRaw = String(v.phone == null ? '' : v.phone).trim();
    var address = cleanLine(v.address, 220);
    var city = cleanLine(v.city, 60);
    var state = cleanLine(v.state, 40);
    var payment = cleanLine(v.payment, 30) || 'Pay on delivery';
    var notes = cleanLine(v.notes, 240);

    if (name.length < 2) {
      errors.name = 'Please enter your full name.';
    }
    if (!phoneRaw) {
      errors.phone = 'Please enter your WhatsApp number.';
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
      errors.consent = 'Please tick the box so we can contact you on WhatsApp about this order.';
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
        payment: payment === 'Bank transfer' ? 'Bank transfer' : 'Pay on delivery',
        notes: notes
      }
    };
  }

  function buildOrderMessage(order, ref) {
    var pack = order.pack || getPack(order.packKey);
    var subtotal = formatNaira(pack.price);
    var lines = [
      'Hello Yoyos Devices, I want to order the Neon Rope Light.',
      '',
      'Order ref: ' + ref,
      'Pack: ' + pack.name + ' (' + subtotal + ')',
      'Quantity: ' + pack.qty + (pack.qty === 1 ? ' kit' : ' kits'),
      'Subtotal: ' + subtotal,
      '',
      'Name: ' + order.name,
      'WhatsApp: ' + (order.phoneDisplay || formatPhoneForMessage(order.phone)),
      'Delivery address: ' + order.address,
      'City / Area: ' + order.city,
      'State: ' + order.state,
      'Payment: ' + order.payment
    ];
    if (order.notes) {
      lines.push('Notes: ' + order.notes);
    }
    lines.push('');
    lines.push('Please confirm the delivery fee and delivery time to my location. Thank you.');
    return lines.join('\n');
  }

  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + SETTINGS.whatsappNumber + '?text=' + encodeURIComponent(message);
  }

  var api = {
    SETTINGS: SETTINGS,
    formatNaira: formatNaira,
    normalisePhone: normalisePhone,
    isValidNigerianMobile: isValidNigerianMobile,
    formatPhoneForMessage: formatPhoneForMessage,
    getPack: getPack,
    reference: reference,
    validateOrder: validateOrder,
    buildOrderMessage: buildOrderMessage,
    buildWhatsAppUrl: buildWhatsAppUrl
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

  /* ---------- Checkout: pack sync, validation, WhatsApp order ---------- */
  function initCheckout() {
    var form = $('#orderForm');
    if (!form) return;

    var packInputs = $all('input[name="pack"]');
    var packLabels = $all('.pack');
    var sumName = $('#sumName');
    var sumDesc = $('#sumDesc');
    var sumPrice = $('#sumPrice');
    var sumTotal = $('#sumTotal');
    var btnPrice = $('#btnPrice');
    var barPrice = $('#mobileBarPrice');
    var submitBtn = $('#submitBtn');
    var status = $('#orderStatus');
    var statusTitle = $('#statusTitle');
    var statusText = $('#statusText');
    var waFallback = $('#waFallback');
    var copyBtn = $('#copyOrder');
    var copyArea = $('#orderCopyText');
    var errorBox = $('#formError');

    var currentPackKey = '1';
    var lastOrder = null;

    function selectedPackValue() {
      var checked = packInputs.filter(function (i) { return i.checked; })[0];
      return checked ? checked.value : '1';
    }

    function syncPack(value, announce) {
      var key = getPackKey(value);
      var pack = SETTINGS.packs[key];
      currentPackKey = key;
      var priceText = formatNaira(pack.price);

      packLabels.forEach(function (label) {
        label.classList.toggle('selected', label.getAttribute('data-pack') === key);
      });
      packInputs.forEach(function (input) {
        input.checked = String(input.value) === key;
      });

      if (sumName) sumName.textContent = pack.name;
      if (sumDesc) sumDesc.textContent = pack.desc;
      if (sumPrice) sumPrice.textContent = priceText;
      if (sumTotal) sumTotal.textContent = priceText;
      if (btnPrice) btnPrice.textContent = priceText;
      if (barPrice) barPrice.textContent = priceText;
      if (submitBtn) submitBtn.setAttribute('aria-label', 'Order ' + pack.name + ' for ' + priceText + ' on WhatsApp');

      if (announce) trackInitiateCheckout(key);
    }

    packInputs.forEach(function (input) {
      on(input, 'change', function () {
        if (input.checked) syncPack(input.value, true);
      });
    });

    syncPack(selectedPackValue(), false);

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
        payment: paymentEl ? paymentEl.value : 'Pay on delivery',
        notes: val('notes'),
        consent: !!(consentEl && consentEl.checked)
      };
    }

    /* Clear a field's error as soon as the visitor edits it */
    ['input', 'change'].forEach(function (type) {
      on(form, type, function (event) {
        var t = event.target;
        if (!t || !t.name) return;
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
    on(form, 'focusin', function () {
      if (engaged) return;
      engaged = true;
      trackInitiateCheckout(currentPackKey);
    });

    function openWhatsApp(url) {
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

    on(form, 'submit', function (event) {
      event.preventDefault();
      engaged = true;
      var result = validateOrder(collectValues());
      if (!result.valid) {
        showErrors(result);
        return;
      }
      clearErrors();

      var ref = reference();
      var message = buildOrderMessage(result.order, ref);
      var url = buildWhatsAppUrl(message);
      lastOrder = { ref: ref, message: message, url: url, packKey: result.order.packKey, pack: result.order.pack };

      if (waFallback) waFallback.setAttribute('href', url);
      if (copyBtn) copyBtn.textContent = 'Copy order';
      if (copyArea) { copyArea.hidden = true; copyArea.value = ''; }
      if (statusTitle) statusTitle.textContent = 'Order ' + ref + ' is ready to send';
      if (statusText) {
        statusText.textContent = 'WhatsApp should have opened with your order filled in. Tap Send there to finish. If nothing opened, tap Open WhatsApp or copy the order and send it to us.';
      }
      if (status) {
        status.hidden = false;
        if (typeof status.scrollIntoView === 'function') {
          try {
            status.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
          } catch (err) { /* older browsers */ }
        }
      }

      var price = result.order.pack.price;
      trackInitiateCheckout(result.order.packKey);
      track('Contact', {
        content_name: 'Neon Rope Light',
        content_category: 'WhatsApp Order',
        content_ids: ['neon-rope-light'],
        content_type: 'product',
        value: price,
        currency: 'NGN'
      });

      openWhatsApp(url);
    });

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
          if (copyArea) {
            copyArea.value = lastOrder.message;
            copyArea.hidden = false;
            try { copyArea.focus(); copyArea.select(); } catch (err) { /* ignore */ }
          }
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
    var chatCtas = { 'chat-first': 1, 'faq-chat': 1, 'faq-bulk': 1, 'final-chat': 1, 'float-chat': 1, 'footer-wa': 1 };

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
          content_category: cta === 'faq-bulk' ? 'Bulk enquiry' : 'WhatsApp Chat'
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

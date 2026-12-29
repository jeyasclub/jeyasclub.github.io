/* Pop-up Speaking Class 2027 untuk halaman artikel (/artikel/ dan /artikel/read/).
   Isi dan perilakunya sama dengan pop-up di halaman depan (index.html, blok SP27-POPUP); kalau salah satu diubah, ubah juga yang lain.
   - Muncul sekali per kunjungan (sessionStorage, kunci yang sama dengan halaman depan), sekitar 1 detik setelah halaman dibuka.
   - Sisa kursi diambil dari /api/speaking2027-seats. Kalau kursinya sudah habis, pop-up tidak muncul sama sekali.
   - Gaya, font, dan gambar baru diunduh kalau pop-up memang akan tampil.
   - Setelah Februari 2027 (programnya selesai) pop-up berhenti muncul dengan sendirinya. */
(function () {
  var KEY = 'jc-sp27-popup-seen';
  var LAST_DAY = Date.UTC(2027, 1, 28, 17, 0, 0); // 1 Maret 2027 pukul 00.00 WIB
  if (Date.now() >= LAST_DAY || document.getElementById('sp27Pop')) return;
  try { if (sessionStorage.getItem(KEY) === '1') return; } catch (e) {}

  var MARKUP = "<div class=\"sp27-pop\" id=\"sp27Pop\" aria-hidden=\"true\"><div class=\"sp27-backdrop\" data-sp27-close=\"backdrop\"></div><div class=\"sp27-card\" id=\"sp27Card\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"sp27Title\" aria-describedby=\"sp27Desc\" tabindex=\"-1\"><span class=\"sp27-tab\">Pendaftaran dibuka</span><button class=\"sp27-close\" type=\"button\" data-sp27-close=\"x\" aria-label=\"Tutup pop-up\"><svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M3 3l10 10M13 3L3 13\"/></svg></button><div class=\"sp27-copy\"><div class=\"sp27-stickers sp27-el\" style=\"--i:0\"><span class=\"sp27-sticker group\">Group 2</span><span class=\"sp27-sticker\"><i></i>Beginner class</span></div><h2 class=\"sp27-title sp27-el\" id=\"sp27Title\" style=\"--i:1\" lang=\"en\"><span>Speak</span> <span class=\"mark\">English</span> <span>in <span class=\"year\">2027.</span></span></h2><p class=\"sp27-tagline sp27-el\" style=\"--i:2\" lang=\"en\">For real this time.</p><p class=\"sp27-desc sp27-el\" id=\"sp27Desc\" style=\"--i:3\">Kelas speaking kecil buat pemula. <b>8&nbsp;pertemuan</b> tiap Minggu, 15.00–16.30&nbsp;WIB, bareng <b>Miss&nbsp;Ila</b>.</p><div class=\"sp27-seats sp27-el\" style=\"--i:4\"><span class=\"sp27-dots\" id=\"sp27Dots\" aria-hidden=\"true\"></span><span class=\"sp27-seats-text\" id=\"sp27SeatsText\">Cuma <b>10</b> kursi</span></div><div class=\"sp27-actions sp27-el\" style=\"--i:5\"><a class=\"sp27-cta\" id=\"sp27Cta\" href=\"/speaking2027/\">Amankan kursimu <span class=\"arrow\" aria-hidden=\"true\">→</span></a><button class=\"sp27-later\" type=\"button\" data-sp27-close=\"later\">Nanti aja</button></div></div><div class=\"sp27-stage\" aria-hidden=\"true\"><span class=\"sp27-disc\"></span><span class=\"sp27-spark s1\">✦</span><span class=\"sp27-spark s2\">✦</span><p class=\"sp27-bubble\" lang=\"en\">Hello, 2027!</p><div class=\"sp27-peng-wrap\"><img class=\"sp27-peng\" id=\"sp27Peng\" data-src=\"/assets/optimized/piala-520.webp\" alt=\"\" width=\"520\" height=\"650\" decoding=\"async\"></div><div class=\"sp27-mic\"><svg viewBox=\"0 0 120 214\" fill=\"none\" stroke=\"#1c2850\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path class=\"wave\" d=\"M14 30a34 34 0 0 0 0 40\" stroke=\"#9cc0ee\"/><path class=\"wave w2\" d=\"M106 30a34 34 0 0 1 0 40\" stroke=\"#9cc0ee\"/><rect x=\"38\" y=\"8\" width=\"44\" height=\"84\" rx=\"22\" fill=\"#ffc94a\"/><path d=\"M40 34h40M40 50h40M40 66h40\" stroke-width=\"4\"/><path d=\"M24 66v8a36 36 0 0 0 72 0v-8\"/><path d=\"M60 110v54\"/><rect x=\"26\" y=\"164\" width=\"68\" height=\"18\" rx=\"9\" fill=\"#1c2850\"/><path d=\"M40 184l-6 22h16l4-22M80 184l6 22H70l-4-22\" fill=\"#eaa91f\" stroke-width=\"4\"/></svg></div></div></div></div>";
  var began = Date.now();
  var seats = null;

  function track(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); }
  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function capped(promise, ms) { return Promise.race([promise.catch(function () {}), wait(ms)]); }

  function getSeats() {
    return fetch('/api/speaking2027-seats', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.ok !== true || !Number.isInteger(d.remaining) || !Number.isInteger(d.capacity) || d.capacity < 1) return;
        seats = { capacity: d.capacity, remaining: Math.max(0, Math.min(d.capacity, d.remaining)) };
      });
  }
  function loadStyles() {
    return new Promise(function (resolve, reject) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/assets/sp27-popup.css?v=1';
      link.onload = resolve;
      link.onerror = reject;
      document.head.appendChild(link);
    });
  }

  function start() {
    var holder = document.createElement('div');
    holder.innerHTML = MARKUP;
    document.body.appendChild(holder.firstElementChild);

    var pop = document.getElementById('sp27Pop');
    var card = document.getElementById('sp27Card');
    var cta = document.getElementById('sp27Cta');
    var peng = document.getElementById('sp27Peng');
    var dots = document.getElementById('sp27Dots');
    var seatsText = document.getElementById('sp27SeatsText');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lastFocus = null, prevOverflow = '', isOpen = false, closing = false;

    function loadFont() {
      return new Promise(function (resolve) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap';
        link.onload = function () {
          if (!document.fonts || !document.fonts.load) return resolve();
          Promise.all([document.fonts.load('700 48px Fredoka'), document.fonts.load('600 18px Fredoka')]).then(resolve, resolve);
        };
        link.onerror = resolve;
        document.head.appendChild(link);
      });
    }
    function loadImage() {
      peng.src = peng.getAttribute('data-src');
      return peng.decode ? peng.decode() : new Promise(function (resolve) { peng.onload = peng.onerror = resolve; });
    }
    function renderSeats() {
      var total = seats ? seats.capacity : 10;
      var left = seats ? seats.remaining : total;
      if (total === 10) {
        var html = '';
        for (var i = 0; i < total; i++) html += '<i' + (i < total - left ? ' class="taken"' : '') + '></i>';
        dots.innerHTML = html;
      } else {
        dots.hidden = true;
      }
      if (seats) seatsText.innerHTML = (left <= 3 ? 'Tinggal ' : 'Sisa ') + '<b>' + left + '</b> dari ' + total + ' kursi';
    }
    function busy() {
      return !!document.querySelector('.program-modal.open, .payment-modal.open, .image-preview-modal.open, #mobileMenu.open');
    }

    function open() {
      if (isOpen || busy()) return;
      isOpen = true;
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      renderSeats();
      lastFocus = document.activeElement;
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      pop.classList.add('open');
      pop.setAttribute('aria-hidden', 'false');
      void pop.offsetWidth;
      pop.classList.add('show');
      try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      track('speaking2027_popup_view', { seats_left: seats ? seats.remaining : 'unknown' });
    }
    function close(how) {
      if (!isOpen || closing) return;
      closing = true;
      pop.classList.add('closing');
      track('speaking2027_popup_close', { how: how });
      setTimeout(function () {
        pop.classList.remove('open', 'show', 'closing');
        pop.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = prevOverflow;
        isOpen = false; closing = false;
        if (lastFocus && lastFocus !== document.body && typeof lastFocus.focus === 'function') {
          try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
        }
      }, reduce ? 0 : 230);
    }

    pop.addEventListener('click', function (event) {
      var closer = event.target.closest ? event.target.closest('[data-sp27-close]') : null;
      if (closer) return close(closer.getAttribute('data-sp27-close'));
      if (event.target === pop) close('backdrop');
    });
    cta.addEventListener('click', function () {
      track('speaking2027_popup_click', { seats_left: seats ? seats.remaining : 'unknown' });
    });
    document.addEventListener('keydown', function (event) {
      if (!isOpen) return;
      if (event.key === 'Escape') { event.preventDefault(); return close('esc'); }
      if (event.key !== 'Tab') return;
      var items = card.querySelectorAll('button, a[href]');
      var first = items[0], last = items[items.length - 1];
      var active = document.activeElement;
      if (event.shiftKey && (active === first || active === card)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
    });

    function showWhenVisible() {
      if (!document.hidden) return open();
      document.addEventListener('visibilitychange', function onShow() {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', onShow);
        setTimeout(open, 400);
      });
    }
    // Jeda supaya pop-up tidak muncul persis saat halaman baru terbuka.
    Promise.all([capped(loadFont(), 1800), capped(loadImage(), 1800), wait(Math.max(0, 1100 - (Date.now() - began)))]).then(showWhenVisible);
  }

  // Cek kursi dulu; kalau habis tidak ada yang dimuat. Kalau gayanya gagal dimuat, pop-up tidak ditampilkan.
  capped(getSeats(), 2500).then(function () {
    if (seats && seats.remaining === 0) return;
    loadStyles().then(start, function () {});
  });
})();

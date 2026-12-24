(function () {
  'use strict';

  // tiny compatibility shims (older WebKit based viewers)
  if (!Element.prototype.closest) {
    Element.prototype.closest = function (sel) {
      var el = this;
      while (el && el.nodeType === 1) {
        var m = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
        if (m && m.call(el, sel)) return el;
        el = el.parentElement;
      }
      return null;
    };
  }
  if (!Array.prototype.findIndex) {
    Array.prototype.findIndex = function (fn) {
      for (var i = 0; i < this.length; i++) if (fn(this[i], i, this)) return i;
      return -1;
    };
  }
  var raf = window.requestAnimationFrame || function (cb) { return setTimeout(function () { cb(Date.now()); }, 16); };

  var DATA = window.__PRINTS__ || [];
  var FAMILIES = window.__FAMILIES__ || [];
  var REGIONS = window.__REGIONS__ || [];
  var REGION_COLORS = ['#E23A1A', '#F2AE00', '#2C46C8', '#0B6B52', '#EF6F88', '#15120D'];
  var TOTAL = DATA.length;

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var pad = function (n) { n = String(n); while (n.length < 3) n = '0' + n; return n; };

  var state = { family: 'all', region: 'all', query: '', sort: 'default' };
  var filtered = DATA.slice();
  var modalList = DATA;
  var modalIdx = -1;

  /* ------------------------------------------------------------
     PRELOADER
  ------------------------------------------------------------ */
  (function preloader() {
    var el = $('#preloader');
    var countEl = $('#plCount');
    var bar = $('#plBar');
    if (!el || !countEl) { document.body.classList.add('loaded'); return; }
    var start = Date.now();
    var dur = 1150;
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      countEl.textContent = pad(Math.round(eased * TOTAL));
      bar.style.width = (eased * 100) + '%';
      if (p < 1) raf(tick);
    }
    raf(tick);
    setTimeout(function () {
      document.body.classList.add('loaded');
      setTimeout(function () { if (el && el.parentNode) el.parentNode.removeChild(el); }, 1100);
    }, 1380);
  })();
  // safety net: never leave the page covered
  setTimeout(function () { document.body.classList.add('loaded'); }, 3800);

  /* ------------------------------------------------------------
     TICKER
  ------------------------------------------------------------ */
  (function ticker() {
    var track = $('#tickerTrack');
    if (!track) return;
    var words = ['街头字母', '信仰图腾', '卡通城市', '复古标语', '200 款热销印花', '赤道热浪', '12 月企划'];
    var group = words.map(function (w) {
      return '<span class="ticker-item">' + w + ' <i>✦</i></span>';
    }).join('');
    track.innerHTML = '<div class="flex shrink-0">' + group + '</div><div class="flex shrink-0">' + group + '</div>';
  })();

  /* ------------------------------------------------------------
     OVERVIEW — family bars
  ------------------------------------------------------------ */
  (function overview() {
    var box = $('#famBars');
    if (!box) return;
    var rows = FAMILIES.map(function (f, fi) {
      var items = DATA.filter(function (d) { return d.f === fi; });
      var avg = items.reduce(function (s, d) { return s + d.h; }, 0) / Math.max(1, items.length);
      var pct = Math.max(6, Math.min(100, (avg - 70) / 30 * 100));
      return '<div class="fam-row">' +
        '<div><div class="text-[13px] md:text-[15px] font-bold">' + f.name + '</div>' +
        '<div class="font-mono text-[8px] opacity-50 tracking-[.08em] mt-1">' + f.en + '</div></div>' +
        '<div class="fam-bar"><i style="--w:' + pct.toFixed(1) + '%;background:' + f.color + '"></i></div>' +
        '<div class="font-bebas text-[26px] md:text-[32px] leading-none text-right">' + avg.toFixed(1) + '</div>' +
        '</div>';
    }).join('');
    box.innerHTML = rows;
  })();

  /* ------------------------------------------------------------
     TOP 12
  ------------------------------------------------------------ */
  var topItems = DATA.slice().sort(function (a, b) {
    if (b.h !== a.h) return b.h - a.h;
    return a.n - b.n;
  }).slice(0, 12);

  (function top12() {
    var sc = $('#rankScroller');
    if (!sc) return;
    sc.innerHTML = topItems.map(function (it, i) {
      var fam = FAMILIES[it.f];
      var reg = REGIONS[it.r];
      return '<button class="rank-card" data-g="' + it.g + '" data-top="1" aria-label="查看热销第 ' + (i + 1) + ' 名商品 ' + it.g + '">' +
        '<span class="rank-num">' + pad(i + 1).slice(1) + '</span>' +
        '<div class="rank-img"><img src="images/' + it.g + '.jpg" alt="商品 ' + it.g + ' 首图" loading="lazy" decoding="async" /></div>' +
        '<div class="rank-body">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="font-mono text-[10px] font-medium tracking-[-.02em]">' + it.g + '</span>' +
            '<span class="rank-heat">HEAT <b>' + it.h + '</b></span>' +
          '</div>' +
          '<div class="flex items-center justify-between gap-2 mt-2">' +
            '<span class="text-[12px] font-bold" style="color:' + fam.color + '">● ' + fam.name + '</span>' +
            '<span class="font-mono text-[9px] opacity-50">' + reg.code + '</span>' +
          '</div>' +
        '</div>' +
        '</button>';
    }).join('');

    // drag to scroll
    var down = false, moved = false, startX = 0, startLeft = 0;
    sc.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') {
        down = true; moved = false; startX = e.clientX; startLeft = sc.scrollLeft;
        sc.classList.add('dragging');
      }
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 5) moved = true;
      sc.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false; sc.classList.remove('dragging');
      setTimeout(function () { moved = false; }, 20);
    });
    sc.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); return; }
      var card = e.target.closest('.rank-card');
      if (!card) return;
      var item = DATA.filter(function (d) { return d.g === card.dataset.g; })[0];
      if (item) openModal(item, topItems);
    });
  })();

  /* ------------------------------------------------------------
     FILTER UI
  ------------------------------------------------------------ */
  function countByFamily(fi) { return DATA.filter(function (d) { return d.f === fi; }).length; }
  function countByRegion(ri) { return DATA.filter(function (d) { return d.r === ri; }).length; }

  function buildFilterUI() {
    var fbox = $('#familyChips');
    var rbox = $('#regionChips');
    if (fbox) {
      var html = '<button class="chip active" data-family="all" aria-pressed="true">全部 <span class="cnt">' + TOTAL + '</span></button>';
      FAMILIES.forEach(function (f, i) {
        html += '<button class="chip" data-family="' + i + '" aria-pressed="false" style="--fam:' + f.color + '">' +
          '<span style="width:7px;height:7px;border-radius:50%;background:' + f.color + ';display:inline-block"></span>' +
          f.name + ' <span class="cnt">' + countByFamily(i) + '</span></button>';
      });
      fbox.innerHTML = html;
    }
    if (rbox) {
      var rhtml = '<button class="chip chip-region active" data-region="all" aria-pressed="true">ALL 热区</button>';
      REGIONS.forEach(function (r, i) {
        rhtml += '<button class="chip chip-region" data-region="' + i + '" aria-pressed="false" title="' + r.name + '">' + r.code + ' <span class="cnt">' + countByRegion(i) + '</span></button>';
      });
      rbox.innerHTML = rhtml;
    }
  }

  function syncChips() {
    $$('#familyChips .chip').forEach(function (b) {
      var on = b.dataset.family === String(state.family);
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('#regionChips .chip').forEach(function (b) {
      var on = b.dataset.region === String(state.region);
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------------------
     GRID
  ------------------------------------------------------------ */
  function computeFiltered() {
    var q = state.query.trim().toLowerCase();
    var list = DATA.filter(function (d) {
      if (state.family !== 'all' && d.f !== Number(state.family)) return false;
      if (state.region !== 'all' && d.r !== Number(state.region)) return false;
      if (q && d.g.indexOf(q) === -1) return false;
      return true;
    });
    if (state.sort === 'heat') list.sort(function (a, b) { return b.h - a.h || a.n - b.n; });
    else if (state.sort === 'new') list.sort(function (a, b) { return b.n - a.n; });
    else list.sort(function (a, b) { return a.n - b.n; });
    filtered = list;
  }

  var cardObserver = null;
  function observeCards() {
    if (cardObserver) cardObserver.disconnect();
    if (!('IntersectionObserver' in window)) {
      $$('.p-card').forEach(function (el) { el.classList.add('in'); });
      return;
    }
    cardObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var i = Number(el.dataset.idx || 0);
        setTimeout(function () { el.classList.add('in'); }, (i % 10) * 32);
        cardObserver.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    $$('.p-card').forEach(function (el) { cardObserver.observe(el); });
  }

  function cardHTML(it, i) {
    var fam = FAMILIES[it.f];
    var reg = REGIONS[it.r];
    return '<button class="p-card" data-g="' + it.g + '" data-idx="' + i + '" style="--fam:' + fam.color + '" aria-label="查看商品 ' + it.g + '，' + fam.name + '">' +
      '<div class="p-img">' +
        '<img src="images/' + it.g + '.jpg" alt="商品 ' + it.g + ' 首图" loading="lazy" decoding="async" />' +
        '<span class="p-num">NO.' + pad(it.n) + '</span>' +
        '<span class="p-reg">' + reg.code + '</span>' +
        '<span class="p-view">查看印花 ↗</span>' +
      '</div>' +
      '<div class="p-body">' +
        '<div class="flex items-center justify-between gap-1">' +
          '<span class="p-gid">' + it.g + '</span>' +
          '<span class="p-pal">' + it.c.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' +
        '</div>' +
        '<div class="flex items-center justify-between gap-2 mt-2">' +
          '<span class="p-fam"><i></i>' + fam.name + '</span>' +
          '<span class="font-mono text-[9px] opacity-45">' + it.h + '°</span>' +
        '</div>' +
      '</div>' +
    '</button>';
  }

  function renderGrid() {
    var grid = $('#grid');
    var empty = $('#emptyState');
    var countEl = $('#resultCount');
    var reset = $('#resetBtn');
    if (!grid) return;
    grid.innerHTML = filtered.map(cardHTML).join('');
    if (countEl) countEl.textContent = String(filtered.length);
    if (empty) empty.classList.toggle('hidden', filtered.length > 0);
    if (reset) {
      var dirty = state.family !== 'all' || state.region !== 'all' || state.query.trim() !== '' || state.sort !== 'default';
      reset.classList.toggle('hidden', !dirty);
    }
    observeCards();
  }

  function applyFilters(resetDelay) {
    computeFiltered();
    syncChips();
    renderGrid();
    // When filters change, drop the user back to the top of the grid.
    if (!resetDelay) {
      var catalog = $('#catalog');
      if (catalog) {
        var top = catalog.getBoundingClientRect().top + window.scrollY;
        // only jump if the catalog heading is scrolled past
        if (window.scrollY > top + 300) {
          window.scrollTo({ top: top + 40, behavior: 'smooth' });
        }
      }
    }
  }

  function resetAll() {
    state.family = 'all'; state.region = 'all'; state.query = ''; state.sort = 'default';
    var input = $('#searchInput'); if (input) input.value = '';
    var sort = $('#sortSelect'); if (sort) sort.value = 'default';
    applyFilters(true);
  }

  /* ------------------------------------------------------------
     EVENTS — filters & grid
  ------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    var famChip = e.target.closest('#familyChips .chip');
    if (famChip) {
      state.family = famChip.dataset.family === 'all' ? 'all' : Number(famChip.dataset.family);
      applyFilters();
      return;
    }
    var regChip = e.target.closest('#regionChips .chip');
    if (regChip) {
      state.region = regChip.dataset.region === 'all' ? 'all' : Number(regChip.dataset.region);
      applyFilters();
      return;
    }
    var card = e.target.closest('#grid .p-card');
    if (card) {
      var item = DATA.filter(function (d) { return d.g === card.dataset.g; })[0];
      if (item) openModal(item, filtered);
      return;
    }
    if (e.target.closest('#resetBtn') || e.target.closest('#emptyReset')) resetAll();
  });

  var searchTimer = null;
  var searchInput = $('#searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.query = searchInput.value.replace(/[^\dA-Za-z]/g, '');
        if (searchInput.value !== state.query) searchInput.value = state.query;
        applyFilters();
      }, 130);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        searchInput.value = ''; state.query = ''; applyFilters(true); searchInput.blur();
      }
    });
  }
  var sortSelect = $('#sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      state.sort = sortSelect.value;
      applyFilters();
    });
  }

  /* ------------------------------------------------------------
     MODAL
  ------------------------------------------------------------ */
  var modal = $('#modal');
  var lastFocus = null;

  function renderModal() {
    var it = modalList[modalIdx];
    if (!it) return;
    var fam = FAMILIES[it.f];
    var reg = REGIONS[it.r];
    var img = $('#mImg');
    img.src = 'images/' + it.g + '.jpg';
    img.alt = '商品 ' + it.g + ' 首图';
    $('#mIndex').textContent = 'NO.' + pad(it.n) + ' / ' + TOTAL;
    $('#mIdSmall').textContent = reg.code + ' · ' + reg.name + '热区';
    $('#mGid').textContent = it.g;

    var famChip = $('#mFam');
    famChip.style.background = fam.color;
    famChip.style.color = '#FBF7EE';
    famChip.style.borderColor = '#15120D';
    famChip.querySelector('i').style.background = '#FBF7EE';
    famChip.querySelector('span').textContent = fam.name + ' / ' + fam.en;

    var regChip = $('#mReg');
    regChip.querySelector('i').style.background = REGION_COLORS[it.r % REGION_COLORS.length];
    regChip.querySelector('span').textContent = reg.code + ' ' + reg.name;

    $('#mDesc').textContent = fam.desc + ' 在 12 月的节庆季里，这类图案更容易在货架上被一眼认出，也适合做同款多色的组合陈列。';

    var pal = it.c.map(function (c) {
      return '<div class="pal-swatch"><b style="background:' + c + '"></b><span>' + c.toUpperCase() + '</span></div>';
    }).join('');
    $('#mPalette').innerHTML = pal;

    $('#mHeat').textContent = String(it.h);
    $('#mHeatBar').style.width = '0%';
    setTimeout(function () { $('#mHeatBar').style.width = it.h + '%'; }, 60);

    $('#prevBtn').disabled = modalIdx <= 0;
    $('#nextBtn').disabled = modalIdx >= modalList.length - 1;

    var copyBtn = $('#copyBtn'); if (copyBtn) copyBtn.textContent = '复制商品 ID';
  }

  function openModal(item, list) {
    lastFocus = document.activeElement;
    modalList = (list && list.length) ? list : DATA;
    modalIdx = modalList.findIndex(function (d) { return d.g === item.g; });
    if (modalIdx < 0) { modalList = DATA; modalIdx = modalList.findIndex(function (d) { return d.g === item.g; }); }
    renderModal();
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { var c = $('.modal-close'); if (c) c.focus({ preventScroll: true }); }, 40);
  }

  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (err) {} }
  }

  function stepModal(dir) {
    var next = modalIdx + dir;
    if (next < 0 || next >= modalList.length) return;
    modalIdx = next;
    renderModal();
    // replay a tiny entrance on the image
    var img = $('#mImg');
    img.style.animation = 'none';
    void img.offsetWidth;
    img.style.animation = 'modalIn .38s cubic-bezier(.2,.8,.2,1)';
  }

  modal.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) { closeModal(); return; }
    if (e.target.closest('#prevBtn')) { stepModal(-1); return; }
    if (e.target.closest('#nextBtn')) { stepModal(1); return; }
    if (e.target.closest('#openImgBtn')) { window.open('images/' + modalList[modalIdx].g + '.jpg', '_blank', 'noopener'); return; }
    if (e.target.closest('#copyBtn')) {
      var gid = modalList[modalIdx].g;
      var btn = $('#copyBtn');
      var done = function () {
        btn.textContent = '已复制 ✓';
        setTimeout(function () { btn.textContent = '复制商品 ID'; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(gid).then(done).catch(function () { fallbackCopy(gid, done); });
      } else {
        fallbackCopy(gid, done);
      }
    }
  });

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta); cb();
    } catch (e) { cb(); }
  }

  document.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft') stepModal(-1);
    else if (e.key === 'ArrowRight') stepModal(1);
  });

  /* ------------------------------------------------------------
     NOTES CARDS
  ------------------------------------------------------------ */
  (function notes() {
    var box = $('#noteCards');
    if (!box) return;
    var bgs = ['#E23A1A', '#0B6B52', '#2C46C8', '#F2AE00'];
    var fgs = ['#FBF7EE', '#FBF7EE', '#FBF7EE', '#15120D'];
    var tags = [
      ['城市名', '口号', '涂鸦大字', '国旗'],
      ['十字', '经文', '刺绣领口', '感恩节'],
      ['动漫角色', '猫咪', '旅行地标', '情侣款'],
      ['美式复古', '家庭标语', '长句排版', '做旧感']
    ];
    box.innerHTML = FAMILIES.map(function (f, i) {
      var items = DATA.filter(function (d) { return d.f === i; }).slice(0, 2);
      var thumbs = items.map(function (it) {
        return '<img src="images/' + it.g + '.jpg" alt="' + f.name + '代表印花" loading="lazy" />';
      }).join('');
      return '<article class="note-card reveal" style="background:' + bgs[i] + ';color:' + fgs[i] + '">' +
        '<span class="big-index">0' + (i + 1) + '</span>' +
        '<div class="relative z-[1] flex items-start justify-between gap-3">' +
          '<div><div class="note-en">' + f.en + '</div><h3>' + f.name + '</h3></div>' +
          '<div class="note-thumb">' + thumbs + '</div>' +
        '</div>' +
        '<div class="relative z-[1]">' +
          '<p>' + f.desc + '</p>' +
          '<div class="flex flex-wrap gap-2 mt-4">' + tags[i].map(function (t) {
            return '<span class="text-[10px] font-bold border px-2.5 py-1 rounded-full" style="border-color:currentColor;opacity:.9">' + t + '</span>';
          }).join('') + '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  })();

  /* ------------------------------------------------------------
     REVEAL ON SCROLL
  ------------------------------------------------------------ */
  (function reveal() {
    var els = $$('.reveal, #overview');
    if (!('IntersectionObserver' in window) || !els.length) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------
     HEADER / PROGRESS / TO TOP
  ------------------------------------------------------------ */
  (function chrome() {
    var header = $('#siteHeader');
    var bar = $('#progress');
    var toTop = $('#toTop');
    var ticking = false;
    function update() {
      var y = window.scrollY || document.documentElement.scrollTop;
      if (header) header.classList.toggle('scrolled', y > 24);
      if (toTop) toTop.classList.toggle('show', y > 700);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.width = (h > 0 ? Math.min(100, y / h * 100) : 0) + '%';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; raf(update); }
    }, { passive: true });
    update();
    if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  })();

  /* ------------------------------------------------------------
     HERO PARALLAX
  ------------------------------------------------------------ */
  (function parallax() {
    var art = $('#heroArt');
    if (!art) return;
    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!canHover) return;
    var cards = $$('.polaroid', art);
    function move(e) {
      var r = art.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      cards.forEach(function (c) {
        var d = Number(c.dataset.depth || 15);
        c.style.setProperty('--mx', (x * d).toFixed(1) + 'px');
        c.style.setProperty('--my', (y * d).toFixed(1) + 'px');
      });
    }
    function leave() {
      cards.forEach(function (c) { c.style.setProperty('--mx', '0px'); c.style.setProperty('--my', '0px'); });
    }
    art.addEventListener('pointermove', move);
    art.addEventListener('pointerleave', leave);
  })();

  /* ------------------------------------------------------------
     BOOT
  ------------------------------------------------------------ */
  buildFilterUI();
  syncChips();
  computeFiltered();
  renderGrid();

})();

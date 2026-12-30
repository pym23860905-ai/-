/* ==========================================================================
   KHAIWON · CORDO — v3 (브랜드북 8컷 화보 + GPT형 인터랙티브)
   · 모바일 하단 고정 바 스크롤 토글
   · PC 좌측 세로 목차 스크롤스파이 · GNB 활성 · 하단 밴드 진입 시 페이드아웃 · 겹침 가드
   · 내비게이션 드로어(스크림·포커스 트랩·ESC)
   · 네이티브 <dialog> 모달 8종 (백드롭·×·ESC 닫기 · 스크롤 잠금)
   · 업종 솔루션 탭 필터 · 음료 카테고리 필터 + 음료 상세 · 플랜 전환 탭 · 3문항 진단 위저드
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var html = document.documentElement;

  /* ------------------------------------------------------------------
     1. 모바일 하단 고정 바 — 첫화면(scrollY < 260)에서는 숨김, 스크롤 시 표시
  ------------------------------------------------------------------ */
  (function () {
    var bar = $('.mobile-bar');
    if (!bar) return;
    var ticking = false;
    function update() {
      ticking = false;
      bar.classList.toggle('is-visible', window.scrollY > 260);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ------------------------------------------------------------------
     2. PC 좌측 목차 스크롤스파이 · GNB 활성 · 하단 밴드 페이드 · 겹침 가드
  ------------------------------------------------------------------ */
  var toc = $('.side-toc');
  var openState = null; /* 'drawer' | null */
  if (toc) {
    var links = $$('a', toc);
    var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var gnbLinks = $$('.gnb a[data-gnb]');
    var gnbMap = { s01: '#s01', s02: '#s01', s03: '#s03', s04: '#s03', s05: '#s05', s06: '#s06', s07: '#s07', s08: '#s08' };
    var current = null;

    function setActive(id) {
      if (!id || id === current) return;
      current = id;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      var target = gnbMap[id];
      gnbLinks.forEach(function (a) {
        var on = a.getAttribute('href') === target;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }
    setActive('s01');

    if ('IntersectionObserver' in window && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        var best = null;
        entries.forEach(function (e) {
          if (e.isIntersecting && (!best || e.intersectionRatio > best.intersectionRatio)) best = e;
        });
        if (best) setActive(best.target.id);
      }, { rootMargin: '-42% 0px -48% 0px', threshold: [0, 0.01, 0.25, 0.5, 1] });
      sections.forEach(function (s) { io.observe(s); });

      var ending = $('.closing-cta');
      if (ending) {
        var ioEnd = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { document.body.classList.toggle('is-ending', e.isIntersecting); });
        }, { threshold: 0.12 });
        ioEnd.observe(ending);
      }
    }

    /* 짧은 화면 가드 — 목차 라벨이 .copy 문구와 실제로 겹치면 최대 16px 왼쪽으로 밀고,
       그래도 겹치면 잠시 숨긴다 (1440×900 · 1920×1080에서는 작동하지 않음) */
    var copyEls = $$('.scene .copy h1, .scene .copy h2, .scene .copy p, .scene .copy button, .scene .copy .btn, .hero-hook .hero-hook-cell, .v4-band .v4-eyebrow, .v4-band .v4-title, .v4-band .v4-more, .v4-band .v4-cell, .v4-band .v4-note, .v4-band .trust-sub, .v4-band .trust-cell, .v4-band .trust-note, .v4-band .anchor-head, .v4-band .anchor-cell, .v4-band .anchor-btns');
    var MAX_SHIFT = 16;
    function rangeRect(a) { var r = document.createRange(); r.selectNodeContents(a); return r.getBoundingClientRect(); }
    function hit(a, b) { return a.width > 0 && b.width > 0 && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; }
    function visibleCopy(c) {
      var cr = c.getBoundingClientRect();
      return cr.width >= 1 && cr.height >= 1 && cr.bottom > -40 && cr.top < window.innerHeight + 40 ? cr : null;
    }
    var gTick = false;
    function guard() {
      gTick = false;
      if (window.innerWidth <= 960) return;
      toc.style.setProperty('--toc-shift', '0px');
      var need = 0;
      links.forEach(function (a) {
        var ir = rangeRect(a);
        if (!ir.width) return;
        for (var i = 0; i < copyEls.length; i++) {
          var cr = visibleCopy(copyEls[i]);
          if (cr && hit(ir, cr)) { need = Math.max(need, ir.right - cr.left + 2); }
        }
      });
      if (!need) { toc.classList.remove('is-crowded'); return; }
      toc.style.setProperty('--toc-shift', (-Math.min(MAX_SHIFT, Math.ceil(need))) + 'px');
      var still = false;
      links.forEach(function (a) {
        var ir = rangeRect(a);
        for (var i = 0; i < copyEls.length && !still; i++) {
          var cr = visibleCopy(copyEls[i]);
          if (cr && hit(ir, cr)) still = true;
        }
      });
      toc.classList.toggle('is-crowded', still);
    }
    function queueGuard() { if (!gTick) { gTick = true; window.requestAnimationFrame(guard); } }
    window.addEventListener('scroll', queueGuard, { passive: true });
    window.addEventListener('resize', queueGuard);
    window.addEventListener('load', queueGuard);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueGuard);
    guard();
  }

  /* ------------------------------------------------------------------
     3. 스크롤 잠금 (드로어 · 다이얼로그)
  ------------------------------------------------------------------ */
  var dialogs = $$('dialog.dlg');
  function anyDialogOpen() {
    for (var i = 0; i < dialogs.length; i++) { if (dialogs[i].open) return true; }
    return false;
  }
  function syncLock() {
    var locked = anyDialogOpen() || openState === 'drawer';
    if (locked === html.classList.contains('is-locked')) return;
    if (locked) {
      var sbw = window.innerWidth - html.clientWidth;
      html.style.setProperty('--sbw', Math.max(0, sbw) + 'px');
      html.classList.add('is-locked');
    } else {
      html.classList.remove('is-locked');
      html.style.removeProperty('--sbw');
    }
  }

  /* ------------------------------------------------------------------
     4. 내비게이션 드로어 (오른쪽 슬라이드)
  ------------------------------------------------------------------ */
  var scrim = document.getElementById('scrim');
  var drawer = document.getElementById('nav-drawer');
  var drawerBtn = $('#menuBtn');
  var lastFocus = null;

  function focusables(root) {
    return $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', root)
      .filter(function (el) { return el.offsetWidth > 0 || el.offsetHeight > 0; });
  }
  function openDrawer() {
    lastFocus = document.activeElement;
    openState = 'drawer';
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (drawerBtn) { drawerBtn.setAttribute('aria-expanded', 'true'); drawerBtn.setAttribute('aria-label', '메뉴 닫기'); }
    if (scrim) scrim.classList.add('is-open');
    syncLock();
    var first = drawer.querySelector('a[href], button');
    if (first) first.focus({ preventScroll: true });
  }
  function closeDrawer() {
    if (openState !== 'drawer') return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (drawerBtn) { drawerBtn.setAttribute('aria-expanded', 'false'); drawerBtn.setAttribute('aria-label', '메뉴 열기'); }
    if (scrim) scrim.classList.remove('is-open');
    openState = null;
    syncLock();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
  }
  if (drawerBtn && drawer) {
    drawerBtn.addEventListener('click', function () {
      if (openState === 'drawer') closeDrawer(); else openDrawer();
    });
  }
  if (scrim) scrim.addEventListener('click', function () { closeDrawer(); });
  if (drawer) {
    $$('[data-close-drawer]', drawer).forEach(function (b) {
      b.addEventListener('click', function () { closeDrawer(); });
    });
    $$('[data-drawer-link]', drawer).forEach(function (a) {
      a.addEventListener('click', function (e) {
        var href = a.getAttribute('href');
        closeDrawer();
        var el = href && href.charAt(0) === '#' ? document.querySelector(href) : null;
        if (el) {
          e.preventDefault();
          var head = $('.site-header');
          var off = head ? head.offsetHeight : 0;
          var top = el.getBoundingClientRect().top + window.scrollY - off;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
          if (history.replaceState) history.replaceState(null, '', href);
        }
      });
    });
  }

  /* ------------------------------------------------------------------
     5. 네이티브 <dialog> 모달 — 열기/닫기 (× · 백드롭 · ESC)
  ------------------------------------------------------------------ */
  function openDialog(dlg) {
    if (!dlg) return;
    if (openState === 'drawer') closeDrawer();
    if (dlg.open) return;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    syncLock();
    var sc = dlg.querySelector('.dlg-scroll');
    if (sc) sc.scrollTop = 0;
  }
  function closeDialog(dlg) {
    if (!dlg || !dlg.open) return;
    if (typeof dlg.close === 'function') dlg.close();
    else { dlg.removeAttribute('open'); syncLock(); }
  }
  dialogs.forEach(function (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(dlg); });
    dlg.addEventListener('close', function () { syncLock(); });
    $$('[data-close-dialog]', dlg).forEach(function (b) {
      b.addEventListener('click', function () { closeDialog(dlg); });
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    /* 05 화보 업종 버튼 — 해당 업종이 활성화된 상태로 업종 솔루션 모달 열기 */
    var indBtn = e.target.closest('[data-open-industry]');
    if (indBtn) {
      e.preventDefault();
      applyIndustry(indBtn.getAttribute('data-open-industry'));
      openDialog(document.getElementById('dlg-business'));
      return;
    }
    /* 전체 카드의 '설치 이유 자세히 보기' — 그 업종 상세로 전환(모달 맨 위부터) */
    var moreBtn = e.target.closest('[data-industry-more]');
    if (moreBtn) {
      e.preventDefault();
      applyIndustry(moreBtn.getAttribute('data-industry-more'));
      return;
    }
    /* 다른 모달로 전환 (예: 캡슐 상세 → 32가지 음료) — 열린 모달을 닫고 대상 모달을 연다 */
    var switchBtn = e.target.closest('[data-switch-dialog]');
    if (switchBtn) {
      e.preventDefault();
      var fromDlg = switchBtn.closest('dialog');
      var toDlg = document.getElementById(switchBtn.getAttribute('data-switch-dialog'));
      if (fromDlg && fromDlg.open) closeDialog(fromDlg);
      if (toDlg) openDialog(toDlg);
      return;
    }
    var openBtn = e.target.closest('[data-open-dialog]');
    if (openBtn) {
      e.preventDefault();
      var did = openBtn.getAttribute('data-open-dialog');
      if (did === 'dlg-business') applyIndustry('all', true); /* 일반 진입은 '전체'부터 */
      openDialog(document.getElementById(did));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (openState !== 'drawer') return;
    if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); return; }
    if (e.key === 'Tab') {
      var f = focusables(drawer);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      var inside = drawer.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener('resize', function () {
    if (openState === 'drawer' && window.innerWidth > 960) closeDrawer();
  });

  /* ------------------------------------------------------------------
     6. TOP 버튼 (스크롤 500px+) + PC 우측 퀵레일 겹침 가드
  ------------------------------------------------------------------ */
  var toTop = document.getElementById('toTop');
  if (toTop) {
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
  (function () {
    var fab = $('.quick-fab');
    if (!fab) return;
    var btns = $$('.qf-btn:not(.qf-top)', fab);
    var copyNodes = $$('.scene .copy h1, .scene .copy h2, .scene .copy p, .scene .copy button, .scene .copy .btn, .hero-hook .hero-hook-cell, .v4-band .v4-eyebrow, .v4-band .v4-title, .v4-band .v4-more, .v4-band .v4-cell, .v4-band .v4-note, .v4-band .trust-sub, .v4-band .trust-cell, .v4-band .trust-note, .v4-band .anchor-head, .v4-band .anchor-cell, .v4-band .anchor-btns');
    var tick = false;
    function rangeOf(el) { var r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }
    function inter(a, b) { return a.width > 0 && b.width > 0 && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; }
    function update() {
      tick = false;
      if (toTop) toTop.classList.toggle('is-show', window.scrollY > 500);
      if (window.innerWidth <= 960) { fab.classList.remove('is-blocked'); return; }
      var overlap = false;
      for (var k = 0; k < btns.length && !overlap; k++) {
        var br = btns[k].getBoundingClientRect();
        if (!br.width) continue;
        for (var i = 0; i < copyNodes.length; i++) {
          var cr = copyNodes[i].getBoundingClientRect();
          if (cr.width < 1 || cr.bottom < -20 || cr.top > window.innerHeight + 20) continue;
          var tr = rangeOf(copyNodes[i]);
          if (inter(br, tr.width > 0 ? tr : cr)) { overlap = true; break; }
        }
      }
      fab.classList.toggle('is-blocked', overlap);
    }
    function queue() { if (!tick) { tick = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    update();
  })();

  /* ------------------------------------------------------------------
     6-b. 우측 공식 채널 레일(유튜브·네이버 블로그) — 카피·하단 밴드·푸터·상담바와
     겹치는 순간에만 OPACITY 0으로 잠시 숨김 (PC·모바일 공통)
  ------------------------------------------------------------------ */
  (function () {
    var rail = $('.sns-rail');
    if (!rail) return;
    var btns = $$('.sns-rail-btn', rail);
    var textNodes = $$('.scene .copy h1, .scene .copy h2, .scene .copy p, .scene .copy button, .scene .copy .btn, .closing-cta .closing-kicker, .closing-cta .closing-title, .closing-cta .closing-sub, .closing-cta .closing-btn, .site-footer p, .site-footer a, .site-footer .f-bottom span, .mobile-bar, .hero-hook .hero-hook-cell, .v4-band .v4-eyebrow, .v4-band .v4-title, .v4-band .v4-more, .v4-band .v4-cell, .v4-band .v4-note, .v4-band .trust-sub, .v4-band .trust-cell, .v4-band .trust-note, .v4-band .anchor-head, .v4-band .anchor-cell, .v4-band .anchor-btns');
    var tick = false;
    function inter(a, b) { return a.width > 0 && b.width > 0 && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; }
    function update() {
      tick = false;
      var blocked = false;
      for (var k = 0; k < btns.length && !blocked; k++) {
        var br = btns[k].getBoundingClientRect();
        if (!br.width) continue;
        /* v4 — 레일 바로 옆 8px 여유까지 겹침 판정 (제목·버튼이 살짝 스쳐도 숨김) */
        var rb = { left: br.left - 8, right: br.right + 8, top: br.top - 8, bottom: br.bottom + 8, width: br.width + 16, height: br.height + 16 };
        for (var i = 0; i < textNodes.length; i++) {
          var el = textNodes[i];
          var cr = el.getBoundingClientRect();
          if (cr.width < 1 || cr.bottom < -20 || cr.top > window.innerHeight + 20) continue;
          var box = cr;
          /* v4 — 꾸밈 테두리가 있는 버튼(v4-more·closing-btn)은 글자 범위가 아니라 박스 전체로 판정 */
          if (!el.classList.contains('v4-more') && !el.classList.contains('closing-btn')) {
            try { var r = document.createRange(); r.selectNodeContents(el); var tr = r.getBoundingClientRect(); if (tr.width > 0 && tr.height > 0) box = tr; } catch (e) {}
          }
          if (inter(rb, box)) { blocked = true; break; }
        }
      }
      rail.classList.toggle('is-blocked', blocked);
    }
    function queue() { if (!tick) { tick = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    update();
  })();

  /* ------------------------------------------------------------------
     7. 탭리스트 키보드 내비게이션 (좌우 화살표 · Home · End)
  ------------------------------------------------------------------ */
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    list.addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].indexOf(e.key) < 0) return;
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var n = i;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      tabs[n].focus();
      tabs[n].click();
    });
  });

  /* ------------------------------------------------------------------
     8. 업종 솔루션 — 업종 탭 필터 (모달 안)
  ------------------------------------------------------------------ */
  var bizTabs = $$('#bizTabs [role="tab"]');
  var bizCards = $$('#bizCards .biz-card');
  var bizGrid = $('#bizCards');
  var BIZ_HEAD = {
    all: {
      kicker: 'STORE SOLUTION',
      title: '당신의 공간에<br>새로운 가능성을.',
      lead: '매장의 특성과 운영 방식에 맞춰 좋은 커피를 제공하세요. 업종을 골라 코르도가 만드는 새로운 커피 경험을 확인해 보세요.'
    },
    cafe: {
      kicker: 'STORE SOLUTION · CAFE',
      title: '카페에 코르도를<br>설치하는 이유.',
      lead: '두 잔 동시 추출과 32가지 메뉴. 피크 타임에도 흔들리지 않는 카페의 속도를 만드는 이유를 하나씩 확인해 보세요.'
    },
    bakery: {
      kicker: 'STORE SOLUTION · BAKERY',
      title: '베이커리에 코르도를<br>설치하는 이유.',
      lead: '갓 구운 빵 옆에 향기로운 한 잔이 놓이면, 손님이 머무는 시간과 주문의 폭이 달라집니다.'
    },
    shop: {
      kicker: 'STORE SOLUTION · SHOP IN SHOP',
      title: '샵인샵에 코르도를<br>설치하는 이유.',
      lead: '기존 매장에 커피·티 한 줄을 더하는 일. 별도 설비 없이 한 대만 더하는 이유를 확인해 보세요.'
    }
  };
  function applyIndustry(val, keepScroll) {
    if (!val || !BIZ_HEAD[val]) val = 'all';
    var head = BIZ_HEAD[val];
    var kEl = document.getElementById('bizKicker');
    var tEl = document.getElementById('bizTitle');
    var lEl = document.getElementById('bizLead');
    if (kEl) kEl.textContent = head.kicker;
    if (tEl) tEl.innerHTML = head.title;
    if (lEl) lEl.textContent = head.lead;
    bizTabs.forEach(function (b) {
      var on = b.getAttribute('data-industry') === val;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    bizCards.forEach(function (card) {
      card.hidden = !(val === 'all' || card.getAttribute('data-industry') === val);
    });
    if (bizGrid) {
      bizGrid.setAttribute('data-mode', val === 'all' ? 'all' : 'solo');
      bizGrid.classList.remove('is-switching');
      void bizGrid.offsetWidth;
      bizGrid.classList.add('is-switching');
    }
    if (!keepScroll) {
      var dlg = document.getElementById('dlg-business');
      var sc = dlg && dlg.querySelector('.dlg-scroll');
      if (dlg && dlg.open && sc) sc.scrollTop = 0;
    }
  }
  bizTabs.forEach(function (b) {
    b.addEventListener('click', function () { applyIndustry(b.getAttribute('data-industry')); });
  });
  applyIndustry('all', true);

  /* ------------------------------------------------------------------
     9. 음료 컬렉션 — 카테고리 필터 + 상세 모달
  ------------------------------------------------------------------ */
  var drinkTabs = $$('#drinkFilters [role="tab"]');
  var drinkCards = $$('#drinkGrid .drink-card');
  var drinkCount = document.getElementById('drinkCount');
  var catLabel = { coffee: '커피', latte: '라떼', ade: '아이스티·에이드', tea: '티', mix: '시그니처 믹스' };

  function applyDrink(cat) {
    drinkTabs.forEach(function (b) {
      var on = b.getAttribute('data-cat') === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    var n = 0;
    drinkCards.forEach(function (card) {
      var cc = card.getAttribute('data-cat');
      var show = cat === 'all' ? cc !== 'mix' : cc === cat; /* 기본(전체)은 단품 20종만 — 믹스 12종은 칩 선택 시 */
      card.hidden = !show;
      if (show) n++;
    });
    if (drinkCount) {
      if (cat === 'all') drinkCount.textContent = '단품 ' + n + '종';
      else if (cat === 'mix') drinkCount.textContent = '시그니처 믹스 ' + n + '가지';
      else drinkCount.textContent = catLabel[cat] + ' ' + n + '가지';
    }
    var sc = $('#dlg-drinks .dlg-scroll');
    if (sc && sc.scrollTop > 220) sc.scrollTo({ top: 220, behavior: 'auto' });
  }
  drinkTabs.forEach(function (b) {
    b.addEventListener('click', function () { applyDrink(b.getAttribute('data-cat')); });
  });
  applyDrink('all');

  var dlgDrink = document.getElementById('dlg-drink');
  var drinkMedia = document.getElementById('dlgDrinkMedia');
  var drinkImg = document.getElementById('dlgDrinkImg');
  var drinkCombo = document.getElementById('dlgDrinkCombo');
  var drinkMark = document.getElementById('dlgDrinkMark');
  var drinkMarkImg = document.getElementById('dlgDrinkMarkImg');
  var drinkTag = document.getElementById('dlgDrinkTag');

  drinkCards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (!dlgDrink) return;
      var catEl = document.getElementById('dlgDrinkCat');
      var titleEl = document.getElementById('dlgDrinkTitle');
      var descEl = document.getElementById('dlgDrinkDesc');
      if (catEl) catEl.textContent = card.getAttribute('data-cat-label') || '';
      if (titleEl) titleEl.textContent = card.getAttribute('data-name') || '';
      if (descEl) descEl.textContent = card.getAttribute('data-desc') || '';

      var src = card.getAttribute('data-img');
      if (drinkMedia && drinkImg) {
        if (src) {
          drinkImg.src = src;
          drinkImg.alt = card.getAttribute('data-name') || '';
          drinkMedia.hidden = false;
        } else {
          drinkMedia.hidden = true;
          drinkImg.removeAttribute('src');
          drinkImg.alt = '';
        }
      }
      /* 스타벅스 블렌드 마크 · 디카페인 라벨 (상세 사진 위에도 동일 표시) */
      var markSrc = card.getAttribute('data-mark');
      if (drinkMark && drinkMarkImg) {
        if (src && markSrc) {
          drinkMarkImg.src = markSrc;
          drinkMarkImg.alt = (card.getAttribute('data-name') || '') + ' 마크';
          drinkMark.hidden = false;
        } else {
          drinkMark.hidden = true;
          drinkMarkImg.removeAttribute('src');
          drinkMarkImg.alt = '';
        }
      }
      if (drinkTag) drinkTag.hidden = !(src && card.getAttribute('data-decaf'));
      var comboStr = card.getAttribute('data-combo');
      if (drinkCombo) {
        drinkCombo.innerHTML = '';
        if (comboStr) {
          drinkCombo.hidden = false;
          comboStr.split(' + ').forEach(function (part, i) {
            if (i > 0) {
              var em = document.createElement('i');
              em.textContent = '+';
              em.setAttribute('aria-hidden', 'true');
              drinkCombo.appendChild(em);
            }
            var sp = document.createElement('span');
            sp.textContent = part;
            drinkCombo.appendChild(sp);
          });
        } else {
          drinkCombo.hidden = true;
        }
      }
      openDialog(dlgDrink);
    });
  });

  /* ------------------------------------------------------------------
     10. 상생 프로젝트 — ZERO / LITE 플랜 전환 탭 (모달 안)
  ------------------------------------------------------------------ */
  var planTabs = $$('.plan-tab');
  function selectPlan(plan) {
    planTabs.forEach(function (t) {
      var on = t.getAttribute('data-plan') === plan;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) {
        panel.hidden = !on;
        panel.classList.toggle('is-active', on);
      }
    });
  }
  planTabs.forEach(function (t) {
    t.addEventListener('click', function () { selectPlan(t.getAttribute('data-plan')); });
  });

  /* ------------------------------------------------------------------
     11. 매장 맞춤 진단 — 3문항 위저드 (모달 안)
  ------------------------------------------------------------------ */
  var diag = document.getElementById('diag');
  if (diag) {
    var stepPanels = $$('.diag-step-panel', diag);
    var stepLabel = document.getElementById('diagStepLabel');
    var dots = $$('.diag-progress span', diag);
    var diagBack = document.getElementById('diagBack');
    var diagResult = document.getElementById('diagResult');
    var diagReset = document.getElementById('diagReset');
    var stepLabels = ['01 / 03 · 매장 업종', '02 / 03 · 하루 예상 주문', '03 / 03 · 현재 커피 메뉴'];
    var answers = { industry: null, daily: null, menu: null };
    var step = 0;

    var IND = {
      cafe: { label: '카페', menu: '시그니처 라떼 · 교차 캡슐 믹스', tip: '두 잔 동시 추출로 피크 타임도 여유롭게 운영할 수 있습니다.' },
      bakery: { label: '베이커리', menu: '아메리카노 · 카페라떼', tip: '빵과 잘 어울리는 아메리카노와 라떼를 중심으로 구성해 보세요.' },
      shop: { label: '샵인샵', menu: '티 · 에이드', tip: '기존 메뉴에 부담 없이 얹을 수 있는 티·에이드 라인이 잘 맞습니다.' },
      etc: { label: '식당·기타', menu: '아메리카노 · 에이드', tip: '식사 뒤 한 잔, 식전에는 가벼운 에이드가 잘 어울립니다.' }
    };
    var DAILY = {
      lt10: { planName: '라이트 플랜', planShort: '가볍게 시작하는 플랜', standard: '월 570캡슐 · 하루 19잔 기준', msg: '라이트 플랜 기준에도 여유가 있습니다. 더 작은 규모라면 상담에서 조건을 함께 조정해 드립니다.' },
      '10_20': { planName: '라이트 플랜', planShort: '가볍게 시작하는 플랜', standard: '월 570캡슐 · 하루 19잔 기준', msg: '하루 19잔을 기준으로 한 라이트 플랜이 잘 맞습니다.' },
      '20_30': { planName: '제로 플랜', planShort: '렌탈비 전액 지원', standard: '월 800캡슐 · 하루 약 27잔 기준', msg: '하루 약 27잔을 기준으로 한 제로 플랜으로 렌탈비 전액 지원 조건을 확인해 보세요.' },
      gt30: { planName: '제로 플랜', planShort: '렌탈비 전액 지원', standard: '월 800캡슐 · 하루 약 27잔 기준', msg: '제로 플랜 기준을 웃도는 사용량입니다. 추가 캡슐 공급은 상담에서 안내드립니다.' }
    };
    var MENU = {
      yes: '이미 커피 메뉴가 있으니 새 메뉴 라인 확장부터 상담해 보세요.',
      no: '커피 메뉴가 없어도 괜찮습니다. 코르도 한 대로 별도 장비 없이 메뉴가 완성됩니다.',
      soon: '오픈 전이라면 준비 순서를 상담에서 함께 정리해 드립니다.'
    };

    function showStep(i) {
      step = i;
      stepPanels.forEach(function (p) { p.hidden = Number(p.getAttribute('data-step')) !== i; });
      if (stepLabel) stepLabel.textContent = stepLabels[i];
      dots.forEach(function (d, idx) {
        d.classList.toggle('is-done', idx < i);
        d.classList.toggle('is-current', idx === i);
      });
      if (diagBack) diagBack.hidden = i === 0;
      if (diagResult) diagResult.hidden = true;
    }

    function finishDiag() {
      var ind = IND[answers.industry] || IND.cafe;
      var d = DAILY[answers.daily] || DAILY['10_20'];
      var menuNote = MENU[answers.menu] || MENU.yes;

      stepPanels.forEach(function (p) { p.hidden = true; });
      if (diagBack) diagBack.hidden = true;
      dots.forEach(function (dt) { dt.classList.remove('is-current'); dt.classList.add('is-done'); });
      if (stepLabel) stepLabel.textContent = '진단 완료';

      var titleEl = document.getElementById('diagResultTitle');
      var leadEl = document.getElementById('diagResultLead');
      if (titleEl) titleEl.textContent = ind.label + ' 매장에는 ' + d.planName + '이 잘 맞습니다.';
      if (leadEl) leadEl.textContent = d.msg;
      var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
      set('diagResPlan', d.planName + ' · ' + d.planShort);
      set('diagResStandard', d.standard);
      set('diagResMenu', ind.menu);
      set('diagResTip', ind.tip + ' ' + menuNote);

      if (diagResult) diagResult.hidden = false;
    }

    $$('.diag-opt', diag).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-key');
        answers[key] = btn.getAttribute('data-value');
        $$('.diag-opt', btn.parentElement).forEach(function (o) { o.classList.toggle('is-selected', o === btn); });
        if (step < stepPanels.length - 1) showStep(step + 1);
        else finishDiag();
      });
    });

    if (diagBack) {
      diagBack.addEventListener('click', function () {
        if (step > 0) showStep(step - 1);
      });
    }
    if (diagReset) {
      diagReset.addEventListener('click', function () {
        answers = { industry: null, daily: null, menu: null };
        $$('.diag-opt', diag).forEach(function (o) { o.classList.remove('is-selected'); });
        showStep(0);
      });
    }
    showStep(0);
  }

})();

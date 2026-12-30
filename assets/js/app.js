/* ==========================================================================
   CORDO — khaiwon_gpt_arch app.js
   헤더 스크롤 상태 · 진행바 · 스크롤 스파이 · 모바일 메뉴 · 숫자 카운트업 ·
   업종 탭 필터 · 음료 카테고리 필터 + 상세 다이얼로그 · 머신/렌탈 다이얼로그 ·
   플랜 탭 전환 · 매장 맞춤 진단(3문항) · 스크롤 리빌 · TOP
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------------
     1. 헤더 상태 · 진행 바 · 스크롤 스파이 · TOP 버튼
  ------------------------------------------------------------------ */
  var header = $('#siteHeader');
  var bar = $('#scrollBar');
  var toTop = $('#toTop');
  var navLinks = $$('.nav a[data-nav]');
  var navMap = {};
  navLinks.forEach(function (a) { navMap[a.getAttribute('href').slice(1)] = a; });
  var spyIds = Object.keys(navMap);

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0) + '%';
    }
    if (toTop) toTop.classList.toggle('is-show', y > 600);

    var offset = (header ? header.offsetHeight : 0) + 100;
    // DOM 순서 기준으로 "현재 화면 맨 위에 걸쳐 있는 섹션"을 찾는다 (탭 순서와 무관)
    var spyTargets = ['brand', 'business', 'taste', 'drink', 'product', 'support', 'contact'];
    var alias = { taste: 'drink', contact: null };
    var currentId = null;
    var best = -Infinity;
    spyTargets.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var top = el.getBoundingClientRect().top;
      if (top <= offset && top > best) { best = top; currentId = id; }
    });
    var cur = currentId || 'brand';
    var navKey = Object.prototype.hasOwnProperty.call(alias, cur) ? alias[cur] : cur;
    spyIds.forEach(function (id) {
      if (navMap[id]) navMap[id].classList.toggle('is-active', id === navKey);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------------------------
     2. 모바일 메뉴 (드로어)
  ------------------------------------------------------------------ */
  var menuBtn = $('#menuBtn');
  var mobileMenu = $('#mobileMenu');

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobileMenu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () { setMenu(mobileMenu.hidden); });
    $$('[data-mobile-link]', mobileMenu).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !mobileMenu.hidden) setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && !mobileMenu.hidden) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------
     3. 스크롤 리빌
  ------------------------------------------------------------------ */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          revealIO.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    reveals.forEach(function (el) { revealIO.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------------
     4. 핵심 숫자 카운트업
  ------------------------------------------------------------------ */
  function countUp(el) {
    var target = Number(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    if (!isFinite(target)) return;
    var t0 = null, dur = 900;
    function ease(t) { return 1 - Math.pow(1 - t, 3); }
    function tick(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(target * ease(p)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target + suffix;
    }
    requestAnimationFrame(tick);
  }
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window && counters.length) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          countUp(en.target);
          countIO.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { countIO.observe(el); });
  }

  /* ------------------------------------------------------------------
     5. 탭리스트 키보드 내비게이션 (좌우 화살표 · Home · End)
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
     6. 매장 솔루션 — 업종 탭 필터
  ------------------------------------------------------------------ */
  var indTabs = $$('#industryTabs [role="tab"]');
  var indCards = $$('#industryCards .industry');
  var indGrid = $('#industryCards');

  function applyIndustry(val) {
    indTabs.forEach(function (b) {
      var on = b.getAttribute('data-industry') === val;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    var n = 0;
    indCards.forEach(function (card) {
      var show = val === 'all' || card.getAttribute('data-industry') === val;
      card.hidden = !show;
      if (show) {
        n++;
        card.classList.add('is-in');
      }
    });
    if (indGrid) {
      indGrid.setAttribute('data-mode', val === 'all' ? 'all' : 'solo');
      indGrid.classList.remove('is-switching');
      void indGrid.offsetWidth;
      indGrid.classList.add('is-switching');
    }
    return n;
  }
  indTabs.forEach(function (b) {
    b.addEventListener('click', function () { applyIndustry(b.getAttribute('data-industry')); });
  });

  /* ------------------------------------------------------------------
     7. 음료 컬렉션 — 카테고리 필터 + 상세 다이얼로그
  ------------------------------------------------------------------ */
  var drinkTabs = $$('#drinkFilters [role="tab"]');
  var drinkCards = $$('#drinkGrid .drink-card');
  var drinkCount = $('#drinkCount');
  var catLabel = { coffee: '커피', latte: '라떼·밀크', tea: '티', ade: '에이드', mix: '시그니처 믹스' };

  function applyDrink(cat) {
    drinkTabs.forEach(function (b) {
      var on = b.getAttribute('data-cat') === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    var n = 0;
    drinkCards.forEach(function (card) {
      var show = cat === 'all' || card.getAttribute('data-cat') === cat;
      card.hidden = !show;
      if (show) n++;
    });
    if (drinkCount) {
      drinkCount.textContent = cat === 'all' ? n + '가지 메뉴' : catLabel[cat] + ' ' + n + '가지';
    }
  }
  drinkTabs.forEach(function (b) {
    b.addEventListener('click', function () { applyDrink(b.getAttribute('data-cat')); });
  });
  applyDrink('all');

  /* ------------------------------------------------------------------
     8. 다이얼로그 (네이티브 <dialog>)
  ------------------------------------------------------------------ */
  var dlgDrink = $('#dlg-drink');

  function openDialog(dlg) {
    if (!dlg) return;
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }

  $$('[data-open-dialog]').forEach(function (b) {
    b.addEventListener('click', function () {
      openDialog(document.getElementById(b.getAttribute('data-open-dialog')));
    });
  });

  $$('dialog.dialog').forEach(function (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
    });
    $$('[data-close-dialog]', dlg).forEach(function (b) {
      b.addEventListener('click', function () { dlg.close(); });
    });
  });

  drinkCards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (!dlgDrink) return;
      var catEl = $('#dlgDrinkCat');
      var titleEl = $('#dlgDrinkTitle');
      var descEl = $('#dlgDrinkDesc');
      var media = $('#dlgDrinkMedia');
      var img = $('#dlgDrinkImg');
      var combo = $('#dlgDrinkCombo');
      if (catEl) catEl.textContent = card.getAttribute('data-cat-label') || '';
      if (titleEl) titleEl.textContent = card.getAttribute('data-name') || '';
      if (descEl) descEl.textContent = card.getAttribute('data-desc') || '';

      var src = card.getAttribute('data-img');
      if (media && img) {
        if (src) {
          img.src = src;
          img.alt = card.getAttribute('data-name') || '';
          media.hidden = false;
        } else {
          media.hidden = true;
          img.removeAttribute('src');
          img.alt = '';
        }
      }
      var comboStr = card.getAttribute('data-combo');
      if (combo) {
        combo.innerHTML = '';
        if (comboStr) {
          combo.hidden = false;
          comboStr.split(' + ').forEach(function (part, i) {
            if (i > 0) {
              var em = document.createElement('i');
              em.textContent = '+';
              em.setAttribute('aria-hidden', 'true');
              combo.appendChild(em);
            }
            var sp = document.createElement('span');
            sp.textContent = part;
            combo.appendChild(sp);
          });
        } else {
          combo.hidden = true;
        }
      }
      openDialog(dlgDrink);
    });
  });

  /* ------------------------------------------------------------------
     9. 상생 프로젝트 — ZERO / LITE 플랜 탭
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
     10. 매장 맞춤 진단 (3문항 → 추천 결과)
  ------------------------------------------------------------------ */
  var diag = $('#diag');
  if (diag) {
    var stepPanels = $$('.diag-step-panel', diag);
    var stepLabel = $('#diagStepLabel');
    var dots = $$('.diag-progress span', diag);
    var diagBack = $('#diagBack');
    var diagResult = $('#diagResult');
    var diagReset = $('#diagReset');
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
      dots.forEach(function (d) { d.classList.remove('is-current'); d.classList.add('is-done'); });
      if (stepLabel) stepLabel.textContent = '진단 완료';

      var titleEl = $('#diagResultTitle');
      var leadEl = $('#diagResultLead');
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
        var sibs = $$('.diag-opt', btn.parentElement);
        sibs.forEach(function (o) { o.classList.toggle('is-selected', o === btn); });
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

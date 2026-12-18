/* ==========================================================================
   WOW.JS — интерактивные «фишки» сайта
   1. Конфетти (свой мини-движок на canvas, без библиотек)
   2. Intro-прелоадер «Pipeline loading»
   3. Кастомный курсор + магнитные кнопки
   4. Scramble-эффект для моно-меток
   5. 3D-наклон карточек технологий
   6. Командная палитра Ctrl/⌘ + K
   7. Тренажёр возражений (игра-симулятор переговоров)
   8. Пасхалка: Konami code ↑↑↓↓←→←→BA
   Каждый модуль проверяет наличие своих элементов — файл безопасно
   подключать на любой странице проекта.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const root = document.documentElement;

  /* ---------- Toast (тот же элемент, что и в main.js) ---------- */
  const toastEl = $('[data-toast]');
  let toastTimer;
  const toast = (text) => {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2400);
  };

  /* ======================================================================
     1. КОНФЕТТИ
     ====================================================================== */
  const confetti = (() => {
    let canvas;
    let ctx;
    let parts = [];
    let raf = 0;
    const colors = ['#6b1420', '#8a1c2b', '#e0525f', '#f3f1ec', '#0e0e10', '#2f9e5b'];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ensure = () => {
      if (canvas) return;
      canvas = document.createElement('canvas');
      canvas.className = 'confetti';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
    };

    const frame = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
      parts.forEach((p) => {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.32;          // гравитация
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 1;
        ctx.save();
        ctx.globalAlpha = clamp(p.life / 40);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.rot * 2)); // «переворот» листочка
        ctx.fillStyle = p.c;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.s / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        }
        ctx.restore();
      });
      if (parts.length) raf = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, innerWidth, innerHeight); raf = 0; }
    };

    /** Выстрел конфетти из точки (x, y) */
    return ({ x = innerWidth / 2, y = innerHeight / 2, count = 120, spread = 70, power = 14 } = {}) => {
      if (reduceMotion) return;
      ensure();
      for (let i = 0; i < count; i += 1) {
        const angle = (-90 + (Math.random() - 0.5) * spread * 2) * (Math.PI / 180);
        const v = power * (0.5 + Math.random() * 0.7);
        parts.push({
          x, y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          s: 6 + Math.random() * 8,
          c: colors[(Math.random() * colors.length) | 0],
          round: Math.random() < 0.25,
          life: 110 + Math.random() * 60,
        });
      }
      if (!raf) raf = requestAnimationFrame(frame);
    };
  })();

  /** Праздничный залп с двух сторон экрана */
  const celebrate = () => {
    confetti({ x: innerWidth * 0.15, y: innerHeight, count: 110, spread: 35, power: 22 });
    confetti({ x: innerWidth * 0.85, y: innerHeight, count: 110, spread: 35, power: 22 });
    setTimeout(() => confetti({ x: innerWidth / 2, y: innerHeight * 0.35, count: 90, spread: 180, power: 9 }), 250);
  };

  // Скопировали email — маленький «салют» из кнопки
  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = btn.getBoundingClientRect();
      confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, count: 60, spread: 60, power: 11 });
    });
  });

  /* ======================================================================
     2. INTRO-ПРЕЛОАДЕР
     ====================================================================== */
  const runIntro = () => {
    if (!root.classList.contains('is-intro')) return;
    const stages = ['Поиск', 'Контакт', 'Discovery', 'Презентация', 'Сделка'];
    const el = document.createElement('div');
    el.className = 'intro';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="intro__top">
        <span class="label label--inv">Anastasia Dovydenko · IT Sales</span>
        <span class="label label--inv" data-intro-stage>Loading pipeline</span>
      </div>
      <div class="intro__count"><span data-intro-n>0</span><small>%</small></div>
      <div class="intro__bottom">
        <ol class="intro__stages">${stages.map((s, i) => `<li>0${i + 1} ${s}</li>`).join('')}</ol>
      </div>`;
    document.body.appendChild(el);

    const nEl = $('[data-intro-n]', el);
    const stageEl = $('[data-intro-stage]', el);
    const lis = $$('.intro__stages li', el);
    const dur = 1700;
    const t0 = performance.now();

    const tick = (t) => {
      const k = clamp((t - t0) / dur);
      const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const pct = Math.round(eased * 100);
      nEl.textContent = pct;
      lis.forEach((li, i) => {
        const p = clamp((pct - i * 20) / 20);
        li.style.setProperty('--p', p.toFixed(3));
        li.classList.toggle('is-done', p >= 1);
        if (p > 0 && p < 1) stageEl.textContent = `Stage 0${i + 1} · ${stages[i]}`;
      });
      if (k < 1) {
        requestAnimationFrame(tick);
      } else {
        stageEl.textContent = 'Closed-won ✓';
        setTimeout(() => {
          el.classList.add('is-leaving');
          root.classList.remove('is-intro'); // запускаем появление hero
          try { sessionStorage.setItem('ad-intro', '1'); } catch (e) { /* приватный режим */ }
          setTimeout(() => el.remove(), 1000);
        }, 280);
      }
    };
    requestAnimationFrame(tick);
  };
  runIntro();

  /* ======================================================================
     3. МАГНИТНЫЕ КНОПКИ (без кастомного курсора)
     ====================================================================== */
  if (finePointer && !reduceMotion) {
    const magnets = $$('.btn, .brand__mark, .burger, [data-magnetic]');
    magnets.forEach((m) => {
      const strength = m.classList.contains('brand__mark') ? 0.35 : 0.2;
      m.style.transition = `${getComputedStyle(m).transition}, translate 0.35s var(--ease-out)`;
      m.addEventListener('mousemove', (e) => {
        const r = m.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        m.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
      m.addEventListener('mouseleave', () => { m.style.translate = ''; });
    });
  }

  /* ======================================================================
     5. 3D-НАКЛОН КАРТОЧЕК ТЕХНОЛОГИЙ
     ====================================================================== */
  if (finePointer && !reduceMotion) {
    $$('.tech-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        if (!card.classList.contains('is-in')) return; // ждём окончания reveal
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.classList.add('is-tilt');
        card.classList.remove('is-tilt-out');
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(900px) rotateX(${((0.5 - py) * 8).toFixed(2)}deg) rotateY(${((px - 0.5) * 10).toFixed(2)}deg) translateZ(0)`;
      });
      card.addEventListener('mouseleave', () => {
        card.classList.remove('is-tilt');
        card.classList.add('is-tilt-out');
        card.style.transform = '';
      });
    });
  }

  /* ======================================================================
     7. ТРЕНАЖЁР ВОЗРАЖЕНИЙ
     Состояние: idle → question → feedback → … → result
     ====================================================================== */
  const sim = $('[data-sim]');
  if (sim) {
    const screen = $('[data-sim-screen]', sim);
    const pctEl = $('[data-sim-pct]', sim);
    const ring = $('[data-sim-ring]', sim);
    const gauge = $('.sim__gauge', sim);
    const roundEl = $('[data-sim-round]', sim);
    const funnel = $$('[data-sim-funnel] li', sim);
    const bestEl = $('[data-sim-best]', sim);
    const CIRC = 2 * Math.PI * 52;
    const START = 10;

    /* q — реплика клиента; a — варианты: [текст, оценка good|ok|bad, баллы, комментарий] */
    const ROUNDS = [
      {
        q: 'Дорого. У конкурентов дешевле.',
        a: [
          ['Понимаю. Давайте сравним не цену, а результат: сколько заявок сейчас теряется в месяц? Посчитаем, во сколько это обходится.', 'good', 18, 'Переводит разговор с цены на ценность — клиент сам видит стоимость своей проблемы.'],
          ['Могу сразу дать скидку 30%, если подпишем до пятницы.', 'bad', -6, 'Скидка в первом же ответе обесценивает продукт и учит клиента давить на цену.'],
          ['У нас просто больше функций, поэтому и цена выше.', 'ok', 6, 'Аргумент про функции, а не про задачу клиента. Звучит как оправдание.'],
        ],
      },
      {
        q: 'Нас и Excel устраивает, всё работает.',
        a: [
          ['Excel — прошлый век, все давно перешли на CRM.', 'bad', -8, 'Обесценивает текущий выбор клиента и вызывает защитную реакцию.'],
          ['Здорово, что процесс уже есть. А как руководитель видит, на каком этапе каждая сделка и кто забыл перезвонить?', 'good', 18, 'Не спорит, а задаёт проблемный SPIN-вопрос: клиент сам находит слабое место.'],
          ['Можем импортировать ваши таблицы — переход займёт пару дней.', 'ok', 5, 'Полезно, но рано: клиент ещё не признал, что проблема вообще есть.'],
        ],
      },
      {
        q: 'Пришлите КП на почту, мы посмотрим.',
        a: [
          ['Конечно, отправлю сегодня!', 'ok', 4, 'Вежливо, но «пришлите КП» часто означает мягкий отказ. Без следующего шага сделка зависает.'],
          ['КП никто не читает. Давайте лучше прямо сейчас созвонимся на час.', 'bad', -6, 'Давление и игнор просьбы клиента. Время ЛПР нужно уважать.'],
          ['Пришлю. Чтобы КП было про вас, а не шаблоном, уточню: сколько менеджеров в отделе и кто ещё участвует в решении?', 'good', 18, 'Соглашается, но квалифицирует по BANT (полномочия) и делает КП персональным.'],
        ],
      },
      {
        q: 'Сейчас не время. Вернитесь в следующем квартале.',
        a: [
          ['Договорились. Что должно произойти к тому моменту, чтобы тема стала актуальной? Поставлю созвон на 10 марта — удобно?', 'good', 18, 'Выясняет реальную причину и фиксирует конкретный следующий шаг с датой.'],
          ['Хорошо, тогда до свидания!', 'bad', -4, 'Сдаётся без попытки понять причину и без договорённости о следующем контакте.'],
          ['Понимаю, но в следующем квартале цены вырастут.', 'ok', 3, 'Искусственная срочность работает слабо и подрывает доверие.'],
        ],
      },
      {
        q: 'У нас уже есть подрядчик, мы с ним работаем.',
        a: [
          ['Можем поработать параллельно — для сравнения.', 'ok', 6, 'Неплохо, но без понимания, чем клиент недоволен, предложение повисает в воздухе.'],
          ['Здорово, что есть надёжный партнёр. Если бы вы могли что-то улучшить в текущей работе — что бы это было?', 'good', 18, 'Уважает выбор клиента и мягко ищет неудовлетворённую потребность.'],
          ['Мы лучше: у них, кстати, плохие отзывы.', 'bad', -8, 'Критика конкурента выглядит непрофессионально и бьёт по доверию.'],
        ],
      },
    ];

    const VERDICT = { good: 'Сильный ответ', ok: 'Можно лучше', bad: 'Сделка под угрозой' };

    let state = { round: 0, pct: START, answers: [], busy: false };
    let shownPct = START;

    const getBest = () => { try { return Number(localStorage.getItem('ad-sim-best')) || 0; } catch { return 0; } };
    const setBest = (v) => { try { localStorage.setItem('ad-sim-best', String(v)); } catch { /* ignore */ } };
    const renderBest = () => { const b = getBest(); bestEl.textContent = b ? `${b}%` : '—'; };

    const setPct = (to, mood) => {
      ring.style.strokeDashoffset = String(CIRC * (1 - to / 100));
      gauge.classList.toggle('is-hot', to >= 70);
      gauge.classList.remove('is-bump', 'is-drop');
      void gauge.offsetWidth; // перезапуск анимации
      if (mood) gauge.classList.add(mood);
      const from = shownPct;
      const t0 = performance.now();
      const step = (t) => {
        const k = clamp((t - t0) / 700);
        shownPct = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
        pctEl.textContent = shownPct;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const renderFunnel = () => {
      funnel.forEach((li, i) => {
        const a = state.answers[i];
        li.className = a ? `is-${a.grade}` : (i === state.round && state.round < ROUNDS.length && state.started ? 'is-current' : '');
      });
      roundEl.textContent = `Раунд ${Math.min(state.round + (state.started ? 1 : 0), ROUNDS.length)} / ${ROUNDS.length}`;
    };

    const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    const renderIntro = () => {
      screen.innerHTML = `
        <div class="sim__intro">
          <span class="label label--inv"><i class="dot dot--signal" aria-hidden="true"></i>Входящий звонок</span>
          <h3>Клиент сомневается.<br>Ваша задача — <em>довести до сделки</em>.</h3>
          <p>Вы — менеджер по продажам CRM-системы. На каждое возражение есть три ответа: сильный, средний и провальный. Наберите 70% — и сделка закрыта.</p>
          <ul class="sim__rules">
            <li class="chip">5 раундов</li><li class="chip">Клавиши 1 · 2 · 3</li><li class="chip">~1 минута</li>
          </ul>
          <button class="btn btn--paper" type="button" data-sim-start data-cursor="Поехали">Принять звонок <span class="btn__arrow" aria-hidden="true">→</span></button>
        </div>`;
      $('[data-sim-start]', screen).addEventListener('click', start);
    };

    const start = () => {
      state = { round: 0, pct: START, answers: [], busy: false, started: true };
      setPct(START);
      renderFunnel();
      ask();
    };

    const ask = async () => {
      const r = ROUNDS[state.round];
      state.busy = true;
      renderFunnel();
      screen.innerHTML = '<div class="sim__typing" aria-label="Клиент печатает"><i></i><i></i><i></i></div>';
      await sleep(reduceMotion ? 0 : 750);
      const opts = shuffle(r.a);
      screen.innerHTML = `
        <div class="sim__bubble sim__bubble--them"><span class="label label--inv">Ольга · клиент</span><p>${esc(r.q)}</p></div>
        <div class="sim__options" role="group" aria-label="Варианты ответа">
          ${opts.map((o, i) => `<button type="button" class="sim__opt" style="--i:${i}" data-grade="${o[1]}" data-idx="${r.a.indexOf(o)}"><kbd>${i + 1}</kbd><span>${esc(o[0])}</span></button>`).join('')}
        </div>`;
      state.busy = false;
      $$('.sim__opt', screen).forEach((b) => b.addEventListener('click', () => answer(Number(b.dataset.idx), b)));
      if (!finePointer) return;
      $('.sim__opt', screen)?.focus({ preventScroll: true });
    };

    const answer = async (idx, btn) => {
      if (state.busy) return;
      state.busy = true;
      const r = ROUNDS[state.round];
      const [text, grade, delta, why] = r.a[idx];
      state.answers.push({ q: r.q, grade, delta });
      state.pct = clamp(state.pct + delta, 0, 100);

      $('.sim__options', screen).remove();
      screen.insertAdjacentHTML('beforeend', `
        <div class="sim__bubble sim__bubble--me"><span class="label">Вы</span>${esc(text)}</div>`);
      await sleep(reduceMotion ? 0 : 450);

      setPct(state.pct, delta > 0 ? 'is-bump' : 'is-drop');
      renderFunnel();
      if (grade === 'good' && btn) {
        const rr = gauge.getBoundingClientRect();
        confetti({ x: rr.left + rr.width / 2, y: rr.top + rr.height / 2, count: 28, spread: 50, power: 8 });
      }

      const last = state.round === ROUNDS.length - 1;
      screen.insertAdjacentHTML('beforeend', `
        <div class="sim__feedback is-${grade}">
          <span class="sim__delta">${delta > 0 ? '+' : ''}${delta}%</span>
          <b>${VERDICT[grade]}</b>
          <p>${esc(why)}</p>
        </div>
        <button class="btn btn--paper btn--sm sim__next" type="button" data-sim-next>${last ? 'Итог звонка' : 'Следующее возражение'} <span class="btn__arrow" aria-hidden="true">→</span></button>`);
      const next = $('[data-sim-next]', screen);
      next.addEventListener('click', () => {
        state.round += 1;
        if (state.round >= ROUNDS.length) finish(); else ask();
      });
      if (finePointer) next.focus({ preventScroll: true });
      state.busy = false;
    };

    const finish = () => {
      state.started = false;
      const p = state.pct;
      const won = p >= 70;
      const best = Math.max(getBest(), p);
      const isRecord = p > getBest();
      setBest(best);
      renderBest();
      renderFunnel();
      roundEl.textContent = won ? 'Closed-won' : p >= 40 ? 'В работе' : 'Closed-lost';
      const title = won
        ? 'Сделка закрыта! Вы мыслите как сейлз.'
        : p >= 40 ? 'Сделка в работе — нужен follow-up.' : 'Клиент ушёл. Но это тоже опыт.';
      const text = won
        ? 'Вы спрашивали, а не продавливали, — именно так я и строю разговор с клиентом.'
        : 'Лучшие ответы — это вопросы о задаче клиента, а не скидки и давление. Попробуйте ещё раз!';
      const icon = { good: '✓', ok: '~', bad: '✕' };
      screen.innerHTML = `
        <div class="sim__result">
          <span class="label label--inv">${isRecord ? 'Новый рекорд · ' : ''}Итог звонка</span>
          <div class="sim__result-big">${p}<em>%</em></div>
          <h3>${title}</h3>
          <p>${text}</p>
          <ol class="sim__recap">
            ${state.answers.map((a) => `<li><span class="is-${a.grade}">${icon[a.grade]}</span><span>${esc(a.q)}</span><span>${a.delta > 0 ? '+' : ''}${a.delta}%</span></li>`).join('')}
          </ol>
          <div class="btn-row">
            <button class="btn btn--paper btn--sm" type="button" data-sim-again>Сыграть ещё раз</button>
            <a class="btn btn--wine btn--sm" href="#contact">Обсудить стажировку <span class="btn__arrow" aria-hidden="true">→</span></a>
          </div>
        </div>`;
      $('[data-sim-again]', screen).addEventListener('click', start);
      if (won) { celebrate(); toast('Closed-won! 🎉'); }
    };

    // Клавиши 1/2/3 — выбор ответа, Enter — дальше (когда тренажёр в зоне видимости)
    document.addEventListener('keydown', (e) => {
      if ($('[data-menu]')?.classList.contains('is-open') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
      const r = sim.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      if (['1', '2', '3'].includes(e.key)) {
        const b = $$('.sim__opt', screen)[Number(e.key) - 1];
        if (b) { e.preventDefault(); b.click(); }
      }
    });

    ring.style.strokeDasharray = String(CIRC);
    setPct(START);
    renderBest();
    renderFunnel();
    renderIntro();
  }

  /* ======================================================================
     8. ПАСХАЛКА: Konami code
     ====================================================================== */
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kPos = 0;
  document.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = key === KONAMI[kPos] ? kPos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (kPos === KONAMI.length) {
      kPos = 0;
      celebrate();
      toast('Секретная сделка закрыта 🎉 Вы нашли пасхалку!');
    }
  });

  // Подсказка для любопытных разработчиков
  console.log(
    '%cAD%c  Привет! Нажмите Ctrl/⌘ + K — там есть кое-что интересное. А ещё попробуйте Konami code 😉',
    'background:#6b1420;color:#fff;font-weight:700;padding:4px 8px',
    'color:#6b1420',
  );
})();

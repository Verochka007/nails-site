/* =====================================================
   ОСТРЫЕ КОГОТКИ
   1) «живые» фото в разделе «Наши работы»
   2) окно записи: услуги, календарь, время, контакты
   ===================================================== */
   (function () {
    'use strict';
  
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
    /* =====================================================
       1. ЖИВЫЕ ФОТО
       2,5 секунды видно фото, потом плавно идёт видео.
       Когда блок уходит с экрана, видео останавливается.
       ===================================================== */
    (function liveVideos() {
      var DELAY = 2500;
      var blocks = document.querySelectorAll('.work-media');
      if (!blocks.length || reduceMotion || !('IntersectionObserver' in window)) return;
  
      Array.prototype.forEach.call(blocks, function (block) {
        var video = block.querySelector('video');
        if (!video) return;
        var timer = null;
        video.muted = true;
  
        video.addEventListener('playing', function () { block.classList.add('is-live'); });
        video.addEventListener('error', function () { block.classList.remove('is-live'); });
  
        function start() {
          clearTimeout(timer);
          timer = setTimeout(function () {
            var p = video.play();
            if (p && p.catch) p.catch(function () {});
          }, DELAY);
        }
  
        function stop() {
          clearTimeout(timer);
          video.pause();
          block.classList.remove('is-live');
          setTimeout(function () {
            if (!block.classList.contains('is-live')) video.currentTime = 0;
          }, 900);
        }
  
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) { video.preload = 'auto'; start(); } else { stop(); }
          });
        }, { threshold: 0.5 }).observe(block);
      });
    })();
  
    /* =====================================================
       2. ЗАПИСЬ
       ===================================================== */
    (function booking() {
      var modal = document.getElementById('bookModal');
      if (!modal) return;
  
      /* ---------- Услуги (цены и время из вашего прайса) ----------
         min  — сколько минут занимает услуга
         from — цена «от»                                              */
      var SERVICES = [
        { group: 'Маникюр', items: [
          { id: 'm1', name: 'Аппаратный маникюр без покрытия', price: 1200, min: 60 },
          { id: 'm2', name: 'Маникюр + гель-лак (один цвет)', price: 2000, min: 120 },
          { id: 'm3', name: 'Маникюр + гель-лак (два цвета)', price: 2300, min: 120 }
        ]},
        { group: 'Наращивание', items: [
          { id: 'n1', name: 'Наращивание гелем', price: 3000, min: 150, from: true },
          { id: 'n2', name: 'Наращивание акрилом', price: 3200, min: 150, from: true },
          { id: 'n3', name: 'Коррекция наращённых ногтей', price: 2500, min: 120, from: true }
        ]},
        { group: 'Дизайн', items: [
          { id: 'd1', name: 'Акцент на 1–2 пальца', price: 300, min: 20, from: true },
          { id: 'd2', name: 'Дизайн на все ногти', price: 800, min: 40, from: true },
          { id: 'd3', name: 'Сложная роспись / 3D', price: 1200, min: 60, from: true }
        ]},
        { group: 'Снятие и уход', items: [
          { id: 's1', name: 'Снятие гель-лака', price: 400, min: 30 },
          { id: 's2', name: 'Снятие наращённых ногтей', price: 600, min: 40 },
          { id: 's3', name: 'Уход за кожей рук', price: 500, min: 30, from: true }
        ]},
        { group: 'Комплексы', items: [
          { id: 'c1', name: 'Маникюр + покрытие + дизайн на 2 пальца', price: 2500, min: 150 }
        ]}
      ];
  
      /* Режим работы (час открытия и закрытия), как в контактах */
      function workHours(date) {
        var d = date.getDay();                 // 0 = воскресенье, 6 = суббота
        return (d === 0 || d === 6) ? { open: 11, close: 20 } : { open: 10, close: 21 };
      }

  
  
  var MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
      var MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
      var WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
      var STEP_TITLES = ['', 'Услуги', 'Дата', 'Время', 'Контакты'];
      var MAX_MONTH_AHEAD = 2;
  
      /* ---------- Элементы ---------- */
      var box = modal.querySelector('.modal__box');
      var elProgress = document.getElementById('bookProgress');
      var elSvcList = document.getElementById('svcList');
      var elSvcSum = document.getElementById('svcSum');
      var elCalMonth = document.getElementById('calMonth');
      var elCalGrid = document.getElementById('calGrid');
      var btnPrev = document.getElementById('calPrev');
      var btnNext = document.getElementById('calNext');
      var elSlotDate = document.getElementById('slotDate');
      var elSlots = document.getElementById('slotList');
      var elSlotEmpty = document.getElementById('slotEmpty');
      var elSummary = document.getElementById('bookSummary');
      var elDone = document.getElementById('bookDone');
      var elErr = document.getElementById('bookErr');
      var btnBack = document.getElementById('bookBack');
      var btnForward = document.getElementById('bookNext');
      var fName = document.getElementById('bName');
      var fPhone = document.getElementById('bPhone');
      var fComment = document.getElementById('bComment');
  
      /* ---------- Состояние ---------- */
      var step = 1;
      var chosen = {};            // выбранные услуги: id -> услуга
      var chosenDate = null;      // Date
      var chosenTime = null;      // минуты от полуночи
      var monthOffset = 0;        // 0 = текущий месяц
      var lastFocus = null;
  
      /* ---------- Вспомогательное ---------- */
      function money(n) {
        return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + '\u00A0\u20BD';
      }
  
      function dur(min) {
        var h = Math.floor(min / 60), m = min % 60;
        if (!h) return m + '\u00A0\u043C\u0438\u043D';
        return h + '\u00A0\u0447' + (m ? ' ' + m + '\u00A0\u043C\u0438\u043D' : '');
      }
  
      function clock(min) {
        var h = Math.floor(min / 60), m = min % 60;
        return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
      }
  
      function dateText(d) {
        return d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear() + ', ' + WEEKDAYS[d.getDay()];
      }
  
      function dayKey(d) {
        return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
      }
  
      // Постоянное «случайное» число 0–99 для одной и той же даты (демо-занятость)
      function hash(n) {
        n = (n ^ 61) ^ (n >>> 16);
        n = n + (n << 3);
        n = n ^ (n >>> 4);
        n = Math.imul(n, 0x27d4eb2d);
        n = n ^ (n >>> 15);
        return Math.abs(n) % 100;
      }
  
      function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  
      var today = startOfDay(new Date());
      var tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  
      function dayStatus(d) {
        if (d < tomorrow) return 'past';       // записаться можно со следующего дня
        var ahead = Math.round((d - today) / 86400000);
        if (ahead === 2 || ahead === 9) return 'busy';   // чтобы фиолетовые дни были видны в любой момент
        var weekend = d.getDay() === 0 || d.getDay() === 6;
        return hash(dayKey(d)) < (weekend ? 38 : 26) ? 'busy' : 'free';
      }
  
      function totals() {
        var price = 0, min = 0, from = false, count = 0;
        Object.keys(chosen).forEach(function (id) {
          var s = chosen[id];
          price += s.price; min += s.min; count++;
          if (s.from) from = true;
        });
        return { price: price, min: min, from: from, count: count };
      }
  
      function el(tag, cls, text) {
        var e = document.createElement(tag);

  if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
      }
  
      /* ---------- Шаг 1: услуги ---------- */
      function buildServices() {
        elSvcList.innerHTML = '';
        SERVICES.forEach(function (g) {
          var wrap = el('div', 'svc-group');
          wrap.appendChild(el('h3', '', g.group));
          g.items.forEach(function (s) {
            var label = el('label', 'svc');
            var input = document.createElement('input');
            input.type = 'checkbox';
            input.value = s.id;
            input.addEventListener('change', function () {
              if (input.checked) chosen[s.id] = s; else delete chosen[s.id];
              chosenTime = null;          // при смене услуг время нужно выбрать заново
              elErr.textContent = '';
              renderSum();
            });
            var body = el('span', 'svc__body');
            body.appendChild(el('span', 'svc__name', s.name));
            body.appendChild(el('span', 'svc__meta', dur(s.min) + ' \u00B7 ' + (s.from ? '\u043E\u0442 ' : '') + money(s.price)));
            label.appendChild(input);
            label.appendChild(body);
            wrap.appendChild(label);
          });
          elSvcList.appendChild(wrap);
        });
      }
  
      function renderSum() {
        var t = totals();
        if (!t.count) { elSvcSum.textContent = 'Выберите хотя бы одну услугу'; return; }
        elSvcSum.textContent = 'Выбрано: ' + t.count + ' \u00B7 ' + dur(t.min) + ' \u00B7 ' + (t.from ? '\u043E\u0442 ' : '') + money(t.price);
      }
  
      /* ---------- Шаг 2: календарь ---------- */
      function renderCalendar() {
        var base = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
        var y = base.getFullYear(), m = base.getMonth();
        elCalMonth.textContent = MONTHS[m] + ' ' + y;
        btnPrev.disabled = monthOffset <= 0;
        btnNext.disabled = monthOffset >= MAX_MONTH_AHEAD;
  
        elCalGrid.innerHTML = '';
        ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].forEach(function (n) {
          elCalGrid.appendChild(el('div', 'cal__dow', n));
        });
  
        var offset = (base.getDay() + 6) % 7;                 // неделя начинается с понедельника
        for (var i = 0; i < offset; i++) elCalGrid.appendChild(el('span'));
  
        var daysInMonth = new Date(y, m + 1, 0).getDate();
        for (var day = 1; day <= daysInMonth; day++) {
          (function (date) {
            var status = dayStatus(date);
            var b = el('button', 'cal__day', String(date.getDate()));
            b.type = 'button';
            if (status === 'past') { b.className += ' is-past'; b.disabled = true; b.setAttribute('aria-label', date.getDate() + ' ' + MONTHS_GEN[date.getMonth()] + ', недоступно'); }
            else if (status === 'busy') { b.className += ' is-busy'; b.disabled = true; b.setAttribute('aria-label', date.getDate() + ' ' + MONTHS_GEN[date.getMonth()] + ', все места заняты'); }
            else {
              b.setAttribute('aria-label', date.getDate() + ' ' + MONTHS_GEN[date.getMonth()] + ', есть свободное время');
              if (chosenDate && dayKey(chosenDate) === dayKey(date)) b.className += ' is-selected';
              b.addEventListener('click', function () {
                chosenDate = date;
                chosenTime = null;
                elErr.textContent = '';
                renderCalendar();
              });
            }
            elCalGrid.appendChild(b);
          })(new Date(y, m, day));
        }
      }
  
      /* ---------- Шаг 3: время ---------- */
      function renderSlots() {
        elSlots.innerHTML = '';
        elSlotDate.textContent = dateText(chosenDate) + ' \u00B7 ' + dur(totals().min);
        var hours = workHours(chosenDate);
        var need = totals().min;
        var any = false;
  
        for (var h = hours.open; h < hours.close; h++) {
          var start = h * 60;
          if (start + need > hours.close * 60) continue;           // услуга не успеет закончиться до закрытия
          any = true;
          (function (start, h) {

  var taken = hash(dayKey(chosenDate) * 24 + h) < 35;   // условно занятое время
            var b = el('button', 'slot', clock(start));
            b.type = 'button';
            if (taken) { b.disabled = true; b.setAttribute('aria-label', clock(start) + ', занято'); }
            else {
              if (chosenTime === start) b.className += ' is-selected';
              b.addEventListener('click', function () {
                chosenTime = start;
                elErr.textContent = '';
                renderSlots();
              });
            }
            elSlots.appendChild(b);
          })(start, h);
        }
        elSlotEmpty.hidden = any;
      }
  
      /* ---------- Шаг 4: итог перед отправкой ---------- */
      function renderSummary() {
        var t = totals();
        elSummary.innerHTML = '';
        var names = Object.keys(chosen).map(function (id) { return chosen[id].name; }).join(', ');
        elSummary.appendChild(el('div', '', 'Услуги: ' + names));
        elSummary.appendChild(el('div', '', 'Дата: ' + dateText(chosenDate)));
        elSummary.appendChild(el('div', '', 'Время: ' + clock(chosenTime) + '\u2013' + clock(chosenTime + t.min) + ' (' + dur(t.min) + ')'));
        elSummary.appendChild(el('div', '', 'Стоимость: ' + (t.from ? '\u043E\u0442 ' : '') + money(t.price)));
      }
  
      /* ---------- Переключение шагов ---------- */
      function showStep(n) {
        step = n;
        Array.prototype.forEach.call(modal.querySelectorAll('.book-step'), function (s) {
          s.hidden = Number(s.getAttribute('data-step')) !== n;
        });
        elErr.textContent = '';
  
        if (n <= 4) elProgress.textContent = 'Шаг ' + n + ' из 4 \u00B7 ' + STEP_TITLES[n];
        else elProgress.textContent = '';
  
        if (n === 2) renderCalendar();
        if (n === 3) renderSlots();
        if (n === 4) renderSummary();
  
        btnBack.hidden = (n === 1 || n === 5);
        btnForward.hidden = false;
        btnForward.textContent = n === 4 ? 'Записаться' : (n === 5 ? 'Закрыть' : 'Далее');
        box.scrollTop = 0;
      }
  
      function validate() {
        if (step === 1 && !totals().count) return 'Выберите хотя бы одну услугу';
        if (step === 2 && !chosenDate) return 'Выберите свободный день';
        if (step === 3 && chosenTime === null) return 'Выберите время';
        if (step === 4) {
          if (fName.value.trim().length < 2) return 'Введите имя';
          var digits = fPhone.value.replace(/\D/g, '');
          if (digits.length < 10 || digits.length > 11) return 'Введите номер телефона (10\u201311 цифр)';
        }
        return '';
      }
  
      function finish() {
        var t = totals();
        elDone.className = 'book-step book-done';
        elDone.innerHTML = '';
        elDone.appendChild(el('h3', '', fName.value.trim() + ', вы записаны (демо)'));
        elDone.appendChild(el('p', '', dateText(chosenDate) + ', ' + clock(chosenTime) + '\u2013' + clock(chosenTime + t.min)));
        elDone.appendChild(el('p', '', 'Стоимость: ' + (t.from ? '\u043E\u0442 ' : '') + money(t.price) + '. Мастер перезвонит по номеру ' + fPhone.value.trim() + ' для подтверждения.'));
        elDone.appendChild(el('p', 'book-demo', 'Это демо-проект: запись никуда не отправлена.'));
        showStep(5);
        elDone.focus();
      }
  
      btnForward.addEventListener('click', function () {
        if (step === 5) { closeModal(); return; }
        var err = validate();
        if (err) { elErr.textContent = err; return; }
        if (step === 4) finish(); else showStep(step + 1);
      });
  
      btnBack.addEventListener('click', function () {
        if (step > 1 && step < 5) showStep(step - 1);
      });
  
      btnPrev.addEventListener('click', function () { if (monthOffset > 0) { monthOffset--; renderCalendar(); } });
      btnNext.addEventListener('click', function () { if (monthOffset < MAX_MONTH_AHEAD) { monthOffset++; renderCalendar(); } });
  
      /* ---------- Открытие и закрытие окна ---------- */
      function resetAll() {
        chosen = {}; chosenDate = null; chosenTime = null; monthOffset = 0;

  fName.value = ''; fPhone.value = ''; fComment.value = '';
        elDone.className = 'book-step';
        buildServices();
        renderSum();
      }
  
      function openModal() {
        lastFocus = document.activeElement;
        if (step === 5 || !elSvcList.children.length) { resetAll(); }
        showStep(step === 5 ? 1 : step);
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        box.focus();
      }
  
      function closeModal() {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        if (step === 5) { step = 1; resetAll(); }
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      }
  
      Array.prototype.forEach.call(document.querySelectorAll('[data-open-booking]'), function (b) {
        b.addEventListener('click', openModal);
      });
      document.getElementById('bookClose').addEventListener('click', closeModal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  
      document.addEventListener('keydown', function (e) {
        if (!modal.classList.contains('is-open')) return;
        if (e.key === 'Escape') { closeModal(); return; }
        if (e.key === 'Tab') {                                   // Tab не уходит за пределы окна
          var f = box.querySelectorAll('button:not([disabled]), input, textarea');
          var list = Array.prototype.filter.call(f, function (n) { return n.offsetParent !== null; });
          if (!list.length) return;
          var first = list[0], last = list[list.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
  
      resetAll();
    })();
  })();
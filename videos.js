/* =====================================================
   Фото в «Наших работах» оживают:
   сначала 2,5 секунды видно фото, потом плавно идёт видео.
   Когда блок уходит с экрана, видео останавливается,
   и снова показывается фото.
   ===================================================== */
   (function () {
    'use strict';
  
    var DELAY = 2500;   // сколько миллисекунд показывать неподвижное фото
  
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var blocks = document.querySelectorAll('.work-media');
  
    // Если анимации отключены или браузер старый, остаются обычные фото
    if (!blocks.length || reduceMotion || !('IntersectionObserver' in window)) return;
  
    Array.prototype.forEach.call(blocks, function (block) {
      var video = block.querySelector('video');
      if (!video) return;
  
      var timer = null;
      video.muted = true;   // видео без звука: так телефон разрешает запуск без нажатия
  
      // Видео реально пошло: проявляем его поверх фото
      video.addEventListener('playing', function () { block.classList.add('is-live'); });
      // Если файла нет или он не открылся, остаётся фото
      video.addEventListener('error', function () { block.classList.remove('is-live'); });
  
      function start() {
        clearTimeout(timer);
        timer = setTimeout(function () {
          var p = video.play();
          if (p && p.catch) p.catch(function () { /* браузер не разрешил: останется фото */ });
        }, DELAY);
      }
  
      function stop() {
        clearTimeout(timer);
        video.pause();
        block.classList.remove('is-live');            // плавно возвращаем фото
        setTimeout(function () {
          if (!block.classList.contains('is-live')) video.currentTime = 0;   // следующий раз с начала
        }, 900);
      }
  
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            video.preload = 'auto';                   // начинаем подгружать видео заранее
            start();
          } else {
            stop();
          }
        });
      }, { threshold: 0.5 });
  
      observer.observe(block);
    });
  })();
/* =====================================================
   MATA.RAW — Pablo Mata · interacciones
   Índice:
   0. Utilidades
   1. Scroll suave (Lenis) y navegación
   2. Cursor personalizado
   3. Animaciones al hacer scroll (reveals)
   4. Parallax (hero con el ratón, proyectos con el scroll)
   5. Botones con borde luminoso
   6. Rail lateral de proyectos
   7. Copiar email y volver arriba
   8. Música de fondo
   9. Vídeos en bucle
   ===================================================== */

(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 0. Utilidades ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- 1. Scroll suave y navegación ---------- */
  var lenis = null;
  if (window.Lenis && !reduceMotion) {
    lenis = new window.Lenis({ duration: 1.2, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    doc.classList.add("lenis", "lenis-smooth");
  }

  function scrollToTarget(target) {
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  // Cualquier elemento con data-scroll="#id" lleva a esa sección
  $$("[data-scroll]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      var target = $(el.getAttribute("data-scroll"));
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target);
    });
  });

  /* ---------- 2. Cursor personalizado ---------- */
  var cursor = $(".cursor");
  
  if (cursor && finePointer) {
    // Sin suavizado: el anillo se coloca exactamente donde está el ratón
    window.addEventListener("mousemove", function (e) {
      cursor.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)";
      if (!cursor.classList.contains("is-ready")) {      // al primer movimiento: se muestra el círculo y se oculta el puntero del sistema
        cursor.classList.add("is-ready");
        doc.classList.add("has-cursor");
      }
    }, { passive: true });
    document.addEventListener("mouseover", function (e) {
      cursor.classList.toggle("is-hover", !!e.target.closest("a, button"));
    });
  }

  /* ---------- 3. Reveals al hacer scroll ---------- */
  var revealTargets = $$(".reveal, .mask, .line");

  // Los efectos se repiten: aparecen al entrar en pantalla y se reinician al salir del todo,
  // así vuelven a animarse tanto al bajar como al subir.
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.intersectionRatio >= 0.15) {
          entry.target.classList.add("is-in");
        } else if (entry.intersectionRatio === 0) {
          entry.target.classList.remove("is-in");
        }
      });
    }, { threshold: [0, 0.15], rootMargin: "0px 0px -6% 0px" });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- 4. Parallax ---------- */
  // 4a. Hero: las imágenes se mueven suavemente con el ratón
  var heroArt = $(".hero__art");
  var heroItems = $$(".hero__img");
  var heroTarget = { x: 0, y: 0 };
  var heroCur = { x: 0, y: 0 };

  if (heroArt && finePointer && !reduceMotion) {
    window.addEventListener("mousemove", function (e) {
      heroTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      heroTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });
  }

  // 4b. Proyectos: la imagen principal se desplaza al hacer scroll
  var parallaxEls = $$("[data-parallax]");

  function updateScrollParallax() {
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > vh + 100) return;
      var amount = parseFloat(el.getAttribute("data-parallax")) || 0.07;
      var progress = (rect.top + rect.height / 2 - vh / 2) / vh;        // -1 .. 1 aprox.
      var shift = Math.max(-1, Math.min(1, progress)) * amount * -100;   // en % de la imagen
      var img = el.firstElementChild;
      if (img) img.style.translate = "0 " + shift.toFixed(2) + "%";
    });
  }

  /* ---------- 5. Botones con borde luminoso ---------- */
  $$(".spec-btn").forEach(function (btn) {
    var ring = $(".spec-ring", btn);
    if (!ring) return;
    btn.addEventListener("mousemove", function (e) {
      var r = btn.getBoundingClientRect();
      ring.style.setProperty("--mx", e.clientX - r.left + "px");
      ring.style.setProperty("--my", e.clientY - r.top + "px");
      ring.style.setProperty("--go", "1");
    });
    btn.addEventListener("mouseleave", function () { ring.style.setProperty("--go", "0"); });
  });

  /* ---------- 6. Rail lateral de proyectos ---------- */
  var rail = $("#sideRail .side-rail__pill");
  var projects = $$(".project");
  var dots = [];

  if (rail) {
    projects.forEach(function (p, i) {
      var n = String(i + 1).padStart(2, "0");
      var title = $(".project__title", p);
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "rail-dot";
      dot.setAttribute("aria-label", n + " — " + (title ? title.textContent : "Proyecto"));
      dot.addEventListener("click", function () { scrollToTarget(p); });
      rail.appendChild(dot);
      dots.push(dot);
    });
  }

  function updateRail() {
    if (!dots.length) return;
    var mid = window.innerHeight / 2;
    var active = -1;
    projects.forEach(function (p, i) {
      var r = p.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) active = i;
    });
    dots.forEach(function (d, i) { d.classList.toggle("is-active", i === active); });
  }

  /* ---------- 7. Copiar email y volver arriba ---------- */
  var copyBtn = $("#copyMail");
  var copyText = $("#copyMailText");
  var mailLink = $("#mailLink");

  if (copyBtn && mailLink) {
    copyBtn.addEventListener("click", function () {
      var email = mailLink.textContent.trim();
      var done = function () {
        copyText.textContent = "¡Copiado!";
        setTimeout(function () { copyText.textContent = "Copiar email"; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = email;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }
    });
  }

  var backTop = $("#backTop");
  if (backTop) {
    backTop.addEventListener("click", function () {
      if (lenis) lenis.scrollTo(0, { duration: 1.6 });
      else window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- 8. Música de fondo ---------- */
  var music = $("#bgMusic");
  var musicBtn = $("#musicBtn");
  var MUSIC_VOLUME = 0.35;
  var wantMusic = true;           // el usuario quiere música (por defecto sí)
  var fadeTimer = null;

  try { if (localStorage.getItem("mataraw-music") === "off") wantMusic = false; } catch (e) {}

  function saveMusicPref() {
    try { localStorage.setItem("mataraw-music", wantMusic ? "on" : "off"); } catch (e) {}
  }

  function setMusicUI() {
    if (!musicBtn) return;
    var on = !music.paused;
    musicBtn.classList.toggle("is-on", on);
    musicBtn.setAttribute("aria-pressed", on ? "true" : "false");
    musicBtn.setAttribute("aria-label", on ? "Silenciar música" : "Activar música");
  }

  function fadeTo(target, ms, done) {
    clearInterval(fadeTimer);
    var start = music.volume, t0 = performance.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (performance.now() - t0) / ms);
      music.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k >= 1) { clearInterval(fadeTimer); if (done) done(); }
    }, 40);
  }

  function playMusic() {
    music.volume = 0;
    var p = music.play();
    var ok = function () { setMusicUI(); fadeTo(MUSIC_VOLUME, 2500); };
    if (p && p.then) p.then(ok, function () { setMusicUI(); }); else ok();
  }

  function pauseMusic() {
    fadeTo(0, 700, function () { music.pause(); setMusicUI(); });
    musicBtn.classList.remove("is-on");
  }

  if (music && musicBtn) {
    music.volume = 0;
    setMusicUI();

    // Los navegadores bloquean el audio hasta que el usuario interactúa:
    // se intenta al cargar y, si no deja, arranca con el primer clic / tecla / toque.
    if (wantMusic) playMusic();
    var unlock = function (e) {
      if (musicBtn.contains(e.target)) return;      // el botón se encarga solo
      if (wantMusic && music.paused) playMusic();
      removeEventListener("pointerdown", unlock);
      removeEventListener("keydown", unlock);
    };
    addEventListener("pointerdown", unlock);
    addEventListener("keydown", unlock);

    musicBtn.addEventListener("click", function () {
      if (music.paused) { wantMusic = true; playMusic(); }
      else { wantMusic = false; pauseMusic(); }
      saveMusicPref();
    });
  }

  /* ---------- 9. Vídeos en bucle ---------- */
  // Se reproducen solo mientras están a la vista (ahorra batería) y no se mueven si el usuario pide menos animación
  var loopVideos = $$("video[loop]");
  if (loopVideos.length) {
    if (reduceMotion) {
      loopVideos.forEach(function (v) { v.removeAttribute("autoplay"); v.pause(); });
    } else if ("IntersectionObserver" in window) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target;
          if (entry.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          else v.pause();
        });
      }, { threshold: 0.25 });
      loopVideos.forEach(function (v) { vio.observe(v); });
    }
  }

  /* ---------- Bucle principal ---------- */
  function frame(time) {
    if (lenis) lenis.raf(time);

    if (heroItems.length && finePointer && !reduceMotion) {
      heroCur.x = lerp(heroCur.x, heroTarget.x, 0.06);
      heroCur.y = lerp(heroCur.y, heroTarget.y, 0.06);
      heroItems.forEach(function (el) {
        var d = parseFloat(el.getAttribute("data-depth")) || 10;
        el.style.transform = "translate(" + (heroCur.x * d).toFixed(2) + "px," + (heroCur.y * d).toFixed(2) + "px)";
      });
    }

    if (!reduceMotion) updateScrollParallax();
    updateRail();

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

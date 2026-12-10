/* ==========================================================================
   Azania Studio — interactions
   No dependencies, no build step.
   ========================================================================== */
(() => {
  "use strict";

  const doc = document.documentElement;
  doc.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- First-visit loader ---------- */
  const loader = document.getElementById("loader");
  let loaderSeen = false;
  try {
    loaderSeen = window.localStorage.getItem("azania-loader-seen") === "1";
  } catch (e) {
    loaderSeen = false;
  }
  window.__azaniaLoaderPending = !!(loader && !loaderSeen && !reduceMotion);

  if (window.__azaniaLoaderPending) {
    const loaderMove = loader.querySelector(".loader__move");
    const loaderCount = loader.querySelector("#loader-count");
    const loaderBar = document.querySelector("#loader-bar");
    const loaderStatus = document.querySelector("#loader-status");
    const loaderSkip = document.querySelector("#loader-skip");
    const sourceAza = document.querySelector(".aza__figure");
    const heroTitle = document.querySelector(".hero__title");

    // Split the three Azas apart — show ONE at a time, centred,
    // each doing its own trick, swapping every 2s through the 6s intro.
    // Deferred one frame so the loader is rendered & measurable (getBBox).
    const loaderSVG = loader.querySelector(".loader__aza");
    const loaderChars = [];
    function splitLoaderChars() {
      if (!loaderMove || !sourceAza) return;
      const clone = sourceAza.querySelector(".aza-move");
      if (!clone) return;
      loaderMove.innerHTML = clone.innerHTML;
      const kids = [...loaderMove.children];
      if (kids.length < 2 || !loaderSVG) return;
      const boxes = kids.map((el) => {
        try { return el.getBBox(); } catch { return null; }
      });
      const valid = boxes.map((b, i) => (b && b.width > 0 ? i : -1)).filter((i) => i >= 0);
      if (valid.length < 2) return;
      const spans = valid
        .map((i) => ({ i, x0: boxes[i].x, x1: boxes[i].x + boxes[i].width }))
        .sort((a, b) => a.x0 - b.x0);
      // Characters measured in the real artwork:
      //   left x167–333 | middle x≈330–547 | right x512–652 (overall 167–652 x 117–484)
      // Shape centre decides the owner so overlapping props stay with their character.
      const allX0 = 167, allX1 = 652, allY0 = 117, allY1 = 484;
      const cuts = [332, 529];
      const clusters = [[], [], []];
      spans.forEach((s) => {
        const cx = (s.x0 + s.x1) / 2;
        const owner = cx < cuts[0] ? 0 : cx < cuts[1] ? 1 : 2;
        clusters[owner].push(s);
      });
      clusters.forEach((cluster) => {
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "loader__char");
        cluster.forEach(({ i }) => g.appendChild(kids[i].cloneNode(true)));
        const cx0 = Math.min(...cluster.map((c) => c.x0));
        const cx1 = Math.max(...cluster.map((c) => c.x1));
        const cy0 = Math.min(...cluster.map((c) => boxes[c.i].y));
        const cy1 = Math.max(...cluster.map((c) => boxes[c.i].y + boxes[c.i].height));
        const cx = (cx0 + cx1) / 2;
        const cy = (cy0 + cy1) / 2;
        const allCx = (allX0 + allX1) / 2;
        const allCy = (allY0 + allY1) / 2;
        g.setAttribute("transform", `translate(${(allCx - cx).toFixed(1)} ${(allCy - cy).toFixed(1)})`);
        g.style.display = "none";
        loaderMove.appendChild(g);
        loaderChars.push(g);
      });
      loaderMove.innerHTML = "";
      loaderChars.forEach((g) => loaderMove.appendChild(g));
      loaderSVG.setAttribute("viewBox", `${allX0 - 20} ${allY0 - 20} ${allX1 - allX0 + 40} ${allY1 - allY0 + 40}`);
      if (loaderChars[0]) loaderChars[0].style.display = "";
    }
    loaderMove.classList.add("is-bob");
    window.requestAnimationFrame(splitLoaderChars);

    loader.hidden = false;
    document.body.classList.add("is-loader-open");
    doc.style.overflow = "hidden";
    if (loaderSkip) loaderSkip.focus({ preventScroll: true });

    const DURATION = 6000;
    const startTime = performance.now();
    let loaderDone = false;
    let rafId = null;
    let trickTimer = null;
    const trickClasses = ["is-hop", "is-spin", "is-wave", "is-flip"];
    let trickIndex = 0;

    function playTrick() {
      if (loaderDone) return;
      trickClasses.forEach((c) => loaderMove.classList.remove(c));
      void loaderMove.getBBox?.();
      loaderMove.classList.remove("is-bob");
      void loaderMove.offsetWidth;
      const cls = trickClasses[trickIndex % trickClasses.length];
      loaderMove.classList.add(cls);
      // Each character gets its signature trick, one at a time
      if (loaderChars.length) {
        const activeIndex = trickIndex % 3;
        loaderChars.forEach((g, i) => {
          g.style.display = i === activeIndex ? "" : "none";
        });
        const charEl = loaderChars[activeIndex];
        charEl.classList.remove(...trickClasses);
        void charEl.getBBox?.();
        charEl.classList.add(cls);
      }
      trickIndex += 1;
      trickTimer = window.setTimeout(() => {
        if (loaderDone) return;
        loaderMove.classList.remove(...trickClasses);
        loaderChars.forEach((g) => g.classList.remove(...trickClasses));
        loaderMove.classList.add("is-bob");
        trickTimer = window.setTimeout(playTrick, 250);
      }, 1750);
    }
    trickTimer = window.setTimeout(playTrick, 250);

    function finishLoader() {
      if (loaderDone) return;
      loaderDone = true;
      window.__azaniaLoaderPending = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(trickTimer);
      try {
        window.localStorage.setItem("azania-loader-seen", "1");
      } catch (e) { /* private mode — loader simply replays next visit */ }
      loader.classList.add("is-done");
      window.setTimeout(() => {
        loader.hidden = true;
      }, 650);
      document.body.classList.remove("is-loader-open");
      doc.style.overflow = "";
      if (heroTitle) heroTitle.classList.add("is-loaded");
      doc.classList.add("is-loaded");
      if (loaderStatus) loaderStatus.textContent = "Welcome to Azania";
    }

    function tickLoader(now) {
      if (loaderDone) return;
      const elapsed = Math.min(DURATION, now - startTime);
      const progress = elapsed / DURATION;
      if (loaderCount) loaderCount.textContent = String(Math.floor(progress * 6));
      if (loaderBar) loaderBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
      if (elapsed >= DURATION) {
        if (loaderCount) loaderCount.textContent = "6";
        if (loaderBar) loaderBar.style.transform = "scaleX(1)";
        finishLoader();
        return;
      }
      rafId = window.requestAnimationFrame(tickLoader);
    }
    rafId = window.requestAnimationFrame(tickLoader);

    if (loaderSkip) loaderSkip.addEventListener("click", finishLoader);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !loaderDone) finishLoader();
    });
    // Hard failsafe: never trap a visitor behind the loader.
    window.setTimeout(finishLoader, DURATION + 1500);
  }

  /* ---------- Current year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Hero intro ---------- */
  const unlockHero = () => {
    if (window.__azaniaLoaderPending) return;
    doc.classList.add("is-loaded");
  };
  if (document.readyState === "complete") {
    unlockHero();
  } else {
    window.addEventListener("load", unlockHero, { once: true });
  }
  // Safety net in case a slow asset stalls the load event.
  window.setTimeout(unlockHero, 1400);

  /* ---------- Header, progress bar, parallax ---------- */
  const header = document.getElementById("site-header");
  const progress = document.querySelector(".scroll-progress span");
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  let scrollQueued = false;

  function onScrollFrame() {
    scrollQueued = false;
    const y = window.scrollY || window.pageYOffset;

    if (header) header.classList.toggle("is-stuck", y > 40);

    if (progress) {
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }

    if (!reduceMotion) {
      for (const el of parallaxEls) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > window.innerHeight + 100) continue;
        const speed = parseFloat(el.dataset.parallax) || 0;
        const offset =
          (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
        const clamped = Math.max(-18, Math.min(18, offset));
        el.style.setProperty("--py", `${clamped.toFixed(2)}px`);
      }
    }
  }

  function queueScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll);
  onScrollFrame();

  /* ---------- Section theme + active nav ---------- */
  const sections = Array.from(document.querySelectorAll("[data-nav]"));
  const navLinks = Array.from(document.querySelectorAll(".nav a"));

  if ("IntersectionObserver" in window) {
    const themeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const theme = entry.target.dataset.nav || "dark";
          if (doc.dataset.theme !== theme) doc.dataset.theme = theme;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
          });
        }
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach((section) => themeObserver.observe(section));
  }

  // Header logo <-> mascot rotation every 5s (paused while the menu is open,
  // and disabled entirely for reduced-motion users)
  const brandFaces = Array.from(document.querySelectorAll(".brand__face"));
  if (brandFaces.length > 1 && !reduceMotion) {
    let faceIndex = 0;
    window.setInterval(() => {
      if (document.body.classList.contains("is-menu-open")) return;
      faceIndex = (faceIndex + 1) % brandFaces.length;
      brandFaces.forEach((face, i) => face.classList.toggle("is-on", i === faceIndex));
    }, 5000);
  }

  /* ---------- Mobile menu ---------- */
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  let lastFocused = null;

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;

    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.classList.toggle("is-open", open);
    mobileMenu.setAttribute("aria-hidden", String(!open));
    mobileMenu.inert = !open;
    document.body.classList.toggle("is-menu-open", open);
    doc.style.overflow = open ? "hidden" : "";

    if (open) {
      lastFocused = document.activeElement;
      const firstLink = mobileMenu.querySelector("a");
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus({ preventScroll: true });
      lastFocused = null;
    }
  }

  if (menuToggle && mobileMenu) {
    mobileMenu.inert = true;
    menuToggle.addEventListener("click", () => {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });
    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 900 && mobileMenu.classList.contains("is-open")) {
        setMenu(false);
      }
    });
  }

  /* ---------- Scroll reveals ---------- */
  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-in"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Expanding work projects ---------- */
  const projects = Array.from(document.querySelectorAll("[data-project]"));
  const projectById = (id) => projects.find((project) => project.id === id) || null;

  function applyProject(openProject, push) {
    projects.forEach((project) => {
      const isOpen = project === openProject;
      project.classList.toggle("is-open", isOpen);

      const button = project.querySelector(".project__toggle");
      const panel = project.querySelector(".project__panel");
      const label = project.querySelector(".project__action-label");

      if (button) button.setAttribute("aria-expanded", String(isOpen));
      if (panel) {
        panel.toggleAttribute("inert", !isOpen);
        if (isOpen) panel.removeAttribute("aria-hidden");
        else panel.setAttribute("aria-hidden", "true");
      }
      if (label) label.textContent = isOpen ? "Close" : "Explore";
    });

    if (push) {
      const url = openProject
        ? `#${openProject.id}`
        : window.location.pathname + window.location.search;
      window.history.pushState(
        { project: openProject ? openProject.id : null },
        "",
        url
      );
    }
  }

  projects.forEach((project) => {
    const button = project.querySelector(".project__toggle");
    if (!button) return;

    button.addEventListener("click", () => {
      const isOpen = project.classList.contains("is-open");
      applyProject(isOpen ? null : project, true);

      if (!isOpen) {
        window.setTimeout(() => {
          const headerHeight =
            parseFloat(getComputedStyle(doc).getPropertyValue("--header-h")) || 80;
          const top = project.getBoundingClientRect().top;
          if (top < headerHeight || top > window.innerHeight * 0.5) {
            project.scrollIntoView({
              behavior: reduceMotion ? "auto" : "smooth",
              block: "start",
            });
          }
        }, 160);
      }
    });
  });

  function syncProjectFromHash(scroll) {
    if (!projects.length) return;
    const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    const target = projectById(id);
    applyProject(target, false);

    if (target && scroll) {
      window.setTimeout(() => {
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
      }, 80);
    }
  }

  if (projects.length) {
    syncProjectFromHash(false);
    window.addEventListener("popstate", () => syncProjectFromHash(true));
    window.addEventListener("hashchange", () => syncProjectFromHash(false));
  }

  /* ---------- Escape closes things ---------- */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (document.body.classList.contains("is-lightbox-open")) return;

    if (mobileMenu && mobileMenu.classList.contains("is-open")) {
      setMenu(false);
      return;
    }

    const openProject = projects.find((project) =>
      project.classList.contains("is-open")
    );
    if (openProject) {
      const trigger = openProject.querySelector(".project__toggle");
      applyProject(null, true);
      if (trigger) trigger.focus({ preventScroll: true });
    }
  });

  /* ---------- Services: hover / focus preview ---------- */
  const serviceItems = Array.from(document.querySelectorAll("[data-service]"));
  const serviceSlides = Array.from(document.querySelectorAll("[data-preview]"));

  if (serviceItems.length && serviceSlides.length) {
    const setService = (key) => {
      serviceItems.forEach((item) => {
        item.classList.toggle("is-active", item.dataset.service === key);
      });
      serviceSlides.forEach((slide) => {
        slide.classList.toggle("is-active", slide.dataset.preview === key);
      });
    };

    setService(serviceItems[0].dataset.service);

    serviceItems.forEach((item) => {
      const key = item.dataset.service;
      item.addEventListener("pointerenter", () => setService(key));
      item.addEventListener("focusin", () => setService(key));
      item.addEventListener("click", () => setService(key));
    });
  }

  /* ---------- Corporate identity gallery ---------- */
  const lightbox = document.getElementById("corp-lightbox");
  const galleryItems = Array.from(document.querySelectorAll("[data-gallery-item]"));

  if (lightbox && galleryItems.length) {
    const lightboxImg = lightbox.querySelector("#corp-lightbox-img");
    const lightboxCaption = lightbox.querySelector("#corp-lightbox-caption");
    const lightboxCount = lightbox.querySelector("#corp-lightbox-count");
    const lightboxClose = lightbox.querySelector(".lightbox__close");
    const prevBtn = lightbox.querySelector("[data-lightbox-prev]");
    const nextBtn = lightbox.querySelector("[data-lightbox-next]");
    const openAllBtn = document.querySelector("[data-gallery-open]");
    const slides = galleryItems.map((item) => {
      const image = item.querySelector("img");
      return {
        src: image.getAttribute("src"),
        alt: image.getAttribute("alt") || "Corporate identity mockup",
        caption:
          item.dataset.caption ||
          image.getAttribute("alt") ||
          "Corporate identity mockup",
      };
    });
    let galleryIndex = 0;
    let lastGalleryFocus = null;

    function renderGallery() {
      const slide = slides[galleryIndex];
      lightboxImg.src = slide.src;
      lightboxImg.alt = slide.alt;
      lightboxCaption.textContent = slide.caption;
      lightboxCount.textContent = `${galleryIndex + 1} / ${slides.length}`;
    }

    function openGallery(index) {
      galleryIndex = index;
      lastGalleryFocus = document.activeElement;
      renderGallery();
      lightbox.hidden = false;
      document.body.classList.add("is-lightbox-open");
      doc.style.overflow = "hidden";
      window.requestAnimationFrame(() => lightbox.classList.add("is-open"));
      if (lightboxClose) lightboxClose.focus({ preventScroll: true });
    }

    function closeGallery() {
      lightbox.classList.remove("is-open");
      document.body.classList.remove("is-lightbox-open");
      doc.style.overflow = "";
      window.setTimeout(() => {
        lightbox.hidden = true;
      }, reduceMotion ? 0 : 320);
      if (lastGalleryFocus && typeof lastGalleryFocus.focus === "function") {
        lastGalleryFocus.focus({ preventScroll: true });
        lastGalleryFocus = null;
      }
    }

    function stepGallery(delta) {
      galleryIndex = (galleryIndex + delta + slides.length) % slides.length;
      renderGallery();
    }

    galleryItems.forEach((item, index) => {
      item.addEventListener("click", () => openGallery(index));
    });

    if (openAllBtn) openAllBtn.addEventListener("click", () => openGallery(0));
    if (prevBtn) prevBtn.addEventListener("click", () => stepGallery(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepGallery(1));

    lightbox.querySelectorAll("[data-lightbox-close]").forEach((el) => {
      el.addEventListener("click", closeGallery);
    });

    document.addEventListener("keydown", (event) => {
      if (lightbox.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeGallery();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepGallery(1);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepGallery(-1);
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = [prevBtn, nextBtn, lightboxClose].filter(Boolean);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------- Aza mascot animation ---------- */
  const azaStage = document.querySelector(".aza__stage");
  if (azaStage && !reduceMotion) {
    const azaFollow = azaStage.querySelector(".aza-follow");
    const azaEyes = azaStage.querySelectorAll(".aza-eyes");
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let azaRaf = null;

    function tickAza() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      if (azaFollow) {
        azaFollow.style.transform =
          "translate(" +
          currentX.toFixed(2) +
          "px, " +
          currentY.toFixed(2) +
          "px) rotate(" +
          (currentX * 0.07).toFixed(2) +
          "deg)";
      }
      if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
        azaRaf = window.requestAnimationFrame(tickAza);
      } else {
        azaRaf = null;
      }
    }

    function wakeAza() {
      if (!azaRaf) azaRaf = window.requestAnimationFrame(tickAza);
    }

    if (finePointer && azaFollow) {
      const azaSection = document.getElementById("aza");
      if (azaSection) {
        const trackEyes = (clientX, clientY) => {
          const rect = azaStage.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const inView =
            rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
          if (!inView) return;
          const dx = (clientX - (rect.left + rect.width / 2)) / rect.width;
          const dy = (clientY - (rect.top + rect.height / 2)) / rect.height;
          const clx = Math.max(-1, Math.min(1, dx));
          const cly = Math.max(-1, Math.min(1, dy));
          targetX = clx * 18;
          targetY = cly * 10;
          if (azaEyes.length) {
            const eyeTransform =
              "translate(" + (clx * 7).toFixed(2) + "px, " + (cly * 5).toFixed(2) + "px)";
            azaEyes.forEach((eye) => {
              eye.style.transform = eyeTransform;
            });
          }
          wakeAza();
        };
        azaSection.addEventListener("pointermove", (event) => {
          trackEyes(event.clientX, event.clientY);
        });
        document.addEventListener("pointermove", (event) => {
          trackEyes(event.clientX, event.clientY);
        });
        window.addEventListener(
          "scroll",
          () => {
            const rect = azaStage.getBoundingClientRect();
            const inView =
              rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
            if (inView) return;
            targetX = 0;
            targetY = 0;
            azaEyes.forEach((eye) => {
              eye.style.transform = "";
            });
            wakeAza();
          },
          { passive: true }
        );
        azaSection.addEventListener("pointerleave", () => {
          const rect = azaStage.getBoundingClientRect();
          const inView =
            rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
          if (inView) return;
          targetX = 0;
          targetY = 0;
          azaEyes.forEach((eye) => {
            eye.style.transform = "";
          });
          wakeAza();
        });
      }
    }

    const azaHint = azaStage.querySelector(".aza__hint");
    const azaTricks = [
      { cls: "is-hopping", label: "Boing!", ms: 700 },
      { cls: "is-spinning", label: "Wheee! Spin!", ms: 950 },
      { cls: "is-waving", label: "Hey hey!", ms: 1150 },
      { cls: "is-flipping", label: "Backflip!", ms: 900 },
    ];
    let lastTrickIndex = -1;
    let trickTimer = null;
    let hintTimer = null;
    const azaBubble = document.querySelector(".aza__bubble");
    const azaBubbleText = azaBubble ? azaBubble.querySelector(".aza__bubble-text") : null;
    const azaLines = [
      "Let’s make some noise!",
      "Bold brands only.",
      "Rosebank represent!",
      "From sketch to stage.",
      "Spotlight on you!",
      "We make brands loud.",
      "Creativity, activated.",
      "Make it impossible to ignore.",
    ];
    let partying = false;
    let bubbleTimer = null;

    function pickLine() {
      return azaLines[Math.floor(Math.random() * azaLines.length)];
    }

    function showBubble(text) {
      if (!azaBubble) return;
      if (azaBubbleText && text) azaBubbleText.textContent = text;
      azaBubble.classList.add("is-visible");
    }

    function hideBubble() {
      if (azaBubble) azaBubble.classList.remove("is-visible");
    }

    function burstAza() {
      const colors = ["#c2d742", "#fcf3eb", "#d9dc41"];
      for (let i = 0; i < 12; i++) {
        const spark = document.createElement("span");
        spark.className = "aza-spark";
        spark.style.background = colors[i % colors.length];
        if (i % 3 === 1) spark.style.borderRadius = "2px";
        azaStage.appendChild(spark);
        const angle = ((Math.PI * 2 * i) / 12) + Math.random() * 0.4;
        const dist = 60 + Math.random() * 70;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist * 0.7 - 20;
        const anim = spark.animate(
          [
            { transform: "translate(-50%, -50%) rotate(0deg) scale(1)", opacity: 1 },
            {
              transform:
                "translate(calc(-50% + " + dx.toFixed(0) + "px), calc(-50% + " + dy.toFixed(0) + "px)) rotate(" +
                Math.round(180 + Math.random() * 180) +
                "deg) scale(0.2)",
              opacity: 0,
            },
          ],
          { duration: 650 + Math.random() * 300, easing: "cubic-bezier(.17,.67,.35,1)" }
        );
        anim.onfinish = () => spark.remove();
      }
    }

    function doTrick(forceSpin) {
      const busy = azaTricks.some((trick) => azaStage.classList.contains(trick.cls));
      if (busy && !forceSpin) return;
      if (busy && forceSpin) {
        azaTricks.forEach((trick) => azaStage.classList.remove(trick.cls));
        window.clearTimeout(trickTimer);
      }
      let index;
      if (forceSpin) {
        index = 1;
      } else {
        do {
          index = Math.floor(Math.random() * azaTricks.length);
        } while (index === lastTrickIndex);
      }
      lastTrickIndex = index;
      const trick = azaTricks[index];
      azaStage.classList.add(trick.cls);
      if (azaHint) azaHint.textContent = trick.label;
      burstAza();
      showBubble(pickLine());
      window.clearTimeout(bubbleTimer);
      bubbleTimer = window.setTimeout(() => {
        if (!partying) hideBubble();
      }, 1600);
      window.clearTimeout(trickTimer);
      window.clearTimeout(hintTimer);
      trickTimer = window.setTimeout(() => azaStage.classList.remove(trick.cls), trick.ms);
      hintTimer = window.setTimeout(() => {
        if (azaHint) azaHint.textContent = "Psst — click Aza";
      }, trick.ms + 500);
    }

    azaStage.addEventListener("click", () => doTrick(false));
    azaStage.addEventListener("dblclick", () => doTrick(true));
    azaStage.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        doTrick(false);
      }
    });

    const partyBtn = document.querySelector(".aza__party");
    const stageWrap = azaStage.closest(".aza__stage-wrap");
    const partyOrder = [2, 1, 0, 3];
    let partyStep = 0;
    let partyCycleTimer = null;
    let partyBubbleTimer = null;
    let partyStopTimer = null;

    function partyTick() {
      azaTricks.forEach((trick) => azaStage.classList.remove(trick.cls));
      void azaStage.offsetWidth;
      const trick = azaTricks[partyOrder[partyStep % partyOrder.length]];
      partyStep += 1;
      azaStage.classList.add(trick.cls);
      burstAza();
      if (azaHint) azaHint.textContent = "Party time!";
    }

    function startParty() {
      if (partying) return;
      partying = true;
      partyStep = 0;
      if (partyBtn) {
        partyBtn.setAttribute("aria-pressed", "true");
        partyBtn.textContent = "Stop party";
      }
      if (stageWrap) stageWrap.classList.add("is-partying");
      window.clearTimeout(trickTimer);
      partyTick();
      partyCycleTimer = window.setInterval(partyTick, 1050);
      showBubble(pickLine());
      partyBubbleTimer = window.setInterval(() => showBubble(pickLine()), 1700);
      partyStopTimer = window.setTimeout(stopParty, 7000);
    }

    function stopParty() {
      if (!partying) return;
      partying = false;
      window.clearInterval(partyCycleTimer);
      window.clearInterval(partyBubbleTimer);
      window.clearTimeout(partyStopTimer);
      azaTricks.forEach((trick) => azaStage.classList.remove(trick.cls));
      if (stageWrap) stageWrap.classList.remove("is-partying");
      if (partyBtn) {
        partyBtn.setAttribute("aria-pressed", "false");
        partyBtn.textContent = "Party mode";
      }
      hideBubble();
      if (azaHint) azaHint.textContent = "Psst — click Aza";
    }

    if (partyBtn) {
      partyBtn.addEventListener("click", () => {
        if (partying) stopParty();
        else startParty();
      });
    }
  }

  /* Party button stays disabled when reduced motion is preferred */
  if (reduceMotion) {
    const partyBtn = document.querySelector(".aza__party");
    if (partyBtn) partyBtn.disabled = true;
  }

  /* ---------- Custom cursor ---------- */
  const cursor = document.querySelector(".cursor");
  if (cursor && finePointer && !reduceMotion) {
    const dot = cursor.querySelector(".cursor__dot");
    const ring = cursor.querySelector(".cursor__ring");
    const hoverSelector = "a, button, input, textarea, [data-cursor], .service__row";
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let shown = false;

    document.addEventListener(
      "pointermove",
      (event) => {
        mx = event.clientX;
        my = event.clientY;
        if (!shown) {
          shown = true;
          rx = mx;
          ry = my;
          cursor.style.opacity = "1";
        }
        if (dot) {
          dot.style.left = `${mx}px`;
          dot.style.top = `${my}px`;
        }
        cursor.classList.toggle(
          "is-hover",
          Boolean(event.target.closest(hoverSelector))
        );
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", () => {
      cursor.style.opacity = "0";
      shown = false;
    });

    document.addEventListener("pointerenter", () => {
      cursor.style.opacity = "1";
    });

    (function ringLoop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      if (ring) {
        ring.style.left = `${rx}px`;
        ring.style.top = `${ry}px`;
      }
      window.requestAnimationFrame(ringLoop);
    })();
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".header-cta, .submit").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
        const y = (event.clientY - (rect.top + rect.height / 2)) * 0.3;
        el.style.setProperty("--mx", `${x.toFixed(1)}px`);
        el.style.setProperty("--my", `${y.toFixed(1)}px`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--mx", "0px");
        el.style.setProperty("--my", "0px");
      });
    });
  }

  /* ---------- Contact form ---------- */
  const form = document.getElementById("contact-form");
  if (form) {
    const status = form.querySelector(".form-status");
    const rules = {
      name: {
        el: form.elements.namedItem("name"),
        test: (value) => value.trim().length >= 2,
        message: "Please tell us your name.",
      },
      email: {
        el: form.elements.namedItem("email"),
        test: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()),
        message: "That email doesn't look quite right.",
      },
      message: {
        el: form.elements.namedItem("message"),
        test: (value) => value.trim().length >= 10,
        message: "A sentence or two about the project helps us reply properly.",
      },
    };

    function validate(key) {
      const rule = rules[key];
      if (!rule || !rule.el) return true;
      const field = rule.el.closest(".field");
      const error = field ? field.querySelector(".field__error") : null;
      const ok = rule.test(rule.el.value);

      if (field) field.classList.toggle("is-invalid", !ok);
      rule.el.setAttribute("aria-invalid", String(!ok));
      if (error) error.textContent = ok ? "" : rule.message;
      return ok;
    }

    Object.keys(rules).forEach((key) => {
      const rule = rules[key];
      if (!rule.el) return;
      rule.el.addEventListener("blur", () => validate(key));
      rule.el.addEventListener("input", () => {
        const field = rule.el.closest(".field");
        if (field && field.classList.contains("is-invalid")) validate(key);
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (status) {
        status.classList.remove("is-error");
        status.textContent = "";
      }

      let firstInvalid = null;
      Object.keys(rules).forEach((key) => {
        const ok = validate(key);
        if (!ok && !firstInvalid) firstInvalid = rules[key].el;
      });

      if (firstInvalid) {
        if (status) {
          status.classList.add("is-error");
          status.textContent = "Please check the highlighted fields.";
        }
        firstInvalid.focus();
        return;
      }

      const name = rules.name.el.value.trim();
      const email = rules.email.el.value.trim();
      const message = rules.message.el.value.trim();
      const subject = encodeURIComponent(`New project enquiry — ${name}`);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);

      if (status) status.textContent = "Opening your email app…";
      window.location.href = `mailto:hello@azania.studio?subject=${subject}&body=${body}`;

      form.reset();
      Object.keys(rules).forEach((key) => {
        const rule = rules[key];
        if (!rule.el) return;
        const field = rule.el.closest(".field");
        if (field) field.classList.remove("is-invalid");
        rule.el.removeAttribute("aria-invalid");
        const error = field ? field.querySelector(".field__error") : null;
        if (error) error.textContent = "";
      });
    });
  }
})();

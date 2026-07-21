(() => {
  document.documentElement.classList.add('js');
  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector('[data-header]');
  const menuButton = document.querySelector('[data-menu-button]');
  const nav = document.querySelector('[data-nav]');
  const main = document.querySelector('main');
  const footer = document.querySelector('footer');
  const brand = header?.querySelector('.brand');
  const headerPhone = header?.querySelector('.header-phone');
  const toast = document.querySelector('[data-toast]');
  const progress = document.querySelector('[data-scroll-progress]');
  const processList = document.querySelector('[data-process-list]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileNav = window.matchMedia('(max-width: 820px)');
  let toastTimer;
  let scrollFrame;
  let menuPreviouslyFocused = null;

  const clamp = (value, minimum = 0, maximum = 1) => Math.min(maximum, Math.max(minimum, value));

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      return copied;
    }
  };

  const setMenuState = (open, restoreFocus = false) => {
    if (!menuButton || !nav) return;
    if (open) menuPreviouslyFocused = document.activeElement;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('open', open);
    body.classList.toggle('menu-open', open);
    header?.classList.toggle('menu-active', open);
    nav.inert = mobileNav.matches && !open;
    if (mobileNav.matches) {
      if (main) main.inert = open;
      if (footer) footer.inert = open;
      if (brand) brand.inert = open;
      if (headerPhone) headerPhone.inert = open;
    }

    if (open) {
      nav.querySelector('a')?.focus({ preventScroll: true });
    } else if (restoreFocus && menuPreviouslyFocused instanceof HTMLElement) {
      menuPreviouslyFocused.focus();
    }
  };

  const syncMenuMode = () => {
    if (!nav || !menuButton) return;
    if (mobileNav.matches) {
      setMenuState(menuButton.getAttribute('aria-expanded') === 'true');
    } else {
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Открыть меню');
      nav.classList.remove('open');
      nav.inert = false;
      if (main) main.inert = false;
      if (footer) footer.inert = false;
      if (brand) brand.inert = false;
      if (headerPhone) headerPhone.inert = false;
      body.classList.remove('menu-open');
      header?.classList.remove('menu-active');
    }
  };

  menuButton?.addEventListener('click', () => {
    setMenuState(menuButton.getAttribute('aria-expanded') !== 'true', true);
  });

  nav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobileNav.matches) setMenuState(false, true);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
      setMenuState(false, true);
      return;
    }
    if (event.key === 'Tab' && menuButton?.getAttribute('aria-expanded') === 'true' && nav) {
      const focusable = [menuButton, ...nav.querySelectorAll('a[href]')];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  mobileNav.addEventListener('change', syncMenuMode);
  syncMenuMode();

  const updateScrollUI = () => {
    scrollFrame = undefined;
    const scrollable = root.scrollHeight - root.clientHeight;
    const pageProgress = scrollable > 0 ? root.scrollTop / scrollable : 0;
    if (progress) progress.style.transform = `scaleX(${clamp(pageProgress)})`;
    header?.classList.toggle('scrolled', window.scrollY > 24);

    if (processList) {
      const rect = processList.getBoundingClientRect();
      const marker = window.innerHeight * 0.62;
      const processProgress = clamp((marker - rect.top) / Math.max(rect.height, 1));
      processList.style.setProperty('--process-progress', processProgress.toFixed(3));
      processList.querySelectorAll('.process-item').forEach((item) => {
        item.classList.toggle('is-active', item.getBoundingClientRect().top <= marker);
      });
    }
  };

  const requestScrollUI = () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(updateScrollUI);
  };

  window.addEventListener('scroll', requestScrollUI, { passive: true });
  window.addEventListener('resize', requestScrollUI, { passive: true });
  updateScrollUI();

  const sectionLinks = [...(nav?.querySelectorAll('a[href^="#"]') || [])];
  const sections = [...document.querySelectorAll('[data-section][id]')];
  if ('IntersectionObserver' in window && sectionLinks.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const target = `#${visible.target.id}`;
      sectionLinks.forEach((link) => {
        const active = link.getAttribute('href') === target;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-38% 0px -54% 0px', threshold: [0, 0.2, 0.6] });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  const revealItems = [...document.querySelectorAll('.reveal')];
  revealItems.forEach((item, index) => item.style.setProperty('--delay', `${(index % 4) * 65}ms`));
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -34px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('visible'));
  }

  const previewVideos = [...document.querySelectorAll('[data-preview-video]')];
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const networkLimitsMotion = () => Boolean(
    connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType)
  );

  const updateVideoUI = (video) => {
    const frame = video.closest('[data-video-preview]');
    const button = frame?.querySelector('[data-video-toggle]');
    const playing = !video.paused && !video.ended;
    frame?.classList.toggle('is-playing', playing);
    if (button) {
      const name = button.dataset.videoName || 'проекта';
      button.setAttribute('aria-label', `${playing ? 'Приостановить' : 'Воспроизвести'} превью ${name}`);
    }
  };

  const playPreview = async (video) => {
    try {
      await video.play();
      if (document.hidden || video.dataset.inView !== 'true') video.pause();
    } catch (_) {
      video.pause();
    }
    updateVideoUI(video);
  };

  const syncPreview = (video) => {
    const mayAutoPlay = !reduceMotion.matches && !networkLimitsMotion();
    const userAllowsPlay = video.dataset.manualPlay === 'true';
    const userPaused = video.dataset.userPaused === 'true';
    const shouldPlay = !document.hidden
      && video.dataset.inView === 'true'
      && !userPaused
      && (mayAutoPlay || userAllowsPlay);
    if (shouldPlay) playPreview(video);
    else {
      video.pause();
      updateVideoUI(video);
    }
  };

  previewVideos.forEach((video) => {
    video.muted = true;
    video.dataset.inView = 'false';
    video.addEventListener('play', () => updateVideoUI(video));
    video.addEventListener('pause', () => updateVideoUI(video));
    video.addEventListener('ended', () => updateVideoUI(video));

    const frame = video.closest('[data-video-preview]');
    const button = frame?.querySelector('[data-video-toggle]');
    button?.addEventListener('click', () => {
      if (video.paused) {
        video.dataset.manualPlay = 'true';
        video.dataset.userPaused = 'false';
        playPreview(video);
      } else {
        video.dataset.manualPlay = 'false';
        video.dataset.userPaused = 'true';
        video.pause();
      }
    });
  });

  if ('IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        video.dataset.inView = String(entry.isIntersecting && entry.intersectionRatio >= 0.35);
        syncPreview(video);
      });
    }, { threshold: [0, 0.35, 0.7] });
    previewVideos.forEach((video) => videoObserver.observe(video));
  } else {
    previewVideos.forEach((video) => {
      video.dataset.inView = 'true';
      syncPreview(video);
    });
  }

  const syncAllPreviews = () => previewVideos.forEach(syncPreview);
  document.addEventListener('visibilitychange', syncAllPreviews);
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) {
      previewVideos.forEach((video) => {
        video.dataset.manualPlay = 'false';
      });
    }
    syncAllPreviews();
  });
  connection?.addEventListener?.('change', syncAllPreviews);

  const typed = document.querySelector('[data-typed]');
  const typedWords = ['веб-сервис', 'интерактивную карту', 'бота для Telegram и MAX', 'сайт под ключ'];
  if (typed && !reduceMotion.matches) {
    let wordIndex = 0;
    let characterIndex = typedWords[0].length;
    let deleting = true;

    const typeNext = () => {
      const word = typedWords[wordIndex];
      typed.textContent = word.slice(0, characterIndex);
      let delay = deleting ? 34 : 68;

      if (!deleting && characterIndex === word.length) {
        deleting = true;
        delay = 1700;
      } else if (deleting && characterIndex === 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % typedWords.length;
        delay = 330;
      } else {
        characterIndex += deleting ? -1 : 1;
      }
      window.setTimeout(typeNext, delay);
    };
    window.setTimeout(typeNext, 1150);
  }

  const stack = document.querySelector('[data-stack]');
  if (stack) {
    const tabs = [...stack.querySelectorAll('[role="tab"]')];
    const panels = [...stack.querySelectorAll('[role="tabpanel"]')];

    const selectTab = (tab, focus = false) => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== tab.getAttribute('aria-controls');
      });
      if (focus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', (event) => {
        let nextIndex = index;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(tabs[nextIndex], true);
      });
    });
  }

  document.querySelectorAll('[data-accordion] details').forEach((details) => {
    details.addEventListener('toggle', () => {
      if (!details.open) return;
      details.closest('[data-accordion]')?.querySelectorAll('details[open]').forEach((item) => {
        if (item !== details) item.open = false;
      });
    });
  });

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const copied = await copyText(button.dataset.copy || '');
      showToast(copied ? 'Номер скопирован' : 'Не удалось скопировать номер');
    });
  });

  document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    const label = link.getAttribute('aria-label') || link.textContent.trim();
    if (label) link.setAttribute('aria-label', `${label} — откроется в новой вкладке`);
  });

  const form = document.querySelector('[data-contact-form]');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim() || 'Не указано';
    const project = String(data.get('project') || '').trim();
    const message = String(data.get('message') || '').trim() || 'Расскажу подробнее в переписке';
    const brief = `Здравствуйте, Иван!\n\nМеня зовут: ${name}\nЗадача: ${project}\nОписание: ${message}`;
    const telegramUrl = `https://t.me/tayake?text=${encodeURIComponent(brief)}`;
    const telegramWindow = window.open('about:blank', '_blank');
    if (telegramWindow) telegramWindow.opener = null;

    const copied = await copyText(brief);
    showToast(copied ? 'Бриф скопирован. Открываю Telegram…' : 'Открываю Telegram…');

    if (telegramWindow) telegramWindow.location.replace(telegramUrl);
    else window.location.href = telegramUrl;
  });

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const pointerGlow = document.querySelector('[data-pointer-glow]');
  if (pointerGlow && finePointer.matches && !reduceMotion.matches) {
    window.addEventListener('pointermove', (event) => {
      pointerGlow.style.left = `${event.clientX}px`;
      pointerGlow.style.top = `${event.clientY}px`;
      pointerGlow.classList.add('is-visible');
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => pointerGlow.classList.remove('is-visible'));
  }

  const attachTilt = (element, maximum) => {
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      element.style.setProperty('--rx', `${(-y * maximum).toFixed(2)}deg`);
      element.style.setProperty('--ry', `${(x * maximum).toFixed(2)}deg`);
    });
    element.addEventListener('pointerleave', () => {
      element.style.setProperty('--rx', '0deg');
      element.style.setProperty('--ry', '0deg');
    });
  };

  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll('[data-tilt]').forEach((element) => attachTilt(element, 5));
    document.querySelectorAll('[data-tilt-small]').forEach((element) => attachTilt(element, 3));
  }

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();

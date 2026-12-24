/**
 * Profession Tracker — Main Application (v2)
 * Динамические профессии + навыки, формы добавления, профили навыков.
 */

import { APP_CONFIG, PALETTE, PROFESSION_ICONS, SKILL_ICONS, SKILL_PRESETS, skillColorOf } from './config.js';
import { esc, escAttr, fmtMs, fmtDateShort, fmtDateFull, fmtTime, fmtMoney, fmtMoneyShort, genId, hexToRgb, pluralRu } from './utils.js';
import { Storage } from './storage.js';
import { TMA } from './tma.js';

/* ------------------------------------------------------------------
   Дизайн приложения.
   ------------------------------------------------------------------ */
/* v2.7.2 (синхронизация с v2.5.1 основного репозитория): альтернативные
   дизайны (frost/paper/neo/forest) ОТВЕРГНУТЫ пользователем 20.12.2026 —
   см. DESIGN-FEEDBACK.md в основном репозитории. Оставлен только Ignis.
   Новые дизайны — только по ТЗ пользователя. Старый css/designs.css лежит
   в репозитории как справочный материал и не грузится. */
const DESIGNS = {
  default: {
    id: 'default', name: 'Ignis', desc: 'Основной тёмный дизайн', swatch: 'linear-gradient(135deg,#F59E0B,#7C2D12)',
    css: null, light: null, dark: null,
  },
};
const DESIGN_IDS = Object.keys(DESIGNS);

let designsCssPromise = null;
/* Загрузка кастомного CSS дизайна. Сейчас у всех дизайнов css: null —
   функция не вызывается; оставлена как заготовка для будущих дизайнов. */
function loadDesignsCss() {
  if (designsCssPromise) return designsCssPromise;
  const sheet = Object.values(DESIGNS).find((d) => d.css);
  if (!sheet) return Promise.resolve();
  designsCssPromise = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = sheet.css;
    link.onload = () => resolve();
    link.onerror = () => reject(new Error('design css load failed'));
    document.head.appendChild(link);
  });
  return designsCssPromise;
}

/* ------------------------------------------------------------------
   UI Module — DOM rendering and interactions
   ------------------------------------------------------------------ */
class UI {
  constructor(app) {
    this.app = app;
    this.elements = {};
    this.cacheElements();
  }

  cacheElements() {
    const ids = [
      'skeletonLayer', 'contentRoot', 'headerBar', 'headerTitle', 'btnBack', 'btnSettings',
      'viewDashboard', 'viewProfession', 'viewCalendar', 'viewAnalytics',
      'skillsGrid', 'professionsGrid', 'calGrid', 'calMonth', 'calPrev', 'calNext', 'calStats',
      'calDetail', 'calDetailDate', 'calList',
      'iaGrid', 'iaModalOverlay', 'iaModalClose', 'iaModalBack', 'iaModalTitle', 'iaModalSubtitle', 'iaModalBody',
      'leaderName', 'leaderSub', 'leaderShare', 'leaderFill', 'incomeAmount',
      'overlaySettings', 'themeSwitch', 'btnReplayTutorial', 'settingsCloseBtn',
      'onboardOverlay', 'onboardArt', 'onboardTitle', 'onboardText', 'onboardDots', 'onboardNext', 'onboardSkip',
      'overlayContact', 'contactList', 'contactCloseBtn',
      'btnExport', 'btnImport', 'btnCopyJSON', 'btnPasteJSON', 'btnClearData',
      'overlay', 'sheetTitle', 'sheetSum', 'sheetNote', 'sheetDate', 'sheetConfirm', 'sheetClose',
      'timeNow', 'timeMinus1h', 'timeMinus3h', 'timeCdLeft', 'sheetCdLeftBox', 'sheetCdLeftHint',
      'cdLeftD', 'cdLeftH', 'cdLeftM',
      'confirmModal', 'confirmTitle', 'confirmDesc', 'confirmOk', 'confirmCancel',
      'overlayProf', 'profSheetTitle', 'profNameInput', 'profDescInput', 'profCdInput',
      'profSaveBtn', 'profCancelBtn', 'iconPicker', 'colorPicker',
      'cdModeSwitch', 'profCdLabel', 'profCdHint', 'cdSplit', 'profCdDays', 'profCdHours',
      'overlaySkill', 'skillSheetTitle', 'skillNameInput', 'skillDescInput',
      'skillSaveBtn', 'skillCancelBtn', 'skillIconPicker', 'presetChips',
      'overlayEmbAssign', 'embAssignTitle', 'embAssignHint', 'embAssignList', 'embAssignCreate', 'embAssignCancel',
      'overlayProfile', 'profileHead', 'profileIcon', 'profileName', 'profileDesc',
      'profileStatus', 'profileSales', 'profileSaleBtn', 'profileResetBtn', 'profileDeleteBtn', 'profileCloseBtn',
      'pstatSales', 'pstatIncome', 'pstatAvg', 'pstatLast',
      'toast', 'bottomNav', 'btnAddProfession', 'btnAddSkill', 'btnAddSkillEmpty',
      'professionsEmpty', 'skillsEmpty',
      'secretHoldRing',
    ];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) this.elements[id] = el;
    });
  }

  /* ---------- Header ---------- */
  setHeader(title, { showBack = false } = {}) {
    const { headerBar, headerTitle, btnBack } = this.elements;
    if (!headerBar) return;
    headerBar.classList.remove('hidden');
    if (headerTitle && title !== undefined) headerTitle.textContent = title;
    if (btnBack) btnBack.classList.toggle('hidden', !showBack);
  }

  setActiveNavItem(tabId) {
    document.querySelectorAll('.nav-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.tab === tabId);
    });
  }

  /* ---------- Views ---------- */
  showView(viewId) {
    document.querySelectorAll('.view').forEach((v) => {
      v.classList.remove('active');
      v.classList.add('hidden');
    });
    const el = document.getElementById(`view${viewId.charAt(0).toUpperCase() + viewId.slice(1)}`);
    if (el) {
      el.classList.remove('hidden');
      el.classList.add('active');
    }
    this.setActiveNavItem(viewId);
    this.hideCalDetail();
    const root = document.getElementById('contentRoot');
    if (root) root.scrollTop = 0;
  }

  /* ---------- Mutual exclusion: закрыть все оверлеи перед открытием нового ---------- */
  closeAllOverlays() {
    const ids = [
      'overlayProf', 'overlaySkill', 'overlayEmbAssign', 'overlay',
      'overlayProfile', 'confirmModal', 'overlaySettings', 'onboardOverlay', 'overlayContact',
      'iaModalOverlay',
    ];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
    });
  }

  /* ---------- Dashboard (Professions) ---------- */
  profStats(prof) {
    const state = this.app.state;
    let ready = 0, total = 0, sales = 0, income = 0;
    (prof.skills || []).forEach((s) => {
      total++;
      const st = state.skills[s.id];
      if (!st) return;
      const readyAt = st.readyAt;
      if (!readyAt || Date.now() >= readyAt) ready++;
      sales += (st.sales || []).length;
      (st.sales || []).forEach((sale) => { if (sale.sum != null) income += sale.sum; });
    });
    return { ready, total, sales, income };
  }

  renderDashboard(professions) {
    const grid = this.elements.professionsGrid;
    const empty = this.elements.professionsEmpty;
    grid.innerHTML = '';

    // Поиск по названиям профессий (скрыт при < 4 профессиях)
    const q = (this.app._profQuery || '').trim().toLowerCase();
    const wrap = document.getElementById('profSearchWrap');
    if (wrap) wrap.classList.toggle('hidden', professions.length < 4);
    const visible = q ? professions.filter((p) => p.name.toLowerCase().includes(q)) : professions;

    if (q && visible.length === 0) {
      const qSafe = q.replace(/[<>&"']/g, '');
      grid.innerHTML = `<div class="bars-empty" style="grid-column:1/-1">Ничего не найдено по запросу «${qSafe}»</div>`;
      if (empty) empty.classList.add('hidden');
      return;
    }

    visible.forEach((prof) => {
      const st = this.profStats(prof);
      const skills = prof.skills || [];
      const card = document.createElement('div');
      card.className = 'profession-card';
      card.dataset.prof = prof.id;
      card.style.setProperty('--pc', prof.color || PALETTE[0]);
      card.style.setProperty('--pc-rgb', hexToRgb(prof.color || PALETTE[0]));

      // Эмблемы навыков (все) + пустые плашки с плюсом, если их меньше четырёх
      const emblems = skills.map((skill) => {
        const ready = this.app.isReady(skill);
        const rem = this.app.remainingMs(skill);
        // Дефолтный цвет навыка (по иконке) — у каждого навыка свой
        const sColor = skillColorOf(skill.icon);
        const sRgb = hexToRgb(sColor);
        const timer = ready
          ? '<span class="pc-emb-timer ready"><span class="status-dot"></span>Готов</span>'
          : `<span class="pc-emb-timer">${this._miniIcon('clock')}<span data-pc-cd="${skill.id}">${fmtMs(rem)}</span></span>`;
        return `
          <div class="pc-emb ${ready ? 'ready' : ''}" data-emb-skill="${skill.id}" title="${esc(skill.name)}" style="--sc: ${sColor}; --sc-rgb: ${sRgb};">
            <div class="pc-emb-icon">${SKILL_ICONS[skill.icon] || SKILL_ICONS.sparkles}</div>
            ${timer}
          </div>`;
      });
      // Навыков больше 4 — показываем все, а не только первые четыре
      const empties = Math.max(0, 4 - skills.length);
      for (let i = 0; i < empties; i++) {
        emblems.push(`
          <div class="pc-emb empty" title="Назначить навык">
            <div class="pc-emb-icon">${this._miniIcon('plus')}</div>
            <span class="pc-emb-timer muted">пусто</span>
          </div>`);
      }

      card.innerHTML = `
        <div class="pc-glow"></div>
        <div class="pc-head">
          <div class="pc-toprow">
            <div class="pc-icon">${PROFESSION_ICONS[prof.icon] || PROFESSION_ICONS.anvil}</div>
            <div class="pc-headtext">
              <div class="pc-name">${esc(prof.name)}</div>
              ${prof.desc ? `<div class="pc-desc">${esc(prof.desc)}</div>` : ''}
            </div>
            ${st.ready > 0 ? `<div class="pc-badge">${st.ready}</div>` : ''}
          </div>
          <div class="pc-emblems">${emblems.join('')}</div>
        </div>
        <div class="pc-stats">
          <div class="pc-stat"><span class="pc-stat-v">${st.total}</span><span class="pc-stat-l">навыков</span></div>
          <div class="pc-stat"><span class="pc-stat-v">${st.sales}</span><span class="pc-stat-l">продаж</span></div>
          <div class="pc-stat"><span class="pc-stat-v pc-em">${st.income ? fmtMoneyShort(st.income) : '—'}</span><span class="pc-stat-l">доход</span></div>
        </div>
        <div class="pc-actions">
          <button class="pc-open" data-open>Открыть</button>
          <button class="pc-icon-btn" data-edit aria-label="Редактировать">${this._miniIcon('edit')}</button>
          <button class="pc-icon-btn danger" data-del aria-label="Удалить">${this._miniIcon('trash')}</button>
        </div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-edit]') || e.target.closest('[data-del]')) return;
        this.app.tma.haptic('light');
        // Пустая эмблема — назначить уже созданный навык
        // (или создать новый, если навыков у профессии ещё нет)
        const emptyEmb = e.target.closest('.pc-emb.empty');
        if (emptyEmb) {
          this.app.ui.openEmbAssign(prof.id);
          return;
        }
        this.app.openProfession(prof.id);
      });

      // Перетаскивание эмблем навыков: зажатие + движение пальца/мыши
      this._initEmblemDnd(card, prof);
      card.querySelector('[data-edit]').addEventListener('click', (e) => {
        e.stopPropagation();
        this.app.tma.haptic('light');
        this.app.openProfForm(prof);
      });
      card.querySelector('[data-del]').addEventListener('click', (e) => {
        e.stopPropagation();
        this.app.tma.haptic('medium');
        this.app.confirmDeleteProfession(prof.id);
      });

      grid.appendChild(card);
    });

    // Карточка «добавить профессию»
    const addCard = document.createElement('div');
    addCard.className = 'profession-card add-card';
    addCard.setAttribute('role', 'button');
    addCard.setAttribute('tabindex', '0');
    addCard.innerHTML = `
      <div class="add-card-inner">
        <div class="add-card-icon">${this._miniIcon('plusCircle')}</div>
        <div class="add-card-title">Новая профессия</div>
        <div class="add-card-sub">Название, иконка, цвет и КД</div>
      </div>
    `;
    addCard.addEventListener('click', () => {
      this.app.tma.haptic('light');
      this.app.openProfForm(null);
    });
    grid.appendChild(addCard);

    if (empty) empty.classList.toggle('hidden', visible.length > 0);
  }

  /* ---------- Перетаскивание эмблем навыков (порядок в prof.skills) ----------
     Зажать эмблему и вести пальцем/мышью — она меняется местами с соседями,
     порядок сохраняется в prof.skills и переживает перезапуск. */
  _initEmblemDnd(card, prof) {
    const wrap = card.querySelector('.pc-emblems');
    if (!wrap) return;

    let drag = null; // { el, id, startX, startY, offsetX, offsetY, moved, ghost }

    const endDrag = (commit) => {
      if (!drag) return;
      const { el, ghost, id } = drag;
      el.classList.remove('dragging');
      if (ghost) ghost.remove();
      if (commit && drag.moved) {
        this._commitEmblemOrder(prof, id, drag.dropTargetId);
      }
      drag = null;
    };

    const onMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) > 6) {
          drag.moved = true;
          drag.el.classList.add('dragging');
        drag.ghost = makeGhost(drag.el);
        document.body.appendChild(drag.ghost);
      }
      if (!drag.moved) return;
      if (e.cancelable) e.preventDefault();
      drag.ghost.style.transform = `translate(${dx}px, ${dy}px)`;
      // Определяем цель: эмблема под курсором (находим по координатам)
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const tEmb = target && target.closest ? target.closest('.pc-emb[data-emb-skill]') : null;
      if (tEmb && tEmb !== drag.el && tEmb.dataset.embSkill !== drag.id) {
        drag.dropTargetId = tEmb.dataset.embSkill;
      } else if (!tEmb) {
        drag.dropTargetId = null;
      }
    };

    const makeGhost = (el) => {
      const g = el.cloneNode(true);
      g.classList.add('emb-ghost');
      const r = el.getBoundingClientRect();
      g.style.width = `${r.width}px`;
      g.style.height = `${r.height}px`;
      return g;
    };

    wrap.querySelectorAll('.pc-emb[data-emb-skill]').forEach((emb) => {
      const id = emb.dataset.embSkill;
      emb.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        if (emb.classList.contains('empty')) return;
        drag = { el: emb, id, startX: e.clientX, startY: e.clientY, moved: false, ghost: null, dropTargetId: null };
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
      emb.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    const onUp = (e) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const wasDrag = drag && drag.moved;
      endDrag(true);
      // Если было перетаскивание — гасим «клик» открытия профессии
      if (wasDrag) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
  }

  /** Переставить навык в prof.skills на позицию цели (id цели) */
  _commitEmblemOrder(prof, movedId, targetId) {
    const skills = prof.skills || [];
    const from = skills.findIndex((s) => s.id === movedId);
    const to = skills.findIndex((s) => s.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const [item] = skills.splice(from, 1);
    skills.splice(to, 0, item);
    this.app.storage.save(this.app.state);
    this.app.renderAll();
    this.app.tma.haptic('light');
    this.app.toast('Порядок эмблем обновлён');
  }

  _miniIcon(name) {
    switch (name) {
      case 'edit': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>';
      case 'trash': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7 8 21h8l1.5-14"/></svg>';
      case 'plusCircle': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>';
      case 'plus': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';
      case 'clock': return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
      default: return '';
    }
  }

  /* ---------- Skills View (профиль профессии) ---------- */
  renderSkills(prof) {
    const grid = this.elements.skillsGrid;
    const empty = this.elements.skillsEmpty;
    const addBtn = this.elements.btnAddSkill;
    const addBtnEmpty = this.elements.btnAddSkillEmpty;
    grid.innerHTML = '';

    const skills = prof.skills || [];
    if (empty) empty.classList.toggle('hidden', skills.length > 0);
    if (addBtnEmpty) addBtnEmpty.classList.toggle('hidden', false);
    if (addBtn) addBtn.classList.toggle('hidden', skills.length === 0);

    skills.forEach((skill) => {
      const st = this.app.state.skills[skill.id];
    const ready = this.app.isReady(skill);
    const rem = this.app.remainingMs(skill);
    const cdMs = this.app.getSkillCooldownMs(skill);
    const pct = rem > 0 ? Math.max(0, Math.min(100, ((cdMs - rem) / cdMs) * 100)) : 100;
    const salesCount = st && st.sales ? st.sales.length : 0;
    const lastSale = st && st.sales && st.sales.length ? st.sales[st.sales.length - 1].at : null;

    const card = document.createElement('div');
    card.className = `skill-card ${ready ? 'ready' : 'cd'}`;
    card.dataset.skill = skill.id;
    // Дефолтный цвет навыка (по иконке), а не цвет профессии
    const sColor = skillColorOf(skill.icon);
    card.style.setProperty('--pc', sColor);
    card.style.setProperty('--pc-rgb', hexToRgb(sColor));
      card.innerHTML = `
        <div class="sk-top">
          <div class="sk-icon ${ready ? 'is-ready' : ''}">
            ${SKILL_ICONS[skill.icon] || SKILL_ICONS.sparkles}
          </div>
          <div class="sk-status ${ready ? 'ready' : 'cd'}" data-cd="${skill.id}">
            ${ready
              ? '<span class="status-dot"></span>Готов'
              : `<span class="cd-clock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span data-cd-text="${skill.id}">${fmtMs(rem)}</span></span>`}
          </div>
        </div>
        <div class="sk-name">${esc(skill.name)}</div>
        ${skill.desc ? `<div class="sk-desc">${esc(skill.desc)}</div>` : '<div class="sk-desc"></div>'}
        <div class="sk-progress" data-pbar="${skill.id}"><div class="sk-fill" style="width:${pct}%"></div></div>
        <div class="sk-meta">
          <span class="sk-meta-item">${salesCount} продаж${lastSale ? ` • ${fmtDateShort(lastSale)}` : ''}</span>
          <span class="sk-meta-link">Профиль →</span>
        </div>
      `;

      card.addEventListener('click', () => {
        this.app.tma.haptic('light');
        this.app.openSkillProfile(skill.id);
      });

      grid.appendChild(card);
    });
  }

  /* ---------- Лёгкий тик: только тексты и прогресс, без пересборки DOM ---------- */
  tickCountdowns() {
    const grid = this.elements.skillsGrid;
    if (!grid) return;
    grid.querySelectorAll('.skill-card').forEach((card) => {
      const id = card.dataset.skill;
      if (!id) return;
      const found = this.app.findSkill(id);
      if (!found) return;
      const { skill } = found;
      const rem = this.app.remainingMs(skill);
      const textEl = card.querySelector(`[data-cd-text="${id}"]`);
      if (textEl) textEl.textContent = fmtMs(rem);
      const cdMs = this.app.getSkillCooldownMs(skill);
      const pct = rem > 0 ? Math.max(0, Math.min(100, ((cdMs - rem) / cdMs) * 100)) : 100;
      const bar = card.querySelector(`[data-pbar="${id}"] .sk-fill`);
      if (bar) bar.style.width = `${pct}%`;
    });
  }

  /* Живой тик таймеров КД на карточках дашборда */
  tickDashboard() {
    const grid = this.elements.professionsGrid;
    if (!grid) return;
    grid.querySelectorAll('.pc-emb[data-emb-skill]').forEach((emb) => {
      const id = emb.dataset.embSkill;
      const found = this.app.findSkill(id);
      if (!found) return;
      const ready = this.app.isReady(found.skill);
      const timerEl = emb.querySelector('.pc-emb-timer');
      if (!timerEl) return;
      if (ready) {
        if (!emb.classList.contains('ready')) {
          // Статус сменился — обновляем эмблему полностью
          emb.classList.add('ready');
          timerEl.className = 'pc-emb-timer ready';
          timerEl.innerHTML = '<span class="status-dot"></span>Готов';
          const card = emb.closest('.profession-card');
          if (card) {
            const prof = this.app.getProf(card.dataset.prof);
            if (prof) {
              const readyN = this.profStats(prof).ready;
              let badge = card.querySelector('.pc-badge');
              const toprow = card.querySelector('.pc-toprow');
              if (readyN > 0 && !badge && toprow) {
                badge = document.createElement('div');
                badge.className = 'pc-badge';
                toprow.appendChild(badge);
              }
              if (badge) badge.textContent = readyN;
              if (readyN === 0 && badge) badge.remove();
            }
          }
        }
      } else {
        emb.classList.remove('ready');
        timerEl.className = 'pc-emb-timer';
        timerEl.innerHTML = `${this._miniIcon('clock')}<span data-pc-cd="${id}">${fmtMs(this.app.remainingMs(found.skill))}</span>`;
      }
    });
  }

  tickProfileStatus() {
    const found = this.app.findSkill(this.app.profileSkillId);
    if (!found) return;
    const { skill } = found;
    const el = document.getElementById('profileStatus');
    if (!el) return;
    const ready = this.app.isReady(skill);
    const rem = this.app.remainingMs(skill);
    el.className = 'profile-status ' + (ready ? 'ready' : 'cd');
    el.innerHTML = ready
      ? '<span class="status-dot"></span>Готов к продаже'
      : `<span class="cd-clock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>${fmtMs(rem)}</span></span>`;
  }

  /* ---------- Calendar ---------- */
  renderCalendar(viewDate, allSalesByDay) {
    const grid = this.elements.calGrid;
    const monthEl = this.elements.calMonth;
    grid.innerHTML = '';

    const y = viewDate.getFullYear();
    const m = viewDate.getMonth();

    if (monthEl) {
      monthEl.textContent = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(viewDate);
      monthEl.textContent = monthEl.textContent.charAt(0).toUpperCase() + monthEl.textContent.slice(1);
    }

    const now = new Date();
    const currentMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const viewMs = new Date(y, m, 1).getTime();
    const minMs = new Date(now.getFullYear(), now.getMonth() - 12, 1).getTime();
    const calPrev = this.elements.calPrev;
    const calNext = this.elements.calNext;
    if (calPrev) calPrev.classList.toggle('disabled', viewMs <= minMs);
    if (calNext) calNext.classList.toggle('disabled', viewMs >= currentMs);

    // Сводка месяца
    let monthSales = 0, monthIncome = 0, bestKey = null, bestCount = 0;
    allSalesByDay.forEach((sales, key) => {
      const d = new Date(key);
      if (d.getFullYear() === y && d.getMonth() === m) {
        monthSales += sales.length;
        sales.forEach(({ sale }) => { if (sale.sum != null) monthIncome += sale.sum; });
        if (sales.length > bestCount) { bestCount = sales.length; bestKey = key; }
      }
    });
    const daysWithSales = [...allSalesByDay.keys()].filter((key) => {
      const d = new Date(key);
      return d.getFullYear() === y && d.getMonth() === m;
    }).length;
    const statsEl = this.elements.calStats;
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="cal-stat"><span class="cal-stat-v">${monthSales}</span><span class="cal-stat-l">продаж</span></div>
        <div class="cal-stat"><span class="cal-stat-v em">${monthIncome ? fmtMoneyShort(monthIncome) : '—'}</span><span class="cal-stat-l">доход</span></div>
        <div class="cal-stat"><span class="cal-stat-v">${daysWithSales}</span><span class="cal-stat-l">активных дней</span></div>
      `;
    }

    const startOffset = (new Date(y, m, 1).getDay() + 6) % 7; // Monday = 0
    const days = new Date(y, m + 1, 0).getDate();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayMs = today.getTime();

    for (let i = 0; i < startOffset; i++) {
      const cell = document.createElement('div');
      cell.className = 'cal-day empty';
      grid.appendChild(cell);
    }

    const RING_C = 2 * Math.PI * 11; // окружность кольца прогресса (r=11)

    for (let d = 1; d <= days; d++) {
      const cell = document.createElement('div');
      const dateObj = new Date(y, m, d);
      const key = dateObj.getTime();
      const sales = allSalesByDay.get(key) || [];
      cell.className = 'cal-day num';
      if (key === todayMs) cell.classList.add('today');
      if (key > todayMs) cell.classList.add('future');
      if (key === bestKey && bestCount > 1) cell.classList.add('best-day');

      // Heatmap-уровни по количеству продаж
      const tier = sales.length >= 5 ? 5 : sales.length;
      if (tier > 0) cell.classList.add('t' + tier);
      if (sales.length > 0) cell.classList.add('has-sales');

      const dayIncome = sales.reduce((acc, { sale }) => acc + (sale.sum != null ? sale.sum : 0), 0);
      const ringN = Math.min(9, sales.length);
      const ringFrac = Math.min(1, sales.length / 5);
      const ringHtml = sales.length > 0 ? `
        <div class="cal-ring">
          <svg viewBox="0 0 26 26">
            <circle class="ring-bg" cx="13" cy="13" r="11" fill="none" stroke-width="2.5"/>
            <circle class="ring-fill" cx="13" cy="13" r="11" fill="none" stroke-width="2.5"
              stroke-dasharray="${RING_C.toFixed(1)}" stroke-dashoffset="${(RING_C * (1 - ringFrac)).toFixed(1)}"/>
          </svg>
          <span class="ring-n">${ringN}${sales.length > 9 ? '+' : ''}</span>
        </div>` : '';
      const sumHtml = dayIncome > 0 ? `<span class="cal-day-sum">+${fmtMoneyShort(dayIncome)}</span>` : '';

      cell.innerHTML = `
        <span class="cal-day-num">${d}</span>
        ${ringHtml}
        ${sumHtml}
      `;

      cell.addEventListener('click', () => {
        this.app.tma.haptic('light');
        this.app.ui.showCalDetail(dateObj, sales);
      });

      grid.appendChild(cell);
    }
  }

  /**
   * Скрытое меню: долгое нажатие (APP_CONFIG.hiddenHoldMs) по названию в шапке.
   * targetEl — сам заголовок (pointer-events включены), ringEl — SVG-кольцо прогресса.
   */
  _bindSecretHold(targetEl) {
    const holdMs = APP_CONFIG.hiddenHoldMs;
    const ringEl = this.elements.secretHoldRing;
    const circle = ringEl ? ringEl.querySelector('circle') : null;
    if (!circle) return;
    // Кольцо рисуем по фактическим размерам заголовка
    const sizeRing = () => {
      const r = targetEl.getBoundingClientRect();
      ringEl.style.width = Math.max(r.width + 14, 90) + 'px';
      ringEl.style.height = (r.height + 10) + 'px';
    };
    let timer = null;
    let raf = null;
    let start = 0;

    const stop = (fired) => {
      clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
      timer = null; raf = null;
      ringEl.classList.remove('holding');
      circle.style.strokeDashoffset = C.toFixed(1);
      if (fired) {
        this.app.tma.haptic('success');
        this.openContactSheet();
      }
    };

    const tick = () => {
      const frac = Math.min(1, (Date.now() - start) / holdMs);
      circle.style.strokeDashoffset = (C * (1 - frac)).toFixed(1);
      if (frac < 1) raf = requestAnimationFrame(tick);
    };

    const C = 2 * Math.PI * 46;
    const begin = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.cancelable) e.preventDefault();
      sizeRing();
      start = Date.now();
      ringEl.classList.add('holding');
      raf = requestAnimationFrame(tick);
      timer = setTimeout(() => stop(true), holdMs);
    };

    targetEl.addEventListener('pointerdown', begin);
    targetEl.addEventListener('pointerup', () => stop(false));
    targetEl.addEventListener('pointercancel', () => stop(false));
    targetEl.addEventListener('pointerleave', () => stop(false));
    targetEl.addEventListener('contextmenu', (e) => e.preventDefault());
    targetEl.style.touchAction = 'none';
  }

  showCalDetail(date, sales) {
    const dateEl = this.elements.calDetailDate;
    const list = this.elements.calList;
    const detail = this.elements.calDetail;

    if (dateEl) dateEl.textContent = fmtDateFull(date);

    list.innerHTML = '';
    if (sales.length === 0) {
      list.innerHTML = `
        <li class="cal-list-item">
          <div class="cal-item-left">
            <div class="cal-item-skill">Нет продаж</div>
            <div class="cal-item-meta">В этот день не было сделок</div>
          </div>
        </li>
      `;
    } else {
      sales.forEach(({ skill, sale, prof }) => {
        const li = document.createElement('li');
        li.className = 'cal-list-item';
        const sumHtml = sale.sum != null
          ? `<span class="cal-item-sum">+${fmtMoneyShort(sale.sum)}</span>`
          : '<span class="cal-item-sum muted">—</span>';
        li.innerHTML = `
          <div class="cal-item-left">
            <div class="cal-item-skill"><i class="li-dot" style="background:${esc(prof.color || PALETTE[0])}"></i>${esc(skill.name)}</div>
            <div class="cal-item-meta">${esc(prof.name)}${sale.note ? ' • ' + esc(sale.note) : ''}</div>
          </div>
          <div class="cal-item-right">${sumHtml}<span class="cal-item-time">${fmtTime(sale.at)}</span></div>
        `;
        list.appendChild(li);
      });
    }

    if (detail) { detail.classList.remove('hidden'); detail.classList.add('show'); }
  }

  hideCalDetail() {
    const detail = this.elements.calDetail;
    if (detail) { detail.classList.add('hidden'); detail.classList.remove('show'); }
  }

  /* ---------- Analytics ---------- */
  renderAnalytics(period) {
    const app = this.app;
    const pf = app.getPeriodFilter(period);
    const sales = app.filterSales((sale) => sale.at >= pf.start && sale.at <= pf.end);

    // Группировка по паре «профессия + навык»: одинаковые навыки
    // из разных профессий не должны схлопываться в одну строку
    const counts = {};
    sales.forEach(({ skill, prof }) => {
      const key = `${prof.id}:${skill.id}`;
      if (!counts[key]) counts[key] = { count: 0, prof, skill };
      counts[key].count += 1;
    });

    const total = sales.length;
    let leaderKey = null, leaderCount = 0;
    Object.keys(counts).forEach((k) => { if (counts[k].count > leaderCount) { leaderCount = counts[k].count; leaderKey = k; } });
    const leader = leaderKey ? counts[leaderKey] : null;
    const leaderPct = total > 0 ? Math.round((leaderCount / total) * 100) : 0;

    const { leaderName, leaderSub, leaderShare, leaderFill } = this.elements;
    if (leaderName) leaderName.textContent = leader ? leader.skill.name : '—';
    if (leaderSub) leaderSub.textContent = leader ? `${leader.prof.name}${leader.skill.desc ? ' • ' + leader.skill.desc : ''}` : '';
    if (leaderShare) leaderShare.textContent = total > 0 ? `${leaderPct}%` : '—%';
    if (leaderFill) leaderFill.style.width = total > 0 ? `${leaderPct}%` : '0%';

    // Плашки профилей с круговыми диаграммами (стиль kod_element.html):
    // топ-3 по числу продаж + плашка «•••» со скрытыми. Тап — модалка.
    this._iaTotal = total;
    this.renderAnalyticsCards(counts, total);

    // Мини-свечная диаграмма: продажи за последние 7 дней (стиль референса)
    const candles = document.getElementById('miniCandles');
    if (candles) {
      const dayMs = 86400000;
      const today = new Date(); today.setHours(23, 59, 59, 999);
      const buckets = new Array(7).fill(0);
      sales.forEach(({ sale }) => {
        const daysAgo = Math.floor((today.getTime() - sale.at) / dayMs);
        if (daysAgo >= 0 && daysAgo < 7) buckets[6 - daysAgo] += 1;
      });
      const max = Math.max(1, ...buckets);
      candles.innerHTML = buckets.map((v) => {
        const h = v > 0 ? Math.max(18, Math.round((v / max) * 100)) : 8;
        return `<span style="height:${h}%"></span>`;
      }).join('');
    }

    let income = 0;
    sales.forEach(({ sale }) => { if (sale.sum != null) income += sale.sum; });
    const incomeAmount = this.elements.incomeAmount;
    // В аналитике — без сокращений, полное число с разделителями
    if (incomeAmount) incomeAmount.textContent = income.toLocaleString('ru-RU');
  }

  /* ---------- Analytics: плашки профилей с донат-диаграммами ---------- */

  /** Собрать данные по профессиям из counts (ключ «profId:skillId») */
  _analyticsProfData(counts) {
    const map = new Map();
    Object.values(counts).forEach(({ count, prof, skill }) => {
      if (!map.has(prof.id)) map.set(prof.id, { prof, skills: [], total: 0 });
      const e = map.get(prof.id);
      e.skills.push({ name: skill.name, count, icon: skill.icon });
      e.total += count;
    });
    return [...map.values()].sort((a, b) => b.total - a.total);
  }

  /** Кольцевая диаграмма: топ-1 навык + остальные (как в kod_element.html) */
  _iaDonutSvg(topCount, restCount) {
    const R = 36;
    const CIRC = 2 * Math.PI * R;
    const total = topCount + restCount || 1;
    const gap = 5;
    const p1 = Math.max(0, (topCount / total) * CIRC - gap);
    const p2 = Math.max(0, (restCount / total) * CIRC - gap);
    const off2 = -(topCount / total) * CIRC;
    const color1 = 'var(--accent)';
    const color2 = 'var(--card-border-2)';
    const seg = (len, offset, color) =>
      `<circle cx="50" cy="50" r="${R}" fill="none" stroke="${color}" stroke-width="14" ` +
      `stroke-dasharray="${len} ${CIRC - len}" stroke-dashoffset="${offset}" transform="rotate(-90 50 50)"/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${seg(p1, 0, color1)}${seg(p2, off2, color2)}</svg>`;
  }

  renderAnalyticsCards(counts, total) {
    const grid = this.elements.iaGrid;
    if (!grid) return;
    grid.innerHTML = '';

    const data = this._analyticsProfData(counts);
    if (data.length === 0) {
      grid.innerHTML = '<div class="bars-empty" style="grid-column:1/-1">Пока нет продаж за период</div>';
      return;
    }

    const MAX_VISIBLE = 3;
    const visible = data.slice(0, MAX_VISIBLE);
    const rest = data.slice(MAX_VISIBLE);

    visible.forEach((entry) => {
      const { prof, skills, total: profTotal } = entry;
      const pct = total > 0 ? Math.round((profTotal / total) * 100) : 0;
      const sorted = [...skills].sort((a, b) => b.count - a.count);
      const top = sorted[0];
      const restCount = profTotal - top.count;
      const topPct = profTotal > 0 ? Math.round((top.count / profTotal) * 100) : 0;
      const restPct = 100 - topPct;
      const icon = (PROFESSION_ICONS[prof.icon] || PROFESSION_ICONS.sparkles);
      const color = prof.color || PALETTE[0];

      const card = document.createElement('div');
      card.className = 'ia-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div>
          <div class="ia-card-title"><span class="ia-prof-icon" style="color:${esc(color)}">${icon}</span><span>${esc(prof.name)}</span></div>
          <div class="ia-card-value">${pct}%</div>
          <div class="ia-card-sub">${profTotal} ${pluralRu(profTotal, 'продажа', 'продажи', 'продаж')} • навыков: ${skills.length}</div>
        </div>
        <div class="ia-card-bottom">
          <div class="ia-legend">
            <div class="ia-legend-item"><span class="ia-legend-dot" style="background:var(--accent)"></span><span class="ia-legend-text">${esc(top.name)} ${topPct}%</span></div>
            <div class="ia-legend-item"><span class="ia-legend-dot" style="background:var(--card-border-2)"></span><span class="ia-legend-text">Остальные ${restPct}%</span></div>
          </div>
          <div class="ia-donut">${this._iaDonutSvg(top.count, restCount)}</div>
        </div>
      `;
      const open = () => { this.app.tma.haptic('light'); this.openIaProfileModal(entry); };
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      grid.appendChild(card);
    });

    // Плашка «•••» — скрытые профили
    if (rest.length > 0) {
      const moreCard = document.createElement('div');
      moreCard.className = 'ia-card ia-card-more';
      moreCard.setAttribute('role', 'button');
      moreCard.setAttribute('tabindex', '0');
      moreCard.innerHTML = `
        <div>
          <div class="ia-card-title">Ещё профили</div>
          <div class="ia-card-sub">нажмите, чтобы открыть</div>
        </div>
        <div class="ia-more-center">
          <div>
            <div class="ia-more-count">+${rest.length}</div>
            <div class="ia-more-label">скрыто</div>
          </div>
          <div class="ia-dots-box"><span></span><span></span><span></span></div>
        </div>
      `;
      const open = () => { this.app.tma.haptic('light'); this.openIaMoreModal(rest, total); };
      moreCard.addEventListener('click', open);
      moreCard.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      grid.appendChild(moreCard);
    }
  }

  /* ---------- Analytics: модалка профиля ---------- */

  openIaProfileModal(entry, fromMore = false) {
    const { prof, skills, total: profTotal } = entry;
    this.closeAllOverlays();
    const overlay = this.elements.iaModalOverlay;
    if (!overlay) return;
    this._iaMoreData = this._iaMoreData || [];
    this.elements.iaModalBack.classList.toggle('visible', fromMore);

    const icon = (PROFESSION_ICONS[prof.icon] || PROFESSION_ICONS.sparkles);
    const color = prof.color || PALETTE[0];
    this.elements.iaModalTitle.innerHTML = `<span class="ia-prof-icon" style="color:${esc(color)};width:20px;height:20px;display:inline-flex">${icon}</span><span>${esc(prof.name)}</span>`;
    this.elements.iaModalSubtitle.textContent = `${profTotal} ${pluralRu(profTotal, 'продажа', 'продажи', 'продаж')} за период • навыков: ${skills.length}`;

    const sorted = [...skills].sort((a, b) => b.count - a.count);
    const maxCount = sorted.length ? sorted[0].count : 1;
    const rows = sorted.map((s) => {
      const barPct = maxCount > 0 ? Math.round((s.count / maxCount) * 100) : 0;
      return `
        <tr>
          <td>${esc(s.name)}</td>
          <td><div class="ia-skill-bar"><div class="ia-skill-bar-fill" style="width:${barPct}%"></div></div></td>
          <td>${s.count}</td>
        </tr>
      `;
    }).join('');

    this.elements.iaModalBody.innerHTML = `
      <table class="ia-skills-table">
        <thead>
          <tr><th>Навык</th><th>Продажи</th><th>Шт.</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }

  openIaMoreModal(rest, total) {
    const overlay = this.elements.iaModalOverlay;
    if (!overlay) return;
    this._iaMoreData = rest;
    this.elements.iaModalBack.classList.remove('visible');
    this.elements.iaModalTitle.textContent = 'Остальные профили';
    this.elements.iaModalSubtitle.textContent = `Скрытых профилей: ${rest.length}`;

    const list = document.createElement('div');
    list.className = 'ia-other-list';
    rest.forEach((entry) => {
      const { prof, skills, total: profTotal } = entry;
      const pct = total > 0 ? Math.round((profTotal / total) * 100) : 0;
      const icon = (PROFESSION_ICONS[prof.icon] || PROFESSION_ICONS.sparkles);
      const color = prof.color || PALETTE[0];
      const item = document.createElement('div');
      item.className = 'ia-other-item';
      item.innerHTML = `
        <div class="ia-other-left">
          <div class="ia-other-avatar" style="color:${esc(color)}">${icon}</div>
          <div>
            <div class="ia-other-name">${esc(prof.name)}</div>
            <div class="ia-other-meta">${profTotal} ${pluralRu(profTotal, 'продажа', 'продажи', 'продаж')} • навыков: ${skills.length}</div>
          </div>
        </div>
        <div class="ia-other-pct">${pct}%</div>
      `;
      item.addEventListener('click', () => { this.app.tma.haptic('light'); this.openIaProfileModal(entry, true); });
      list.appendChild(item);
    });

    this.elements.iaModalBody.innerHTML = '';
    this.elements.iaModalBody.appendChild(list);
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }

  closeIaModal() {
    const overlay = this.elements.iaModalOverlay;
    if (!overlay) return;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  /* ---------- Form: Profession (add/edit) ---------- */
  openProfForm(prof) {
    this.closeAllOverlays();
    const { overlayProf, profSheetTitle, profNameInput, profDescInput, profCdInput, profSaveBtn, iconPicker, colorPicker } = this.elements;

    this.app.editingProfId = prof ? prof.id : null;
    profSheetTitle.textContent = prof ? 'Редактировать профессию' : 'Новая профессия';
    profSaveBtn.textContent = prof ? 'Сохранить' : 'Создать профессию';
    profNameInput.value = prof ? prof.name : '';
    profDescInput.value = prof ? (prof.desc || '') : '';
    profCdInput.value = prof ? (prof.cooldownHours || APP_CONFIG.defaultCooldownHours) : APP_CONFIG.defaultCooldownHours;

    // КД: всегда стартуем в режиме часов
    this.setCdMode('hours');
    const cdTotal = prof ? (prof.cooldownHours || APP_CONFIG.defaultCooldownHours) : APP_CONFIG.defaultCooldownHours;
    if (this.elements.profCdDays) this.elements.profCdDays.value = '';
    if (this.elements.profCdHours) this.elements.profCdHours.value = '';
    this._cdTotal = cdTotal;

    // Иконки
    const selectedIcon = prof ? prof.icon : 'anvil';
    iconPicker.innerHTML = '';
    Object.entries(PROFESSION_ICONS).forEach(([id, svg]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-opt' + (id === selectedIcon ? ' selected' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(id === selectedIcon));
      btn.dataset.icon = id;
      btn.innerHTML = svg;
      btn.addEventListener('click', () => {
        iconPicker.querySelectorAll('.icon-opt').forEach((b) => { b.classList.remove('selected'); b.setAttribute('aria-checked', 'false'); });
        btn.classList.add('selected');
        btn.setAttribute('aria-checked', 'true');
        this.app.tma.haptic('light');
      });
      iconPicker.appendChild(btn);
    });

    // Цвета
    const selectedColor = prof ? prof.color : PALETTE[0];
    colorPicker.innerHTML = '';
    PALETTE.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-opt' + (c === selectedColor ? ' selected' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(c === selectedColor));
      btn.dataset.color = c;
      btn.style.background = c;
      btn.innerHTML = c === selectedColor ? '<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4 10-10"/></svg>' : '';
      btn.addEventListener('click', () => {
        colorPicker.querySelectorAll('.color-opt').forEach((b) => {
          b.classList.remove('selected');
          b.setAttribute('aria-checked', 'false');
          b.innerHTML = '';
        });
        btn.classList.add('selected');
        btn.setAttribute('aria-checked', 'true');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4 10-10"/></svg>';
        this.app.tma.haptic('light');
      });
      colorPicker.appendChild(btn);
    });

    overlayProf.classList.add('open');
    overlayProf.setAttribute('aria-hidden', 'false');
    this.app.tma.haptic('light');
    setTimeout(() => profNameInput.focus(), 350);
  }

  /* ---------- КД: режимы ввода (часы / дни+часы) ---------- */
  setCdMode(mode) {
    const { cdModeSwitch, profCdInput, profCdLabel, profCdHint, cdSplit, profCdDays, profCdHours } = this.elements;
    if (!cdModeSwitch) return;
    cdModeSwitch.querySelectorAll('.cd-mode-btn').forEach((b) => {
      const active = b.dataset.cdmode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
    });
    const isDh = mode === 'dh';
    profCdInput.classList.toggle('hidden', isDh);
    cdSplit.classList.toggle('hidden', !isDh);
    profCdLabel.textContent = isDh ? 'КД после продажи — дни и часы' : 'КД после продажи, часов';
    profCdHint.textContent = isDh ? 'Например: 7 дней и 12 часов = 180 ч' : '7 дней = 168 ч';
    if (isDh) {
      // Перенос текущего значения в дни+часы
      const total = parseInt(profCdInput.value, 10) || this._cdTotal || APP_CONFIG.defaultCooldownHours;
      profCdDays.value = Math.floor(total / 24);
      profCdHours.value = total % 24;
    } else if (profCdDays || profCdHours) {
      // Обратный перенос из дней+часов в часы
      const total = (parseInt(profCdDays.value, 10) || 0) * 24 + (parseInt(profCdHours.value, 10) || 0);
      if (total > 0) profCdInput.value = Math.min(total, 9999);
    }
  }

  readCdHours() {
    const { profCdInput, profCdDays, profCdHours } = this.elements;
    const dhActive = this.elements.cdModeSwitch && this.elements.cdModeSwitch.querySelector('[data-cdmode="dh"]').classList.contains('active');
    if (dhActive) {
      const d = parseInt(profCdDays.value, 10) || 0;
      const h = parseInt(profCdHours.value, 10) || 0;
      return d * 24 + h;
    }
    return parseInt(profCdInput.value, 10);
  }

  closeProfForm() {
    const { overlayProf } = this.elements;
    overlayProf.classList.remove('open');
    overlayProf.setAttribute('aria-hidden', 'true');
    this.app.editingProfId = null;
  }

  submitProfForm() {
    const app = this.app;
    const { profNameInput, profDescInput, profCdInput, iconPicker, colorPicker } = this.elements;

    const name = profNameInput.value.trim().slice(0, APP_CONFIG.maxNameLength);
    if (!name) { app.toast('Введите название профессии'); profNameInput.focus(); return; }

    const desc = profDescInput.value.trim().slice(0, APP_CONFIG.maxDescLength);
    const cdRaw = this.readCdHours();
    const cooldownHours = (!isNaN(cdRaw) && cdRaw > 0) ? Math.min(cdRaw, 9999) : APP_CONFIG.defaultCooldownHours;

    const iconBtn = iconPicker.querySelector('.icon-opt.selected');
    const colorBtn = colorPicker.querySelector('.color-opt.selected');
    const icon = iconBtn ? iconBtn.dataset.icon : 'anvil';
    const color = colorBtn ? colorBtn.dataset.color : PALETTE[0];

    if (app.editingProfId) {
      const prof = app.state.professions.find((p) => p.id === app.editingProfId);
      if (prof) {
        prof.name = name;
        prof.desc = desc;
        prof.icon = icon;
        prof.color = color;
        prof.cooldownHours = cooldownHours;
      }
      app.toast('Профессия обновлена');
    } else {
      const id = genId();
      app.state.professions.push({ id, name, desc, icon, color, cooldownHours, skills: [] });
      app.activeProfessionId = id;
      app.state.activeProfession = id;
      app.toast('Профессия создана');
    }

    app.storage.save(app.state);
    this.closeProfForm();
    app.renderAll();
    app.tma.haptic('success');
  }

  /* ---------- Form: Skill (add/edit) ---------- */
  openSkillForm(profId, skill = null) {
    this.closeAllOverlays();
    const { overlaySkill, skillSheetTitle, skillNameInput, skillDescInput, skillSaveBtn, skillIconPicker, presetChips } = this.elements;

    this.app.editingSkillId = skill ? skill.id : null;
    this.app.formProfId = profId;
    skillSheetTitle.textContent = skill ? 'Редактировать навык' : 'Новый навык';
    skillSaveBtn.textContent = skill ? 'Сохранить' : 'Добавить навык';
    skillNameInput.value = skill ? skill.name : '';
    skillDescInput.value = skill ? (skill.desc || '') : '';

    const selectedIcon = skill ? skill.icon : 'sparkles';
    skillIconPicker.innerHTML = '';
    Object.entries(SKILL_ICONS).forEach(([id, svg]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-opt' + (id === selectedIcon ? ' selected' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(id === selectedIcon));
      btn.dataset.icon = id;
      btn.innerHTML = svg;
      btn.addEventListener('click', () => {
        skillIconPicker.querySelectorAll('.icon-opt').forEach((b) => { b.classList.remove('selected'); b.setAttribute('aria-checked', 'false'); });
        btn.classList.add('selected');
        btn.setAttribute('aria-checked', 'true');
        this.app.tma.haptic('light');
      });
      skillIconPicker.appendChild(btn);
    });

    // Пресеты
    presetChips.innerHTML = '';
    SKILL_PRESETS.forEach((p) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'preset-chip';
      chip.innerHTML = `<span class="preset-chip-ico">${SKILL_ICONS[p.icon] || ''}</span><span>${esc(p.name)}</span>`;
      chip.title = p.desc;
      chip.addEventListener('click', () => {
        skillNameInput.value = p.name;
        skillDescInput.value = p.desc;
        const iconBtn = skillIconPicker.querySelector(`[data-icon="${p.icon}"]`);
        if (iconBtn) iconBtn.click();
        presetChips.querySelectorAll('.preset-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        this.app.tma.haptic('light');
        this.app.toast('Пресет подставлен');
      });
      presetChips.appendChild(chip);
    });

    overlaySkill.classList.add('open');
    overlaySkill.setAttribute('aria-hidden', 'false');
    this.app.tma.haptic('light');
    setTimeout(() => skillNameInput.focus(), 350);
  }

  closeSkillForm() {
    const { overlaySkill } = this.elements;
    overlaySkill.classList.remove('open');
    overlaySkill.setAttribute('aria-hidden', 'true');
    this.app.editingSkillId = null;
  }

  submitSkillForm() {
    const app = this.app;
    const { skillNameInput, skillDescInput, skillIconPicker } = this.elements;

    const name = skillNameInput.value.trim().slice(0, APP_CONFIG.maxNameLength);
    if (!name) { app.toast('Введите название навыка'); skillNameInput.focus(); return; }
    const desc = skillDescInput.value.trim().slice(0, APP_CONFIG.maxDescLength);

    const iconBtn = skillIconPicker.querySelector('.icon-opt.selected');
    const icon = iconBtn ? iconBtn.dataset.icon : 'sparkles';

    const prof = app.state.professions.find((p) => p.id === app.formProfId);
    if (!prof) { app.toast('Ошибка: профессия не найдена'); return; }

    if (app.editingSkillId) {
      const skill = (prof.skills || []).find((s) => s.id === app.editingSkillId);
      if (skill) { skill.name = name; skill.desc = desc; skill.icon = icon; }
      app.toast('Навык обновлён');
    } else {
      const id = genId();
      if (!prof.skills) prof.skills = [];
      prof.skills.push({ id, name, desc, icon });
      app.state.skills[id] = { readyAt: null, sales: [] };
      app.toast('Навык добавлен');
    }

    app.storage.save(app.state);
    this.closeSkillForm();
    app.renderAll();
    app.tma.haptic('success');
  }

  /* ---------- Пустая эмблема: назначение существующего навыка ---------- */
  openEmbAssign(profId) {
    const { overlayEmbAssign, embAssignTitle, embAssignHint, embAssignList, embAssignCreate } = this.elements;
    const prof = this.app.getProf(profId);
    if (!prof) return;
    this.closeAllOverlays();

    // Эмблему занимает первый ещё не занятый навык (эмблемы показываются в порядке списка)
    const shown = new Set((prof.skills || []).map((s) => s.id).slice(0, 4));
    const skills = (prof.skills || []).filter((s) => !shown.has(s.id));
    if (skills.length === 0 && (prof.skills || []).length > 0) {
      // Все навыки уже на эмблемах — убираем пустую плашку
      this.app.toast('Все навыки уже показаны на эмблемах');
      return;
    }
    this.app.embAssignProfId = profId;
    embAssignTitle.textContent = `${prof.name} — навык на эмблему`;

    embAssignList.innerHTML = '';

    if (skills.length === 0) {
      // Навыков нет — единственный путь создать новый
      embAssignHint.textContent = 'Навыки отсутствуют — создайте первый навык профессии.';
      embAssignCreate.classList.remove('hidden');
    } else {
      embAssignHint.textContent = 'Выберите уже созданный навык, который займёт эту эмблему.';
      embAssignCreate.classList.add('hidden');
      skills.forEach((skill) => {
        const ready = this.app.isReady(skill);
        const st = this.app.state.skills[skill.id];
        const sales = st && st.sales ? st.sales.length : 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'emb-opt';
        btn.innerHTML = `
          <span class="emb-opt-icon">${SKILL_ICONS[skill.icon] || SKILL_ICONS.sparkles}</span>
          <span class="emb-opt-body">
            <span class="emb-opt-name">${esc(skill.name)}</span>
            <span class="emb-opt-desc">${esc(skill.desc || 'Без описания')} • ${sales} продаж</span>
          </span>
          <span class="emb-opt-status ${ready ? 'ready' : ''}">${ready ? 'Готов' : 'КД'}</span>
        `;
        btn.addEventListener('click', () => {
          this.app.tma.haptic('success');
          this.closeEmbAssign();
          this.app.toast(`«${skill.name}» назначен на эмблему`);
          this.app.renderAll();
        });
        embAssignList.appendChild(btn);
      });
    }

    embAssignCreate.onclick = () => {
      this.closeEmbAssign();
      this.app.toast('Навыки отсутствуют — создайте первый навык');
      this.openSkillForm(profId, null);
    };

    overlayEmbAssign.classList.add('open');
    overlayEmbAssign.setAttribute('aria-hidden', 'false');
    this.app.tma.haptic('light');
  }

  closeEmbAssign() {
    const { overlayEmbAssign } = this.elements;
    overlayEmbAssign.classList.remove('open');
    overlayEmbAssign.setAttribute('aria-hidden', 'true');
    this.app.embAssignProfId = null;
  }

  /* ---------- Skill Profile Sheet ---------- */
  openSkillProfile(prof, skill) {
    const app = this.app;
    this.closeAllOverlays();
    const st = app.state.skills[skill.id] || { readyAt: null, sales: [] };
    app.profileSkillId = skill.id;

    const iconEl = document.getElementById('profileIcon');
    if (iconEl) {
      // Цвет навыка (по иконке), а не цвет профессии
      const sColor = skillColorOf(skill.icon);
      iconEl.innerHTML = SKILL_ICONS[skill.icon] || SKILL_ICONS.sparkles;
      iconEl.style.color = sColor;
      iconEl.style.background = 'transparent';
      iconEl.style.borderColor = 'transparent';
    }
    const nameEl = document.getElementById('profileName');
    if (nameEl) nameEl.textContent = skill.name;
    const descEl = document.getElementById('profileDesc');
    if (descEl) descEl.textContent = `${prof.name}${skill.desc ? ' • ' + skill.desc : ''}`;

    const ready = app.isReady(skill);
    const statusEl = document.getElementById('profileStatus');
    if (statusEl) {
      statusEl.className = 'profile-status ' + (ready ? 'ready' : 'cd');
      statusEl.innerHTML = ready
        ? '<span class="status-dot"></span>Готов к продаже'
        : `<span class="cd-clock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${fmtMs(app.remainingMs(skill))}</span>`;
    }

    // Статистика
    const sales = st.sales || [];
    const total = sales.reduce((acc, s) => acc + (s.sum != null ? s.sum : 0), 0);
    const withSum = sales.filter((s) => s.sum != null);
    const avg = withSum.length ? total / withSum.length : null;
    const last = sales.length ? sales[sales.length - 1].at : null;

    document.getElementById('pstatSales').textContent = sales.length;
    document.getElementById('pstatIncome').textContent = sales.length ? fmtMoneyShort(total) : '—';
    document.getElementById('pstatAvg').textContent = avg != null ? fmtMoneyShort(Math.round(avg)) : '—';
    document.getElementById('pstatLast').textContent = last ? fmtDateShort(last) : '—';

    // История
    const list = document.getElementById('profileSales');
    list.innerHTML = '';
    if (sales.length === 0) {
      list.innerHTML = '<li class="profile-sales-empty">Продаж пока не было</li>';
    } else {
      [...sales].reverse().slice(0, 30).forEach((sale) => {
        const li = document.createElement('li');
        li.className = 'profile-sale-item';
        li.innerHTML = `
          <div class="psi-left">
            <span class="psi-sum ${sale.sum != null ? '' : 'muted'}">${sale.sum != null ? '+' + fmtMoneyShort(sale.sum) : '—'}</span>
            <span class="psi-note">${esc(sale.note || 'без заметки')}</span>
          </div>
          <div class="psi-right">${fmtDateShort(sale.at)} • ${fmtTime(sale.at)}</div>
        `;
        list.appendChild(li);
      });
    }

    document.getElementById('overlayProfile').classList.add('open');
    document.getElementById('overlayProfile').setAttribute('aria-hidden', 'false');
    app.tma.haptic('light');
  }

  closeSkillProfile() {
    const el = document.getElementById('overlayProfile');
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    this.app.profileSkillId = null;
  }

  /* ---------- Bottom Sheet (Sale) ---------- */
  openSheet(skill) {
    this.app.pendingSkill = skill;
    this.closeAllOverlays();
    this.elements.sheetTitle.textContent = `Продажа — ${skill.name}`;
    this.elements.sheetSum.value = '';
    this.elements.sheetNote.value = '';
    this.elements.sheetDate.value = '';
    this._resetCdLeftInputs();
    this.elements.sheetCdLeftBox.classList.add('hidden');
    this.elements.timeNow.classList.add('active');
    this.elements.overlay.classList.add('open');
    this.elements.overlay.setAttribute('aria-hidden', 'false');
    this.app.tma.haptic('light');
  }

  _resetCdLeftInputs() {
    ['cdLeftD', 'cdLeftH', 'cdLeftM'].forEach((id) => {
      const el = this.elements[id];
      if (el) el.value = '';
    });
    const hint = this.elements.sheetCdLeftHint;
    if (hint) hint.textContent = 'Когда навык будет готов? Мы вычислим время сделки.';
  }

  closeSheet() {
    this.elements.overlay.classList.remove('open');
    this.elements.overlay.setAttribute('aria-hidden', 'true');
    this.app.pendingSkill = null;
  }

  setSheetTime(offsetMs, btn) {
    const d = new Date(Date.now() + offsetMs);
    const pad = (n) => String(n).padStart(2, '0');
    this.elements.sheetDate.value = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    this.elements.sheetCdLeftBox.classList.add('hidden');
    [this.elements.timeNow, this.elements.timeMinus1h, this.elements.timeMinus3h, this.elements.timeCdLeft]
      .forEach((b) => b && b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  }

  /** Режим «остаток КД»: показать поля д/ч/м и обновлять подсказку-расчёт */
  setSheetCdLeftMode(btn) {
    [this.elements.timeNow, this.elements.timeMinus1h, this.elements.timeMinus3h, this.elements.timeCdLeft]
      .forEach((b) => b && b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    this.elements.sheetCdLeftBox.classList.remove('hidden');
    this._prefillCdLeft();
    this._updateCdLeftHint();
  }

  /** Подставить текущий остаток КД навыка в поля д/ч/м */
  _prefillCdLeft() {
    const st = this.app.pendingSkill ? this.app.state.skills[this.app.pendingSkill.id] : null;
    const readyAt = st ? st.readyAt : null;
    let remainMs = 0;
    if (readyAt) remainMs = Math.max(0, readyAt - Date.now());
    const totalMin = Math.round(remainMs / 60000);
    const dd = Math.floor(totalMin / 1440);
    const hh = Math.floor((totalMin % 1440) / 60);
    const mm = totalMin % 60;
    this.elements.cdLeftD.value = dd || '';
    this.elements.cdLeftH.value = hh || '';
    this.elements.cdLeftM.value = mm || '';
  }

  /** Подсказка: навык будет готов через N, значит сделка была N−КД назад */
  _updateCdLeftHint() {
    const hint = this.elements.sheetCdLeftHint;
    if (!hint) return;
    const d = parseInt(this.elements.cdLeftD.value, 10) || 0;
    const h = parseInt(this.elements.cdLeftH.value, 10) || 0;
    const m = parseInt(this.elements.cdLeftM.value, 10) || 0;
    const remainMs = ((d * 24 + h) * 60 + m) * 60000;
    if (remainMs <= 0) {
      hint.textContent = 'Укажите, сколько осталось до конца КД (дни / часы / минуты).';
      return;
    }
    if (!this.app.pendingSkill) return;
    const cdMs = this.app.getSkillCooldownMs(this.app.pendingSkill);
    const readyAt = Date.now() + remainMs; // навык будет готов ровно через остаток
    const saleAt = readyAt - cdMs;         // сделка была, когда стартовал КД
    const saleTxt = saleAt > Date.now()
      ? `сделка отметится как «${fmtDateShort(saleAt)} ${fmtTime(saleAt)}»`
      : `сделка была ${fmtDateShort(saleAt)} в ${fmtTime(saleAt)}`;
    hint.textContent = `До повторного использования: ${fmtMs(remainMs)} — ${saleTxt}.`;
  }

  submitSheet() {
    if (!this.app.pendingSkill) return;
    const sumRaw = this.elements.sheetSum.value.trim();
    const sum = sumRaw === '' ? null : parseFloat(sumRaw);
    if (sumRaw !== '' && (isNaN(sum) || sum < 0)) { this.app.toast('Некорректная сумма'); return; }
    const note = this.elements.sheetNote.value.trim().slice(0, APP_CONFIG.maxNoteLength);

    let at;
    let forceReadyAt = null; // режим «остаток КД»: готовность = сейчас + остаток
    if (this.elements.timeCdLeft && this.elements.timeCdLeft.classList.contains('active')) {
      // Введено, сколько осталось до готовности навыка
      const d = parseInt(this.elements.cdLeftD.value, 10) || 0;
      const h = Math.min(23, Math.max(0, parseInt(this.elements.cdLeftH.value, 10) || 0));
      const m = Math.min(59, Math.max(0, parseInt(this.elements.cdLeftM.value, 10) || 0));
      const remainMs = ((d * 24 + h) * 60 + m) * 60000;
      if (remainMs <= 0) { this.app.toast('Укажите остаток КД'); return; }
      forceReadyAt = Date.now() + remainMs; // навык будет готов ровно через остаток
      const cdMs = this.app.getSkillCooldownMs(this.app.pendingSkill);
      at = forceReadyAt - cdMs; // сделка была, когда КД стартовал
    } else {
      at = this.elements.sheetDate.value ? new Date(this.elements.sheetDate.value).getTime() : Date.now();
    }

    const sale = { at, sum, note };
    const s = this.app.state.skills[this.app.pendingSkill.id];
    if (!s) { this.app.toast('Ошибка: навык не найден'); return; }
    if (!s.sales) s.sales = [];
    s.sales.push(sale);
    if (forceReadyAt !== null) {
      // Остаток важнее расчёта: навык будет готов через введённое время
      s.readyAt = forceReadyAt;
    } else {
      const cdHours = this.app.getSkillCooldownMs(this.app.pendingSkill) / 3600000;
      s.readyAt = at + cdHours * 3600000;
    }
    this.app.storage.save(this.app.state);
    this.closeSheet();
    this.closeSkillProfile();
    this.app.renderAll();
    this.app.tma.haptic('success');
    this.app.toast('КД запущен');
  }

  /* ---------- Confirm ---------- */
  askConfirm({ title, desc, okText, cancelText = 'Отмена', danger = true, onOk }) {
    this.closeAllOverlays();
    this.elements.confirmTitle.textContent = title;
    this.elements.confirmDesc.textContent = desc;
    this.elements.confirmOk.textContent = okText;
    this.elements.confirmOk.className = 'confirm-btn ' + (danger ? 'confirm-ok' : 'confirm-cancel');
    this.elements.confirmCancel.textContent = cancelText;
    this.app.confirmAction = onOk;
    this.elements.confirmModal.classList.add('open');
    this.elements.confirmModal.setAttribute('aria-hidden', 'false');
    this.app.tma.haptic('light');
  }

  closeConfirm() {
    this.elements.confirmModal.classList.remove('open');
    this.elements.confirmModal.setAttribute('aria-hidden', 'true');
    this.app.confirmAction = null;
  }

  /* ---------- Настройки (тема + онбординг) ---------- */
  openSettings() {
    const { overlaySettings, themeSwitch } = this.elements;
    if (!overlaySettings) return;
    this.closeAllOverlays();
    this._syncThemeUI();
    overlaySettings.classList.add('open');
    overlaySettings.setAttribute('aria-hidden', 'false');
    this.app.tma.haptic('light');
  }

  closeSettings() {
    const { overlaySettings } = this.elements;
    if (!overlaySettings) return;
    overlaySettings.classList.remove('open');
    overlaySettings.setAttribute('aria-hidden', 'true');
  }

  _syncThemeUI() {
    const { themeSwitch } = this.elements;
    if (!themeSwitch) return;
    const active = this.app.tma.themePref || this.app.tma.resolvedTheme();
    themeSwitch.querySelectorAll('.theme-opt').forEach((b) => {
      const on = b.dataset.theme === active;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    this._syncAccentUI();
  }

  _syncAccentUI() {
    const dots = document.getElementById('accentDots');
    if (!dots) return;
    const active = this.app.tma.accentPref;
    dots.querySelectorAll('.accent-dot').forEach((b) => {
      const on = b.dataset.accent === active;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
  }

  /* ---------- Онбординг ---------- */
  get onboardingSteps() {
    return [
      {
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16l-2.5 4.5H9L4 8z"/><path d="M9 12.5V16H6l-1 4h14l-1-4h-3v-3.5"/><path d="M2 8h20"/></svg>',
        title: 'Добро пожаловать',
        text: 'Трекер Игниса — учёт профессий, кулдаунов и продаж. Всё хранится локально на вашем устройстве: без серверов и регистрации.',
      },
      {
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h16l-2.5 4.5H9L4 8z"/><path d="M9 12.5V16H6l-1 4h14l-1-4h-3v-3.5"/><path d="M2 8h20"/><path d="M12 11v3"/></svg>',
        title: 'Профессии и навыки',
        text: 'Создавайте профессии с иконкой, цветом и кулдауном. У каждой профессии — свои навыки: отметьте продажу, укажите сумму, и КД запустится автоматически.',
      },
      {
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/></svg>',
        title: 'Календарь продаж',
        text: 'На вкладке «Календарь» видно, в какие дни были сделки: кольца с числом продаж, суммы по дням и сводка месяца. Тап по дню открывает список сделок.',
      },
      {
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-8"/><path d="M22 20H2"/></svg>',
        title: 'Аналитика и копии',
        text: 'Аналитика покажет лидера спроса и доход за период. Там же — блок «Данные»: экспорт и импорт базы в JSON для резервных копий.',
      },
    ];
  }

  startOnboarding() {
    this._obStep = 0;
    this.closeAllOverlays();
    const { onboardOverlay, onboardDots } = this.elements;
    if (!onboardOverlay) return;
    onboardDots.innerHTML = this.onboardingSteps.map(() => '<span class="onboard-dot"></span>').join('');
    this._renderOnboardStep();
    onboardOverlay.classList.add('open');
    onboardOverlay.setAttribute('aria-hidden', 'false');
  }

  _renderOnboardStep() {
    const steps = this.onboardingSteps;
    const i = Math.max(0, Math.min(steps.length - 1, this._obStep || 0));
    const s = steps[i];
    const { onboardArt, onboardTitle, onboardText, onboardDots, onboardNext, onboardSkip } = this.elements;
    if (onboardArt) onboardArt.innerHTML = s.icon;
    if (onboardTitle) onboardTitle.textContent = s.title;
    if (onboardText) onboardText.textContent = s.text;
    if (onboardDots) {
      onboardDots.querySelectorAll('.onboard-dot').forEach((d, idx) => d.classList.toggle('active', idx === i));
    }
    const last = i === steps.length - 1;
    if (onboardNext) onboardNext.textContent = last ? 'Начать' : 'Далее';
    if (onboardSkip) {
      onboardSkip.textContent = 'Пропустить';
      onboardSkip.style.display = last ? 'none' : '';
    }
  }

  nextOnboardStep() {
    const steps = this.onboardingSteps;
    if ((this._obStep || 0) >= steps.length - 1) {
      this.finishOnboarding();
      return;
    }
    this._obStep = (this._obStep || 0) + 1;
    this._renderOnboardStep();
    this.app.tma.haptic('light');
  }

  finishOnboarding() {
    const { onboardOverlay } = this.elements;
    if (onboardOverlay) {
      onboardOverlay.classList.remove('open');
      onboardOverlay.setAttribute('aria-hidden', 'true');
    }
    this.app.savePrefs({ onboarded: true });
    this.app.tma.haptic('success');
  }

  /* ---------- Скрытая contact-панель (долгий тап по названию в шапке) ---------- */
  openContactSheet() {
    const { overlayContact, contactList } = this.elements;
    if (!overlayContact) return;
    this.closeAllOverlays();
    const cfg = APP_CONFIG.contact;

    const ico = {
      tg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 3-20 7 6 2.5L18 6l-7.5 9L18 19l4-16z"/><path d="M8 12.5V18l3-3.5"/></svg>',
      discord: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M19.3 5.3A16.4 16.4 0 0 0 15.4 4l-.2.4c1.5.4 2.2.9 3 1.5a11.4 11.4 0 0 0-9.9 0c.8-.6 1.6-1.2 3-1.5L11 4a16.4 16.4 0 0 0-3.8 1.3C4.8 9 4.1 12.5 4.4 16c1.6 1.2 3.1 1.9 4.6 2.3l1-1.7c-.8-.3-1.6-.7-2.3-1.2l.6-.4a11.7 11.7 0 0 0 9.9 0l.6.4c-.7.5-1.5.9-2.3 1.2l1 1.7c1.5-.4 3.1-1.1 4.6-2.3.4-4-.7-7.5-2.8-10.7zM9.7 13.9c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8zm4.6 0c-.9 0-1.6-.8-1.6-1.8s.7-1.8 1.6-1.8 1.6.8 1.6 1.8-.7 1.8-1.6 1.8z"/></svg>',
      github: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7 0-.3-.4-1.3.1-2.7 0 0 .9-.3 2.8 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
      link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    };

    const normTg = (v) => /^https?:/.test(v) ? v : `https://t.me/${v.replace(/^@/, '')}`;
    const items = [];
    const tg = (cfg.telegram || '').trim();
    if (tg) items.push({ icon: 'tg', cls: 'tg', title: cfg.telegramLabel, desc: 'Связаться с разработчиком', href: normTg(tg) });
    const dc = (cfg.discord || '').trim();
    if (dc) items.push({ icon: 'discord', cls: 'discord', title: cfg.discordLabel, desc: 'Сервер сообщества', href: dc });
    const gh = (cfg.github || '').trim();
    if (gh) items.push({ icon: 'github', cls: 'github', title: cfg.githubLabel, desc: 'Исходный код и issues', href: gh });

    contactList.innerHTML = items.map((it, i) => `
      <button class="contact-item" data-ci="${i}" type="button">
        <span class="contact-item-icon ${it.cls}">${ico[it.icon]}</span>
        <span class="contact-item-body">
          <span class="contact-item-title">${esc(it.title)}</span>
          <span class="contact-item-desc">${esc(it.desc)}</span>
        </span>
        <span class="contact-item-arrow">${ico.link}</span>
      </button>
    `).join('');

    contactList.querySelectorAll('.contact-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = items[Number(btn.dataset.ci)];
        if (!it || !it.href) return;
        this.app.tma.haptic('light');
        if (this.app.tma.isTg() && this.app.tma.wa.openTelegramLink && it.href.includes('t.me')) {
          this.app.tma.wa.openTelegramLink(it.href);
        } else {
          window.open(it.href, '_blank', 'noopener');
        }
      });
    });

    // Рендер панели альтернативных дизайнов (секретный блок)
    this._renderDesignPanel();

    overlayContact.classList.add('open');
    overlayContact.setAttribute('aria-hidden', 'false');
  }

  closeContactSheet() {
    const { overlayContact } = this.elements;
    if (!overlayContact) return;
    overlayContact.classList.remove('open');
    overlayContact.setAttribute('aria-hidden', 'true');
  }

  /* ---------- Панель альтернативных дизайнов (вsecret-панели) ---------- */
  _renderDesignPanel() {
    const grid = document.getElementById('designGrid');
    const panel = grid && grid.closest('.design-panel');
    if (!grid) return;
    // Альтернативных дизайнов нет (отвергнуты — DESIGN-FEEDBACK.md),
    // панель скрываем до появления новых дизайнов по ТЗ пользователя.
    const onlyDefault = DESIGN_IDS.length <= 1;
    if (panel) panel.style.display = onlyDefault ? 'none' : '';
    if (onlyDefault) return;
    const current = this.app.prefs.design || 'default';

    grid.innerHTML = DESIGN_IDS.map((id) => {
      const d = DESIGNS[id];
      const on = id === current;
      return `
        <button type="button" class="design-opt ${on ? 'active' : ''}" data-design="${id}" role="radio" aria-checked="${on}" title="${esc(d.desc)}">
          <span class="design-swatch" style="background:${d.swatch}"></span>
          <span class="design-opt-name">${esc(d.name)}</span>
          <span class="design-opt-check">${on ? '✓' : ''}</span>
        </button>`;
    }).join('');

    grid.querySelectorAll('.design-opt').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.design;
        if (id === (this.app.prefs.design || 'default')) return;
        this.app.tma.haptic('medium');
        // Ленивая загрузка: показываем скелетоны, грузим CSS, применяем
        grid.querySelectorAll('.design-opt').forEach((b) => { b.classList.add('busy'); b.disabled = true; });
        if (hint) hint.textContent = 'Загрузка дизайна…';
        try {
          await this.app.applyDesign(id);
        } catch (e) {
          if (hint) hint.textContent = 'Не удалось загрузить дизайн';
        }
        grid.querySelectorAll('.design-opt').forEach((b) => { b.classList.remove('busy'); b.disabled = false; });
        this._renderDesignPanel();
      });
    });
  }

  exportFile() {
    const blob = this.app.storage.exportBlob(this.app.state);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profession-tracker_${new Date().toISOString().slice(0, 16)}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.app.tma.haptic('light');
    this.app.toast('База экспортирована');
  }

  /** CSV для табличных процессоров: все продажи (с BOM для Excel) */
  exportCsv() {
    const rows = [['Дата и время', 'Профессия', 'Навык', 'Сумма', 'Заметка']];
    const sales = this.app.filterSales(() => true).sort((a, b) => a.sale.at - b.sale.at);
    sales.forEach(({ prof, skill, sale }) => {
      const d = new Date(sale.at);
      const pad = (n) => String(n).padStart(2, '0');
      rows.push([
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
        prof.name, skill.name,
        sale.sum != null ? sale.sum : '',
        sale.note || '',
      ]);
    });
    const csvCell = (v) => {
      const s = String(v);
      return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ignis-sales_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.app.tma.haptic('light');
    this.app.toast(sales.length > 0 ? `Экспортировано продаж: ${sales.length}` : 'Нет продаж для экспорта');
  }

  importFileUI() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json';
    inp.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      let data;
      try {
        data = await this.app.storage.importFile(file);
      } catch (err) {
        this.app.tma.haptic('heavy');
        this.app.toast('Ошибка импорта: ' + err.message);
        return;
      }
      // Импорт заменяет текущую базу — спрашиваем подтверждение
      const nProf = data.professions.length;
      const nSales = Object.values(data.skills).reduce((acc, s) => acc + s.sales.length, 0);
      this.app.ui.askConfirm({
        title: 'Импортировать базу?',
        desc: `В файле: ${nProf} профессия(й), ${nSales} продаж(ь). Текущие данные будут заменены.`,
        okText: 'Импортировать',
        danger: false,
        onOk: () => {
          this.app.state = data;
          this.app.storage.save(this.app.state);
          this.app.activeProfessionId = data.activeProfession || (data.professions[0] && data.professions[0].id) || null;
          this.app.resetViewDefaults();
          this.app.renderAll();
          this.app.tma.haptic('success');
          this.app.toast('База импортирована');
        },
      });
    };
    inp.click();
  }

  copyJSON() {
    const json = JSON.stringify(this.app.state, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).then(() => { this.app.tma.haptic('light'); this.app.toast('Скопировано в буфер'); }).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = json; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      try { document.execCommand('copy'); this.app.tma.haptic('light'); this.app.toast('Скопировано'); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  /** Импорт из JSON в буфере обмена */
  pasteImport() {
    const apply = (text) => {
      let data;
      try {
        data = this.app.storage.validate(JSON.parse(text));
      } catch (err) {
        this.app.tma.haptic('heavy');
        this.app.toast('Ошибка импорта: ' + err.message);
        return;
      }
      const nProf = data.professions.length;
      const nSales = Object.values(data.skills).reduce((acc, s) => acc + s.sales.length, 0);
      this.app.ui.askConfirm({
        title: 'Импортировать из буфера?',
        desc: `В буфере: ${nProf} профессия(й), ${nSales} продаж(ь). Текущие данные будут заменены.`,
        okText: 'Импортировать',
        danger: false,
        onOk: () => {
          this.app.state = data;
          this.app.storage.save(this.app.state);
          this.app.activeProfessionId = data.activeProfession || (data.professions[0] && data.professions[0].id) || null;
          this.app.resetViewDefaults();
          this.app.renderAll();
          this.app.tma.haptic('success');
          this.app.toast('База импортирована из буфера');
        },
      });
    };

    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText()
        .then((text) => {
          if (!text || !text.trim()) { this.app.toast('Буфер обмена пуст'); return; }
          apply(text);
        })
        .catch(() => {
          // В TMA/браузере без разрешения — фолбэк на prompt
          this._promptPaste(apply);
        });
    } else {
      this._promptPaste(apply);
    }
  }

  _promptPaste(apply) {
    const text = window.prompt('Вставьте JSON базы:');
    if (text && text.trim()) apply(text.trim());
  }

  clearData() {
    this.app.ui.askConfirm({
      title: 'Очистить все данные?',
      desc: 'Это действие нельзя отменить. Все профессии, КД и продажи будут удалены.',
      okText: 'Очистить',
      onOk: () => {
        this.app.state = this.app.storage._defaultState();
        this.app.activeProfessionId = null;
        this.app.resetViewDefaults();
        this.app.storage.save(this.app.state);
        this.app.renderAll();
        this.app.tma.haptic('light');
        this.app.toast('Данные очищены');
      },
    });
  }

  /* ---------- Toast ---------- */
  toast(msg, dur = 2200) {
    const el = this.elements.toast;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), dur);
  }
}

/* ------------------------------------------------------------------
   Main App Class
   ------------------------------------------------------------------ */
class App {
  constructor() {
    this.storage = new Storage();
    this.tma = new TMA();
    this.ui = new UI(this);
    this.state = null;
    this.activeProfessionId = null;
    this.view = 'dashboard';
    this.period = 'month';
    this.calDate = new Date();
    this.pendingSkill = null;
    this.confirmAction = null;
    this.editingProfId = null;
    this.editingSkillId = null;
    this.formProfId = null;
    this.profileSkillId = null;
    this.timerId = null;
    this._readySnapshot = '';
    this._profQuery = '';
  }

  async init() {
    this.tma.init();

    // Настройки интерфейса (тема, онбординг) — отдельно от базы данных
    this.prefs = this._loadPrefs();
    if (this.prefs.theme === 'light' || this.prefs.theme === 'dark') {
      this.tma.themePref = this.prefs.theme;
    }
    this.tma.applyTheme();
    this.tma.applyAccent(this.prefs.accent);

    // Восстановление альтернативного дизайна (ленивая загрузка его CSS)
    // Дизайн: единственный вариант — default (Ignis). Отвергнутые дизайны
    // сбрасываются в prefs при загрузке (см. DESIGN-FEEDBACK.md).
    if (this.prefs.design && this.prefs.design !== 'default') {
      document.documentElement.removeAttribute('data-design');
      this.savePrefs({ design: 'default' });
    }

    this.state = this.storage.load() || this.storage._defaultState();
    this.activeProfessionId = this.state.activeProfession || (this.state.professions[0] && this.state.professions[0].id) || null;
    this.storage.save(this.state);

    // SW registration
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        // Автообновление: если уже ждущий SW (новая версия) — активируем и
        // перезагружаемся один раз, чтобы пользователь не сидел на старом кеше.
        if (reg.waiting && navigator.serviceWorker.controller) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller && !sessionStorage.getItem('swReloaded')) {
              sessionStorage.setItem('swReloaded', '1');
              location.reload();
            }
          });
        });
      }).catch(console.error);
    }

    this.bindUI();
    this.renderAll();
    // Скелетоны видны не дольше APP_CONFIG.skeletonDelay мс (минимум — пока шёл первый рендер)
    this._bootAt = Date.now();
    setTimeout(() => this.hideSkeletonWhenReady(), APP_CONFIG.skeletonDelay);
    this.startTimer();

    // Секретное меню: долгое нажатие (3 сек) по названию в шапке
    const titleEl = this.ui.elements.headerTitle;
    if (titleEl) this.ui._bindSecretHold(titleEl);

    // Онбординг при первом запуске
    if (!this.prefs.onboarded) {
      setTimeout(() => this.ui.startOnboarding(), 450);
    }
  }

  /* ---------- Prefs (localStorage, не входят в экспорт базы) ---------- */
  _loadPrefs() {
    try {
      const raw = localStorage.getItem(APP_CONFIG.prefsKey);
      const p = raw ? JSON.parse(raw) : null;
      return (p && typeof p === 'object') ? p : {};
    } catch (e) {
      return {};
    }
  }

  savePrefs(patch) {
    this.prefs = Object.assign({}, this.prefs, patch);
    try {
      localStorage.setItem(APP_CONFIG.prefsKey, JSON.stringify(this.prefs));
    } catch (e) {}
  }

  hideSkeleton() {
    const sk = this.ui.elements.skeletonLayer;
    if (sk) sk.classList.add('hidden');
    // renderAll() уже сделал showView() — снимаем hidden только с активного view
    document.querySelectorAll('#contentRoot > .view.active').forEach((v) => v.classList.remove('hidden'));
  }

  /** Скрыть скелетоны, но не раньше чем прошёл skeletonDelay с момента загрузки */
  hideSkeletonWhenReady() {
    const min = APP_CONFIG.skeletonDelay;
    const elapsed = this._bootAt ? Date.now() - this._bootAt : Infinity;
    const wait = Math.max(0, min - elapsed);
    if (wait > 0) {
      setTimeout(() => this.hideSkeleton(), wait);
    } else {
      this.hideSkeleton();
    }
  }

  /* ---------- Альтернативные дизайны (секретное меню) ----------
     applyDesign(id): лениво грузит css/designs.css (если нужно),
     показывает скелетоны на время переключения, применяет data-design
     к <html> и перезапускает рендер. id = 'default' — основной дизайн. */
  async applyDesign(id) {
    const design = DESIGNS[id] ? id : 'default';
    const d = DESIGNS[design];

    // Скелетоны поверх контента на время переключения
    const sk = this.ui.elements.skeletonLayer;
    if (sk && design !== 'default') sk.classList.remove('hidden');

    if (d.css) {
      await loadDesignsCss();
      // Светлая тема пользователя → светлый вариант альтернативного дизайна
      const theme = this.tma.resolvedTheme();
      const variant = theme === 'light' ? d.light : (d.dark || d.light);
      document.documentElement.setAttribute('data-design', variant || design);
    } else {
      document.documentElement.removeAttribute('data-design');
    }

    this.savePrefs({ design });
    this.renderAll();
    this.tma.haptic('success');

    // Держим скелетоны минимум 420 мс, чтобы переход был плавным
    await new Promise((r) => setTimeout(r, 420));
    this.hideSkeleton();
  }

  /* ---------- Helpers ---------- */
  getProf(profId) {
    return this.state.professions.find((p) => p.id === profId) || null;
  }

  findSkill(skillId) {
    if (!skillId) return null;
    for (const p of this.state.professions) {
      const skill = (p.skills || []).find((s) => s.id === skillId);
      if (skill) return { prof: p, skill };
    }
    return null;
  }

  isReady(skill) {
    const s = this.state.skills[skill.id];
    if (!s || !s.readyAt) return true;
    return Date.now() >= s.readyAt;
  }

  remainingMs(skill) {
    const s = this.state.skills[skill.id];
    if (!s || !s.readyAt || this.isReady(skill)) return 0;
    return s.readyAt - Date.now();
  }

  getProfessionCooldown(profId) {
    const prof = typeof profId === 'string' ? this.getProf(profId) : profId;
    return (prof && prof.cooldownHours) || APP_CONFIG.defaultCooldownHours;
  }

  getSkillCooldownMs(skill) {
    const found = this.findSkill(skill.id);
    const hours = skill.cooldownHours || (found ? this.getProfessionCooldown(found.prof) : APP_CONFIG.defaultCooldownHours);
    return hours * 3600000;
  }

  getPeriodFilter(period) {
    if (period === 'all') return { start: -Infinity, end: Infinity };
    const nowD = new Date();
    const start = new Date(nowD.getFullYear(), nowD.getMonth(), 1).getTime();
    const end = new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0).getTime() + 86399000;
    return { start, end };
  }

  filterSales(pred, profId = null) {
    const res = [];
    const professions = profId ? [this.getProf(profId)].filter(Boolean) : this.state.professions;
    professions.forEach((p) => {
      (p.skills || []).forEach((skill) => {
        const st = this.state.skills[skill.id];
        if (!st) return;
        (st.sales || []).forEach((sale) => {
          if (pred(sale)) res.push({ skill, sale, prof: p });
        });
      });
    });
    return res;
  }

  allSalesByDay() {
    const map = new Map();
    this.state.professions.forEach((p) => {
      (p.skills || []).forEach((skill) => {
        const st = this.state.skills[skill.id];
        if (!st) return;
        (st.sales || []).forEach((sale) => {
          const d = new Date(sale.at);
          const key = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
          if (!map.has(key)) map.set(key, []);
          map.get(key).push({ skill, sale, prof: p });
        });
      });
    });
    return map;
  }

  /* ---------- Navigation ---------- */
  openProfession(profId) {
    const prof = this.getProf(profId);
    if (!prof) return;
    this.activeProfessionId = profId;
    this.state.activeProfession = profId;
    this.storage.save(this.state);
    this.view = 'profession';
    this.renderAll();
  }

  goBack() {
    if (this.view === 'profession') {
      this.view = 'dashboard';
    }
    this.renderAll();
  }

  confirmDeleteProfession(profId) {
    const prof = this.getProf(profId);
    if (!prof) return;
    const n = (prof.skills || []).length;
    this.ui.askConfirm({
      title: `Удалить «${prof.name}»?`,
      desc: n > 0
        ? `Вместе с профессией удалятся ${n} навык(ов), все КД и история продаж.`
        : 'История продаж этой профессии будет удалена.',
      okText: 'Удалить',
      onOk: () => {
        // Сохраняем копию для отмены
        const deletedProf = { ...prof, skills: [...(prof.skills || [])] };
        const deletedSkills = {};
        (prof.skills || []).forEach((s) => {
          if (this.state.skills[s.id]) {
            deletedSkills[s.id] = { ...this.state.skills[s.id] };
            delete this.state.skills[s.id];
          }
        });
        const prevProfessions = [...this.state.professions];
        const prevActiveId = this.activeProfessionId;

        this.state.professions = this.state.professions.filter((p) => p.id !== profId);
        if (this.activeProfessionId === profId) {
          this.activeProfessionId = this.state.professions[0]?.id || null;
          this.state.activeProfession = this.activeProfessionId;
        }
        this.storage.save(this.state);
        this.view = 'dashboard';
        this.renderAll();
        this.tma.haptic('medium');

        // Toast с кнопкой "Отменить" (5 секунд)
        const toast = this.ui.elements.toast;
        if (toast) {
          toast.innerHTML = `
            <span>Профессия удалена</span>
            <button class="toast-undo" id="undoDeleteBtn" style="margin-left: 12px; padding: 4px 12px; border-radius: 8px; background: var(--accent); color: var(--on-accent); font-weight: 800; font-size: 12px;">Отменить</button>
          `;
          toast.classList.add('show');
          
          const undoBtn = document.getElementById('undoDeleteBtn');
          if (undoBtn) {
            undoBtn.addEventListener('click', () => {
              // Восстанавливаемprofession
              this.state.professions = [...prevProfessions, deletedProf];
              // Восстанавливаемskills
              Object.assign(this.state.skills, deletedSkills);
              this.activeProfessionId = prevActiveId;
              this.state.activeProfession = prevActiveId;
              this.storage.save(this.state);
              this.renderAll();
              this.tma.haptic('light');
              this.toast('Профессия восстановлена');
            }, { once: true });
          }

          // Автоскрытие через 5 секунд
          setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => { toast.innerHTML = ''; }, 300);
          }, 5000);
        } else {
          this.toast('Профессия удалена');
        }
      },
    });
  }

  confirmDeleteSkill(skillId) {
    const found = this.findSkill(skillId);
    if (!found) return;
    this.ui.askConfirm({
      title: `Удалить навык «${found.skill.name}»?`,
      desc: 'КД и история продаж навыка будут удалены.',
      okText: 'Удалить',
      onOk: () => {
        found.prof.skills = found.prof.skills.filter((s) => s.id !== skillId);
        delete this.state.skills[skillId];
        this.storage.save(this.state);
        this.ui.closeSkillProfile();
        this.renderAll();
        this.tma.haptic('medium');
        this.toast('Навык удалён');
      },
    });
  }

  confirmResetSkill(skill) {
    this.ui.askConfirm({
      title: `Сбросить КД — ${skill.name}?`,
      desc: 'Навык станет доступен для продажи сразу.',
      okText: 'Сбросить',
      onOk: () => {
        const st = this.state.skills[skill.id];
        if (st) st.readyAt = null;
        this.storage.save(this.state);
        this.renderAll();
        this.tma.haptic('success');
        this.toast('КД сброшен');
      },
    });
  }

  openSkillProfile(skillId) {
    const found = this.findSkill(skillId);
    if (!found) return;
    this.ui.openSkillProfile(found.prof, found.skill);
  }

  /* ---------- Bindings ---------- */
  bindUI() {
    // Bottom nav
    document.querySelectorAll('.nav-item').forEach((item) => {
      item.addEventListener('click', () => {
        this.tma.haptic('light');
        this.view = item.dataset.tab;
        this.renderAll();
      });
    });

    // Header back / settings
    document.getElementById('btnBack').addEventListener('click', () => {
      this.tma.haptic('light');
      this.goBack();
    });

    // Telegram BackButton: на детальной профессии — назад, иначе — выйти
    this.tma.enableBackButton(() => {
      if (this.view === 'profession') {
        this.tma.haptic('light');
        this.goBack();
      }
      // На остальных вкладках системная кнопка «назад» Telegram закрывает Mini App
    });
    document.getElementById('btnSettings').addEventListener('click', () => this.ui.openSettings());

    // Settings sheet
    document.getElementById('settingsCloseBtn').addEventListener('click', () => this.ui.closeSettings());
    document.getElementById('overlaySettings').addEventListener('click', (e) => { if (e.target.id === 'overlaySettings') this.ui.closeSettings(); });
    document.getElementById('themeSwitch').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-theme]');
      if (!btn) return;
      const theme = btn.dataset.theme;
      const current = this.tma.themePref || this.tma.resolvedTheme();
      if (theme === current) return;
      // Если пользователь выбрал тему, отличную от системной Telegram — фиксируем явно
      const sys = this.tma._detectTgTheme();
      this.tma.setThemePref(theme === sys ? null : theme);
      this.savePrefs({ theme: this.tma.themePref, themeFollowTg: !this.tma.themePref });
      this.ui._syncThemeUI();
      this.tma.haptic('light');
    });
    document.getElementById('accentDots').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-accent]');
      if (!btn) return;
      const accent = btn.dataset.accent;
      if (accent === this.tma.accentPref) return;
      this.tma.applyAccent(accent);
      this.savePrefs({ accent: this.tma.accentPref });
      this.ui._syncAccentUI();
      this.tma.haptic('light');
    });
    document.getElementById('btnReplayTutorial').addEventListener('click', () => {
      this.ui.closeSettings();
      this.ui.startOnboarding();
    });

    // Onboarding
    document.getElementById('onboardNext').addEventListener('click', () => this.ui.nextOnboardStep());
    document.getElementById('onboardSkip').addEventListener('click', () => this.ui.finishOnboarding());

    // Contact sheet (скрытое меню)
    document.getElementById('contactCloseBtn').addEventListener('click', () => this.ui.closeContactSheet());
    document.getElementById('overlayContact').addEventListener('click', (e) => { if (e.target.id === 'overlayContact') this.ui.closeContactSheet(); });

    // Data block (аналитика): импорт/экспорт
    document.getElementById('btnExport').addEventListener('click', () => this.ui.exportFile());
    document.getElementById('btnImport').addEventListener('click', () => this.ui.importFileUI());
    document.getElementById('btnCopyJSON').addEventListener('click', () => this.ui.copyJSON());
    document.getElementById('btnPasteJSON').addEventListener('click', () => this.ui.pasteImport());
    document.getElementById('btnClearData').addEventListener('click', () => this.ui.clearData());
    document.getElementById('btnExportCsv').addEventListener('click', () => this.ui.exportCsv());

    // Поиск профессий (дебаунс, запрос не пересохраняем в prefs)
    const profSearch = document.getElementById('profSearch');
    if (profSearch) {
      let sTimer = null;
      profSearch.addEventListener('input', () => {
        clearTimeout(sTimer);
        sTimer = setTimeout(() => {
          this.app._profQuery = profSearch.value;
          // Точечная перерисовка: только дашборд, без showView
          if (this.app.view === 'dashboard') this.renderDashboard(this.app.state.professions);
          else this.app.renderAll();
        }, 150);
      });
    }

    // Add profession
    document.getElementById('btnAddProfession').addEventListener('click', () => this.ui.openProfForm(null));

    // КД: переключение часов / дни+часы
    document.getElementById('cdModeSwitch').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cdmode]');
      if (!btn) return;
      this.ui.setCdMode(btn.dataset.cdmode);
      this.tma.haptic('light');
    });

    // Prof form
    document.getElementById('profCancelBtn').addEventListener('click', () => this.ui.closeProfForm());
    document.getElementById('profSaveBtn').addEventListener('click', () => this.ui.submitProfForm());
    document.getElementById('overlayProf').addEventListener('click', (e) => { if (e.target.id === 'overlayProf') this.ui.closeProfForm(); });

    // Add skill
    document.getElementById('btnAddSkill').addEventListener('click', () => this.ui.openSkillForm(this.activeProfessionId, null));
    document.getElementById('btnAddSkillEmpty').addEventListener('click', () => this.ui.openSkillForm(this.activeProfessionId, null));

    // Skill form
    document.getElementById('skillCancelBtn').addEventListener('click', () => this.ui.closeSkillForm());
    document.getElementById('skillSaveBtn').addEventListener('click', () => this.ui.submitSkillForm());
    document.getElementById('overlaySkill').addEventListener('click', (e) => { if (e.target.id === 'overlaySkill') this.ui.closeSkillForm(); });

    // Пустая эмблема: назначение существующего навыка
    document.getElementById('embAssignCancel').addEventListener('click', () => this.ui.closeEmbAssign());
    document.getElementById('overlayEmbAssign').addEventListener('click', (e) => { if (e.target.id === 'overlayEmbAssign') this.ui.closeEmbAssign(); });

    // Sale sheet
    // Ручное изменение даты снимает подсветку пресетов времени
    document.getElementById('sheetDate').addEventListener('input', () => {
      [this.ui.elements.timeNow, this.ui.elements.timeMinus1h, this.ui.elements.timeMinus3h, this.ui.elements.timeCdLeft]
        .forEach((b) => b && b.classList.remove('active'));
      if (this.ui.elements.sheetCdLeftBox) this.ui.elements.sheetCdLeftBox.classList.add('hidden');
    });
    document.getElementById('sheetClose').addEventListener('click', () => this.ui.closeSheet());
    document.getElementById('overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') this.ui.closeSheet(); });
    document.getElementById('timeNow').addEventListener('click', (e) => this.ui.setSheetTime(0, e.currentTarget));
    document.getElementById('timeMinus1h').addEventListener('click', (e) => this.ui.setSheetTime(-3600000, e.currentTarget));
    document.getElementById('timeMinus3h').addEventListener('click', (e) => this.ui.setSheetTime(-3 * 3600000, e.currentTarget));
    document.getElementById('timeCdLeft').addEventListener('click', (e) => this.ui.setSheetCdLeftMode(e.currentTarget));
    // Живой пересчёт подсказки при вводе остатка КД
    ['cdLeftD', 'cdLeftH', 'cdLeftM'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => this.ui._updateCdLeftHint());
    });
    document.getElementById('sheetConfirm').addEventListener('click', () => this.ui.submitSheet());

    // Skill profile
    document.getElementById('profileCloseBtn').addEventListener('click', () => this.ui.closeSkillProfile());
    document.getElementById('overlayProfile').addEventListener('click', (e) => { if (e.target.id === 'overlayProfile') this.ui.closeSkillProfile(); });
    document.getElementById('profileSaleBtn').addEventListener('click', () => {
      const found = this.findSkill(this.profileSkillId);
      if (!found) return;
      if (!this.isReady(found.skill)) {
        this.toast('Навык ещё на КД');
        return;
      }
      this.ui.closeSkillProfile();
      this.ui.openSheet(found.skill);
    });
    document.getElementById('profileResetBtn').addEventListener('click', () => {
      const found = this.findSkill(this.profileSkillId);
      if (found) this.confirmResetSkill(found.skill);
    });
    document.getElementById('profileDeleteBtn').addEventListener('click', () => {
      if (this.profileSkillId) this.confirmDeleteSkill(this.profileSkillId);
    });

    // Confirm modal
    document.getElementById('confirmCancel').addEventListener('click', () => this.ui.closeConfirm());
    document.getElementById('confirmModal').addEventListener('click', (e) => { if (e.target.id === 'confirmModal') this.ui.closeConfirm(); });
    document.getElementById('confirmOk').addEventListener('click', () => {
      const action = this.confirmAction;
      this.ui.closeConfirm();
      if (action) action();
    });

    // Calendar nav
    document.getElementById('calPrev').addEventListener('click', () => {
      const prev = document.getElementById('calPrev');
      if (prev && prev.classList.contains('disabled')) return;
      this.tma.haptic('light');
      this.calDate = new Date(this.calDate.getFullYear(), this.calDate.getMonth() - 1, 1);
      this.renderCalendar();
    });
    document.getElementById('calNext').addEventListener('click', () => {
      const next = document.getElementById('calNext');
      if (next && next.classList.contains('disabled')) return;
      this.tma.haptic('light');
      this.calDate = new Date(this.calDate.getFullYear(), this.calDate.getMonth() + 1, 1);
      this.renderCalendar();
    });

    // Analytics toggle
    document.querySelectorAll('.toggle-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('.toggle-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        this.period = pill.dataset.period;
        this.tma.haptic('light');
        this.renderAnalytics();
      });
    });

    // Модалка профиля (аналитика)
    document.getElementById('iaModalClose').addEventListener('click', () => this.ui.closeIaModal());
    document.getElementById('iaModalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'iaModalOverlay') this.ui.closeIaModal();
    });
    document.getElementById('iaModalBack').addEventListener('click', () => {
      if (this.ui._iaMoreData && this.ui._iaMoreData.length) {
        this.ui.openIaMoreModal(this.ui._iaMoreData, this.ui._iaTotal || 0);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.ui.closeIaModal();
    });
  }

  /* ---------- Render ---------- */
  renderAll() {
    const prof = this.getProf(this.activeProfessionId);

    // Header: на детальной профессии — имя и кнопка «назад», иначе — название приложения
    if (this.view === 'profession' && prof) {
      this.ui.setHeader(prof.name, { showBack: true });
    } else {
      this.ui.setHeader(APP_CONFIG.name);
    }

    this.ui.showView(this.view);

    switch (this.view) {
      case 'dashboard':
        this.ui.renderDashboard(this.state.professions);
        break;
      case 'profession':
        if (prof) this.ui.renderSkills(prof);
        break;
      case 'calendar':
        this.renderCalendar();
        break;
      case 'analytics':
        this.renderAnalytics();
        break;
    }
  }

  renderSkills() {
    const prof = this.getProf(this.activeProfessionId);
    if (prof) this.ui.renderSkills(prof);
  }

  renderCalendar() {
    this.ui.renderCalendar(this.calDate, this.allSalesByDay());
  }

  renderAnalytics() {
    this.ui.renderAnalytics(this.period);
  }

  /* ---------- Timer: живой пересчёт КД ----------
     Тик раз в секунду (не каждый кадр rAF). Полная перерисовка списка —
     только когда навык сменил статус (cd → ready) или прошёл интервал.
     В остальных кадрах обновляются только текстовые счётчики. */
  startTimer() {
    this._readySnapshot = this._snapshotReady();
    this.timerId = setInterval(() => {
      const snap = this._snapshotReady();
      if (snap !== this._readySnapshot) {
        this._readySnapshot = snap;
        this.renderAll(); // статус сменился — перерисовываем всё
        return;
      }
      // Лёгкое обновление: только тексты остатков
      if (this.view === 'profession') this.ui.tickCountdowns();
      if (this.view === 'dashboard') this.ui.tickDashboard();
      if (this.profileSkillId && this.ui.elements.overlayProfile && this.ui.elements.overlayProfile.classList.contains('open')) {
        this.ui.tickProfileStatus();
      }
    }, 1000);
  }

  _snapshotReady() {
    const parts = [this.view];
    this.state.professions.forEach((p) => {
      (p.skills || []).forEach((s) => {
        parts.push(this.isReady(s) ? '1' : '0');
      });
    });
    return parts.join('');
  }

  /** Сброс навигации и фильтров к дефолту (после импорта/очистки) */
  resetViewDefaults() {
    this.view = 'dashboard';
    this.calDate = new Date();
    this.period = 'month';
    document.querySelectorAll('.toggle-pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.period === 'month');
    });
  }

  toast(msg, dur) {
    this.ui.toast(msg, dur);
  }

  /* Прокси к формам UI: карточки дашборда вызывают их через this.app */
  openProfForm(prof) {
    this.ui.openProfForm(prof);
  }

  destroy() {
    if (this.timerId) clearInterval(this.timerId);
  }
}

/* ------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------ */
const app = new App();
app.init();

// Экспорт для отладки в консоли
if (typeof window !== 'undefined') window.__pt = app;
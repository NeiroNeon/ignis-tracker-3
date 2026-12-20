/**
 * Telegram Web App integration
 */
export class TMA {
  constructor() {
    this.wa = window.Telegram?.WebApp;
    this.ready = false;
    this.themeParams = {};
    this._backHandler = null;
    /** Явная тема пользователя: 'light' | 'dark' | null (авто — тема Telegram) */
    this.themePref = null;
    /** Акцентный цвет интерфейса: 'amber' | 'emerald' | 'ocean' | 'violet' | 'rose' */
    this.accentPref = 'amber';
  }

  /** Применение цветовой акцент-темы (data-accent на <html>) */
  applyAccent(accent) {
    const allowed = ['amber', 'emerald', 'ocean', 'violet', 'rose'];
    this.accentPref = allowed.includes(accent) ? accent : 'amber';
    document.documentElement.setAttribute('data-accent', this.accentPref);
    return this.accentPref;
  }

  isTg() {
    return !!(this.wa && this.wa.version);
  }

  _detectTgTheme() {
    if (!this.isTg()) return null;
    const sc = this.wa.colorScheme;
    if (sc === 'light' || sc === 'dark') return sc;
    const bg = this.themeParams.bg || this.wa.themeParams?.bg_color;
    if (bg) {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(bg);
      if (m) {
        const [r, g, b] = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
        return (0.299 * r + 0.587 * g + 0.114 * b) > 140 ? 'light' : 'dark';
      }
    }
    return 'dark';
  }

  /** Актуальная тема: явный выбор пользователя, иначе тема Telegram, иначе dark */
  resolvedTheme() {
    if (this.themePref) return this.themePref;
    return this._detectTgTheme() || 'dark';
  }

  applyTheme() {
    const theme = this.resolvedTheme();
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F4F5F7' : '#0F1115');
    if (this.isTg()) {
      try {
        const bg = theme === 'light' ? '#F4F5F7' : '#0F1115';
        this.wa.setHeaderColor?.(bg);
        this.wa.setBackgroundColor?.(bg);
      } catch (e) {}
    }
    // Фон шапки берёт цвет темы Telegram, если он задан
    const root = document.documentElement;
    if (this.isTg() && this.themeParams?.bg) {
      root.style.setProperty('--header-bg', this.themeParams.bg);
    } else {
      root.style.removeProperty('--header-bg');
    }
    return theme;
  }

  /** Установка явной темы ('light'|'dark') или сброс на авто (null) */
  setThemePref(pref) {
    this.themePref = pref;
    return this.applyTheme();
  }

  init() {
    if (!this.wa) {
      console.warn('Telegram WebApp not available — running in browser mode');
      return false;
    }
    try {
      this.wa.ready();
      this.wa.expand();

      // Фолбэк: если fullscreen не поддерживается — скрываем элементы Telegram
      if (this.wa.requestFullscreen) {
        try { this.wa.requestFullscreen(); } catch (e) {}
      } else if (this.wa.disableVerticalSwipes) {
        try { this.wa.disableVerticalSwipes(); } catch (e) {}
      }

      this._applyTheme();

      // Живое слежение за сменой темы в Telegram (только пока тема не задана вручную)
      if (this.wa.onEvent) {
        this.wa.onEvent('themeChanged', () => {
          this._applyTheme();
          if (!this.themePref) this.applyTheme();
        });
      }
      this.applyTheme();

      this.ready = true;
      return true;
    } catch (e) {
      console.warn('TMA init warning', e);
      return false;
    }
  }

  _applyTheme() {
    if (!this.wa) return;
    try {
      const tp = this.wa.themeParams || {};
      this.themeParams = {
        bg: tp.bg_color || '#0F1115',
        text: tp.text_color || '#FFFFFF',
        hint: tp.hint_color || '#94A3B8',
        link: tp.link_color || '#3B82F6',
        button: tp.button_color || '#F59E0B',
        buttonText: tp.button_text_color || '#000000',
        secondaryBg: tp.secondary_bg_color || '#181B21',
      };

      const root = document.documentElement;
      root.style.setProperty('--tg-bg', this.themeParams.bg);
      root.style.setProperty('--tg-text', this.themeParams.text);
      root.style.setProperty('--tg-hint', this.themeParams.hint);
      root.style.setProperty('--tg-link', this.themeParams.link);
      root.style.setProperty('--tg-button', this.themeParams.button);
      root.style.setProperty('--tg-button-text', this.themeParams.buttonText);
      root.style.setProperty('--tg-secondary-bg', this.themeParams.secondaryBg);

      // Синхронизируем цвета системных элементов Telegram
      if (this.wa.setHeaderColor) {
        try { this.wa.setHeaderColor(this.themeParams.bg); } catch (e) {}
      }
      if (this.wa.setBackgroundColor) {
        try { this.wa.setBackgroundColor(this.themeParams.bg); } catch (e) {}
      }
      if (this.wa.setContentSafeArea) {
        try { this.wa.setContentSafeArea(true); } catch (e) {}
      }
      if (this.wa.isClosingConfirmation !== undefined) {
        // Не просим подтверждение при закрытии — это раздражает
      }
    } catch (e) {
      console.warn('TMA theme warning', e);
    }
  }

  haptic(type = 'light') {
    if (!this.wa || !this.wa.HapticFeedback) return;
    try {
      // API: impactOccurred('light'|'medium'|'heavy'|'rigid'|'soft'),
      // notificationOccurred('error'|'success'|'warning')
      if (type === 'success' || type === 'error' || type === 'warning') {
        this.wa.HapticFeedback.notificationOccurred(type);
      } else {
        this.wa.HapticFeedback.impactOccurred(type);
      }
    } catch (e) {}
  }

  showMainButton(text, onClick) {
    if (!this.wa) return;
    const mb = this.wa.MainButton;
    mb.text = text;
    mb.color = '#F59E0B';
    mb.textColor = '#000000';
    mb.onClick(onClick);
    mb.show();
  }

  hideMainButton() {
    if (this.wa && this.wa.MainButton) this.wa.MainButton.hide();
  }

  enableBackButton(onClick) {
    if (!this.wa || !this.wa.BackButton) return;
    this._backHandler = onClick;
    try {
      this.wa.BackButton.onClick(onClick);
      this.wa.BackButton.show();
    } catch (e) {}
  }

  disableBackButton() {
    if (!this.wa || !this.wa.BackButton) return;
    try {
      this.wa.BackButton.hide();
      if (this._backHandler) {
        this.wa.BackButton.offClick(this._backHandler);
        this._backHandler = null;
      }
    } catch (e) {}
  }

  expand() {
    if (this.wa && this.wa.expand) this.wa.expand();
  }
}

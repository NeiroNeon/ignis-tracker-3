/**
 * Утилиты приложения
 */

/**
 * Безопасное экранирование HTML (защита от XSS)
 */
export function esc(s) {
  const d = document.createElement('div');
  d.textContent = s === null || s === undefined ? '' : String(s);
  return d.innerHTML;
}

/**
 * Экранирование для data-* атрибутов и title (безопасно для innerHTML)
 */
export function escAttr(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Debounce для ограничения частоты вызовов
 */
export function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

/**
 * Форматирование остатка времени КД (ДД д. ЧЧ ч. ММ м.)
 */
export function fmtMs(ms) {
  if (ms <= 0) return 'Готов к продаже';
  const sec = Math.floor(ms / 1000);
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${d} д. ${h} ч. ${m} м.`;
}

/**
 * Дата в формате DD MMM (ru)
 */
export function fmtDateShort(ts) {
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

/**
 * Время HH:MM (ru)
 */
export function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Полная дата DD MMMM (ru)
 */
export function fmtDateFull(ts) {
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

/**
 * Форматирование суммы валюты
 */
export function fmtMoney(v) {
  if (v == null) return '—';
  return String(Math.floor(v * 100) / 100);
}

/**
 * Сокращение сумм «с деньгами»: 1к, 1,5к, 10к, 15,9к, 100к,
 * 1кк (100 000), 10кк (1 000 000), 10ккк (10 000 000) и т.д.
 * Пороги: ≥ 1 000 → «к», ≥ 1 000 000 → «кк», ≥ 1 000 000 000 → «ккк».
 */
export function fmtMoneyShort(v) {
  if (v == null) return '—';
  const n = Math.round(v * 100) / 100;
  if (n < 1000) return String(n);
  const units = [
    { limit: 1e12, suffix: 'кккк' },
    { limit: 1e9, suffix: 'ккк' },
    { limit: 1e6, suffix: 'кк' },
    { limit: 1e3, suffix: 'к' },
  ];
  for (const { limit, suffix } of units) {
    if (n >= limit) {
      const x = Math.round((n / limit) * 10) / 10; // один знак после запятой
      const s = x.toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return `${s}${suffix}`;
    }
  }
  return String(n);
}

/**
 * Клонирование объекта (глубокая копия)
 */
export function cloneDeep(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Генерация уникального ID
 */
export function genId() {
  const rnd = (globalThis.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return rnd;
}

/**
 * hex-цвет → строка "r, g, b" (для rgba()/color-mix фолбэков)
 */
export function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!m) return '245, 158, 11';
  return `${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}`;
}

/**
 * Русские склонения числительных: pluralRu(5, 'продажа', 'продажи', 'продаж')
 */
export function pluralRu(n, one, few, many) {
  const abs = Math.abs(n) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}

/**
 * Проверка, является ли объект пустым
 */
export function isEmpty(obj) {
  if (obj == null) return true;
  if (Array.isArray(obj) || typeof obj === 'string') return obj.length === 0;
  return Object.keys(obj).length === 0;
}

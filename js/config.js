/**
 * Конфигурация приложения — Profession Tracker
 * Единый источник правды для настроек, палитры, иконок и пресетов навыков.
 *
 * Профессии больше не захардкожены: они хранятся в state (см. storage.js)
 * и добавляются через форму в интерфейсе. Здесь — только настройки,
 * палитра, иконки и пресеты навыков для автозаполнения формы.
 */

export const APP_CONFIG = {
  name: 'Трекер Игниса',
  version: '3.1.2',
  storageKey: 'profession_tracker_v2',
  storageVersion: 2,
  prefsKey: 'profession_tracker_prefs',
  defaultCooldownHours: 168, // 7 дней по умолчанию
  skeletonDelay: 500, // мс показа скелетонов
  debounceSave: 300, // мс задержка автосохранения
  maxNoteLength: 200,
  maxNameLength: 40,
  maxDescLength: 120,
  currencySymbol: '₲',
  hiddenHoldMs: 3000, // 3 секунды долгого нажатия по названию в шапке
  contact: {
    telegram: 'https://t.me/ursaloom',
    telegramLabel: 'Telegram',
    discord: 'https://discord.gg/ZUcqZCFd',
    discordLabel: 'Discord',
    github: 'https://github.com/NeiroNeon',
    githubLabel: 'GitHub',
  },
};

/* ------------------------------------------------------------------
   Палитра цветов для профессий (перекрашивается при создании)
   ------------------------------------------------------------------ */
export const PALETTE = [
  '#F59E0B', // amber (кузнец)
  '#10B981', // emerald
  '#3B82F6', // blue
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#EF4444', // red
  '#14B8A6', // teal
  '#F97316', // orange
];

/* ------------------------------------------------------------------
   Иконки профессий (line-SVG, stroke=currentColor)
   Ключ = id иконки в пикере.
   ------------------------------------------------------------------ */
const S = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

export const PROFESSION_ICONS = {
  hammer: S('<rect x="5" y="3" width="14" height="6" rx="1.5"/><path d="M12 9v4"/><path d="M8.5 13h7l-1.2 7.2a1 1 0 0 1-1 .8h-2.6a1 1 0 0 1-1-.8L8.5 13z"/>'),
  sword: S('<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>'),
  anvil: S('<path d="M4 8h16l-2.5 4.5H9L4 8z"/><path d="M9 12.5V16H6l-1 4h14l-1-4h-3v-3.5"/><path d="M2 8h20"/>'),
  flame: S('<path d="M12 22c4.4 0 7-2.8 7-6.5 0-3.2-2-5.3-3.7-7.2C13.8 6.6 13 4.8 13 2c-3.5 1.8-5 4.7-5 7.5 0 1.6.6 2.9 1.5 4C9 12 8 10.5 8 9c-1.8 1.5-3 3.8-3 6.5C5 19.2 7.6 22 12 22z"/><path d="M12 22c-2 0-3.5-1.6-3.5-3.5 0-1.7 1.2-2.9 2-4 .8 1 1.4 1.7 2.3 2.7.8.9 1.2 1.7 1.2 2.8 0 1.9-1.5 3.5-3.5 3.5z"/>'),
  shield: S('<path d="M12 2 4 5.5v5.6c0 4.8 3.3 8.7 8 10.9 4.7-2.2 8-6.1 8-10.9V5.5L12 2z"/><path d="M12 7v6"/><path d="M9 10h6"/>'),
  flask: S('<path d="M9.5 2.5h5"/><path d="M10.5 2.5v6.2L4.9 18a2.6 2.6 0 0 0 2.2 4h9.8a2.6 2.6 0 0 0 2.2-4l-5.6-9.3V2.5"/><path d="M7.5 14h9"/>'),
  potion: S('<path d="M8 2.5h8"/><path d="M9.5 2.5v4L7 9.5a6 6 0 1 0 10 0L14.5 6.5v-4"/><path d="M6.5 13h11"/>'),
  sparkles: S('<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3z"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14z"/><path d="M5 15l.7 1.6L7.5 17l-1.8.7L5 19.5l-.7-1.8L2.5 17l1.8-.4L5 15z"/>'),
  star: S('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9 2.9-6z"/>'),
  gear: S('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h.1a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  pickaxe: S('<path d="M3 21 14 10"/><path d="M14.5 5.5C11 3.5 7 4 4.5 6.5c3 .2 5.5 1.2 7.5 3.2"/><path d="M18.5 9.5c2 3.5 1.5 7.5-1 10-.2-3-1.2-5.5-3.2-7.5"/><path d="m12.5 6.5 5 5"/>'),
  gem: S('<path d="M6 3h12l4 6-10 12L2 9l4-6z"/><path d="M2 9h20"/><path d="M9 3l3 6 3-6"/><path d="m9 9 3 12 3-12"/>'),
  crown: S('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-1.5 11h-15L3 8z"/><path d="M4.5 21h15"/>'),
  book: S('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h7"/><path d="M9 11h5"/>'),
  scroll: S('<path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M10 7h6"/><path d="M10 11h6"/>'),
  bow: S('<path d="M17 3h4v4"/><path d="M18.5 2.5C13 4 8.5 8.5 7 14l3.5 3.5C16 16 20.5 11.5 22 6"/><path d="M2.5 21.5 12 12"/><path d="M5 19l-2.5.5L3 17"/>'),
  staff: S('<circle cx="15" cy="6" r="3"/><path d="M13 8.5 3 21"/><path d="M15 2v1.5"/><path d="M19.5 6H21"/><path d="M15 10v1.5"/><path d="M10.5 6H9"/>'),
  cauldron: S('<path d="M4 10h16"/><path d="M20 10a8 8 0 0 1-16 0"/><path d="M7 21l1.5-3"/><path d="M17 21l-1.5-3"/><path d="M9 6c0-1.5 1-2 1-3"/><path d="M13 6c0-1.5 1-2 1-3"/>'),
  chest: S('<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18"/><path d="M12 12v4"/><path d="M7 8V6a5 5 0 0 1 10 0v2"/>'),
  key: S('<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.8 12.2 9.7-9.7"/><path d="m17 7 3 3"/><path d="m14 10 2 2"/>'),
  trophy: S('<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v6a5 5 0 0 1-10 0V4z"/><path d="M7 6H4a1 1 0 0 0-1 1c0 2 1.5 3.5 4 3.8"/><path d="M17 6h3a1 1 0 0 1 1 1c0 2-1.5 3.5-4 3.8"/>'),
};

/* ------------------------------------------------------------------
   Иконки навыков (line-SVG)
   ------------------------------------------------------------------ */
export const SKILL_ICONS = {
  sword: S('<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/>'),
  hammer: S('<rect x="5" y="3" width="14" height="6" rx="1.5"/><path d="M12 9v4"/><path d="M8.5 13h7l-1.2 7.2a1 1 0 0 1-1 .8h-2.6a1 1 0 0 1-1-.8L8.5 13z"/>'),
  shield: S('<path d="M12 2 4 5.5v5.6c0 4.8 3.3 8.7 8 10.9 4.7-2.2 8-6.1 8-10.9V5.5L12 2z"/>'),
  star: S('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9 2.9-6z"/>'),
  sparkles: S('<path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3z"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14z"/>'),
  flame: S('<path d="M12 22c4.4 0 7-2.8 7-6.5 0-3.2-2-5.3-3.7-7.2C13.8 6.6 13 4.8 13 2c-3.5 1.8-5 4.7-5 7.5 0 1.6.6 2.9 1.5 4C9 12 8 10.5 8 9c-1.8 1.5-3 3.8-3 6.5C5 19.2 7.6 22 12 22z"/>'),
  flask: S('<path d="M9.5 2.5h5"/><path d="M10.5 2.5v6.2L4.9 18a2.6 2.6 0 0 0 2.2 4h9.8a2.6 2.6 0 0 0 2.2-4l-5.6-9.3V2.5"/><path d="M7.5 14h9"/>'),
  potion: S('<path d="M8 2.5h8"/><path d="M9.5 2.5v4L7 9.5a6 6 0 1 0 10 0L14.5 6.5v-4"/><path d="M6.5 13h11"/>'),
  gem: S('<path d="M6 3h12l4 6-10 12L2 9l4-6z"/><path d="M2 9h20"/>'),
  coin: S('<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c-.6-1-1.6-1.5-3-1.5-2 0-3 1-3 2.2 0 3 6 1.6 6 4.4 0 1.3-1.2 2.4-3 2.4-1.6 0-2.7-.6-3.2-1.7"/>'),
  anvil: S('<path d="M4 8h16l-2.5 4.5H9L4 8z"/><path d="M9 12.5V16H6l-1 4h14l-1-4h-3v-3.5"/>'),
  gear: S('<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="m4.9 4.9 2.1 2.1"/><path d="m17 17 2.1 2.1"/><path d="M2 12h3"/><path d="M19 12h3"/><path d="m4.9 19.1 2.1-2.1"/><path d="m17 7 2.1-2.1"/>'),
  bow: S('<path d="M17 3h4v4"/><path d="M18.5 2.5C13 4 8.5 8.5 7 14l3.5 3.5C16 16 20.5 11.5 22 6"/><path d="M2.5 21.5 12 12"/>'),
  arrow: S('<path d="M5 19 19 5"/><path d="M13 5h6v6"/><path d="m5 13 6 6"/><path d="M3 21l3-3"/>'),
  heart: S('<path d="M12 21S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.6C20.5 15.4 12 21 12 21z"/>'),
  crown: S('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-1.5 11h-15L3 8z"/>'),
  scroll: S('<path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/>'),
  boot: S('<path d="M5 3h6v8c4 .5 7 2 8 5l1 5H5V3z"/><path d="M5 15h6"/>'),
};

/* ------------------------------------------------------------------
   Дефолтные цвета навыков.
   Цвет определяется иконкой навыка: у каждого навыка свой цвет,
   одинаковые иконки получают одинаковый цвет.
   ------------------------------------------------------------------ */
export const SKILL_COLORS = {
  sword:    '#EF4444', // red — оружие
  hammer:   '#F59E0B', // amber — кузня
  shield:   '#3B82F6', // blue — защита
  star:     '#FBBF24', // жёлтый — качество/звёзды
  sparkles: '#8B5CF6', // violet — магия/улучшения
  flame:    '#F97316', // orange — огонь
  flask:    '#14B8A6', // teal — алхимия
  potion:   '#EC4899', // pink — зелья
  gem:      '#06B6D4', // cyan — самоцветы
  coin:     '#EAB308', // золото — торговля
  anvil:    '#F59E0B', // amber — наковальня
  gear:     '#64748B', // slate — механизмы
  bow:      '#10B981', // emerald — лук
  arrow:    '#84CC16', // lime — стрелы
  heart:    '#F43F5E', // rose — жизнь
  crown:    '#A855F7', // purple — власть
  scroll:   '#94A3B8', // grey — свитки
  boot:     '#78716C', // stone — перемещение
};

/* Цвет навыка по иконке (fallback — цвет профессии) */
export const DEFAULT_SKILL_COLOR = '#F59E0B';
export function skillColorOf(icon) {
  return SKILL_COLORS[icon] || DEFAULT_SKILL_COLOR;
}

/* ------------------------------------------------------------------
   Пресеты навыков (для быстрого добавления в форме)
   Вдохновлено открытыми источниками: WoW Blacksmithing
   (warcraft.wiki.gg), Fantasy Life, UO New Dawn Codex.
   ------------------------------------------------------------------ */
export const SKILL_PRESETS = [
  { name: 'Шедевр кузнеца', desc: 'Идеальный крафт оружия, макс. параметры', icon: 'sword' },
  { name: 'Шедевр бронника', desc: 'Идеальный крафт брони, макс. параметры', icon: 'shield' },
  { name: 'Гарантированный успех', desc: 'Улучшение звезды предмета со 100% шансом', icon: 'star' },
  { name: 'Звёздная перековка', desc: 'Перенос звёзд между разными предметами', icon: 'sparkles' },
  { name: 'Заточка клинков', desc: 'Бафф урона оружием (sharpening stone)', icon: 'flame' },
  { name: 'Ремонт доспехов', desc: 'Восстановление прочности брони', icon: 'gear' },
  { name: 'Ковка подков', desc: 'Мелкие торговые изделия на продажу', icon: 'coin' },
  { name: 'Щиты и башни', desc: 'Крафт щитов и щитовых изделий', icon: 'shield' },
];

/* ------------------------------------------------------------------
   Нижняя навигация
   ------------------------------------------------------------------ */
export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Главная', icon: 'home' },
  { id: 'professions', label: 'Профессии', icon: 'anvil' },
  { id: 'calendar', label: 'Календарь', icon: 'calendar' },
  { id: 'analytics', label: 'Аналитика', icon: 'chart' },
];

export const NAV_ICONS = {
  home: S('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>'),
  anvil: S('<path d="M4 8h16l-2.5 4.5H9L4 8z"/><path d="M9 12.5V16H6l-1 4h14l-1-4h-3v-3.5"/><path d="M2 8h20"/>'),
  calendar: S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 10h18"/><path d="M8 15h2"/><path d="M14 15h2"/>'),
  chart: S('<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-8"/><path d="M22 20H2"/>'),
  plus: S('<path d="M12 5v14"/><path d="M5 12h14"/>'),
  close: S('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>'),
  chevronLeft: S('<path d="m14.5 6-6 6 6 6"/>'),
  chevronRight: S('<path d="m9.5 6 6 6-6 6"/>'),
  trash: S('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7 8 21h8l1.5-14"/><path d="M10 11v6"/><path d="M14 11v6"/>'),
  edit: S('<path d="M4 20h4L20 8l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>'),
  plusCircle: S('<circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>'),
  sale: S('<path d="M12 2 4 5.5v5.6c0 4.8 3.3 8.7 8 10.9 4.7-2.2 8-6.1 8-10.9V5.5L12 2z"/><path d="m9 12 2 2 4-4.5"/>'),
  menu: S('<circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/>'),
  download: S('<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 21h16"/>'),
};

export const COLORS = {
  bg: '#0F1115',
  bgElev: '#14161D',
  card: '#181B21',
  cardBorder: '#262A34',
  cardHover: '#1F232B',
  accent: '#F59E0B',
  accentGlow: 'rgba(245,158,11,0.25)',
  emerald: '#10B981',
  emeraldGlow: 'rgba(16,185,129,0.2)',
  blue: '#3B82F6',
  blueGlow: 'rgba(59,130,246,0.2)',
  text: '#FFFFFF',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  danger: '#EF4444',
  dangerGlow: 'rgba(239,68,68,0.15)',
  success: '#10B981',
  warning: '#F59E0B',
  info: '#3B82F6',
};

export const RADIUS = {
  sm: '10px',
  md: '16px',
  lg: '22px',
  full: '9999px',
};

export const SHADOW = {
  md: '0 8px 24px rgba(0,0,0,0.45)',
  lg: '0 20px 40px rgba(0,0,0,0.55)',
};
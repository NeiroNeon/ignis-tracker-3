/**
 * Storage — работа с localStorage, версионирование, валидация, экспорт/импорт
 *
 * State v2:
 * {
 *   version: 2,
 *   professions: [{ id, name, desc, icon, color, cooldownHours, skills: [{id,name,desc,icon}] }],
 *   skills: { [skillId]: { readyAt: number|null, sales: [{at,sum,note}] } },
 *   activeProfession: string|null,
 *   createdAt, updatedAt
 * }
 */
import { APP_CONFIG, PALETTE } from './config.js';
import { genId } from './utils.js';

export class Storage {
  constructor(key = APP_CONFIG.storageKey, version = APP_CONFIG.storageVersion) {
    this.key = key;
    this.version = version;
    this._saveTimer = null;
  }

  _emptySkillState() {
    return { readyAt: null, sales: [] };
  }

  /** Дефолтный старт: одна профессия «Кузнец» с классическими навыками */
  _defaultState() {
    const profId = 'blacksmith';
    const mk = (name, desc, icon) => ({ id: genId(), name, desc, icon });
    const prof = {
      id: profId,
      name: 'Кузнец',
      desc: 'КД и продажи профессии Кузнец',
      icon: 'anvil',
      color: PALETTE[0],
      cooldownHours: APP_CONFIG.defaultCooldownHours,
      skills: [
        mk('Шедевр кузнеца', 'Идеальный крафт оружия, макс. параметры', 'sword'),
        mk('Шедевр бронника', 'Идеальный крафт брони, макс. параметры', 'shield'),
        mk('Гарантированный успех', 'Улучшение звезды предмета со 100% шансом', 'star'),
        mk('Звёздная перековка', 'Перенос звёзд между разными предметами', 'sparkles'),
      ],
    };
    const skills = {};
    prof.skills.forEach((s) => { skills[s.id] = this._emptySkillState(); });
    return {
      version: this.version,
      professions: [prof],
      skills,
      activeProfession: profId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  /** Состояние без профессий (для «чистого» старта, если пользователь удалит всё) */
  _blankState() {
    return {
      version: this.version,
      professions: [],
      skills: {},
      activeProfession: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed) return null;
      return this.normalize(parsed);
    } catch (e) {
      console.error('Storage load error', e);
      return null;
    }
  }

  /**
   * Нормализация состояния: миграции со старых версий + приведение к v-схеме.
   * Бросает Error, если данные не восстанавливаемы.
   */
  normalize(data) {
    if (!data || typeof data !== 'object') throw new Error('Неверный формат');
    const v = data.version || 1;
    if (v > this.version) throw new Error('Файл из более новой версии приложения');

    // Миграция v1 → v2: раньше state был { skills: {id: state}, ... } без профессий
    if (v < 2 && data.state && data.state.professions) {
      data = data.state; // старая обёртка
    }

    if (!Array.isArray(data.professions)) throw new Error('Отсутствует раздел professions');
    if (!data.skills || typeof data.skills !== 'object') throw new Error('Отсутствует раздел skills');

    // XSS-безопасный id: UUID или base36-строка (genId-формат), иначе — новый
    const safeId = (raw) => {
      const s = String(raw || '');
      return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(s) ? s : genId();
    };

    // Нормализуем каждую профессию
    data.professions = data.professions.map((p) => ({
      id: safeId(p.id),
      name: String(p.name || 'Без имени').slice(0, APP_CONFIG.maxNameLength),
      desc: String(p.desc || '').slice(0, APP_CONFIG.maxDescLength),
      icon: p.icon || 'anvil',
      color: /^#[0-9a-fA-F]{6}$/.test(p.color || '') ? p.color : PALETTE[0],
      cooldownHours: (typeof p.cooldownHours === 'number' && p.cooldownHours > 0)
        ? Math.min(p.cooldownHours, 9999)
        : APP_CONFIG.defaultCooldownHours,
      skills: (Array.isArray(p.skills) ? p.skills : []).map((s) => ({
        id: safeId(s.id),
        name: String(s.name || 'Навык').slice(0, APP_CONFIG.maxNameLength),
        desc: String(s.desc || '').slice(0, APP_CONFIG.maxDescLength),
        icon: s.icon || 'sparkles',
      })),
    }));

    // Чистим висячее состояние навыков (id, которых нет в профессиях)
    const aliveIds = new Set();
    data.professions.forEach((p) => p.skills.forEach((s) => aliveIds.add(s.id)));
    const skills = {};
    aliveIds.forEach((id) => {
      const src = data.skills[id];
      skills[id] = {
        readyAt: (src && typeof src.readyAt === 'number') ? src.readyAt : null,
        sales: (src && Array.isArray(src.sales) ? src.sales : [])
          .filter((sale) => sale && typeof sale.at === 'number')
          .map((sale) => ({
            at: sale.at,
            sum: (typeof sale.sum === 'number' && isFinite(sale.sum) && sale.sum >= 0) ? sale.sum : null,
            note: typeof sale.note === 'string' ? sale.note.slice(0, APP_CONFIG.maxNoteLength) : '',
          })),
      };
    });
    data.skills = skills;

    if (data.activeProfession && !data.professions.some((p) => p.id === data.activeProfession)) {
      data.activeProfession = null;
    }
    data.version = this.version;
    data.createdAt = data.createdAt || Date.now();
    data.updatedAt = Date.now();
    return data;
  }

  save(state) {
    try {
      state.updatedAt = Date.now();
      localStorage.setItem(this.key, JSON.stringify(state));
    } catch (e) {
      console.error('Storage save error', e);
    }
  }

  debouncedSave(state, cb) {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this.save(state);
      if (cb) cb();
    }, 300);
  }

  exportBlob(state) {
    return new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  }

  importFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          const normalized = this.validate(data);
          resolve(normalized);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.readAsText(file);
    });
  }

  validate(data) {
    if (!data || typeof data !== 'object') throw new Error('Неверный формат файла');
    return this.normalize(data);
  }

  clear() {
    try {
      localStorage.removeItem(this.key);
    } catch (e) {
      console.error('Storage clear error', e);
    }
  }
}
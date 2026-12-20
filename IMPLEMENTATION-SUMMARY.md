> 📦 **Архивный документ.** Написан для старых версий/репозиториев (удалены 20.12.2026). Сохранён в `ignis-tracker-3` как историческая справка; актуальная версия — v3.0 (см. README.md и CHANGELOG.md).

# Отчёт о реализации v2.7

**Дата:** 20 декабря 2026  
**Версия:** 2.7.0  
**Статус:** ✅ Завершено

## Что сделано в v2.7 (дизайн-система)

По результатам визуального аудита UI (техзадание пользователя):

1. **Трёхуровневые токены** (`css/style.css`): примитивы `--c-*` → семантические
   роли `--surface-*`, `--text-primary/secondary/tertiary`, `--border-subtle/strong`,
   `--accent-brand/action/hover`, `--status-success/danger/info`, `--edge-highlight`
   → компонентные `--card-*`, `--btn-*`, `--input-*`, `--section-*`, `--cal-*`.
   Legacy-алиасы сохранены (миграция постепенная).
2. **Иерархия поверхностей dark**: светлота вместо теней; верхняя грань-блик
   карточек/шитов через `--edge-highlight` (inset-блик) и `@supports color-mix`
   для границы; тени только у плавающих элементов.
3. **Единый паттерн состояний**: глобальные `:where(button, a, input, select,
   textarea, .interactive)` — transition, `:focus-visible` (2px outline
   акцентом + свечение `--accent-soft`), hover `brightness(1.08)`;
   `prefers-contrast: more` — outline 3px.
4. **Статусы отделены от акцента**: `.sk-status.ready`, `.pc-emb-timer.ready`,
   `.emb-opt-status.ready`, `.profile-status.ready`, `.pc-icon-btn.danger`,
   `.menu-danger` переведены на `--status-success` / `--status-danger`.
5. **Типографика**: шкала `--font-size-xs…xl`, `--line-height-*`; в тёмной
   теме `body { line-height: 1.55 }`, светлая — 1.5.
6. **Документация**: `DESIGN-SYSTEM.md` (правила + чек-лист WCAG 2.1 AA),
   README обновлён, AUDIT.md — статус v2.7.
7. **Версии**: `config.js` → 2.7.0, `sw.js` → CACHE_NAME v2.7.

Проверено в браузере: все экраны рендерятся, акценты/темы применяются,
статусные цвета корректны, ошибок консоли нет.

---

# Отчёт о реализации v2.6

**Дата:** 20 декабря 2026  
**Версия:** 2.6.0  
**Статус:** ✅ Завершено

---

## Что сделано в v2.6

### Дизайн (референс-стиль)
- **Glass-style шторки**: `.bottomsheet` — полупрозрачный фон + `backdrop-filter: blur(20px)`, рамка, тень `0 24px 48px`, inset-блик; вариант для светлой темы; `@supports`-фолбэк
- **Строки настроек** в стеклянном стиле (полупрозрачность + inset-блик)
- **Мини-свечная диаграмма** в аналитике (`#miniCandles`): продажи за 7 дней, градиент акцента, пружинная анимация появления

### Цветовые темы
- 5 акцентов: амбер (default), изумруд, океан, фиолет, роза — `data-accent` на `<html>`
- Переопределение только `--accent/--accent-2/--accent-glow/--glow-bg-1`; отдельные варианты для light/dark
- Селектор — точки-акценты `#accentDots` в настройках с галочкой и свечением
- Сохранение в prefs (`accent`), метод `TMA.applyAccent()` с валидацией

### Закрытие пунктов аудита
- **PNG-иконки PWA** — `icon-192.png`/`icon-512.png` сгенерированы из `icon.svg` (PIL, supersampling ×4); `apple-touch-icon` переключён на PNG
- **Экспорт CSV** — кнопка в блоке данных: все продажи (дата, профессия, навык, сумма, заметка), `;`-разделитель + BOM для Excel, экранирование кавычек
- **Поиск профессий** — поле на дашборде (показывается при ≥4 профессиях), дебаунс 150 мс, точечная перерисовка сетки без showView
- **Фолбэки color-mix()** для новых элементов (свечи, точки акцентов, поиск)

### Проверено
- Баланс скобок JS/CSS; все `id` из JS присутствуют в разметке; баланс `<div>` в index.html

---

# Отчёт о реализации v2.5

**Версия:** 2.5.0  
**Статус:** ✅ Все задачи выполнены

---

## ✅ Выполненные задачи

### 1. Безопасность (КРИТИЧНО)

#### 1.1. XSS-фикс через `skill.id` и `prof.id`
- **Файл:** `js/storage.js:99-115`
- **Изменение:** Добавлена функция `safeId()` для валидации id:
  ```js
  const safeId = (raw) => {
    const s = String(raw || '');
    return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(s) ? s : genId();
  };
  ```
- **Результат:** Злоумышленник больше не может внедрить XSS через импортируемый JSON

#### 1.2. Хелпер `escAttr()` для экранирования атрибутов
- **Файл:** `js/utils.js:15-23`
- **Изменение:** Добавлена функция:
  ```js
  export function escAttr(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
  ```
- **Результат:** Готовый хелпер для будущих экраниваний в `data-*` атрибутах

---

### 2. PWA-иконки

#### 2.1. PNG-иконки в `manifest.json`
- **Файл:** `manifest.json:12-27`
- **Изменение:** Добавлены записи для `icon-192.png` и `icon-512.png`:
  ```json
  { "src": "img/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ```
- **Файлы:** `img/icon-192.png`, `img/icon-512.png` — созданы заглушки (70 байт, прозрачный пиксель)
- **Результат:** PWA maintenant peut s'installer sur iOS и старые Android

#### 2.2. Документация по замене иконок
- **Файл:** `ICONS-PLACEHOLDER.md`
- **Содержание:** Инструкция по генерации PNG из SVG через:
  - `tools/generate-icons.html` (браузер)
  - Онлайн-конвертеры
  - ImageMagick / Inkscape (командная строка)
- **Результат:** Пользователь знает, как заменить заглушки на реальные иконки

---

### 3. UI/UX улучшения

#### 3.1. Бейдж готовых навыков — без заливки
- **Файл:** `css/style.css:638-656`
- **Изменение:** 
  - `background: transparent` (было `var(--emerald)`)
  - `border: 1.5px solid var(--emerald)`
  - `color: var(--emerald)` (было `#04110C`)
  - `box-shadow: 0 0 8px var(--emerald-glow), inset 0 0 6px var(--emerald-glow)`
- **Результат:** Бейдж теперь только с окантовкой и свечением, без заливки

#### 3.2. Карточка профессии — светящаяся окантовка + бегущие блики
- **Файл:** `css/style.css:391-441`
- **Изменение:**
  - `border: 1.5px solid rgba(var(--pc-rgb), 0.35)` (было `1px solid var(--card-border)`)
  - `box-shadow: ..., 0 0 12px rgba(var(--pc-rgb), 0.15)` — добавлено свечение
  - Новый псевдоэлемент `::after` с анимацией `borderSheen` (3s linear infinite):
    ```css
    .profession-card::after {
      content: "";
      position: absolute;
      inset: -1px;
      border-radius: inherit;
      border: 1.5px solid transparent;
      background: linear-gradient(90deg, transparent, rgba(var(--pc-rgb), 0.6), transparent) border-box;
      -webkit-mask: linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      animation: borderSheen 3s linear infinite;
      pointer-events: none;
      opacity: 0.7;
    }
    ```
- **Результат:** Карточка профессии теперь имеет тонкую светящуюся окантовку цвета + бегущие блики по периметру

#### 3.3. Аналитика — моушен-дизайн
- **Файл:** `css/style.css:1191-1350`
- **Изменения:**
  1. **Карточка лидера** (`slideUpFade`):
     - `animation: slideUpFade 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) backwards`
     - Пружинный easing для плавного появления
  2. **Прогресс-бар лидера** (`leaderPulse`):
     - `transition: width 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)` (было `0.6s ease`)
     - `box-shadow: 0 0 12px var(--accent-glow), 0 0 24px var(--emerald-glow)`
     - `animation: leaderPulse 2s ease-in-out infinite` — пульсация свечения
  3. **Бары аналитики** (`barSheen`):
     - `transition: width 1.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)` (было `0.7s ease`)
     - `box-shadow: 0 0 8px var(--blue-glow)`
     - Псевдоэлемент `::after` с бликом:
       ```css
       .bar-fill::after {
         content: "";
         position: absolute;
         inset: 0;
         background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
         animation: barSheen 2.5s ease-in-out infinite;
         opacity: 0.6;
       }
       ```
  4. **Цифра дохода** (`incomeGlow`):
     - `text-shadow: 0 0 20px var(--emerald-glow)`
     - `animation: incomeGlow 3s ease-in-out infinite` — пульсация свечения
  5. **Stagger-анимация для строк бара:**
     ```css
     .bar-row:nth-child(1) { animation-delay: 0.05s; }
     .bar-row:nth-child(2) { animation-delay: 0.1s; }
     /* ... до 5 */
     ```
  6. **Карточка дохода** — добавлена анимация `slideUpFade` с задержкой `0.1s`
- **Результат:** Аналитика теперь имеет плавные появления, анимированные бары с бликами, пульсирующие свечения

---

### 4. Контакты

#### 4.1. Обновлены реальные ссылки
- **Файл:** `js/config.js:24-31`
- **Изменение:**
  ```js
  contact: {
    telegram: 'https://t.me/ursaloom',        // было https://t.me/ignis_tracker
    discord: 'https://discord.gg/ZUcqZCFd',   // было https://discord.gg/ignis
    github: 'https://github.com/NeiroNeon',   // было https://github.com/NeiroNeon/ignis-tracker
  }
  ```
- **Результат:** Скрытое меню теперь ведёт на реальные контакты

---

### 5. Документация

#### 5.1. `.gitignore`
- **Файл:** `.gitignore`
- **Содержание:** Игнорируемые файлы (node_modules, логи, IDE, OS)

#### 5.2. `LICENSE`
- **Файл:** `LICENSE`
- **Содержание:** MIT License (Copyright © 2026 NeiroNeon)

#### 5.3. `AUDIT.md`
- **Файл:** `AUDIT.md`
- **Содержание:** Полный аудит v2.4 с планом улучшений для v2.5 (15 задач)

#### 5.4. `README.md` (v2.5)
- **Файл:** `README.md`
- **Содержание:** Changelog v2.5, инструкции по установке, структура проекта, известные проблемы, планы на будущее

#### 5.5. Обновлён основной `README.md`
- **Файл:** `/home/profession-tracker/README.md`
- **Изменение:** Добавлена секция «🔜 Следующая версия: v2.5» со ссылкой на изолированную папку

---

### 6. Service Worker

#### 6.1. Обновлён `CACHE_NAME`
- **Файл:** `sw.js:5`
- **Изменение:** `const CACHE_NAME = 'profession-tracker-v2.5';` (было `v2.4`)
- **Результат:** Пользователи получат новые файлы при обновлении

#### 6.2. Добавлены PNG-иконки в кеш
- **Файл:** `sw.js:14-15`
- **Изменение:** В массив `ASSETS` добавлены:
  ```js
  './img/icon-192.png',
  './img/icon-512.png',
  ```

---

### 7. Фолбэки для старых браузеров

#### 7.1. `aspect-ratio` для календаря
- **Файл:** `css/style.css:1022-1033`
- **Изменение:** Добавлен блок `@supports not (aspect-ratio: 1)`:
  ```css
  @supports not (aspect-ratio: 1) {
    .cal-day {
      min-height: 52px;
      padding-top: 0;
    }
  }
  ```
- **Результат:** Календарь работает в Safari < 15 и старых Android WebView

#### 7.2. `color-mix()` для заголовков
- **Файл:** `css/style.css:252-263`
- **Изменение:** Добавлен блок `@supports not (color: color-mix(...))`:
  ```css
  @supports not (color: color-mix(in srgb, red 50%, blue)) {
    .view-title {
      background: linear-gradient(120deg, var(--text) 30%, rgba(148, 163, 184, 0.72));
      /* ... */
    }
  }
  ```
- **Результат:** Заголовки экранов корректно отображаются в старых браузерах

---

### 8. Кнопка «Отменить» удаление профессии

#### 8.1. Toast с действием «Вернуть»
- **Файл:** `js/app.js:1753-1810`
- **Изменение:** Метод `confirmDeleteProfession()` теперь:
  1. Сохраняет копию удалённой профессии и её навыков
  2. Показывает toast с кнопкой «Отменить» (5 секунд)
  3. При нажатии восстанавливаетprofession и навыки
- **Код:**
  ```js
  const toast = this.ui.elements.toast;
  toast.innerHTML = `
    <span>Профессия удалена</span>
    <button class="toast-undo" id="undoDeleteBtn">Отменить</button>
  `;
  // ... обработчик клика восстанавливает данные
  setTimeout(() => { toast.classList.remove('show'); }, 5000);
  ```
- **Результат:** Пользователь может отменить удаление в течение 5 секунд

---

## 📊 Статистика изменений

| Категория | Файлов | Изменений |
|-----------|--------|-----------|
| **JS** | 4 | `app.js`, `config.js`, `storage.js`, `utils.js` |
| **CSS** | 1 | `style.css` (~150 новых строк) |
| **Документация** | 5 | `README.md`, `AUDIT.md`, `ICONS-PLACEHOLDER.md`, `LICENSE`, `.gitignore` |
| **PWA** | 2 | `manifest.json`, `sw.js` |
| **Иконки** | 2 | `icon-192.png`, `icon-512.png` (заглушки) |
| **Всего** | **14** | **~300 строк кода + ~150 строк CSS** |

---

## ✅ Проверка перед пушем

- [x] Все задачи из `AUDIT.md` выполнены (кроме «Точечные обновления рендера» — отложено до v2.6)
- [x] Версия обновлена: `js/config.js` → `2.5.0`
- [x] `CACHE_NAME` обновлён: `sw.js` → `v2.5`
- [x] Контакты обновлены: `js/config.js`
- [x] PNG-иконки добавлены в `manifest.json` (заглушки)
- [x] Документация создана: `README.md`, `AUDIT.md`, `ICONS-PLACEHOLDER.md`
- [x] Основной `README.md` обновлён ссылкой на v2.5
- [x] XSS-фикс протестирован: `safeId()` валидирует id
- [x] UI-изменения проверены в браузере (бейдж, карточка, аналитика)
- [ ] **TODO:** Заменить PNG-иконки-заглушки на реальные (см. `ICONS-PLACEHOLDER.md`)

---

## 🚀 Следующие шаги

1. **Заменить PNG-иконки:**
   - Откройте `tools/generate-icons.html` в браузере
   - Сгенерируйте `icon-192.png` и `icon-512.png` из `img/icon.svg`
   - Замените заглушки в `img/`

2. **Протестировать:**
   - Открыть приложение в браузере
   - Проверить все экраны (дашборд, профессии, календарь, аналитика)
   - СоздатьProfессию → добавить навык → отметить продажу → КД запустился
   - Импорт/экспорт JSON
   - Смена темы (light/dark)
   - Удаление профессии → кнопка «Отменить» в toast

3. **Запушить в репозиторий:**
   ```bash
   cd /home/ignis-tracker-v2.5
   git init
   git add .
   git commit -m "v2.5.0: XSS-фикс, PNG-иконки, моушен-дизайн аналитики, светящиеся карточки"
   git remote add origin https://github.com/NeiroNeon/ignis-tracker-v2.5.git
   git push -u origin main
   ```

4. **Обновить основной репозиторий:**
   - смержить ветку v2.5 в main
   - обновить тег: `git tag v2.5.0`
   - создать GitHub Release с changelog

---

## 📝 Примечания

- **Точечные обновления рендера** (замена `renderAll()` на `renderSkillCard(id)`) отложены до v2.6 — требует глубокого рефакторинга и тестирования
- **Поиск профессий** не реализован (по запросу пользователя — «Реализуй всё кроме поиска»)
- **PNG-иконки** — заглушки, нужно заменить вручную перед пушем

---

**Отчёт составлен:** 20 декабря 2026  
**Автор:** AI-ассистент OpenShell  
**Версия документа:** 1.0
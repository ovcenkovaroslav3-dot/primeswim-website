import { readConsent, subscribeConsent } from './consent.ts';

/**
 * Точки подключения аналитики.
 *
 * Счётчик подключается только если задан NEXT_PUBLIC_YANDEX_METRIKA_ID.
 * Пока номера нет, на страницу не грузится ни одного стороннего скрипта.
 * Выдуманных идентификаторов здесь нет и быть не должно.
 */

/**
 * Название цели в Яндекс Метрике. Сами цели создаются в интерфейсе Метрики —
 * код лишь отправляет событие с этим именем (тип цели — «JavaScript-событие»).
 *
 * Здесь перечислены только те цели, которые без кода не посчитать. Просмотр
 * стоимости и расписания в этот список намеренно не входит: это отдельные
 * адреса (/price/ и /raspisanie/), и в Метрике они заводятся целью типа
 * «Посещение страниц» по условию «url: содержит». Дублировать их событием
 * значило бы считать одно и то же дважды.
 *
 * ЗАПИСЬ И ЧТЕНИЕ — РАЗНЫЕ СОБЫТИЯ. Раньше и личка администратора, и публичный
 * канал школы отправляли одну цель `click_telegram` (и так же `click_max`).
 * В отчёте они складывались, хотя означают противоположное: в личку пишут,
 * чтобы записаться, канал открывают, чтобы почитать. Теперь у записи суффикс
 * `_booking`, у канала — `_channel`.
 *
 * `lead_delivered` отправляется ТОЛЬКО по ответу сервера, подтвердившего, что
 * заявка ушла в MAX и у неё есть номер. Не по клику, не по закрытию формы.
 * Если приёмник ответил ошибкой, цели нет — и в отчёте видно ровно то, что
 * школа реально получила.
 *
 * Двух прежних имён здесь больше нет. `lead_submitted` считала заявкой каждое
 * нажатие кнопки, `open_telegram_draft` — каждое открытие черновика в
 * мессенджере; и то и другое завышало число лидов и занижало CPL. Обе цели
 * остаются в кабинете Метрики ради истории, но код их не отправляет.
 *
 * ПЕРСОНАЛЬНЫЕ ДАННЫЕ НЕ ПЕРЕДАЮТСЯ. Ни имя, ни телефон, ни возраст ребёнка,
 * ни комментарий не попадают в params ни одной цели.
 */
/**
 * Цели и их названия в кабинете Метрики.
 *
 * Список один: из него выводится тип `AnalyticsGoal`, и по нему же
 * scripts/metrika-goals.mjs заводит недостающие цели в счётчике. Добавили
 * событие здесь — оно и типизировано в коде, и появится в Метрике при
 * следующем запуске воркфлоу «Цели Метрики», а не останется «отправляется,
 * но в отчёте не видно».
 */
export const goalTitles = {
  click_phone: 'Нажали на телефон',
  /** Личный чат записи — сюда пишут заявку. */
  click_telegram_booking: 'Telegram: личный чат записи',
  click_max_booking: 'MAX: личный чат записи',
  /** Публичные каналы школы — их читают, а не пишут в них. */
  click_telegram_channel: 'Telegram: канал школы',
  click_max_channel: 'MAX: канал школы',
  click_vk: 'Переход во ВКонтакте',
  click_route: 'Маршрут на Яндекс Картах',
  review_click: 'Оставить отзыв на Яндекс Картах',
  cta_booking: 'Кнопка «Записаться»',
  cta_schedule: 'Кнопка «Расписание»',
  /** Строка тренера на первом экране (26 ноября 2026) — ведёт на /trener/. */
  hero_coach: 'Тренер на первом экране',
  /** Форма записи доехала до экрана — один раз за загрузку. */
  view_form: 'Форма записи на экране',
  /** Первое касание любого поля формы — один раз на экземпляр формы. */
  start_form: 'Начали заполнять форму',
  /** Подбор группы: первый ответ и показанный результат. */
  quiz_start: 'Подбор группы: начали',
  quiz_complete: 'Подбор группы: результат',
  /** Из подбора перешли к заявке с подставленными полями. */
  quiz_to_form: 'Подбор группы → форма',
  /** Нажали на время в расписании — оно подставилось в заявку. */
  pick_slot: 'Выбрали время в расписании',
  /** Сервер подтвердил: заявка доставлена в MAX и получила номер. */
  lead_delivered: 'Заявка доставлена',
  view_contacts: 'Контакты на экране',
  /** Нажали «смотреть» на ролике тренера (блок «Тренер»). */
  play_coach_video: 'Запустили ролик тренера',
  /** Нажали «смотреть» на любом другом ролике: старты, тренировки. */
  play_video: 'Запустили ролик (не тренера)',
} as const;

export type AnalyticsGoal = keyof typeof goalTitles;

/** Проверка имени цели, пришедшего из атрибута data-goal: приведение типа не нужно. */
export function isAnalyticsGoal(value: string | null | undefined): value is AnalyticsGoal {
  return typeof value === 'string' && Object.hasOwn(goalTitles, value);
}

export const metrikaId = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID?.trim() || null;

export function isAnalyticsEnabled(): boolean {
  return Boolean(metrikaId);
}

type YandexMetrika = (
  id: string,
  action: string,
  goal?: string | Record<string, unknown>,
  params?: Record<string, unknown>,
) => void;

declare global {
  interface Window {
    ym?: YandexMetrika;
  }
}

/**
 * Отправить цель. Если счётчика нет — тихо ничего не делает,
 * поэтому вызывать безопасно из любого места.
 */
export function trackGoal(
  goal: AnalyticsGoal,
  params?: Record<string, unknown>,
): boolean {
  if (typeof window === 'undefined') return false;
  if (readConsent() !== 'granted' || !metrikaId || typeof window.ym !== 'function') return false;

  try {
    window.ym(metrikaId, 'reachGoal', goal, params);
    return true;
  } catch {
    // Сбой аналитики не должен ломать страницу для посетителя.
    return false;
  }
}

/** Одноразовая цель: отметка только после передачи события счётчику. */
export function trackGoalOnce(flag: { current: boolean }, goal: AnalyticsGoal): boolean {
  if (!flag.current) flag.current = trackGoal(goal);
  return flag.current;
}

/**
 * Analytics for one valid submission. A missed start can be retried at
 * delivery only if consent was granted throughout that submission.
 * No contact data or historic pre-consent interactions are retained.
 */
export function beginFormSubmit(flag: { current: boolean }) {
  const hadConsent = readConsent() === 'granted';
  let sameConsent = hadConsent;
  // Any notification makes a retry unsafe, including revocation/re-grant.
  const stop = hadConsent ? subscribeConsent(() => { sameConsent = false; }) : () => {};
  trackGoalOnce(flag, 'start_form');
  return {
    delivered() {
      if (sameConsent) trackGoalOnce(flag, 'start_form');
      // After a consent change, do not record completion of an old consented submission.
      if (!hadConsent || sameConsent) trackGoal('lead_delivered');
    },
    stop,
  };
}

/** Повторное наблюдение видимой формы при инициализации счётчика. */
export const ANALYTICS_READY_EVENT = 'primeswim:analytics-ready';

/**
 * Имя атрибута, которым размечаются отслеживаемые элементы.
 * Пример: <a data-goal="click_telegram_booking" ...>
 * Обработчик один на всю страницу — см. components/Analytics.tsx.
 */
export const GOAL_ATTRIBUTE = 'data-goal';

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useConsent, useHydrated } from '@/lib/consent';

import { PraimiSmall } from '../PraimiSmall';
import { ArrowLink, buttonClass } from '../ui';
import { readSource } from '@/lib/campaign-source';
import { prepareLeadAttempt, readDeliveredTicket, type LeadAttempt } from '@/lib/lead-attempt';
import { contacts } from '@/content/contacts';
import { programOptions, validProgramIds, ageOptions, validAgeIds } from '@/content/programs';
import { findSlot, slotOptions } from '@/content/schedule';
import { prices, tariffComment } from '@/content/prices';
import {
  validateLead,
  emptyLeadValues,
  composeLeadComment,
  formatPhone,
  LEAD_COMMENT_MAX,
  type LeadErrors,
  type LeadValues,
} from '@/lib/lead-schema';
import { ANALYTICS_READY_EVENT, beginFormSubmit, trackGoalOnce } from '@/lib/analytics';
import { BOOKING_EVENT, takePendingBooking, slotFragment, tariffFragment, programFragment, parseBookingFragment, type BookingPrefill } from '@/lib/booking';

/*
  Настоящая отправка заявки — форма больше не открывает мессенджер.

  КАК ЭТО РАБОТАЕТ. Форма проверяет поля в браузере и отправляет их на
  endpoint (`NEXT_PUBLIC_LEAD_ENDPOINT`). Там заявка проверяется ещё раз и
  уходит ботом в MAX, в чат школы. Пока MAX не подтвердил приём, родителю
  показывается ошибка и прямые контакты, а не «спасибо». Цель
  `lead_delivered` отправляется только по ответу сервера с номером заявки.

  Что было раньше и почему изменилось. Форма собирала текст и открывала
  Telegram с черновиком: отправлял его родитель сам, а сайт не знал, дошло
  ли сообщение. Часть заявок терялась молча, а цель `open_telegram_draft`
  считала намерение, а не заявку. Теперь потери видно: неудачная доставка —
  это ошибка на экране, а не тишина.

  Что мы потеряли этим переходом, честно. Раньше сайт вообще не получал
  персональных данных — переписка шла напрямую между родителем и школой.
  Теперь данные проходят через функцию школы. Она их не хранит и не пишет
  в логи (см. server/lead/handler.ts), но обработка появилась, и это
  отражено в политике и в уведомлении в РКН.

  Правила проверки общие с сервером и покрыты тестами (lib/lead-schema.ts).
*/

const labelClass = 'mb-2 block text-sm font-medium text-ink';
/*
  ЗДЕСЬ СТОЯЛ outline-none, И ЭТО БЫЛА ОШИБКА.

  Он гасил общую обводку фокуса — три пикселя фирменного фиолетового,
  заданные в globals.css для всего сайта, — и от индикатора оставалась
  смена цвета рамки в один пиксель: с бледно-сиреневого на фиолетовый.
  Формально это видимый фокус, фактически на белой карточке при беглом
  взгляде не разобрать, какое поле активно. И получалось навыворот:
  самая важная интерактивная поверхность сайта была отмечена слабее
  любой ссылки в подвале.

  Обводка вернулась, смена цвета рамки осталась рядом — вместе они
  читаются и на светлом, и при увеличении.
*/
const fieldClass =
  'min-h-12 min-w-0 max-w-full w-full rounded-control border bg-surface px-4 py-3 text-ink transition-colors placeholder:text-ink-muted focus:border-brand-500 disabled:opacity-60';

/** Адрес приёмника заявок. Пустой — значит форма отправлять некуда. */
const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT?.trim() || '';
const trial = prices.find((price) => price.id === 'trial');
const rub = (amount: number) => `${amount.toLocaleString('ru-RU')} ₽`;

function fieldBorder(hasError: boolean) {
  return hasError ? 'border-red-400' : 'border-hairline dark:border-ink-muted/60';
}

/**
 * Ключ одной версии заявки. Повтор неизменённой версии сохраняет ключ;
 * изменённая версия после попытки отправки требует отдельного подтверждения.
 * randomUUID недоступен в некоторых старых браузерах — есть запасной вариант.
 */
function makeRequestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

type Status = 'idle' | 'sending' | 'sent' | 'failed';

/*
  Сколько ждать ответа приёмника. Без предела зависшее соединение (слабая
  сеть в бассейне, холодный старт функции, оборванный мобильный интернет)
  оставляло кнопку в «Отправляем…» навсегда — родитель не видел ни успеха,
  ни ошибки и не получал запасного пути. Двадцать секунд с запасом
  покрывают холодный старт; после них показываем ошибку и контакты.
  При неопределённом результате предыдущая заявка могла дойти: не обещаем отсутствие дублей.
*/
const SEND_TIMEOUT_MS = 20_000;

/** Строка сводки выбора со своей кнопкой «Изменить»: имя кнопки говорит, что именно меняется. */
function SummaryRow({ text, change, onChange }: { text: string; change: string; onChange: () => void }) {
  return (
    <li className="flex items-center justify-between gap-2">
      <span className="min-w-0">{text}</span>
      <button type="button" aria-label={change} className="min-h-11 shrink-0 link-draw underline-offset-4" onClick={onChange}>
        Изменить
      </button>
    </li>
  );
}

export function LeadForm() {
  const hydrated = useHydrated();
  const analyticsConsent = useConsent();
  const formViewed = useRef(false);
  const [values, setValues] = useState<LeadValues>(emptyLeadValues);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [ticket, setTicket] = useState('');
  const [failure, setFailure] = useState('');
  const [trap, setTrap] = useState('');
  /** Удобное время — значение из slotOptions, пусто = «пусть подберёт администратор». */
  const [slot, setSlot] = useState('');
  /** Ответы подбора группы, если родитель пришёл из него. */
  const [note, setNote] = useState('');
  const [tariff, setTariff] = useState('');
  const sentRef = useRef<HTMLDivElement>(null);
  const failedRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const wishesRef = useRef<HTMLDetailsElement>(null);
  const pendingErrorFocus = useRef<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLSelectElement>(null);
  const focusSlot = useRef(false);
  /** Растёт при каждом применении выбора из адреса; 0 — выбора из адреса не было. */
  const [summaryFocusTick, setSummaryFocusTick] = useState(0);

  /*
    Подстановка из подбора группы и из расписания. Источник один — событие
    или отложенный выбор (lib/booking.ts); значения проверяются по тем же
    спискам, что и при отправке, и неизвестное просто не подставляется.
  */
  useEffect(() => {
    const apply = (prefill: BookingPrefill | null, fromHash = false) => {
      if (!prefill) return;
      if ((prefill.slot !== undefined || prefill.tariff !== undefined || prefill.program !== undefined) && wishesRef.current) wishesRef.current.open = false;
      setValues((v) => ({
        ...v,
        age: prefill.age && validAgeIds.has(prefill.age) ? prefill.age : v.age,
        program:
          prefill.program !== undefined && validProgramIds.has(prefill.program)
            ? prefill.program
            : v.program,
      }));
      if (prefill.slot !== undefined) setSlot(findSlot(prefill.slot) ? prefill.slot : '');
      if (prefill.note !== undefined) setNote(prefill.note);
      if (prefill.tariff !== undefined && prices.some((price) => price.id === prefill.tariff)) setTariff(prefill.tariff);
      // Переход по якорю: после подстановки читаем сводку, см. эффект ниже.
      if (fromHash) {
        focusSlot.current = prefill.slot !== undefined;
        setSummaryFocusTick((tick) => tick + 1);
      }
      setErrors({});
      setStatus((current) => (current === 'failed' ? 'idle' : current));
    };
    const readHash = (): BookingPrefill | null => parseBookingFragment(window.location.hash, {
      slots: slotOptions.map((option) => option.value),
      tariffs: prices.map((price) => price.id),
      programs: programOptions.map((option) => option.value),
    });
    const fromHash = () => {
      const selection = readHash();
      if (selection) apply(selection, true);
    };
    const pending = takePendingBooking();
    const hashSelection = readHash();
    /*
      Выбор из адреса и отложенный выбор из хранилища не заменяют друг друга:
      возраст и ответы подбора лежат в хранилище, а в адресе кодируется один
      выбор. Адрес важнее только в своём поле.
    */
    apply(pending || hashSelection ? { ...pending, ...hashSelection } : null, Boolean(hashSelection));
    window.addEventListener('hashchange', fromHash);
    const onBooking = (event: Event) => {
      takePendingBooking();
      apply((event as CustomEvent<BookingPrefill>).detail);
    };
    window.addEventListener(BOOKING_EVENT, onBooking);
    return () => { window.removeEventListener(BOOKING_EVENT, onBooking); window.removeEventListener('hashchange', fromHash); };
  }, []);

  /*
    «Форму увидели» — один раз за загрузку. Вместе с start_form и
    lead_delivered это воронка самой формы: дошли → начали → отправили.
    Без первой ступени не понять, теряются люди на полях или не доезжают.
  */
  useEffect(() => {
    const node = formRef.current;
    if (analyticsConsent !== 'granted' || formViewed.current || !node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && trackGoalOnce(formViewed, 'view_form')) {
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    // A new observation checks current visibility, not a pre-consent visit.
    const reobserve = () => {
      if (formViewed.current) return;
      observer.disconnect();
      observer.observe(node);
    };
    window.addEventListener(ANALYTICS_READY_EVENT, reobserve);
    observer.observe(node);
    return () => {
      window.removeEventListener(ANALYTICS_READY_EVENT, reobserve);
      observer.disconnect();
    };
  }, [analyticsConsent]);

  /*
    Успех заменяет форму целиком — и до этой правки не сообщал об этом никак.
    Фокус оставался на кнопке «Отправить», которой в разметке больше нет:
    браузер возвращает его на <body>, то есть человек, идущий по табу или
    слушающий страницу, оказывался в начале документа без единого слова о
    том, ушла заявка или нет. Неудача при этом объявлялась (role="alert"),
    и получалось, что об отказе сообщаем, а об успехе молчим.

    role="status" объявит текст сам, фокус на карточке вернёт клавиатуру
    ровно туда, где теперь лежит ответ. tabIndex -1 нужен затем, чтобы
    карточка принимала фокус программно, но не вставала в обход табом.
  */
  useEffect(() => {
    if (status === 'sent') sentRef.current?.focus();
    /*
      Неудача — тот же случай, что и успех. Пока заявка уходила, fieldset
      был отключён, и фокус с кнопки «Отправить» падал на <body>: проверка
      26 ноября 2026 (обрыв сети, 500, 429) каждый раз оставляла клавиатуру
      в начале страницы. Теперь фокус встаёт на сообщение с контактами.
    */
    if (status === 'failed') failedRef.current?.focus();
  }, [status]);

  /*
    «Форма начата» — ровно один раз на экземпляр формы. Ref, а не state:
    перерисовывать компонент из-за отметки не нужно, а состояние сбросилось
    бы вместе с ней. Событие показывает разрыв между «дошёл до формы» и
    «отправил»: без него непонятно, теряются люди на самой форме или не
    доходят до неё.
  */
  const formStarted = useRef(false);
  const attemptRef = useRef<LeadAttempt | null>(null);
  const sendingRef = useRef(false);
  const [pendingRetry, setPendingRetry] = useState<string | null>(null);

  const markStarted = () => {
    trackGoalOnce(formStarted, 'start_form');
  };

  const set = <K extends keyof LeadValues>(key: K, value: LeadValues[K]) => {
    markStarted();
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const selectedTariff = prices.find((price) => price.id === tariff);
  const selectedProgram = programOptions.find((option) => option.value === values.program);
  const selectedSlot = findSlot(slot);
  const selectionComment = composeLeadComment({
    comment: selectedTariff ? tariffComment(selectedTariff) : '',
    slotLabel: selectedSlot?.label,
    note,
  });
  const comment = [selectionComment, values.comment.trim()].filter(Boolean).join('\n');
  const commentCapacity = Math.max(0, LEAD_COMMENT_MAX - selectionComment.length - (selectionComment ? 1 : 0));
  const remaining = commentCapacity - values.comment.trim().length;

  /*
    Выбор из адреса применяется молча: человек нажал на время или тариф и
    оказался у формы, а скринридер не знает, что в ней уже заполнено. Фокус
    на поле времени или сводку озвучит выбор. При загрузке без выбора
    (tick = 0) фокус не трогаем.
  */
  useEffect(() => {
    if (summaryFocusTick === 0) return;
    const target = focusSlot.current ? slotRef : summaryRef;
    target.current?.focus();
  }, [summaryFocusTick]);

  const focusErrors = (found: LeadErrors) => {
    if ((found.program || found.comment) && wishesRef.current) wishesRef.current.open = true;
    pendingErrorFocus.current = Object.keys(found)[0] ?? null;
  };

  useEffect(() => {
    if (status === 'sending' || !pendingErrorFocus.current) return;
    const field = pendingErrorFocus.current;
    pendingErrorFocus.current = null;
    document.getElementById(`lead-${field}`)?.focus();
  }, [errors, status]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submit();
  };

  const submit = async (confirmedPayload?: string) => {
    if (sendingRef.current || status === 'sending') return;

    const found = validateLead(
      { ...values, comment, hpx7: trap },
      validProgramIds,
      validAgeIds,
    );
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // переводим фокус на первое проблемное поле, а не просто краснеем
      focusErrors(found);
      return;
    }

    if (!endpoint) {
      // Адрес приёмника не задан при сборке. Молчать нельзя: родитель
      // решит, что заявка ушла.
      setFailure('Отправка заявок сейчас недоступна. Напишите или позвоните нам — ответим в рабочие часы.');
      setStatus('failed');
      return;
    }

    const payload = { ...values, comment, hpx7: trap, page: window.location.pathname, source: readSource() };
    const payloadKey = JSON.stringify(payload);
    const decision = prepareLeadAttempt(attemptRef.current, payloadKey, confirmedPayload, makeRequestId);
    if (decision.kind === 'confirm') {
      setPendingRetry(payloadKey);
      setFailure('Предыдущая заявка могла дойти. Новая отправка может создать ещё одну заявку. Лучше уточнить у администратора или подтвердить новую отправку отдельно.');
      setStatus('failed');
      return;
    }
    attemptRef.current = decision.attempt;
    setPendingRetry(null);
    sendingRef.current = true;

    // A fresh valid submit is also an interaction, including autofill.
    const submitAnalytics = beginFormSubmit(formStarted);
    setStatus('sending');
    setFailure('');

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ ...payload, requestId: decision.attempt.id }),
      });

      const data = await response.json().catch(() => null);

      const deliveredTicket = readDeliveredTicket(response.ok, data);
      if (deliveredTicket) {
        // единственное место, где имеем право сказать «заявка принята»:
        // сервер ответил и назвал её номер
        setTicket(deliveredTicket);
        setStatus('sent');
        submitAnalytics.delivered();
        return;
      }

      if (response.status === 409 && data?.code === 'request_conflict') {
        attemptRef.current = { ...decision.attempt, conflict: true };
        setPendingRetry(payloadKey);
        setFailure('Ключ заявки не принят. Предыдущая заявка могла дойти. Уточните у администратора или отдельно подтвердите новую отправку: возможен дубликат.');
        setStatus('failed');
        return;
      }
      if (data?.errors) {
        setErrors(data.errors as LeadErrors);
        setStatus('idle');
        focusErrors(data.errors as LeadErrors);
        return;
      }

      setFailure(
        response.status >= 500
          ? 'Сервер не подтвердил доставку. Заявка могла дойти. Уточните у администратора или повторите неизменённую заявку; возможен дубликат.'
          : typeof data?.message === 'string'
          ? data.message
          : 'Не удалось подтвердить доставку заявки. Всё заполненное сохранилось. Уточните у администратора или повторите отправку через минуту.',
      );
      setStatus('failed');
    } catch {
      // сеть, блокировщик, оборванное соединение, истёкшее ожидание —
      // родителю нужен запасной путь
      setFailure(
        controller.signal.aborted
          ? 'Сервер долго не отвечает. Заявка могла дойти. Уточните у администратора или повторите неизменённую заявку. Повтор может создать дубликат.'
          : 'Связь прервалась, и доставка не подтверждена. Заявка могла дойти. Всё заполненное сохранилось. Уточните у администратора или повторите неизменённую заявку; возможен дубликат.',
      );
      setStatus('failed');
    } finally {
      sendingRef.current = false;
      window.clearTimeout(timer);
      submitAnalytics.stop();
    }
  };

  if (status === 'sent') {
    return (
      <div
        ref={sentRef}
        role="status"
        tabIndex={-1}
        className="on-light rounded-card bg-surface p-8 text-center sm:p-12"
      >
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-lime-400">
          <svg width="26" height="20" viewBox="0 0 26 20" fill="none" aria-hidden="true">
            <path
              d="M2 10.5 9.5 18 24 2"
              stroke="var(--color-abyss-950)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <PraimiSmall className="praimi-leap mx-auto mt-4 block w-[124px] sm:w-[142px]" />
        <p className="mt-6 text-2xl font-normal text-ink sm:text-3xl">
          Заявка принята
        </p>
        {ticket ? (
          <p className="mt-3 text-ink-soft">
            Номер заявки: <span className="font-medium text-ink">{ticket}</span>
          </p>
        ) : null}
        <p className="mt-4 leading-relaxed text-ink-soft">
          Заявка у школы — перезвоним и подберём время. Обычно отвечаем в
          рабочие часы: {contacts.workingHours.display.toLowerCase()}.
        </p>
        {/*
          26 ноября 2026: пока родитель ждёт звонка, он спрашивает себя, что
          брать в бассейн. Отвечаем сразу: якорь ведёт в ответ «Что взять с
          собой» в FAQ на странице родителям (details раскрывается по хэшу —
          см. OpenDetailsOnHash).
        */}
        <div className="mt-4 flex justify-center">
          <ArrowLink href="/roditelyam/#faq-what-to-bring">Что взять с собой на пробное</ArrowLink>
        </div>
        <p className="mt-6 text-sm text-ink-muted">
          Не дождались звонка? Позвоните сами:{' '}
          <a
            href={contacts.phone.href}
            data-goal="click_phone"
            className="font-medium text-brand-600 dark:text-brand-200 link-draw underline-offset-4"
          >
            {contacts.phone.display}
          </a>
        </p>
      </div>
    );
  }

  const editWish = (field: string) => {
    if (wishesRef.current) wishesRef.current.open = true;
    document.getElementById(field)?.focus();
  };
  const updateFragment = (fragment: string) => {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + '#' + (fragment || 'booking'));
  };
  const sending = status === 'sending';

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      method="post"
      className="on-light min-w-0 rounded-card bg-surface p-4 sm:p-8 [overflow-wrap:anywhere]"
    >
      <fieldset disabled={!hydrated || sending} className="m-0 grid min-w-0 grid-cols-1 gap-5 border-0 p-0">
        {!hydrated ? (
          <p role="status">
            Для отправки формы нужен JavaScript. Вы можете позвонить{' '}
            <a className="link-draw underline-offset-4" href={contacts.phone.href}>{contacts.phone.display}</a>{' '}
            или <a className="link-draw underline-offset-4" href={contacts.social.telegramBooking}>написать в Telegram</a>.
          </p>
        ) : null}
        {(selectedTariff || note || values.program) ? (
          <div
            ref={summaryRef}
            tabIndex={-1}
            role="group"
            aria-labelledby="lead-summary-title"
            className="scroll-mt-24 rounded-inset border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-ink dark:border-brand-700 dark:bg-brand-900/40"
          >
            <p id="lead-summary-title" className="text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">Ваш выбор</p>
            <ul role="status" className="mt-1">
              {selectedTariff && trial && selectedTariff.id !== trial.id ? (
                <li className="mt-2">Пробное занятие — {rub(trial.amount)}. Оплачивается отдельно.</li>
              ) : null}
              {selectedTariff ? (
                <SummaryRow
                  text={selectedTariff.id === 'trial'
                    ? `Пробное занятие — ${rub(selectedTariff.amount)}.`
                    : `После пробного: ${selectedTariff.title} — ${rub(selectedTariff.amount)} за занятие в абонементе.`}
                  change="Изменить тариф"
                  onChange={() => editWish('lead-tariff')}
                />
              ) : null}
              {values.program ? <SummaryRow text={`Направление: ${selectedProgram?.label}`} change="Изменить программу" onChange={() => editWish('lead-program')} /> : null}
              {note ? <SummaryRow text="Ответы подбора сохранены." change="Изменить ответы подбора" onChange={() => editWish('lead-note')} /> : null}
            </ul>
          </div>
        ) : null}

        {/*
          Удобное время. Необязательное: «подберите сами» — честный ответ
          для того, кто ещё не знает. Список строится из того же расписания,
          что и страница /raspisanie/, поэтому разойтись с ним не может.
          Наличие мест здесь не обещается — его подтверждает администратор.
        */}
        <div>
          <label htmlFor="lead-slot" className={labelClass}>
            Удобное время
          </label>
          <select
            ref={slotRef}
            id="lead-slot"
            name="slot"
            disabled={sending}
            value={slot}
            onChange={(e) => {
              markStarted();
              setSlot(e.target.value);
              updateFragment(e.target.value ? slotFragment(e.target.value) : '');
            }}
            aria-describedby="lead-slot-hint"
            className={`${fieldClass} scroll-mt-24 ${selectedSlot ? 'border-brand-500' : 'border-hairline'}`}
          >
            <option value="">Пусть подберёт администратор</option>
            {slotOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <p id="lead-slot-hint" className="mt-2 text-sm text-ink-muted">
            {trial && !selectedTariff ? <span className="whitespace-nowrap">45 минут · {rub(trial.amount)}. </span> : null}
            Время и место в группе подтвердит администратор.
          </p>
        </div>

        <div>
          <label htmlFor="lead-name" className={labelClass}>
            Имя <span className="text-red-600 dark:text-red-300">*</span>
          </label>
          <input
            id="lead-name"
            name="name"
            type="text"
            autoComplete="name"
            disabled={sending}
            value={values.name}
            onChange={(e) => set('name', e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'lead-name-error' : undefined}
            placeholder="Как к вам обращаться"
            className={`${fieldClass} ${fieldBorder(Boolean(errors.name))}`}
          />
          {errors.name ? (
            <p id="lead-name-error" className="mt-2 text-sm text-red-700 dark:text-red-300">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="lead-phone" className={labelClass}>
            Телефон <span className="text-red-600 dark:text-red-300">*</span>
          </label>
          {/* маску не ставим: она мешает вставке и нестандартным номерам */}
          <input
            id="lead-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            disabled={sending}
            value={values.phone}
            onChange={(e) => set('phone', e.target.value)}
            onBlur={(e) => {
              const formatted = formatPhone(e.target.value);
              if (formatted !== e.target.value) setValues((v) => ({ ...v, phone: formatted }));
            }}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'lead-phone-error' : 'lead-phone-hint'}
            placeholder="+7 900 000-00-00"
            className={`${fieldClass} ${fieldBorder(Boolean(errors.phone))}`}
          />
          {errors.phone ? (
            <p id="lead-phone-error" className="mt-2 text-sm text-red-700 dark:text-red-300">
              {errors.phone}
            </p>
          ) : (
            <p id="lead-phone-hint" className="mt-2 text-sm text-ink-muted">
              Можно вводить в любом формате.
            </p>
          )}
        </div>

        {remaining < 0 ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            Из-за выбранных пожеланий комментарий нужно сократить на {-remaining} символов.{' '}
            <button type="button" className="min-h-11 link-draw underline-offset-4" onClick={() => editWish('lead-comment')}>Изменить комментарий</button>
          </p>
        ) : null}

        <div>
          <label htmlFor="lead-age" className={labelClass}>
            Возраст ребёнка <span className="text-red-600 dark:text-red-300">*</span>
          </label>
          <select
            id="lead-age"
            name="age"
            disabled={sending}
            value={values.age}
            onChange={(e) => set('age', e.target.value)}
            aria-invalid={Boolean(errors.age)}
            aria-describedby={
              values.age === 'under-7' ? 'lead-age-note' : errors.age ? 'lead-age-error' : undefined
            }
            className={`${fieldClass} ${fieldBorder(Boolean(errors.age))}`}
          >
            <option value="">Выберите возраст</option>
            {ageOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {errors.age ? (
            <p id="lead-age-error" className="mt-2 text-sm text-red-700 dark:text-red-300">
              {errors.age}
            </p>
          ) : values.age === 'under-7' ? (
            <p id="lead-age-note" className="mt-2 text-sm text-ink-muted">
              Обычно набираем с 7 лет, но возможны исключения. Оставьте заявку, и администратор уточнит, подойдёт ли ребёнку группа.
            </p>
          ) : null}
        </div>

        <details ref={wishesRef} className="group rounded-inset border border-hairline px-4">
          <summary className="press -mx-4 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-inset px-4 py-3 font-medium text-ink hover:bg-surface-alt [--press-scale:0.99]">
            Дополнительные пожелания
            <svg aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180" viewBox="0 0 20 20" fill="none">
              <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <p className="text-sm text-ink-muted">Направление, тариф и комментарий — необязательно</p>
          <div className="grid gap-5 pt-4 pb-5">
            <div>
              <label htmlFor="lead-program" className={labelClass}>
                Чему хотите научиться
              </label>
              <select
                id="lead-program"
                name="program"
                disabled={sending}
                value={values.program}
                onChange={(e) => {
                  set('program', e.target.value);
                  updateFragment(e.target.value ? programFragment(e.target.value) : '');
                }}
                aria-invalid={Boolean(errors.program)}
                aria-describedby={errors.program ? 'lead-program-error' : undefined}
                className={`${fieldClass} ${fieldBorder(Boolean(errors.program))}`}
              >
                {programOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {errors.program ? (
                <p id="lead-program-error" className="mt-2 text-sm text-red-700 dark:text-red-300">{errors.program}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="lead-tariff" className={labelClass}>Тариф</label>
              <select
                id="lead-tariff"
                value={tariff}
                disabled={sending}
                onChange={(e) => {
                  setTariff(e.target.value);
                  updateFragment(e.target.value ? tariffFragment(e.target.value) : '');
                }}
                className={fieldClass + ' border-hairline'}
              >
                <option value="">Пока не выбрали</option>
                {prices.map((price) => (
                  <option key={price.id} value={price.id}>{price.title}</option>
                ))}
              </select>
            </div>
            {note ? (
              <div>
                <label htmlFor="lead-note" className={labelClass}>Ответы подбора</label>
                <textarea
                  id="lead-note"
                  value={note}
                  maxLength={240}
                  disabled={sending}
                  onChange={(e) => setNote(e.target.value)}
                  className={fieldClass + ' border-hairline'}
                />
                <button type="button" className="min-h-11 link-draw underline-offset-4" onClick={() => setNote('')}>
                  Убрать ответы подбора
                </button>
              </div>
            ) : null}

            <div>
              <label htmlFor="lead-comment" className={labelClass}>
                Комментарий
              </label>
              <textarea
                id="lead-comment"
                name="comment"
                rows={3}
                maxLength={LEAD_COMMENT_MAX}
                disabled={sending}
                value={values.comment}
                onChange={(e) => set('comment', e.target.value)}
                aria-invalid={Boolean(errors.comment)}
                aria-describedby={errors.comment ? 'lead-comment-count lead-comment-medical lead-comment-error' : 'lead-comment-count lead-comment-medical'}
                placeholder="Опыт занятий, вопросы"
                className={`${fieldClass} resize-y ${fieldBorder(Boolean(errors.comment))}`}
              />
              <p id="lead-comment-count" className="mt-2 text-sm text-ink-muted">
                Для комментария доступно {commentCapacity} символов с учётом выбранных пожеланий.{' '}
                {remaining >= 0 ? 'Осталось: ' + remaining + '.' : 'Сократите текст на ' + (-remaining) + ' символов.'}
              </p>
              {/*
                Предупреждение о медицинских сведениях.

                Свободное поле рядом со словом «ребёнок» само провоцирует
                родителя написать диагноз. Данные о здоровье — специальная
                категория персональных данных (ст. 10 152-ФЗ), и получать их
                в обычной форме записи школа не должна. Дешевле не спрашивать,
                чем потом обеспечивать особый режим хранения.

                Стоит до поля в потоке чтения через aria-describedby и видимо —
                под ним, где взгляд оказывается перед началом ввода.

                [ТРЕБУЕТ ПРОВЕРКИ ЮРИСТОМ] Формулировка и то, как медицинские
                вопросы обсуждаются после обращения, — за пределами кода.
              */}
              <p id="lead-comment-medical" className="mt-2 text-sm text-ink-muted">
                Не указывайте диагнозы и другие медицинские сведения. Медицинские
                вопросы обсудим отдельно после обращения.
              </p>
              {errors.comment ? (
                <p id="lead-comment-error" className="mt-2 text-sm text-red-700 dark:text-red-300">{errors.comment}</p>
              ) : null}
            </div>

          </div>
        </details>

        {/*
          Honeypot: скрыт от людей, но доступен ботам.

          Имя, id и подпись — бессмысленные. Поле называлось `company`, и
          заполнял его не бот, а автозаполнение браузера: «организацию» он
          подставляет сам, а `autocomplete="off"` для распознанных категорий
          давно не запрет. Настоящий родитель попадал в ловушку, и заявка
          исчезала. См. пояснение у поля hpx7 в lib/lead-schema.ts.
        */}
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label htmlFor="lead-hpx7">Оставьте это поле пустым</label>
          <input
            id="lead-hpx7"
            name="hpx7"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={trap}
            onChange={(e) => setTrap(e.target.value)}
          />
        </div>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink-soft">
            <input
              id="lead-consent"
              name="consent"
              type="checkbox"
              disabled={sending}
              checked={values.consent}
              onChange={(e) => set('consent', e.target.checked)}
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={errors.consent ? 'lead-consent-error' : undefined}
              className="mt-0.5 size-6 shrink-0 accent-brand-600 dark:accent-brand-300"
            />
            {/*
              Формулировка длиннее обычной галочки намеренно. Согласие по
              ч. 4 ст. 9 152-ФЗ должно быть конкретным и информированным:
              человек должен понимать, чьи данные, кому и зачем он отдаёт.
              «Согласен на обработку персональных данных» этому не отвечает —
              в заявке есть данные ребёнка, а даёт согласие взрослый, и без
              упоминания законного представителя основание провисает.

              Ссылок две, и это не дублирование. Согласие — то, под чем
              человек ставит отметку прямо сейчас: состав данных, цель, срок,
              куда они уйдут. Политика — как Оператор обращается с данными
              вообще. Раньше галочка вела только на политику, и прочитать
              собственно согласие было негде.

              [ТРЕБУЕТ ПРОВЕРКИ ЮРИСТОМ] Точные слова.
            */}
            <span>
              Я родитель или законный представитель ребёнка и даю{' '}
              <Link
                href="/soglasie/"
                prefetch={false}
                className="font-medium text-brand-600 dark:text-brand-200 link-draw underline-offset-4"
              >
                согласие на обработку
              </Link>{' '}
              моих данных и данных ребёнка, чтобы школа связалась со мной по
              этой заявке — на условиях{' '}
              <Link
                href="/policy/"
                prefetch={false}
                className="font-medium text-brand-600 dark:text-brand-200 link-draw underline-offset-4"
              >
                политики обработки персональных данных
              </Link>
              .
            </span>
          </label>
          {errors.consent ? (
            <p id="lead-consent-error" className="mt-2 text-sm text-red-700 dark:text-red-300">{errors.consent}</p>
          ) : null}
        </div>

        {status === 'failed' ? (
          /*
            Неудача показывается на месте, а не вместо формы: заполненные
            поля остаются. Изменённая версия требует отдельного подтверждения,
            а повтор неизменённой версии сохраняет ключ без гарантии exactly-once.
          */
          <div
            ref={failedRef}
            role="alert"
            tabIndex={-1}
            className="rounded-inset border border-red-300 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-900 dark:border-red-400 dark:bg-red-950/40 dark:text-red-200"
          >
            <p>{failure}</p>
            {pendingRetry !== null ? (
              <button type="button" disabled={sending} onClick={() => { void submit(pendingRetry); }} className="mt-3 font-medium link-draw underline-offset-4">
                Всё равно отправить новую заявку
              </button>
            ) : null}
            <p className="mt-2">
              <a
                href={contacts.phone.href}
                data-goal="click_phone"
                className="font-medium link-draw underline-offset-4"
              >
                {contacts.phone.display}
              </a>
              {' · '}
              <a
                href={contacts.social.max}
                target="_blank"
                rel="noopener noreferrer"
                data-goal="click_max_booking"
                className="font-medium link-draw underline-offset-4"
              >
                MAX
              </a>
              {' · '}
              <a
                href={contacts.social.telegramBooking}
                target="_blank"
                rel="noopener noreferrer"
                data-goal="click_telegram_booking"
                className="font-medium link-draw underline-offset-4"
              >
                Telegram
              </a>
            </p>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={sending}
          aria-busy={sending}
          className={buttonClass('primary', 'lg', 'w-full sm:w-auto disabled:opacity-70')}
        >
          {sending ? 'Отправляем…' : 'Отправить заявку'}
        </button>

        {/*
          26 октября 2026 владелец подтвердил: заявки разбирает администратор,
          а не тренер, и обещание ответить в тот же день выполняется. Раньше
          здесь стояло «уходит прямо тренеру» — это не так, а родитель, читая
          такое, ждёт звонка от человека, который в это время ведёт группу.
          Часы берутся из contacts, чтобы не разойтись с подвалом и FAQ.
        */}
        <p className="text-sm leading-relaxed text-ink-muted">
          Заявку получает администратор и перезванивает в тот же день,{' '}
          {contacts.workingHours.display.toLowerCase()}; если заявка пришла
          позже — на следующее утро.
        </p>
      </fieldset>
    </form>
  );
}

/* lead-chat.js: 4-question lead chat, sends the answers to a webhook as JSON.
   Use: <script src=".../lead-chat.js" data-webhook="https://..." defer></script>
   Optional data-analytics="https://...": the chat funnel goes there (the page analytics webhook) as
   widget_action events, never the answers themselves:
     step_N / chat_answer              question N answered (button or Enter)
     step_4 / chat_contact_name_only   last question answered with a name only, the chat asks for a contact
     step_4 / chat_contact_retry       still no contact, or an email typo: the hint is shown
     step_N / chat_restart             "Start over" after N answers
     step_N / chat_closed              chat closed while questions were still open (N answers so far)
     lead-chat / chat_submitted        the lead webhook answered OK (once per lead, also after Try again)
     lead-chat / chat_failed           sending failed
   Styles come from lead-chat.css next to this file. */
(() => {
  const script = document.currentScript;
  const webhook = script && script.dataset.webhook;
  if (!webhook) {
    console.warn('lead-chat: add data-webhook to the script tag');
    return;
  }

  const analytics = script.dataset.analytics || ''; // optional, see the header

  const TIMEOUT = 15000; // ms before a silent webhook counts as failed
  const MAX_LENGTH = 1000;
  const FALLBACK = '#mail'; // contact form section, offered when sending fails
  const FIELDS = ['task', 'current_state', 'timeline', 'contact']; // one per question, in order
  // The last answer must hold an email, a Telegram (@name or t.me/name) or a phone number, not only a name.
  const REACHABLE = /[^\s@]+@[^\s@]+\.[^\s@]{2,}|(^|[^\w@.-])@[a-z]\w{3,}|t\.me\/\w{4,}|\d([\s().-]*\d){6,}/i;
  const EMAIL_TYPO = /[^\s@]@/; // something@…, but REACHABLE did not accept it: ihor@gmailcom

  const TEXT = {
    en: {
      open: 'Open project chat',
      close: 'Close chat',
      restart: 'Start over',
      title: 'Let’s talk about your project',
      step: 'Question',
      placeholder: 'Type your answer',
      contactPlaceholder: 'Name, email or Telegram',
      noContact: 'Almost done! I also need a way to reach you: an email, or a Telegram username starting with @.',
      contactHint: 'For example: name@gmail.com or @username',
      emailTypo: 'There seems to be a typo in the email. Please check it: it should look like name@gmail.com.',
      send: 'Send',
      sending: 'Sending your details…',
      success: 'Got it, thank you! I’ll look through the details and get back to you soon.',
      error: 'Your message didn’t go through. Please try again, or use the contact form.',
      retry: 'Try again',
      form: 'Contact form',
      questions: [
        'Hi! Tell me what you’re looking to do — build a new website, update or fix an existing one, or automate workflows to save time, grow sales, and keep clients engaged?',
        'What do you already have in place right now (like a website, designs, website copy, or tools you already use), or are we starting from scratch?',
        'Do you have a target timeline or deadline in mind?',
        'Thanks! Leave your name and the best way to reach you (email or Telegram) — I’ll review your details and get back to you.',
      ],
    },
    uk: {
      open: 'Відкрити чат про проєкт',
      close: 'Закрити чат',
      restart: 'Почати спочатку',
      title: 'Поговорімо про ваш проєкт',
      step: 'Питання',
      placeholder: 'Напишіть відповідь',
      contactPlaceholder: 'Ім’я, email або Telegram',
      noContact: 'Майже готово! Потрібен ще контакт, щоб я могла відповісти: email або нік у Telegram, що починається з @.',
      contactHint: 'Наприклад: name@gmail.com або @username',
      emailTypo: 'Здається, в email є помилка. Перевірте, будь ласка: він має виглядати як name@gmail.com.',
      send: 'Надіслати',
      sending: 'Надсилаю…',
      success: 'Готово, дякую! Перегляну деталі й незабаром зв’яжуся з вами.',
      error: 'Повідомлення не надіслалося. Спробуйте ще раз або скористайтеся формою на сайті.',
      retry: 'Спробувати ще раз',
      form: 'Контактна форма',
      questions: [
        'Вітаю! Розкажіть, що плануєте зробити — створити новий сайт, оновити чи допрацювати поточний, чи автоматизувати процеси, щоб економити час, збільшувати продажі й утримувати клієнтів?',
        'Що вже є зараз (наприклад, сайт, макети, тексти для сайту чи сервіси, якими користуєтеся), чи починаємо з нуля?',
        'Чи є бажані терміни або дедлайн?',
        'Дякую! Залиште своє ім’я та зручний контакт (email або Telegram) — перегляну деталі й зв’яжуся з вами.',
      ],
    },
  };

  const ICON = {
    chat: '<path d="M4 5.5h16v11H10l-4.5 3.5v-3.5H4z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    restart: '<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  };

  // Ukrainian: <html lang="uk"> (Webflow Localization sets it) or a /uk/ (/ua/) first URL segment. Otherwise English.
  const detectLang = () =>
    /^uk\b/i.test(document.documentElement.lang) || /^\/(uk|ua)(\/|$)/i.test(location.pathname) ? 'uk' : 'en';

  let lang = detectLang();
  let status = 'asking'; // asking | sending | done | failed
  let answers = {};
  let leadTracked = false; // chat_submitted goes once per lead
  let name = ''; // the last question answered without a contact: sent together with the contact
  let hint = ''; // TEXT key of the error under the field
  let payload = null; // kept for a retry
  let translated = []; // [element, (texts) => string]: rewritten when the page language changes

  const make = (tag, cls, attrs = {}) => {
    const el = document.createElement(tag);
    if (cls) el.className = 'lead-chat_' + cls;
    for (const name in attrs) el.setAttribute(name, attrs[name]);
    return el;
  };
  const iconButton = (cls, icon, type = 'button') => {
    const el = make('button', cls, { type });
    el.innerHTML = `<span class="lead-chat_icon"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg></span>`;
    return el;
  };
  const say = (el, text) => {
    translated.push([el, text]);
    el.textContent = text(TEXT[lang]);
    return el;
  };

  /* Markup */
  const root = document.createElement('div');
  root.className = 'lead-chat';
  const launcher = iconButton('launcher', 'chat');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.setAttribute('aria-controls', 'lead-chat-panel');

  const panel = make('div', 'panel', {
    id: 'lead-chat-panel', role: 'dialog', 'aria-labelledby': 'lead-chat-title', tabindex: '-1',
  });
  panel.hidden = true;
  const head = make('div', 'head');
  const heading = make('div', 'heading');
  const title = make('div', 'title', { id: 'lead-chat-title' });
  const progress = make('div', 'progress');
  heading.append(title, progress);
  const restart = iconButton('tool', 'restart');
  const close = iconButton('tool', 'close');
  head.append(heading, restart, close);

  const log = make('div', 'log', { role: 'log', 'aria-live': 'polite', tabindex: '0', 'aria-labelledby': 'lead-chat-title' });

  const form = make('form', 'form', { novalidate: '' });
  const input = make('textarea', 'input', { rows: '1', maxlength: MAX_LENGTH, name: 'answer', autocomplete: 'off' });
  const send = iconButton('send', 'send', 'submit');
  // Honeypot: people never see or reach it, bots that fill every field do. The webhook decides what to do with it.
  const trap = make('div', 'trap', { 'aria-hidden': 'true' });
  const honeypot = make('input', '', { type: 'text', name: 'website_honeypot', tabindex: '-1', autocomplete: 'off' });
  trap.append(honeypot);
  const error = make('div', 'error', { id: 'lead-chat-error', role: 'alert' });
  input.setAttribute('aria-describedby', error.id);
  form.append(input, send, error, trap);
  panel.append(head, log, form);
  root.append(launcher, panel);

  /* Conversation */
  const step = () => Object.keys(answers).length;
  const toEnd = () => { log.scrollTop = log.scrollHeight; };
  const bubble = (from, text) => {
    const el = make('div', 'message', { 'data-from': from });
    if (typeof text === 'function') say(el, text);
    else el.textContent = text;
    log.append(el);
    toEnd();
    return el;
  };
  const ask = () => {
    const i = step();
    bubble('site', (t) => t.questions[i]);
  };
  const resize = () => {
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
  };

  const sync = () => {
    const t = TEXT[lang];
    const n = Math.min(step() + 1, FIELDS.length);
    const placeholder = n === FIELDS.length ? t.contactPlaceholder : t.placeholder;
    root.lang = lang;
    title.textContent = t.title;
    progress.textContent = `${t.step} ${n} / ${FIELDS.length}`;
    launcher.setAttribute('aria-label', t.open);
    close.setAttribute('aria-label', t.close);
    restart.setAttribute('aria-label', t.restart);
    send.setAttribute('aria-label', t.send);
    input.placeholder = placeholder;
    input.setAttribute('aria-label', placeholder);
    form.hidden = status !== 'asking';
    progress.hidden = status === 'done';
    restart.hidden = step() === 0 || status === 'sending'; // nothing to reset yet / the request is on its way
    send.disabled = !input.value.trim();
    error.hidden = !hint;
    error.textContent = hint && t[hint];
    input.setAttribute('aria-invalid', String(!!hint));
    translated.forEach(([el, text]) => { el.textContent = text(t); });
  };

  const reset = () => {
    status = 'asking';
    leadTracked = false;
    answers = {};
    name = '';
    hint = '';
    payload = null;
    translated = [];
    log.replaceChildren();
    form.reset();
    resize();
    ask();
    sync();
  };

  const actions = (...items) => {
    const row = make('div', 'actions');
    row.append(...items);
    log.append(row);
    toEnd();
    return row;
  };
  const textButton = (text, onClick) => {
    const el = say(make('button', 'action', { type: 'button' }), text);
    el.addEventListener('click', onClick);
    return el;
  };
  const restartAndFocus = () => {
    track('step_' + step(), 'chat_restart');
    reset();
    input.focus();
  };

  // Funnel events (see the header). Same ids, landing UTM / referrer and opt-out (?notrack) as the page
  // analytics script (sessionStorage pf_visitor_id / pf_session_id / pf_source, localStorage pf_notrack).
  // No lasting id: pf_visitor_id is per visit since analytics v9.
  const track = (elementId, text) => {
    if (!analytics || /bot|crawler|spider|headless/i.test(navigator.userAgent || '')) return;
    let sessionId = '', visitorId = '', source = {};
    try {
      if (localStorage.getItem('pf_notrack') === '1') return;
      sessionId = sessionStorage.getItem('pf_session_id') || '';
      visitorId = sessionStorage.getItem('pf_visitor_id') || '';
      source = JSON.parse(sessionStorage.getItem('pf_source') || 'null') || {};
    } catch (e) {}
    const body = JSON.stringify({
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      visitor_id: visitorId,
      utm_source: source.utm_source || '',
      utm_medium: source.utm_medium || '',
      utm_campaign: source.utm_campaign || '',
      referrer: source.referrer || document.referrer || '',
      page_path: window.location.pathname,
      element_id: elementId,
      element_text: text,
      href: '',
      scroll_depth: '',
      event_name: 'widget_action',
    });
    // One request at a time, shared with the page analytics script (window.__pfQueue): two events sent in
    // the same moment make two parallel n8n runs that write to the same sheet row, and one row is lost.
    // The next event waits for the answer to the previous one (at most 10 s).
    window.__pfQueue = (window.__pfQueue || Promise.resolve()).then(() => {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 10000);
      return fetch(analytics, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        signal: abort.signal,
        body,
      }).catch(() => {}).then(() => clearTimeout(timer));
    });
  };

  const submit = async () => {
    status = 'sending';
    const wait = bubble('site', (t) => t.sending);
    wait.dataset.state = 'sending';
    sync();
    panel.focus({ preventScroll: true }); // the input is hidden now, keep the keyboard inside the chat

    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT);
    let ok = false;
    try {
      const response = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: abort.signal,
      });
      ok = response.ok;
    } catch (e) {
      // Network, CORS or timeout: the visitor gets the same friendly message.
    }
    clearTimeout(timer);
    wait.remove();

    if (ok) {
      status = 'done';
      if (!leadTracked) {
        leadTracked = true;
        track('lead-chat', 'chat_submitted');
      }
      bubble('site', (t) => t.success);
      actions(textButton((t) => t.restart, restartAndFocus));
    } else {
      status = 'failed';
      track('lead-chat', 'chat_failed');
      const message = bubble('site', (t) => t.error);
      message.dataset.state = 'error';
      const items = [textButton((t) => t.retry, () => {
        message.remove();
        row.remove();
        submit();
      })];
      if (document.querySelector(FALLBACK)) {
        const link = say(make('a', 'action', { href: FALLBACK }), (t) => t.form);
        link.addEventListener('click', () => toggle(false));
        items.push(link);
      }
      const row = actions(...items);
    }
    sync();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = input.value.trim();
    if (!value || status !== 'asking') return;
    const isContact = step() === FIELDS.length - 1;
    if (isContact && !REACHABLE.test(value)) {
      const typo = EMAIL_TYPO.test(value);
      if (typo || name) {
        hint = typo ? 'emailTypo' : 'contactHint'; // the text stays in the field, the chat doesn't grow
        track('step_' + FIELDS.length, 'chat_contact_retry');
        sync();
        toEnd(); // the hint makes the log shorter
        return;
      }
      name = value; // asked for a contact in the chat only once
    }
    bubble('visitor', value);
    input.value = '';
    resize();
    if (isContact && name === value) {
      track('step_' + FIELDS.length, 'chat_contact_name_only');
      bubble('site', (t) => t.noContact);
      sync();
      return;
    }
    answers[FIELDS[step()]] = isContact && name ? `${name}, ${value}` : value;
    track('step_' + step(), 'chat_answer');
    if (step() < FIELDS.length) {
      ask();
      sync();
      return;
    }
    payload = { lang, ...answers, website_honeypot: honeypot.value };
    submit();
  });
  input.addEventListener('input', () => {
    resize();
    hint = '';
    sync();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return; // Shift + Enter: a new line
    e.preventDefault();
    form.requestSubmit();
  });

  /* Open / close */
  const toggle = (open, returnFocus) => {
    if (!open && !panel.hidden && status === 'asking') track('step_' + step(), 'chat_closed');
    panel.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded', String(open));
    if (open) {
      resize();
      toEnd();
      // On touch the keyboard would cover the first question, so only the panel gets focus.
      const target = status === 'asking' && matchMedia('(hover: hover)').matches ? input : panel;
      target.focus({ preventScroll: true });
    } else if (returnFocus) {
      launcher.focus({ preventScroll: true });
    }
  };
  launcher.addEventListener('click', () => toggle(true));
  close.addEventListener('click', () => toggle(false, true));
  restart.addEventListener('click', restartAndFocus);
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) toggle(false, true);
  });

  // Keep the panel above the on-screen keyboard.
  const view = window.visualViewport;
  if (view) {
    const place = () => {
      const covered = view.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - view.height - view.offsetTop);
      root.style.setProperty('--lead-chat-keyboard', covered + 'px');
    };
    view.addEventListener('resize', place);
    view.addEventListener('scroll', place);
  }

  // A language switch without a page load.
  new MutationObserver(() => {
    lang = detectLang();
    sync();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  // Show the widget only once its styles are in.
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('lead-chat.css', script.src).href;
  css.addEventListener('load', () => {
    reset();
    document.body.append(root);
  });
  document.head.append(css);
})();

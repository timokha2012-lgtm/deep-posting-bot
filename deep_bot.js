// Глубокий пост 10:00 и вечерний интерактив 18:00 для «Восстановление личности» (@Helpforaddicts)
const https = require('https');

const TG_TOKEN = process.env.TG_TOKEN;
const AI_API_KEY = process.env.AI_COMPAT_API_KEY || process.env.VSEGPT_API_KEY;
const AI_BASE_URL = (process.env.AI_COMPAT_BASE_URL || 'https://api.vsegpt.ru/v1').replace(/\/+$/, '');
const AI_MODEL = process.env.AI_COMPAT_MODEL || process.env.VSEGPT_MODEL || 'openai/gpt-4.1-mini';
const CHANNELS = (process.env.CHANNELS || '@Helpforaddicts').split(',').map(s => s.trim());
const FEED_CHANNEL = 'vl';

// Нумерация #деньN сохранена: 16.04.2026 был день 76
function getDayNumber() {
  return 76 + Math.floor((getMoscowNow() - new Date('2026-04-16T00:00:00')) / 86400000);
}

// Темы глубокого поста — не ярлыки («контроль»), а противоречие, в котором человек живёт
const TOPICS = [
  'злость, которую ты называешь смирением',
  'ты называешь любовью то, что на самом деле страх быть оставленным',
  'ты давно не врёшь другим — только себе',
  'стыд не за поступок, а за то, что ты вообще есть',
  'ты просишь у Бога чуда, чтобы не просить прощения у людей',
  'старая рана открывается не от удара, а от похожего тона голоса',
  'ты держишь семью — и семья держится на твоём страхе',
  'помогать другим проще, чем посмотреть на себя',
  'ты не можешь отдыхать, потому что покой похож на пустоту',
  'обида на отца, которую ты повторяешь со своими детьми',
  'ты веришь в прощение для всех, кроме себя',
  'ты выжил, но так и не разрешил себе радоваться',
  'ты молчишь «ради мира», а мира нет',
  'быть нужным стало важнее, чем быть живым',
  'ты живёшь в режиме «пережить», а не «жить»',
  'вся твоя жизнь выстроена так, чтобы не встретиться с одним чувством',
  'ты контролируешь других, чтобы не чувствовать собственный хаос',
  'ты ищешь человека, который тебя спасёт, и снова выбираешь того, кого надо спасать',
  'вина удобнее ответственности: можно страдать и ничего не менять',
  'ты хочешь, чтобы тебя поняли, но никому ничего не рассказываешь',
  'религиозность как способ не встречаться с Богом',
  'ты ненавидишь в других то, что прячешь в себе',
  'одиночество, которое ты сам себе устроил, чтобы никто не ранил',
  'ты ждёшь, когда станет не страшно, чтобы начать',
  'старая жизнь убивала, но была понятной',
  'ты требуешь от себя идеальности и поэтому не делаешь ничего',
  'прощение — не чувство, а решение, которое болит',
  'мать, которая «всё для тебя», и цена этого «всё»',
  'ты путаешь интенсивность с любовью',
  'ты боишься не перемен, а того, что без старой боли ты — никто',
];

// Линза меняется по дням — чтобы посты не были на одно лицо
const LENSES = {
  1: 'МЕХАНИЗМ: разбери по шагам, как это устроено внутри — что человек чувствует, что себе говорит, что делает, что получает взамен. Как будто показываешь часовой механизм под стеклом.',
  2: 'БИБЛЕЙСКАЯ СЦЕНА: одна сцена из Писания, в которой видна эта же ловушка (Иаков, Давид, Пётр, блудный сын и его старший брат, Иона, Марфа, Саул и др. — выбери неочевидно). Сначала человек сегодня, сцена — с третьего абзаца. Не пересказ, а одна деталь, которая бьёт. Без номеров глав.',
  3: 'СЕМЬЯ И КОРНИ: откуда это пришло — из какой семьи, какой роли, какого правила «у нас так не принято». Без обвинения родителей, но и без их оправдания.',
  4: 'ПАРАДОКС: построй пост вокруг парадокса — то, что кажется силой, оказывается слабостью, и наоборот. Покажи, почему очевидное решение делает только хуже.',
  5: 'ТЕЛО И БУДНИ: через тело и бытовые мелочи — как это видно в том, как человек ест, спит, держит телефон, говорит с кассиршей. Психология через конкретику.',
  6: 'ВЕРА БЕЗ ГЛЯНЦА: где здесь Бог — не как утешение, а как правда. Грех как промах мимо цели, благодать как то, что не заработать. Честно о том, где религиозность становится укрытием.',
  0: 'ВЫХОД: как выглядит первый реальный шаг из этой ловушки — не лозунг, а что конкретно делают люди, у которых получилось. Что будет мешать и как это пережить.',
};

const BANNED = [
  'У тебя все получится', 'главное верь', 'ты не один', 'ты не одна', 'это нормально',
  'маленькими шагами', 'путь к себе', 'важно помнить', 'важно понимать', 'Бог тебя любит',
  'всё будет хорошо', 'правда в том, что', 'дай себе время', 'ты достоин', 'и это нормально',
  'А ты узнал себя?', 'Узнаёшь себя?', 'Напиши в комментариях',
];

const SYSTEM = `Ты пишешь глубокие посты для Telegram-канала «Восстановление личности» Дмитрия Петрова — психолога и магистра богословия. Это канал библейской психологии: травмы, повторяющиеся паттерны, душевная боль, вина, стыд и благодать. Он соединяет КПТ, логотерапию Франкла, теорию привязанности и Писание. Читатели: люди с душевными ранами, те, кто ходит по кругу в отношениях и в себе, верующие и ищущие, служители.

Зависимость здесь НЕ главная тема (для неё есть отдельный канал). Не своди пост к алкоголю, наркотикам, трезвости, срывам и реабилитации — пиши про человека, его раны и его отношения с собой, людьми и Богом.

Голос: умный друг, который сам через это прошёл. Говорит правду в глаза, но не добивает. Без проповеди, без утешительства, без психологических терминов в лоб.

Жёсткие правила:
- 180–260 слов. Абзацы по 1–3 предложения.
- Первая строка — удар: сцена, фраза человека или парадокс. Никаких вступлений.
- Одна мысль на весь пост, раскрытая в глубину, а не пять мыслей по верхам.
- Конкретика: действия, слова, детали. Не «ты чувствуешь стыд», а «ты не берёшь трубку, когда звонит брат».
- Не выдумывай реальных людей с именами и возрастом как «случай из практики». Можно: «ты», «на группе часто звучит…», библейские герои.
- Библия — только если работает на мысль: сцена или одно слово, не цитата для галочки. Цитату давай своими словами или точно, без номера главы.
- Ближе к концу — одно конкретное действие на сегодня.
- Последняя строка — вопрос, который нельзя отбить шуткой. Не «узнаёшь себя?», а вопрос про конкретный выбор.
- Без хэштегов, эмодзи, заголовков, markdown и звёздочек.
- Запрещено (и их перепевы): ${BANNED.join('; ')}.`;

function getMoscowNow() {
  const now = new Date();
  return new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 3 * 3600000);
}

function dayOfYear(d) {
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
}

function todayTopic() {
  // шаг 11 взаимно прост с 30 — темы идут вразнобой и не встают на ту же линзу неделями
  return TOPICS[(dayOfYear(getMoscowNow()) * 11) % TOPICS.length];
}

function apiRequest(hostname, path, data, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data);
    const req = https.request({
      hostname, path, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), ...extraHeaders },
      timeout: 60000,
    }, res => {
      res.setEncoding('utf8');
      let d = '';
      res.on('data', c => (d += c));
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { resolve({ error: d }); } });
    });
    req.on('timeout', () => req.destroy(new Error('таймаут запроса к ' + hostname)));
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Есть ли уже в публичной ленте канала пост, начинающийся с этого текста (защита от дубля при повторе)
function alreadyInChannel(channel, text) {
  return new Promise(resolve => {
    if (!channel.startsWith('@')) return resolve(false);
    const probe = String(text).replace(/\s+/g, ' ').trim().slice(0, 40);
    const req = https.get(`https://t.me/s/${channel.slice(1)}`, { timeout: 15000 }, res => {
      res.setEncoding('utf8');
      let d = '';
      res.on('data', c => (d += c));
      res.on('end', () => {
        const plain = d.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')
          .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          .replace(/\s+/g, ' ');
        resolve(plain.includes(probe));
      });
    });
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

// Отправка в Telegram с повтором при сетевом сбое (5, 15, 30 сек). Перед повтором проверяем ленту, чтобы не задублить.
async function telegramSend(method, payload, { channel, probeText } = {}) {
  const delays = [5000, 15000, 30000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await apiRequest('api.telegram.org', `/bot${TG_TOKEN}/${method}`, payload);
    } catch (e) {
      if (attempt >= delays.length) throw new Error(`Telegram ${method}: ${e.message || e.code || 'сетевая ошибка'}`);
      console.warn(`Telegram ${method}: ${e.message || e.code || 'сетевая ошибка'}. Повтор через ${delays[attempt] / 1000} сек.`);
      await sleep(delays[attempt]);
      if (channel && probeText) {
        const seen = await alreadyInChannel(channel, probeText);
        if (seen === true) { console.warn(`Пост уже есть в ${channel}, повтор не нужен.`); return { ok: true, assumed: true }; }
        if (seen === null) throw new Error(`Telegram ${method}: сбой сети, лента ${channel} недоступна для проверки — повтор отменён, чтобы не задублить`);
      }
    }
  }
}

async function notifyOwner(text) {
  if (!OWNER_CHAT_ID) return;
  try {
    await telegramSend('sendMessage', { chat_id: OWNER_CHAT_ID, text });
  } catch (e) { console.error('Не удалось уведомить владельца:', e.message); }
}

async function generateText(userPrompt, maxTokens) {
  if (!AI_API_KEY) throw new Error('AI_COMPAT_API_KEY не задан в Railway');
  const endpoint = new URL(AI_BASE_URL + '/chat/completions');
  const retryDelays = [2000, 5000, 10000, 20000];
  let r;
  for (let attempt = 0; ; attempt++) {
    r = await apiRequest(endpoint.hostname, endpoint.pathname + endpoint.search, {
      model: AI_MODEL, max_tokens: maxTokens, temperature: 0.8,
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: userPrompt }],
    }, { Authorization: `Bearer ${AI_API_KEY}` });

    const isRateLimit = r && r.error && Number(r.error.code) === 429;
    if (!isRateLimit || attempt >= retryDelays.length) break;
    const delay = retryDelays[attempt];
    console.warn(`VseGPT временно ограничил запрос. Повтор через ${delay / 1000} сек.`);
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  if (r.error || !r.choices || !r.choices[0]) throw new Error('VseGPT API error: ' + JSON.stringify(r).slice(0, 400));
  const text = String(r.choices[0].message && r.choices[0].message.content || '').trim();
  if (!text) throw new Error('VseGPT вернул пустой текст');
  return text.replace(/\*\*/g, '').replace(/#\S+/g, '').trim();
}

// ─────────── ТЕМЫ НЕДЕЛИ ИЗ ПРОГРАММЫ (одобренные в админке) ───────────
// Если FEED_URL и FEED_KEY не заданы — бот работает по своему списку тем, как раньше.
const http = require('http');
const FEED_URL = (process.env.FEED_URL || '').replace(/\/$/, '');   // напр. http://194.67.74.45
const FEED_KEY = process.env.FEED_KEY || '';
const OWNER_CHAT_ID = process.env.OWNER_CHAT_ID || '';              // куда слать копию для MAX

function feedRequest(method, path, data) {
  return new Promise(resolve => {
    if (!FEED_URL || !FEED_KEY) return resolve(null);
    const u = new URL(FEED_URL + path);
    const body = data ? JSON.stringify(data) : '';
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request({
      hostname: u.hostname, port: u.port || undefined, path: u.pathname + u.search, method,
      headers: { 'X-Feed-Key': FEED_KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      timeout: 15000,
    }, res => {
      res.setEncoding('utf8');
      let d = '';
      res.on('data', c => (d += c));
      res.on('end', () => { try { resolve(res.statusCode === 200 ? JSON.parse(d) : null); } catch (e) { resolve(null); } });
    });
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', e => { console.error('Лента тем недоступна:', e.message); resolve(null); });
    if (body) req.write(body);
    req.end();
  });
}

// Берёт следующую одобренную тему для канала или null
async function nextFeedTopic() {
  const r = await feedRequest('GET', `/api/content-feed/next?channel=${FEED_CHANNEL}`);
  return r && r.item ? r.item : null;
}

async function markFeedPublished(item, messageUrl) {
  if (!item) return;
  await feedRequest('POST', '/api/content-feed/published', {
    digestId: item.digestId, index: item.index, channel: FEED_CHANNEL, messageUrl: messageUrl || null,
  });
}

function feedPromptBlock(item) {
  return `Сегодня тема взята из того, что на этой неделе реально всплывало у людей в работе (обобщённо):
«${item.title}» — ${item.summary || ''}
${item.question ? 'Вопрос-крючок: ' + item.question : ''}
Бери только суть. Не цитируй людей, не упоминай программу, центр, резидентов, группу, консультанта; никаких биографических деталей (пол, возраст, сроки, роли вроде «жена», «девушка из программы»). Пиши так, чтобы в этом узнал себя любой читатель канала, а не конкретный человек.`;
}

// Копия поста тебе в личку — для ручной вставки в MAX
async function sendMaxCopy(label, text) {
  if (!OWNER_CHAT_ID) return;
  await telegramSend('sendMessage', {
    chat_id: OWNER_CHAT_ID, text: `📋 Для MAX (${label}) — скопируй и вставь:\n\n${text}`,
  });
}

function postUrl(channel, result) {
  const id = result && result.result && result.result.message_id;
  return id && channel.startsWith('@') ? `https://t.me/${channel.slice(1)}/${id}` : null;
}

// Тема дня: если утром взяли тему недели — вечер идёт по ней же
let feedToday = null; // { day, item }
function currentTopic() {
  const d = dayOfYear(getMoscowNow());
  return feedToday && feedToday.day === d ? feedToday.item.title : todayTopic();
}

function tags(extra = '') {
  return `\n\n#восстановлениеличности #день${getDayNumber()}${extra}`;
}

async function morningPost() {
  const item = await nextFeedTopic();
  if (item) feedToday = { day: dayOfYear(getMoscowNow()), item };
  const topic = item ? item.title : todayTopic();
  const lens = LENSES[getMoscowNow().getDay()];
  const text = await generateText(`${item ? feedPromptBlock(item) + '\n\n' : ''}Тема: «${topic}».\nЛинза сегодня: ${lens}\n\nНапиши только текст поста.`, 1200);
  return { text: text + tags(), label: `утро${item ? ' [тема недели]' : ''} | ${topic}`, feedItem: item };
}

// Вечер: чётные дни — чек-лист, нечётные — опрос (настоящий Telegram-опрос)
async function eveningPost() {
  const topic = currentTopic();
  if (dayOfYear(getMoscowNow()) % 2 === 0) {
    const text = await generateText(
      `Вечерний ЧЕК-ЛИСТ по теме утра: «${topic}».
Формат: одна строка-заход, затем 7 пунктов с тире — каждый конкретное поведение, которое человек узнает за собой (не чувство, а поступок). Затем 2 предложения честного вывода: что значит, если совпало 4 и больше. Последней строкой — предложи написать номер пункта, который задел сильнее всего. 90–140 слов.`, 800);
    return { text: text + tags(' #чеклист'), label: `вечер чек-лист | ${topic}` };
  }
  const pollPrompt = `Вечерний ОПРОС по теме утра: «${topic}».
Заход должен быть законченным самостоятельным текстом: не ссылайся на утренний пост («утром мы говорили» и т.п.) — человек мог его не видеть. Одна острая мысль по теме, затем последней строкой — короткое приглашение ответить в опросе ниже (анонимно).
Верни строго JSON без пояснений: {"intro": "2–3 коротких абзаца захода, 60–100 слов, без вопроса опроса, последняя строка — приглашение ответить в опросе ниже", "question": "вопрос опроса до 250 символов", "options": ["5 вариантов, каждый до 90 символов, все честные, без одного правильного"]}`;
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const raw = await generateText(pollPrompt, 800);
      const json = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
      if (!json.intro || !json.question || !Array.isArray(json.options) || json.options.length < 2) throw new Error('в JSON опроса не хватает полей');
      return { text: json.intro + tags(' #опрос'), poll: json, label: `вечер опрос | ${topic}` };
    } catch (e) {
      lastErr = e;
      console.warn(`Опрос: ответ модели не разобран (${e.message}). Попытка ${attempt + 1} из 3.`);
    }
  }
  // Опрос не собрался — публикуем вечерний пост без опроса
  console.warn('Опрос не собрался, публикую вечерний пост без опроса:', lastErr && lastErr.message);
  const text = await generateText(
    `Вечерний пост по теме утра: «${topic}».\nЗаконченный самостоятельный текст, не ссылайся на утренний пост. Одна острая мысль по теме, 60–100 слов, последней строкой — один честный вопрос читателю.`, 800);
  return { text: text + tags(), label: `вечер без опроса | ${topic}` };
}

async function publish(kind, { dryRun = false } = {}) {
  try {
    const post = kind === 'morning' ? await morningPost() : await eveningPost();
    console.log(`[${post.label}]\n---\n${post.text}${post.poll ? '\nОПРОС: ' + post.poll.question + '\n- ' + post.poll.options.join('\n- ') : ''}\n---`);
    if (dryRun) return;
    let url = null;
    for (const ch of CHANNELS) {
      const r = await telegramSend('sendMessage', { chat_id: ch, text: post.text }, { channel: ch, probeText: post.text });
      console.log(r.ok ? `✅ ${ch}` : `❌ ${ch}: ${r.description}`);
      if (r.ok && !url) url = postUrl(ch, r);
      if (post.poll) {
        const p = await telegramSend('sendPoll', {
          chat_id: ch, question: post.poll.question.slice(0, 300),
          options: post.poll.options.slice(0, 10).map(o => ({ text: String(o).slice(0, 100) })), is_anonymous: true,
        });
        console.log(p.ok ? `✅ опрос ${ch}` : `❌ опрос ${ch}: ${p.description}`);
        if (!p.ok) await notifyOwner(`⚠️ Опрос (${post.label}) в ${ch} не опубликован: ${String(p.description || '').slice(0, 300)}`);
      }
    }
    if (url) {
      if (post.feedItem) await markFeedPublished(post.feedItem, url);
      const maxText = post.poll ? `${post.text}\n\nОПРОС: ${post.poll.question}\n— ${post.poll.options.join('\n— ')}` : post.text;
      try { await sendMaxCopy('Восстановление личности', maxText); }
      catch (e) { console.error('Копия для MAX не отправлена:', e.message); }
    }
  } catch (e) {
    console.error('Ошибка:', e.message);
    await notifyOwner(`⚠️ Пост ${kind === 'morning' ? '10:00' : '18:00'} в ${CHANNELS.join(', ')} не опубликован: ${String(e.message || e).slice(0, 300)}`);
  }
}

function scheduleAt(hour, kind) {
  const m = getMoscowNow();
  const next = new Date(m);
  next.setHours(hour, 0, 0, 0);
  if (m >= next) next.setDate(next.getDate() + 1);
  console.log(`${kind}: через ${Math.round((next - m) / 60000)} мин`);
  setTimeout(async () => { await publish(kind); scheduleAt(hour, kind); }, next - m);
}

if (process.argv.includes('--dry-morning')) publish('morning', { dryRun: true });
else if (process.argv.includes('--dry-evening')) publish('evening', { dryRun: true });
else {
  console.log(`🤖 Бот глубокого постинга запущен → ${CHANNELS.join(', ')}`);
  scheduleAt(10, 'morning');
  scheduleAt(18, 'evening');
  if (process.argv.includes('--test-morning')) publish('morning');
  if (process.argv.includes('--test-evening')) publish('evening');
}

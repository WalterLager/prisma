// Автономный бот-модератор Prisma (Node.js 20+, без внешних зависимостей)
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_ID = String(process.env.ADMIN_CHAT_ID || '');
const GH_TOKEN = process.env.GITHUB_TOKEN;
const GH_REPO = process.env.GITHUB_REPO || 'WalterLager/prisma';

if (!BOT_TOKEN || !GH_TOKEN || !ADMIN_ID) {
  console.error('Задай переменные: TELEGRAM_BOT_TOKEN, ADMIN_CHAT_ID, GITHUB_TOKEN');
  process.exit(1);
}

const TG_API = 'https://' + 'api.telegram.org/bot' + BOT_TOKEN;
const GH_API = 'https://api.github.' + 'com/repos/' + GH_REPO + '/contents/';

let offset = 0;

async function tgCall(method, body) {
  const res = await fetch(`${TG_API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res.json();
}

// Загрузка или обновление файла в GitHub от твоего имени
async function publishToGitHub(slug, markdownContent, authorTag) {
  const filePath = `content/community/${slug}.md`;
  const url = `${GH_API}${filePath}`;
  const headers = {
    Authorization: `Bearer ${GH_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Prisma-AutoBot'
  };

  let sha;
  const check = await fetch(url, { headers });
  if (check.ok) {
    const existing = await check.json();
    sha = existing.sha;
  }

  const putRes = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `feat(community): автопубликация ${slug} от ${authorTag}`,
      content: Buffer.from(markdownContent, 'utf8').toString('base64'),
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    const err = await putRes.text();
    throw new Error(`GitHub PUT error: ${err}`);
  }
}

// Удаление статьи из GitHub (ищет в content/community/ или по полному пути)
async function deleteFromGitHub(slugOrPath) {
  const clean = slugOrPath.replace(/[^a-zA-Z0-9_/-]/g, '');
  const filePath = clean.includes('/') ? `${clean}.md` : `content/community/${clean}.md`;
  const url = `${GH_API}${filePath}`;
  const headers = {
    Authorization: `Bearer ${GH_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Prisma-AutoBot'
  };

  const check = await fetch(url, { headers });
  if (!check.ok) return false;
  const existing = await check.json();

  const delRes = await fetch(url, {
    method: 'DELETE',
    headers,
    body: JSON.stringify({
      message: `chore(moderation): удаление ${filePath}`,
      sha: existing.sha
    })
  });
  return delRes.ok;
}

function extractSlug(md) {
  const titleMatch = md.match(/^title:\s*["']?(.+?)["']?\s*$/m);
  const rawTitle = titleMatch ? titleMatch[1] : `post-${Date.now()}`;
  const translitMap = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ы:'y',э:'e',ю:'yu',я:'ya' };
  const latin = rawTitle.toLowerCase().split('').map((c) => translitMap[c] || c).join('');
  return latin.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || `post-${Date.now()}`;
}

async function handleUpdate(upd) {
  const msg = upd.message;
  if (!msg) return;
  const chatId = String(msg.chat.id);
  const text = (msg.text || msg.caption || '').trim();
  const sender = msg.from?.username ? `@${msg.from.username}` : `id:${chatId}`;

  // 1. Админ-команда удаления: /del_slug или /delete slug
  if (chatId === ADMIN_ID && (text.startsWith('/del_') || text.startsWith('/delete '))) {
    const target = text.startsWith('/del_') ? text.slice(5).trim() : text.slice(8).trim();
    const ok = await deleteFromGitHub(target);
    await tgCall('sendMessage', {
      chat_id: ADMIN_ID,
      text: ok
        ? `🗑 Статья «${target}» удалена из репозитория. Сайт обновится через ~40 сек.`
        : `⚠️ Файл «${target}» не найден в content/community/.`
    });
    return;
  }

  // 2. Обработка жалобы от пользователя
  if (text.startsWith('🚨 ЖАЛОБА НА СТАТЬЮ PRISMA')) {
    const idMatch = text.match(/^ID:\s*(.+)$/m);
    const repId = idMatch ? idMatch[1].trim() : '';
    await tgCall('sendMessage', {
      chat_id: ADMIN_ID,
      text: `${text}\n\nОтправитель: ${sender}${repId ? `\nУдалить из сообщества: /del_${repId}` : ''}`
    });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '✅ Жалоба передана модератору. Спасибо за помощь в поддержании качества Prisma!'
    });
    return;
  }

  // 3. Получение статьи (.md файл или вставленный текст с frontmatter ---)
  let rawMd = '';
  if (msg.document && msg.document.file_name?.endsWith('.md')) {
    const fileInfo = await tgCall('getFile', { file_id: msg.document.file_id });
    if (fileInfo.ok) {
      const fileUrl = 'https://' + 'api.telegram.org/file/bot' + BOT_TOKEN + '/' + fileInfo.result.file_path;
      const fileRes = await fetch(fileUrl);
      rawMd = await fileRes.text();
    }
  } else if (text.startsWith('---') && text.includes('title:')) {
    rawMd = text;
  }

  if (rawMd) {
    if (rawMd.length < 180 || !rawMd.includes('title:') || !rawMd.includes('subject:')) {
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: '⚠️ Конспект слишком короткий или не хватает полей title / subject. Собери статью через Конструктор на сайте Prisma.'
      });
      return;
    }

    const slug = extractSlug(rawMd);
    try {
      await publishToGitHub(slug, rawMd, sender);
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: `🚀 Статья принята и автоматически отправлена на публикацию!\nОна появится в общей базе Prisma примерно через 40 секунд.`
      });
      if (chatId !== ADMIN_ID) {
        await tgCall('sendMessage', {
          chat_id: ADMIN_ID,
          text: `📝 Автопубликация в Prisma!\nАвтор: ${sender}\nФайл: content/community/${slug}.md\n\nУдалить если дичь: /del_${slug}`
        });
      }
    } catch (err) {
      await tgCall('sendMessage', {
        chat_id: ADMIN_ID,
        text: `❌ Ошибка автопубликации (${slug}): ${err.message}`
      });
    }
    return;
  }

  // 4. Приветствие на /start
  if (text.startsWith('/start')) {
    const isReport = text.includes('report_');
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: isReport
        ? '📋 Текст жалобы уже скопирован в твой буфер обмена — просто вставь его сюда и отправь.'
        : '👋 Привет! Я бот базы знаний Prisma.\n\n• Отправь сюда готовый .md-файл (или вставь код из Конструктора) — я сразу опубликую статью на сайте.\n• Если нашёл ошибку — нажми «Пожаловаться» под статьёй на сайте и пришли текст сюда.'
    });
  }
}

async function poll() {
  console.log('Prisma AutoBot запущен...');
  while (true) {
    try {
      const data = await tgCall('getUpdates', { offset, timeout: 30 });
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          offset = upd.update_id + 1;
          await handleUpdate(upd);
        }
      }
    } catch (e) {
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

poll();

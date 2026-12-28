function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function extractSlug(md) {
  const titleMatch = md.match(/^title:\s*["']?(.+?)["']?\s*$/m);
  const rawTitle = titleMatch ? titleMatch[1] : `post-${Date.now()}`;
  const map = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ы:'y',э:'e',ю:'yu',я:'ya' };
  const latin = rawTitle.toLowerCase().split('').map((c) => map[c] || c).join('');
  return latin.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || `post-${Date.now()}`;
}

async function tgCall(token, method, body) {
  const url = 'https://api.telegram.' + 'org/bot' + token + '/' + method;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return res.json();
}

async function publishToGitHub(env, slug, markdownContent, authorTag) {
  const repo = env.GITHUB_REPO || 'WalterLager/prisma';
  const filePath = `content/community/${slug}.md`;
  const url = 'https://api.github.' + 'com/repos/' + repo + '/contents/' + filePath;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Prisma-Cloudflare-Worker'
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
      content: toBase64Utf8(markdownContent),
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    throw new Error(await putRes.text());
  }
}

async function deleteFromGitHub(env, slugOrPath) {
  const repo = env.GITHUB_REPO || 'WalterLager/prisma';
  const clean = slugOrPath.replace(/[^a-zA-Z0-9_/-]/g, '');
  const filePath = clean.includes('/') ? `${clean}.md` : `content/community/${clean}.md`;
  const url = 'https://api.github.' + 'com/repos/' + repo + '/contents/' + filePath;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Prisma-Cloudflare-Worker'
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

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('Prisma AutoBot Worker is active', { status: 200 });
    }

    const upd = await request.json().catch(() => null);
    const msg = upd?.message;
    if (!msg) return new Response('OK', { status: 200 });

    const token = env.TELEGRAM_BOT_TOKEN;
    const adminId = String(env.ADMIN_CHAT_ID || '');
    const chatId = String(msg.chat.id);
    const text = (msg.text || msg.caption || '').trim();
    const sender = msg.from?.username ? `@${msg.from.username}` : `id:${chatId}`;

    // 1. Удаление статьи админом (/del_slug)
    if (chatId === adminId && (text.startsWith('/del_') || text.startsWith('/delete '))) {
      const target = text.startsWith('/del_') ? text.slice(5).trim() : text.slice(8).trim();
      const ok = await deleteFromGitHub(env, target);
      await tgCall(token, 'sendMessage', {
        chat_id: adminId,
        text: ok
          ? `🗑 Статья «${target}» удалена из репозитория. Сайт обновится через ~40 сек.`
          : `⚠️ Файл «${target}» не найден в content/community/.`
      });
      return new Response('OK', { status: 200 });
    }

    // 2. Жалоба на статью
    if (text.startsWith('🚨 ЖАЛОБА НА СТАТЬЮ PRISMA')) {
      const idMatch = text.match(/^ID:\s*(.+)$/m);
      const repId = idMatch ? idMatch[1].trim() : '';
      await tgCall(token, 'sendMessage', {
        chat_id: adminId,
        text: `${text}\n\nОтправитель: ${sender}${repId ? `\nУдалить из сообщества: /del_${repId}` : ''}`
      });
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: '✅ Жалоба передана модератору. Спасибо за помощь!'
      });
      return new Response('OK', { status: 200 });
    }

    // 3. Приём .md файла или текста статьи с frontmatter
    let rawMd = '';
    if (msg.document && msg.document.file_name?.endsWith('.md')) {
      const fileInfo = await tgCall(token, 'getFile', { file_id: msg.document.file_id });
      if (fileInfo.ok) {
        const fileUrl = 'https://api.telegram.' + 'org/file/bot' + token + '/' + fileInfo.result.file_path;
        const fileRes = await fetch(fileUrl);
        rawMd = await fileRes.text();
      }
    } else if (text.startsWith('---') && text.includes('title:')) {
      rawMd = text;
    }

    if (rawMd) {
      if (rawMd.length < 180 || !rawMd.includes('title:') || !rawMd.includes('subject:')) {
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          text: '⚠️ Конспект слишком короткий или не хватает полей title / subject. Собери статью через Конструктор на сайте Prisma.'
        });
        return new Response('OK', { status: 200 });
      }

      const slug = extractSlug(rawMd);
      try {
        await publishToGitHub(env, slug, rawMd, sender);
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          text: '🚀 Статья принята и автоматически отправлена на публикацию! Она появится на сайте через ~40 секунд.'
        });
        if (chatId !== adminId) {
          await tgCall(token, 'sendMessage', {
            chat_id: adminId,
            text: `📝 Автопубликация в Prisma!\nАвтор: ${sender}\nФайл: content/community/${slug}.md\n\nУдалить если дичь: /del_${slug}`
          });
        }
      } catch (err) {
        await tgCall(token, 'sendMessage', {
          chat_id: adminId,
          text: `❌ Ошибка автопубликации (${slug}): ${err.message}`
        });
      }
      return new Response('OK', { status: 200 });
    }

    // 4. Приветствие /start
    if (text.startsWith('/start')) {
      const isReport = text.includes('report_');
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: isReport
          ? '📋 Текст жалобы уже скопирован в буфер обмена — просто вставь его сюда и отправь.'
          : '👋 Привет! Я бот базы знаний Prisma.\n\n• Отправь сюда готовый .md-файл (или вставь код из Конструктора) — я сразу опубликую статью на сайте.\n• Если нашёл ошибку — нажми «Пожаловаться» под статьёй и пришли текст сюда.'
      });
    }

    return new Response('OK', { status: 200 });
  }
};

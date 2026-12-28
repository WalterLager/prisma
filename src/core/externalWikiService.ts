export type ExternalSourceId = 'wiki-ru' | 'wiki-en' | 'wiki-es' | 'wikibooks-ru' | 'pubmed';

export interface ExternalSourceMeta {
  id: ExternalSourceId;
  label: string;
  badge: string;
  lang: string;
  defaultHost: string;
  defaultQuery: string;
  description: string;
}

export const EXTERNAL_SOURCES: ExternalSourceMeta[] = [
  {
    id: 'wiki-ru',
    label: 'Wikipedia (RU)',
    badge: 'RU',
    lang: 'ru',
    defaultHost: 'ru.wikipedia.' + 'org',
    defaultQuery: 'Квантовая механика',
    description: 'Академическая энциклопедия на русском языке'
  },
  {
    id: 'wiki-en',
    label: 'Wikipedia (EN)',
    badge: 'EN → RU',
    lang: 'en',
    defaultHost: 'en.wikipedia.' + 'org',
    defaultQuery: 'Artificial intelligence',
    description: 'Мировая база знаний: карточки и статьи автоматически переводятся на русский'
  },
  {
    id: 'wiki-es',
    label: 'Wikipedia (ES)',
    badge: 'ES → RU',
    lang: 'es',
    defaultHost: 'es.wikipedia.' + 'org',
    defaultQuery: 'Historia de la ciencia',
    description: 'Испаноязычная энциклопедия с автоматическим переводом карточек и статей на русский'
  },
  {
    id: 'wikibooks-ru',
    label: 'Wikibooks (Учебники)',
    badge: 'DOCS',
    lang: 'ru',
    defaultHost: 'ru.wikibooks.' + 'org',
    defaultQuery: 'Программирование',
    description: 'Открытые учебные пособия и справочники сообщества'
  },
  {
    id: 'pubmed',
    label: 'PubMed / Europe PMC',
    badge: 'MED → RU',
    lang: 'en',
    defaultHost: 'www.ebi.ac.' + 'uk',
    defaultQuery: 'neuroplasticity exercise sleep',
    description: 'Мировая база клинических и спортивно-медицинских исследований с автопереводом на русский'
  }
];

export interface ExternalSearchHit {
  title: string;
  originalTitle: string;
  snippet: string;
  pageid: string | number;
  metaLine?: string;
  thumbnail?: string;
}

export interface ExternalSearchResponse {
  hits: ExternalSearchHit[];
  nextOffset: number | null;
  totalHits: number;
  effectiveQuery: string;
}

export interface ExternalArticleData {
  title: string;
  html: string;
  sourceUrl: string;
  lang: string;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function translateShortPhrase(text: string, sourceLang: string, targetLang: string): Promise<string> {
  if (!text.trim() || sourceLang === targetLang) return text;
  const apiHost = 'translate.googleapis.' + 'com';
  try {
    const url = `https://${apiHost}/translate_a/single?client=gtx&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetchWithTimeout(url, 4500);
    if (!res.ok) return text;
    const json = await res.json();
    const translated = Array.isArray(json?.[0])
      ? json[0].map((chunk: any) => chunk?.[0] || '').join('')
      : '';
    return translated.trim() || text;
  } catch {
    return text;
  }
}

// Быстрый пакетный перевод массива строк через маркеры [[P0]], [[P1]]...
async function translateStringArrayBatch(items: string[], sourceLang: string, targetLang: string): Promise<string[]> {
  if (sourceLang === targetLang || items.length === 0) return items;
  const apiHost = 'translate.googleapis.' + 'com';

  const batches: { startIdx: number; chunk: string[] }[] = [];
  let current: string[] = [];
  let currentLen = 0;
  let startIdx = 0;

  items.forEach((raw, idx) => {
    const clean = raw.replace(/\s+/g, ' ').trim();
    if (currentLen + clean.length > 1750 && current.length > 0) {
      batches.push({ startIdx, chunk: current });
      current = [];
      currentLen = 0;
      startIdx = idx;
    }
    current.push(clean);
    currentLen += clean.length + 12;
  });
  if (current.length > 0) {
    batches.push({ startIdx, chunk: current });
  }

  const output = [...items];

  await Promise.all(
    batches.map(async (b) => {
      const joined = b.chunk.map((str, i) => `[[P${i}]] ${str}`).join('\n');
      try {
        const url = `https://${apiHost}/translate_a/single?client=gtx&sl=${encodeURIComponent(sourceLang)}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(joined)}`;
        const res = await fetchWithTimeout(url, 6000);
        if (!res.ok) return;
        const json = await res.json();
        const fullText = Array.isArray(json?.[0])
          ? json[0].map((part: any) => part?.[0] || '').join('')
          : '';

        const regex = /\[\[\s*P(\d+)\s*\]\]\s*([\s\S]*?)(?=(?:\[\[\s*P\d+\s*\]\]|$))/g;
        let match;
        while ((match = regex.exec(fullText)) !== null) {
          const localIdx = parseInt(match[1], 10);
          const val = match[2].trim();
          if (!Number.isNaN(localIdx) && val && b.startIdx + localIdx < output.length) {
            output[b.startIdx + localIdx] = val;
          }
        }
      } catch {
        // Оставляем оригинал при сбое сети
      }
    })
  );

  return output;
}

async function fetchMediaWikiJson(targetUrl: string): Promise<any> {
  const cacheKey = `prisma_mw_${targetUrl}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch {}

  const res = await fetchWithTimeout(targetUrl, 6000);
  if (!res.ok) throw new Error('Ошибка ответа сервера энциклопедии');
  const data = await res.json();

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(data));
  } catch {}

  return data;
}

const pubmedRecordCache = new Map<string, any>();

export async function searchExternalWiki(
  sourceId: ExternalSourceId,
  query: string,
  offset = 0
): Promise<ExternalSearchResponse> {
  const meta = EXTERNAL_SOURCES.find((s) => s.id === sourceId) || EXTERNAL_SOURCES[0];
  const rawTerm = query.trim() || meta.defaultQuery;
  const hasCyrillic = /[а-яё]/i.test(rawTerm);

  let effectiveQuery = rawTerm;
  if (hasCyrillic && meta.lang !== 'ru') {
    effectiveQuery = await translateShortPhrase(effectiveQuery, 'ru', meta.lang);
  }

  let rawHits: ExternalSearchHit[] = [];
  let nextOffset: number | null = null;
  let totalHits = 0;

  if (sourceId === 'pubmed') {
    const page = Math.floor(offset / 16) + 1;
    const epHost = 'www.ebi.ac.' + 'uk';
    const url = `https://${epHost}/europepmc/webservices/rest/search?query=${encodeURIComponent(effectiveQuery)}&resultType=core&pageSize=16&page=${page}&format=json`;
    const res = await fetchWithTimeout(url, 6500);
    if (!res.ok) throw new Error('Ошибка ответа научной базы PubMed / Europe PMC');
    const data = await res.json();
    const results = data?.resultList?.result || [];
    totalHits = Number(data?.hitCount || results.length);

    rawHits = results.map((r: any, idx: number) => {
      const uid = String(r.pmid || r.id || `${page}_${idx}`);
      pubmedRecordCache.set(uid, r);
      const rawTitle = String(r.title || 'Без названия').replace(/<[^>]+>/g, '');
      const rawAbs = String(r.abstractText || 'Аннотация к этой публикации отсутствует в открытом индексе.').replace(/<[^>]+>/g, '');
      const journal = r.journalTitle ? `${r.journalTitle}, ` : '';
      const year = r.pubYear || '';
      return {
        title: rawTitle,
        originalTitle: rawTitle,
        snippet: rawAbs.slice(0, 220),
        pageid: uid,
        metaLine: `${journal}${year} • PMID: ${uid}`
      };
    });

    nextOffset = offset + rawHits.length < totalHits ? offset + 16 : null;
  } else {
    const apiBase = `https://${meta.defaultHost}/w/api.php`;
    const genUrl = `${apiBase}?action=query&generator=search&gsrsearch=${encodeURIComponent(effectiveQuery)}&gsrlimit=16&gsroffset=${offset}&prop=pageimages%7Cextracts&piprop=thumbnail&pithumbsize=480&exintro=1&explaintext=1&exchars=190&format=json&origin=*`;
    const data = await fetchMediaWikiJson(genUrl);
    const pagesObj = data?.query?.pages || {};
    const pagesList = Object.values(pagesObj).sort((a: any, b: any) => (a.index || 0) - (b.index || 0));

    if (pagesList.length > 0) {
      nextOffset = typeof data?.continue?.gsroffset === 'number' ? data.continue.gsroffset : null;
      totalHits = offset + pagesList.length + (nextOffset !== null ? 16 : 0);
      rawHits = pagesList.map((item: any) => ({
        title: item.title,
        originalTitle: item.title,
        snippet: String(item.extract || 'Открыть полный разбор статьи в журнальной вёрстке Prisma').replace(/<[^>]+>/g, ''),
        pageid: item.pageid,
        thumbnail: item.thumbnail?.source || undefined
      }));
    } else {
      const listUrl = `${apiBase}?action=query&list=search&srsearch=${encodeURIComponent(effectiveQuery)}&srlimit=16&sroffset=${offset}&format=json&origin=*`;
      const listData = await fetchMediaWikiJson(listUrl);
      const rawSearch = listData?.query?.search || [];
      nextOffset = typeof listData?.continue?.sroffset === 'number' ? listData.continue.sroffset : null;
      totalHits = Number(listData?.query?.searchinfo?.totalhits || rawSearch.length);
      rawHits = rawSearch.map((item: any) => ({
        title: item.title,
        originalTitle: item.title,
        snippet: String(item.snippet || 'Открыть материал в читалке Prisma').replace(/<[^>]+>/g, ''),
        pageid: item.pageid
      }));
    }
  }

  // Автоматически переводим заголовки и описания всех карточек на русский для иностранных баз
  if (meta.lang !== 'ru' && rawHits.length > 0) {
    const packed = rawHits.flatMap((h) => [h.originalTitle, h.snippet]);
    const translatedPacked = await translateStringArrayBatch(packed, meta.lang, 'ru');
    rawHits = rawHits.map((h, i) => ({
      ...h,
      title: translatedPacked[i * 2] || h.originalTitle,
      snippet: translatedPacked[i * 2 + 1] || h.snippet
    }));
  }

  return { hits: rawHits, nextOffset, totalHits, effectiveQuery };
}

function sanitizeWikiHtml(rawHtml: string, host: string): string {
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  const trashSelectors = [
    'script',
    'style',
    '.mw-editsection',
    '.reference',
    '.reflist',
    '.navbox',
    '.vertical-navbox',
    '.ambox',
    '.hatnote',
    '.infobox',
    '.toc',
    '.thumbcaption .magnify',
    'sup'
  ];
  trashSelectors.forEach((sel) => {
    doc.querySelectorAll(sel).forEach((el) => el.remove());
  });

  doc.querySelectorAll('table, thead, tbody, tr, th, td, div, span').forEach((el) => {
    el.removeAttribute('style');
    el.removeAttribute('bgcolor');
    el.removeAttribute('color');
    el.removeAttribute('border');
  });

  doc.querySelectorAll('table').forEach((tbl) => {
    const wrapper = doc.createElement('div');
    wrapper.className = 'wiki-table-wrap';
    tbl.parentNode?.insertBefore(wrapper, tbl);
    wrapper.appendChild(tbl);
  });

  doc.querySelectorAll('a').forEach((a) => {
    const span = doc.createElement('span');
    span.textContent = a.textContent || '';
    span.style.borderBottom = '1px dashed var(--border)';
    a.replaceWith(span);
  });

  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || img.getAttribute('data-src') || '';
    const w = parseInt(img.getAttribute('width') || '100', 10);
    if (!src || src.startsWith('data:image/gif') || w < 36) {
      img.remove();
      return;
    }
    const fullSrc = src.startsWith('//') ? `https:${src}` : src.startsWith('/') ? `https://${host}${src}` : src;
    img.setAttribute('src', fullSrc);
    img.removeAttribute('srcset');
    img.setAttribute('loading', 'lazy');
    img.setAttribute('onerror', "this.style.display='none'");
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    img.style.borderRadius = '12px';
    img.style.margin = '16px 0';
    img.style.display = 'block';
  });

  return doc.body.innerHTML;
}

export async function fetchExternalArticle(
  sourceId: ExternalSourceId,
  originalPageTitle: string,
  pageid?: string | number
): Promise<ExternalArticleData> {
  if (sourceId === 'pubmed') {
    let rec = pageid ? pubmedRecordCache.get(String(pageid)) : null;
    if (!rec) {
      const epHost = 'www.ebi.ac.' + 'uk';
      const url = `https://${epHost}/europepmc/webservices/rest/search?query=${encodeURIComponent(originalPageTitle)}&resultType=core&pageSize=1&format=json`;
      const res = await fetchWithTimeout(url, 6000);
      const data = await res.json();
      rec = data?.resultList?.result?.[0];
    }
    if (!rec) throw new Error('Исследование не найдено в базе PubMed');

    const title = String(rec.title || originalPageTitle).replace(/<[^>]+>/g, '');
    const authors = rec.authorString || 'Коллектив авторов';
    const journal = rec.journalTitle || 'Научное издание';
    const year = rec.pubYear || '';
    const pmid = rec.pmid || rec.id || '';
    const doi = rec.doi ? `DOI: ${rec.doi}` : '';
    const cleanAbstract = String(rec.abstractText || 'Полный текст аннотации недоступен.')
      .replace(/<h4>/gi, '<h3>')
      .replace(/<\/h4>/gi, '</h3>');

    const pmHost = 'pubmed.ncbi.nlm.nih.' + 'gov';
    const sourceUrl = pmid ? `https://${pmHost}/${encodeURIComponent(pmid)}/` : `https://europepmc.org`;

    const html = `
      <div class="wiki-table-wrap" style="padding: 14px 16px; margin-bottom: 20px;">
        <p style="margin-bottom: 6px;"><strong>Авторы:</strong> ${authors}</p>
        <p style="margin-bottom: 6px;"><strong>Журнал и год:</strong> ${journal} (${year})</p>
        <p style="margin-bottom: 0;"><strong>Идентификаторы:</strong> PMID ${pmid} ${doi ? '• ' + doi : ''}</p>
      </div>
      <h2>Аннотация исследования (Abstract)</h2>
      <div>${cleanAbstract}</div>
    `;

    return { title, html, sourceUrl, lang: 'en' };
  }

  const meta = EXTERNAL_SOURCES.find((s) => s.id === sourceId) || EXTERNAL_SOURCES[0];
  const host = meta.defaultHost;
  const apiBase = `https://${host}/w/api.php`;
  const url = `${apiBase}?action=parse&page=${encodeURIComponent(originalPageTitle)}&prop=text&redirects=1&format=json&origin=*`;

  const data = await fetchMediaWikiJson(url);

  if (data.error) {
    throw new Error(data.error.info || 'Страница не найдена');
  }

  const rawHtml = data?.parse?.text?.['*'] || '';
  const cleanHtml = sanitizeWikiHtml(rawHtml, host);

  return {
    title: data?.parse?.title || originalPageTitle,
    html: cleanHtml,
    sourceUrl: `https://${host}/wiki/${encodeURIComponent(originalPageTitle)}`,
    lang: meta.lang
  };
}

export async function translateArticleToRussian(
  title: string,
  html: string,
  sourceLang: string,
  cacheKey?: string
): Promise<{ title: string; html: string }> {
  if (sourceLang === 'ru') return { title, html };

  if (cacheKey) {
    try {
      const cachedRaw = localStorage.getItem(`prisma_tr_v3_${cacheKey}`);
      if (cachedRaw) return JSON.parse(cachedRaw);
    } catch {}
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const candidates = Array.from(doc.querySelectorAll('p, h2, h3, li')).filter((el) => {
    const txt = (el.textContent || '').trim();
    return txt.length >= 3 && !el.querySelector('p, h2, h3, li');
  });

  const textsToTranslate = [title, ...candidates.map((el) => (el.textContent || '').trim())];
  const translatedAll = await translateStringArrayBatch(textsToTranslate, sourceLang, 'ru');

  const translatedTitle = translatedAll[0] || title;
  candidates.forEach((el, idx) => {
    const tr = translatedAll[idx + 1];
    if (tr) el.textContent = tr;
  });

  const result = { title: translatedTitle, html: doc.body.innerHTML };
  if (cacheKey) {
    try {
      localStorage.setItem(`prisma_tr_v3_${cacheKey}`, JSON.stringify(result));
    } catch {}
  }
  return result;
}

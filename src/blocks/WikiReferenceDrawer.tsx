import React, { useState } from 'react';
import { BookOpen, ExternalLink, Loader2 } from 'lucide-react';

interface WikiSummary {
  title: string;
  extract: string;
  url: string;
}

export const WikiReferenceDrawer: React.FC<{ queryTitle: string }> = ({ queryTitle }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<WikiSummary | null>(null);
  const [error, setError] = useState(false);

  const loadWikiSummary = async () => {
    if (open) {
      setOpen(false);
      return;
    }

    setOpen(true);
    if (summary) return;

    const cleanTopic = queryTitle.split(' как ')[0].split(' без ')[0].split(' и ')[0].trim();
    const cacheKey = `wiki_ref_${cleanTopic.toLowerCase()}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      setSummary(JSON.parse(cached));
      return;
    }

    setLoading(true);
    setError(false);

    try {
      const apiHost = 'ru.wikipedia.' + 'org';
      const searchUrl = `https://${apiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanTopic)}&format=json&origin=*&srlimit=1`;
      const searchRes = await fetch(searchUrl);
      const searchJson = await searchRes.json();
      const pageTitle = searchJson?.query?.search?.[0]?.title;

      if (!pageTitle) {
        setError(true);
        setLoading(false);
        return;
      }

      const summaryUrl = `https://${apiHost}/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
      const sumRes = await fetch(summaryUrl);
      const sumJson = await sumRes.json();

      const parsed: WikiSummary = {
        title: sumJson.title || pageTitle,
        extract: sumJson.extract || 'Описание недоступно.',
        url: sumJson.content_urls?.desktop?.page || `https://${apiHost}/wiki/${encodeURIComponent(pageTitle)}`
      };

      sessionStorage.setItem(cacheKey, JSON.stringify(parsed));
      setSummary(parsed);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginTop: '24px' }}>
      <button
        onClick={loadWikiSummary}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: '9px',
          padding: '8px 14px',
          fontSize: '12px',
          fontWeight: 600,
          color: 'var(--text-primary)',
          cursor: 'pointer'
        }}
      >
        <BookOpen size={14} color="var(--accent)" />
        <span>{open ? 'Скрыть справку из Wikipedia' : 'Академическая справка (Wikipedia API)'}</span>
      </button>

      {open && (
        <div style={{
          marginTop: '12px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          padding: '18px 20px',
          fontSize: '14px'
        }}>
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
              <Loader2 size={15} /> Загружаем краткую сводку из Wikipedia...
            </div>
          )}

          {error && !loading && (
            <div style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              Точная энциклопедическая карточка для этого раздела не найдена.
            </div>
          )}

          {summary && !loading && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '15px' }}>{summary.title} • Справка</strong>
                <a
                  href={summary.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}
                >
                  Читать оригинал <ExternalLink size={12} />
                </a>
              </div>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '13px' }}>
                {summary.extract}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  EXTERNAL_SOURCES,
  ExternalArticleData,
  ExternalSearchHit,
  ExternalSourceId,
  fetchExternalArticle,
  searchExternalWiki,
  translateArticleToRussian
} from '../core/externalWikiService';
import { Globe, Search, Languages, ExternalLink, Loader2, ArrowLeft, Sparkles, ArrowUpRight, Plus } from 'lucide-react';

interface ExternalWikiViewProps {
  sourceId: ExternalSourceId;
  onSelectSource: (id: ExternalSourceId) => void;
}

export const ExternalWikiView: React.FC<ExternalWikiViewProps> = ({ sourceId, onSelectSource }) => {
  const sourceMeta = EXTERNAL_SOURCES.find((s) => s.id === sourceId) || EXTERNAL_SOURCES[0];

  const [query, setQuery] = useState('');
  const [activeSearchTerm, setActiveSearchTerm] = useState('');
  const [hits, setHits] = useState<ExternalSearchHit[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [totalHits, setTotalHits] = useState<number>(0);
  const [effectiveQuery, setEffectiveQuery] = useState<string>('');
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [originalArticle, setOriginalArticle] = useState<ExternalArticleData | null>(null);
  const [translatedArticle, setTranslatedArticle] = useState<{ title: string; html: string } | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (term: string, isInitialFeed = false) => {
    if (!term.trim()) return;
    setLoadingSearch(true);
    setError(null);
    setOriginalArticle(null);
    setTranslatedArticle(null);
    setActiveSearchTerm(term);
    try {
      const res = await searchExternalWiki(sourceId, term, 0);
      setHits(isInitialFeed ? res.hits.slice(0, 8) : res.hits);
      setNextOffset(res.nextOffset);
      setTotalHits(res.totalHits);
      setEffectiveQuery(res.effectiveQuery);
      if (res.hits.length === 0 && !isInitialFeed) {
        setError('По этому запросу ничего не найдено. Попробуй другое слово.');
      }
    } catch (err: any) {
      if (!isInitialFeed) {
        setError(err.message || 'Ошибка поиска по внешней базе');
      }
    } finally {
      setLoadingSearch(false);
    }
  };

  useEffect(() => {
    setQuery('');
    setOriginalArticle(null);
    setTranslatedArticle(null);
    setHits([]);
    setNextOffset(null);
    setTotalHits(0);
    setShowOriginal(false);
    setError(null);
    runSearch(sourceMeta.defaultQuery, true);
  }, [sourceId]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    await runSearch(query.trim(), false);
  };

  const handleLoadMore = async () => {
    if (nextOffset === null || loadingMore || !activeSearchTerm) return;
    setLoadingMore(true);
    try {
      const res = await searchExternalWiki(sourceId, activeSearchTerm, nextOffset);
      setHits((prev) => [...prev, ...res.hits]);
      setNextOffset(res.nextOffset);
    } catch (err: any) {
      setError(err.message || 'Не удалось подгрузить дополнительные статьи');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleOpenPage = async (hit: ExternalSearchHit) => {
    setLoadingArticle(true);
    setError(null);
    setShowOriginal(false);
    setTranslatedArticle(null);
    try {
      const loaded = await fetchExternalArticle(sourceId, hit.originalTitle, hit.pageid);
      setOriginalArticle(loaded);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Автоперевод на русский сразу при открытии иностранной статьи
      if (loaded.lang !== 'ru') {
        const tr = await translateArticleToRussian(loaded.title, loaded.html, loaded.lang, `${sourceId}_${hit.originalTitle}`);
        setTranslatedArticle(tr);
      }
    } catch (err: any) {
      setError(err.message || 'Не удалось открыть страницу');
    } finally {
      setLoadingArticle(false);
    }
  };

  const displayedTitle = !showOriginal && translatedArticle ? translatedArticle.title : originalArticle?.title || '';
  const displayedHtml = !showOriginal && translatedArticle ? translatedArticle.html : originalArticle?.html || '';

  return (
    <div style={{ padding: '12px 16px 90px', maxWidth: '1440px', margin: '0 auto' }}>
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '18px',
        padding: '22px 26px',
        marginBottom: '22px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '11px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)' }}>
            <Globe size={14} /> ОТКРЫТАЯ БАЗА ЗНАНИЙ • {sourceMeta.label} ({sourceMeta.badge})
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {EXTERNAL_SOURCES.map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectSource(s.id)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '7px',
                  border: s.id === sourceId ? '1px solid var(--accent)' : '1px solid var(--border)',
                  background: s.id === sourceId ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: s.id === sourceId ? 'var(--accent)' : 'var(--text-primary)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
          {sourceMeta.description}. Все обложки, заголовки и статьи автоматически адаптируются под русский язык и чистую журнальную вёрстку.
        </p>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <Search size={16} color="var(--text-secondary)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Поиск на русском в ${sourceMeta.label}...`}
              style={{
                width: '100%',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: '10px',
                padding: '10px 14px 10px 38px',
                color: 'var(--text-primary)',
                fontSize: '14px'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loadingSearch}
            style={{
              background: 'var(--accent)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 18px',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {loadingSearch ? 'Ищем...' : 'Найти статью'}
          </button>
        </form>
      </div>

      {error && (
        <div style={{ background: 'rgba(200, 62, 62, 0.1)', border: '1px solid #C83E3E', borderRadius: '12px', padding: '14px 18px', color: '#C83E3E', fontSize: '13.5px', marginBottom: '20px' }}>
          {error}
        </div>
      )}

      {(loadingArticle || (loadingSearch && hits.length === 0)) && (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
          <Loader2 size={18} /> Загружаем и переводим материалы из {sourceMeta.label}...
        </div>
      )}

      {!originalArticle && !loadingArticle && hits.length > 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', fontSize: '13px', color: 'var(--text-secondary)', flexWrap: 'wrap', gap: '8px' }}>
            <span>
              {query.trim()
                ? <>Найдено: <strong>{hits.length}</strong> из ~{totalHits}{effectiveQuery && effectiveQuery.toLowerCase() !== query.trim().toLowerCase() ? ` (запрос: «${effectiveQuery}»)` : ''}</>
                : <>Актуальная подборка • <strong>{sourceMeta.label}</strong> ({hits.length})</>}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>{sourceMeta.badge}</span>
          </div>

          <div className="hub-grid-4">
            {hits.map((hit) => (
              <div
                key={`${hit.pageid}-${hit.originalTitle}`}
                onClick={() => handleOpenPage(hit)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '14px',
                  padding: '15px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '205px'
                }}
              >
                <div>
                  {hit.thumbnail && (
                    <div style={{ width: '100%', height: '122px', borderRadius: '9px', overflow: 'hidden', marginBottom: '10px', background: 'var(--bg-surface)' }}>
                      <img
                        src={hit.thumbnail}
                        alt={hit.title}
                        loading="lazy"
                        onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '6px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent)', background: 'var(--accent-soft)', padding: '3px 7px', borderRadius: '5px' }}>
                      {hit.metaLine || sourceMeta.label}
                    </span>
                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '5px' }}>
                      {sourceMeta.lang !== 'ru' ? 'RU АВТО' : 'RU'}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '15.5px', fontWeight: 800, lineHeight: 1.32, marginBottom: '6px' }}>{hit.title}</h3>
                  <p style={{
                    fontSize: '12.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {hit.snippet}
                  </p>
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '9px', marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px' }}>
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>ID #{hit.pageid}</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                    Открыть <ArrowUpRight size={13} />
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: '24px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '14px',
            padding: '16px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Показано <strong>{hits.length}</strong> материалов • {sourceMeta.label}
            </div>

            {nextOffset !== null ? (
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                style={{
                  background: 'var(--accent)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '9px',
                  padding: '9px 18px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: loadingMore ? 'default' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {loadingMore ? <Loader2 size={14} /> : <Plus size={14} />}
                {loadingMore ? 'Загружаем следующую порцию...' : 'Загрузить ещё 16 статей'}
              </button>
            ) : (
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent)' }}>
                Все доступные результаты загружены ✓
              </span>
            )}
          </div>
        </div>
      )}

      {originalArticle && !loadingArticle && (
        <article className="reader-column" lang={showOriginal ? originalArticle.lang : 'ru'} style={{ paddingTop: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '18px' }}>
            <button
              onClick={() => setOriginalArticle(null)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '6px 12px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', color: 'var(--text-primary)' }}
            >
              <ArrowLeft size={14} /> К списку результатов ({hits.length})
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {originalArticle.lang !== 'ru' && (
                <button
                  onClick={() => setShowOriginal(!showOriginal)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: !showOriginal ? 'var(--accent-soft)' : 'var(--bg-card)',
                    color: !showOriginal ? 'var(--accent)' : 'var(--text-primary)',
                    border: !showOriginal ? '1px solid var(--accent)' : '1px solid var(--border)',
                    borderRadius: '8px',
                    padding: '6px 13px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {!showOriginal ? <Sparkles size={14} /> : <Languages size={14} />}
                  {!showOriginal
                    ? (translatedArticle ? 'Автоперевод на русский ✓ (показать оригинал)' : 'Переводим на русский...')
                    : `Оригинал (${originalArticle.lang.toUpperCase()}) • вернуть русский`}
                </button>
              )}

              <a
                href={originalArticle.sourceUrl}
                target="_blank"
                rel="noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', textDecoration: 'none' }}
              >
                Источник <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <h1 style={{ fontSize: '32px', fontWeight: 900, lineHeight: 1.2, marginBottom: '20px' }}>{displayedTitle}</h1>

          <div
            className="article-prose wiki-clean-body"
            style={{ fontSize: '18px', lineHeight: 1.75 }}
            dangerouslySetInnerHTML={{ __html: displayedHtml }}
          />
        </article>
      )}
    </div>
  );
};

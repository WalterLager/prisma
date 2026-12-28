import { OpenInBrowserButton } from './blocks/OpenInBrowserButton';
import React, { useState, useEffect, useMemo } from 'react';
import { loadAllKnowledgeNodes, hydrateKnowledgeNode } from './core/contentLoader';
import { SUBJECT_CATALOG } from './core/subjects';
import { KnowledgeDomain, KnowledgeNode, PrismaUser, ThemeMode } from './core/types';
import { ArticleView } from './blocks/ArticleView';
import { HubView } from './blocks/HubView';
import { StartScreen } from './blocks/StartScreen';
import { ExternalWikiView } from './blocks/ExternalWikiView';
import { BookmarksView } from './blocks/BookmarksView';
import { EXTERNAL_SOURCES, ExternalSourceId } from './core/externalWikiService';
import { AuthModal } from './auth/AuthModal';
import { ArticleStudio } from './studio/ArticleStudio';
import { InlineProfileBar } from './profile/InlineProfileBar';
import { getSavedUser, clearUserSession, getTelegramWebApp } from './auth/authService';
import { GraduationCap, BookMarked, PenTool, Search, ArrowLeft, ArrowRight, PanelLeftClose, PanelLeftOpen, Bookmark } from 'lucide-react';

type ActiveView = 'start' | 'hub' | 'article' | 'studio' | 'external' | 'bookmarks';

interface NavSnapshot {
  view: ActiveView;
  domain: KnowledgeDomain;
  subject: string;
  nodeId: string;
}

const COMPLETED_KEY = 'prisma_completed_nodes_v1';
const BOOKMARKS_KEY = 'prisma_bookmarked_nodes_v1';

function readCookieList(name: string): string[] {
  try {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return match ? JSON.parse(decodeURIComponent(match[1])) : [];
  } catch {
    return [];
  }
}

function writeCookieList(name: string, list: string[]): void {
  try {
    const expires = new Date(Date.now() + 365 * 864e5).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(JSON.stringify(list))}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // Игнорируем ограничения cookie
  }
}

export const App: React.FC = () => {
  const allNodes = useMemo(() => loadAllKnowledgeNodes(), []);
  const [theme, setTheme] = useState<ThemeMode>('parchment');
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => (typeof window !== 'undefined' ? window.innerWidth > 768 : true));
  const [query, setQuery] = useState<string>('');
  const [user, setUser] = useState<PrismaUser | null>(() => getSavedUser());
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [externalSource, setExternalSource] = useState<ExternalSourceId>('wiki-ru');

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(COMPLETED_KEY) || '[]'); } catch { return []; }
  });

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    try {
      const fromStorage = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
      if (Array.isArray(fromStorage) && fromStorage.length > 0) return fromStorage;
      return readCookieList(BOOKMARKS_KEY);
    } catch {
      return readCookieList(BOOKMARKS_KEY);
    }
  });

  const [history, setHistory] = useState<NavSnapshot[]>(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedNodeId = params.get('node');
    const found = sharedNodeId ? allNodes.find((n) => n.id === sharedNodeId) : null;
    if (found) {
      return [{ view: 'article', domain: found.domain, subject: found.subject, nodeId: found.id }];
    }
    return [{ view: 'start', domain: 'school', subject: 'Все', nodeId: allNodes[0]?.id || '' }];
  });
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  const current = history[historyIndex];
  const baseActiveNode = useMemo(() => allNodes.find((n) => n.id === current.nodeId) || allNodes[0], [allNodes, current.nodeId]);
  const [hydratedNode, setHydratedNode] = useState<KnowledgeNode | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (baseActiveNode) {
      hydrateKnowledgeNode(baseActiveNode).then((res) => {
        if (!cancelled) setHydratedNode(res);
      });
    }
    return () => { cancelled = true; };
  }, [baseActiveNode]);

  const activeNode = hydratedNode && hydratedNode.id === baseActiveNode?.id ? hydratedNode : baseActiveNode;

  useEffect(() => {
    const tg = getTelegramWebApp();
    if (tg) {
      tg.ready();
      tg.expand();
      if (tg.colorScheme === 'dark') {
        setTheme('graphite');
      }
      if (!getSavedUser() && tg.initDataUnsafe?.user?.id) {
        setShowAuthModal(true);
      }
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleCompleted = (nodeId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId];
      localStorage.setItem(COMPLETED_KEY, JSON.stringify(next));
      return next;
    });
  };

  const toggleBookmark = (nodeId: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId];
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      writeCookieList(BOOKMARKS_KEY, next);
      return next;
    });
  };

  const navigateTo = (next: Partial<NavSnapshot>) => {
    const snapshot: NavSnapshot = {
      view: next.view ?? current.view,
      domain: next.domain ?? current.domain,
      subject: next.subject ?? current.subject,
      nodeId: next.nodeId ?? current.nodeId
    };
    const trimmed = history.slice(0, historyIndex + 1);
    setHistory([...trimmed, snapshot]);
    setHistoryIndex(trimmed.length);
    if (window.innerWidth <= 768) setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;
  const goBack = () => { if (canGoBack) { setHistoryIndex((i) => i - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
  const goForward = () => { if (canGoForward) { setHistoryIndex((i) => i + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); } };

  const domainSubjects = useMemo(() => SUBJECT_CATALOG.filter((s) => s.domain === current.domain).sort((a, b) => a.order - b.order), [current.domain]);

  const filteredNodes = useMemo(
    () =>
      allNodes
        .filter((n) => {
          if (query.trim()) {
            const q = query.toLowerCase();
            return n.title.toLowerCase().includes(q) || n.subtitle.toLowerCase().includes(q) || n.subject.toLowerCase().includes(q) || n.topicGroup.toLowerCase().includes(q);
          }
          return n.domain === current.domain && (current.subject === 'Все' || n.subject === current.subject);
        })
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [allNodes, current.domain, current.subject, query]
  );

  const switchDomain = (domain: KnowledgeDomain) => { setQuery(''); navigateTo({ view: 'hub', domain, subject: 'Все' }); };
  const openNode = (node: KnowledgeNode) => { setQuery(''); navigateTo({ view: 'article', domain: node.domain, subject: node.subject, nodeId: node.id }); };

  const handleTopicLink = (topicLabel: string) => {
    const clean = topicLabel.toLowerCase();
    const matched = allNodes.find(
      (n) =>
        n.id !== activeNode.id &&
        (n.title.toLowerCase().includes(clean) ||
          clean.includes(n.title.toLowerCase().split(':')[0].split(' без ')[0].trim()) ||
          n.topicGroup.toLowerCase().includes(clean))
    );
    if (matched) {
      openNode(matched);
      return;
    }
    setQuery(topicLabel);
    navigateTo({ view: 'hub' });
  };

  const showSubjectList = current.view === 'hub' || current.view === 'article';
  const bookmarkedNodes = useMemo(() => allNodes.filter((n) => bookmarkedIds.includes(n.id)), [allNodes, bookmarkedIds]);
  return (
    <div className="prisma-layout">
      {!focusMode && (
        <>
          {sidebarOpen && <div className="mobile-backdrop" onClick={() => setSidebarOpen(false)} />}
          <aside className={`prisma-sidebar ${sidebarOpen ? 'is-open' : 'is-collapsed'}`}>
            <div onClick={() => navigateTo({ view: 'start' })} title="На главный экран" style={{ display: 'flex', alignItems: 'center', gap: '13px', padding: '4px 6px 22px', cursor: 'pointer', width: '100%' }}>
              <div style={{ width: '46px', height: '46px', flexShrink: 0, borderRadius: '12px', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', fontWeight: 900, fontSize: '22px' }}>▲</div>
              <div style={{ fontWeight: 900, fontSize: '33px', letterSpacing: '0.11em', lineHeight: 1, flex: 1 }}>PRISMA</div>
            </div>

            <div style={sectionHeaderStyle}>РЕЖИМ БАЗЫ</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '18px' }}>
              <button onClick={() => switchDomain('school')} style={navBtn(showSubjectList && current.domain === 'school')}><GraduationCap size={17} strokeWidth={2.3} /><span>Школьная программа</span></button>
              <button onClick={() => switchDomain('encyclopedia')} style={navBtn(showSubjectList && current.domain === 'encyclopedia')}><BookMarked size={17} strokeWidth={2.3} /><span>Энциклопедия и гайды</span></button>
              <button onClick={() => navigateTo({ view: 'bookmarks' })} style={navBtn(current.view === 'bookmarks')}>
                <Bookmark size={17} strokeWidth={2.3} />
                <span style={{ flex: 1 }}>Избранное</span>
                {bookmarkedIds.length > 0 && (
                  <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', background: current.view === 'bookmarks' ? 'rgba(255,255,255,0.22)' : 'var(--bg-card)', padding: '1px 7px', borderRadius: '6px' }}>
                    {bookmarkedIds.length}
                  </span>
                )}
              </button>
              <button onClick={() => navigateTo({ view: 'studio' })} style={navBtn(current.view === 'studio')}><PenTool size={17} strokeWidth={2.3} /><span>Предложить модуль</span></button>
            </div>

            <div style={sectionHeaderStyle}>ОТКРЫТЫЕ БАЗЫ (API)</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '18px' }}>
              {EXTERNAL_SOURCES.map((src) => {
                const active = current.view === 'external' && externalSource === src.id;
                return (
                  <button
                    key={src.id}
                    onClick={() => { setExternalSource(src.id); navigateTo({ view: 'external' }); }}
                    style={subNavBtn(active)}
                  >
                    <span>{src.label}</span>
                    <span style={{ fontSize: '10.5px', fontFamily: 'var(--font-mono)', color: active ? 'var(--accent)' : 'var(--text-secondary)', fontWeight: 800 }}>
                      {src.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            {showSubjectList ? (
              <>
                <div style={sectionHeaderStyle}>{current.domain === 'school' ? 'ПРЕДМЕТЫ ПО ПОРЯДКУ' : 'РАЗДЕЛЫ ЭНЦИКЛОПЕДИИ'}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '18px' }}>
                  <button onClick={() => { setQuery(''); navigateTo({ view: 'hub', subject: 'Все' }); }} style={subNavBtn(current.view === 'hub' && current.subject === 'Все')}>
                    <span>Все разделы ({domainSubjects.length})</span>
                  </button>
                  {domainSubjects.map((subj) => {
                    const count = allNodes.filter((n) => n.subject === subj.name).length;
                    const isSelected = current.view === 'hub' && current.subject === subj.name;
                    return (
                      <button key={subj.name} onClick={() => { setQuery(''); navigateTo({ view: 'hub', subject: subj.name }); }} style={subNavBtn(isSelected)}>
                        <span>{subj.name}</span>
                        {count > 0 && <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: isSelected ? 'var(--accent)' : 'var(--text-secondary)', fontWeight: 800 }}>{count}</span>}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div style={{ padding: '12px', borderRadius: '11px', background: 'var(--bg-card)', border: '1px solid var(--border)', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                Выбери <strong>Школьную программу</strong> или <strong>Энциклопедию</strong> выше, чтобы открыть дерево предметов.
              </div>
            )}

            <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
              <a
                href="mailto:infinitewalter09@gmail.com"
                style={{
                  display: 'block',
                  padding: '11px 12px',
                  borderRadius: '11px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  textDecoration: 'none',
                  color: 'var(--text-primary)'
                }}
              >
                <div style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.06em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  INFINITE DESIGNS • СВЯЗЬ
                </div>
                <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                  infinitewalter09@gmail.com
                </div>
              </a>
            </div>
          </aside>
        </>
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <header className="prisma-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {!focusMode && (
                <button
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  title={sidebarOpen ? 'Скрыть боковую панель' : 'Показать боковую панель'}
                  style={arrowBtnStyle(true)}
                >
                  {sidebarOpen ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
                </button>
              )}
              <button onClick={goBack} disabled={!canGoBack} title="Назад" style={arrowBtnStyle(canGoBack)}><ArrowLeft size={19} strokeWidth={2.4} /></button>
              <button onClick={goForward} disabled={!canGoForward} title="Вперед" style={arrowBtnStyle(canGoForward)}><ArrowRight size={19} strokeWidth={2.4} /></button>
            </div>

            {!focusMode && (
              <div style={{ position: 'relative', width: '310px', maxWidth: '100%' }}>
                <Search size={16} color="var(--text-secondary)" style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)' }} />
                <input type="text" placeholder="Поиск по темам и предметам..." value={query} onChange={(e) => { setQuery(e.target.value); if (current.view !== 'hub') navigateTo({ view: 'hub' }); }} style={{ width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '10px', padding: '9px 14px 9px 38px', color: 'var(--text-primary)', fontSize: '13.5px', fontWeight: 500 }} />
              </div>
            )}
          </div>

          {!focusMode && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {user ? (
                <InlineProfileBar user={user} onUpdate={setUser} onLogout={() => { clearUserSession(); setUser(null); }} />
              ) : (
                <button onClick={() => setShowAuthModal(true)} style={{ padding: '9px 16px', borderRadius: '10px', border: 'none', background: 'var(--accent)', color: '#FFFFFF', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}>Войти через Telegram</button>
              )}

              <OpenInBrowserButton />
              <div style={{ display: 'flex', gap: '6px' }}>
                {(['parchment', 'sepia', 'graphite'] as ThemeMode[]).map((m) => (
                  <button key={m} onClick={() => setTheme(m)} style={{ padding: '8px 13px', borderRadius: '9px', border: theme === m ? '1.5px solid var(--accent)' : '1px solid var(--border)', background: theme === m ? 'var(--accent-soft)' : 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '12.5px', fontWeight: theme === m ? 700 : 600, cursor: 'pointer' }}>
                    {m === 'parchment' ? 'Пергамент' : m === 'sepia' ? 'Сепия' : 'Графит'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </header>

        {current.view === 'start' && (
          <StartScreen
            user={user}
            allNodes={allNodes}
            completedIds={completedIds}
            onUpdateUser={setUser}
            onRequestAuth={() => setShowAuthModal(true)}
            onOpenNode={openNode}
          />
        )}

        {current.view === 'bookmarks' && (
          <BookmarksView nodes={bookmarkedNodes} onOpenNode={openNode} />
        )}

        {current.view === 'hub' && (
          <HubView
            domain={current.domain}
            selectedSubject={current.subject}
            query={query}
            domainSubjects={domainSubjects}
            allNodes={allNodes}
            filteredNodes={filteredNodes}
            completedIds={completedIds}
            onSelectSubject={(subj) => { setQuery(''); navigateTo({ view: 'hub', subject: subj }); }}
            onOpenNode={openNode}
            onOpenStudio={() => navigateTo({ view: 'studio' })}
          />
        )}

        {current.view === 'article' && activeNode && (
          <ArticleView
            node={activeNode}
            allNodes={allNodes}
            focusMode={focusMode}
            isCompleted={completedIds.includes(activeNode.id)}
            isBookmarked={bookmarkedIds.includes(activeNode.id)}
            onToggleComplete={() => toggleCompleted(activeNode.id)}
            onToggleBookmark={() => toggleBookmark(activeNode.id)}
            onToggleFocus={() => setFocusMode(!focusMode)}
            onSelectTopicLink={handleTopicLink}
          />
        )}

        {current.view === 'external' && (
          <ExternalWikiView
            sourceId={externalSource}
            onSelectSource={(id) => { setExternalSource(id); navigateTo({ view: 'external' }); }}
          />
        )}

        {current.view === 'studio' && (
          <ArticleStudio user={user} onUpdateUser={setUser} onRequestAuth={() => setShowAuthModal(true)} />
        )}
      </div>

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} onLogin={setUser} />}
    </div>
  );
};

const arrowBtnStyle = (enabled: boolean): React.CSSProperties => ({ width: '38px', height: '38px', borderRadius: '10px', border: '1px solid var(--border)', background: enabled ? 'var(--bg-card)' : 'transparent', color: enabled ? 'var(--text-primary)' : 'var(--text-secondary)', opacity: enabled ? 1 : 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: enabled ? 'pointer' : 'default' });
const sectionHeaderStyle: React.CSSProperties = { fontSize: '11px', fontWeight: 800, letterSpacing: '0.09em', color: 'var(--text-secondary)', padding: '0 10px 8px' };
const navBtn = (active: boolean): React.CSSProperties => ({ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', border: 'none', background: active ? 'var(--accent)' : 'transparent', color: active ? '#FFFFFF' : 'var(--text-primary)', fontSize: '14px', fontWeight: 700, cursor: 'pointer', textAlign: 'left', width: '100%' });
const subNavBtn = (active: boolean): React.CSSProperties => ({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 11px', borderRadius: '8px', border: 'none', background: active ? 'var(--bg-card)' : 'transparent', color: active ? 'var(--accent)' : 'var(--text-primary)', fontSize: '13.5px', fontWeight: active ? 700 : 600, cursor: 'pointer', textAlign: 'left', width: '100%' });

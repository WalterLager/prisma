import React, { useState, useMemo } from 'react';
import { KnowledgeNode, PrismaUser } from '../core/types';
import { AVATAR_PRESETS, updateUserProfile } from '../auth/authService';
import { BookPointBadge } from '../profile/BookPointBadge';
import { getContributorRank } from '../core/gamification';
import { formatCharVolume, getLevelMeta, getNodeCharCount } from '../core/subjects';
import {
  Award,
  Check,
  Target,
  ShieldCheck,
  Compass,
  CheckCircle2,
  GitBranch,
  ArrowUpRight,
  Mail,
  Copy,
  Shuffle
} from 'lucide-react';

interface StartScreenProps {
  user: PrismaUser | null;
  allNodes: KnowledgeNode[];
  completedIds: string[];
  onUpdateUser: (user: PrismaUser) => void;
  onRequestAuth: () => void;
  onOpenNode: (node: KnowledgeNode) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  user,
  allNodes,
  completedIds,
  onUpdateUser,
  onRequestAuth,
  onOpenNode
}) => {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatarId, setAvatarId] = useState(user?.avatarId || 'prism');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const contactEmail = 'infinitewalter09' + '@' + 'gmail.com';

  const randomFourNodes = useMemo(() => {
    const copy = [...allNodes];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 4);
  }, [allNodes, shuffleSeed]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(contactEmail);
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2500);
  };

  const handleSave = () => {
    if (!user) return;
    const res = updateUserProfile(user, { displayName, avatarId });
    if (!res.ok) {
      setStatusMsg({ type: 'err', text: res.error });
      return;
    }
    onUpdateUser(res.user);
    setStatusMsg({ type: 'ok', text: 'Профиль сохранён' });
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const progressPercent = allNodes.length > 0 ? Math.round((completedIds.length / allNodes.length) * 100) : 0;
  const rank = user ? getContributorRank(user.bookPoints || 0) : null;

  return (
    <div style={{ padding: '28px 32px 80px', maxWidth: '1240px', margin: '0 auto' }}>
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '20px',
        padding: '30px 34px',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '11px', fontWeight: 800, letterSpacing: '0.09em', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: '10px' }}>
          <Compass size={14} /> О ПРОЕКТЕ PRISMA • ВЕРСИЯ 1.0
        </div>

        <h1 style={{ fontSize: '33px', fontWeight: 900, lineHeight: 1.18, marginBottom: '12px' }}>
          Открытая энциклопедия и база знаний без воды, классов и нейрослопа
        </h1>

        <p style={{ fontSize: '15.5px', color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: '860px', marginBottom: '22px' }}>
          Prisma создана как спокойная цифровая среда для глубокого фокуса и полноценной подготовки. Выбирай нужный раздел в боковом меню слева — темы из математики, языков, физики, медицины, программирования и искусства разложены по уровням сложности с интуитивными схемами, строгими правилами и интерактивными тестами.
        </p>

        <div style={{
          paddingTop: '18px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              АРХИТЕКТУРА И РАЗРАБОТКА • WALTER (INFINITE DESIGNS)
            </div>
            <div style={{ fontSize: '13.5px', color: 'var(--text-primary)', marginTop: '2px' }}>
              Создаю стильные и стабильные продукты для бизнеса: визуал, который радует глаз, реальная польза в работе и железобетонная внутрянка (Rust, Go, C#, Kotlin, TypeScript / React, SQL)
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <a
              href={`mailto:${contactEmail}?subject=${encodeURIComponent('Prisma / Запрос на разработку')}`}
              style={{ ...secondaryBtnStyle, textDecoration: 'none', borderColor: 'var(--accent)', color: 'var(--accent)', fontWeight: 700 }}
            >
              <Mail size={15} /> {contactEmail}
            </a>
            <button onClick={handleCopyEmail} style={secondaryBtnStyle} title="Скопировать email">
              {emailCopied ? <Check size={15} color="var(--accent)" /> : <Copy size={15} />}
              {emailCopied ? 'Скопировано' : 'Копировать'}
            </button>
          </div>
        </div>
      </div>

      {/* Случайная подборка из 4 модулей сходу */}
      <div style={{ marginBottom: '26px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            СЛУЧАЙНЫЕ УЧЕБНЫЕ МОДУЛИ ИЗ БАЗЫ
          </div>
          <button
            onClick={() => setShuffleSeed((s) => s + 1)}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '5px 11px',
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <Shuffle size={13} color="var(--accent)" /> Другие 4 темы
          </button>
        </div>

        <div className="hub-grid-4">
          {randomFourNodes.map((node) => {
            const levelMeta = getLevelMeta(node.subject, node.difficulty);
            const charVolume = formatCharVolume(node.charCount || getNodeCharCount(node.blocks));
            return (
              <div
                key={node.id}
                onClick={() => onOpenNode(node)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '14px',
                  padding: '15px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '195px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '6px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--accent)', background: 'var(--accent-soft)', padding: '3px 7px', borderRadius: '5px' }}>
                      {node.subject}
                    </span>
                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-secondary)', background: 'var(--bg-surface)', padding: '2px 6px', borderRadius: '5px' }}>
                      {levelMeta.badge.split(' • ')[0]}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '15.5px', fontWeight: 800, lineHeight: 1.32, marginBottom: '6px' }}>
                    {node.title}
                  </h3>
                  <p style={{
                    fontSize: '12.5px',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {node.subtitle}
                  </p>
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '9px', marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px' }}>
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{charVolume} • {node.readTime}</span>
                  <span style={{ color: 'var(--accent)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                    Открыть <ArrowUpRight size={13} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '18px', padding: '24px 28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 800 }}>Паспорт участника и прогресс</h2>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent)', fontWeight: 700 }}>
              Изучено: {completedIds.length}/{allNodes.length} ({progressPercent}%)
            </span>
          </div>

          {user ? (
            <div>
              {rank && (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '12px 14px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase' }}>РАНГ АВТОРА: {rank.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{rank.subtitle}{rank.nextPoints ? ` • До следующего уровня: ${rank.nextPoints - (user.bookPoints || 0)} BP` : ' • Максимальный титул архива'}</div>
                  </div>
                  <BookPointBadge points={user.bookPoints || 0} />
                </div>
              )}

              <div style={{ display: 'flex', gap: '6px', marginBottom: '14px', flexWrap: 'wrap' }}>
                {AVATAR_PRESETS.map((av) => (
                  <button
                    key={av.id}
                    onClick={() => setAvatarId(av.id)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: avatarId === av.id ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                      background: avatarId === av.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>{av.symbol}</span>
                    <span style={{ fontSize: '11px' }}>{av.label}</span>
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={labelStyle}>Отображаемое имя</label>
                  <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Уникальный SHA-256 ID</label>
                  <div style={{ ...inputStyle, fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 700 }}>{user.publicHash}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: '14px' }}>
                <button onClick={handleSave} style={{ ...primaryBtnStyle, padding: '8px 16px', fontSize: '12px' }}>
                  <Check size={14} /> Сохранить настройки
                </button>
                {statusMsg && (
                  <span style={{ fontSize: '12px', fontWeight: 600, color: statusMsg.type === 'ok' ? 'var(--accent)' : '#C83E3E' }}>
                    {statusMsg.text}
                  </span>
                )}
              </div>

              {user.badges.length > 0 && (
                <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    ПОДПИСАННЫЕ SOULBOUND-АЧИВКИ
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {user.badges.map((b) => (
                      <div key={b.hash} style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', borderRadius: '8px', padding: '6px 10px', fontSize: '12px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Award size={13} /> {b.title}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-secondary)' }}>{b.hash}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ background: 'var(--bg-surface)', borderRadius: '12px', padding: '20px', fontSize: '13px' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: 1.5 }}>
                Войди через Telegram Mini App или создай приватный паспорт, чтобы получить односторонний SHA-256 ID, выбирать аватар-символ, предлагать статьи и получать криптографические ачивки.
              </p>
              <button onClick={onRequestAuth} style={primaryBtnStyle}>
                Войти через Telegram
              </button>
            </div>
          )}
        </div>

        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '18px', padding: '24px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Target size={18} color="var(--accent)" />
            <h2 style={{ fontSize: '17px', fontWeight: 800 }}>Цели и открытая лицензия MIT</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
            <div style={goalRowStyle}>
              <CheckCircle2 size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Полноценная подготовка без зубрежки:</strong> три ступени глубины (<strong>Beginner, Intermediate, Advanced</strong>) и языковая шкала <strong>A1–C2</strong> для системного освоения предмета.
              </div>
            </div>

            <div style={goalRowStyle}>
              <CheckCircle2 size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Доказательность и фильтр слопа:</strong> ручная модерация заявок авторов, запрет на тяжёлые PDF/Word, проверка медицинских и научных разборов по уровню доказательности.
              </div>
            </div>

            <div style={goalRowStyle}>
              <GitBranch size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Открытый код (MIT License):</strong> движок, дизайн-система и база знаний Prisma полностью открыты — любой может свободно изучать исходники и развивать проект.
              </div>
            </div>

            <div style={goalRowStyle}>
              <ShieldCheck size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Приватность:</strong> личные ID и телефоны не хранятся и не светятся в коде; репутация привязана только к анонимному SHA-256 хэшу <code>PRZ-XXXX-XXXX</code>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const primaryBtnStyle: React.CSSProperties = { background: 'var(--accent)', color: '#FFFFFF', border: 'none', borderRadius: '10px', padding: '10px 16px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px' };
const secondaryBtnStyle: React.CSSProperties = { background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '10px', padding: '10px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '7px' };
const labelStyle: React.CSSProperties = { display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '4px' };
const inputStyle: React.CSSProperties = { width: '100%', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 10px', fontSize: '13px', color: 'var(--text-primary)' };
const goalRowStyle: React.CSSProperties = { display: 'flex', gap: '10px', alignItems: 'flex-start', lineHeight: 1.5, color: 'var(--text-primary)' };

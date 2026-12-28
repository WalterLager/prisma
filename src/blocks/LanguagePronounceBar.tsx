import React, { useState, useMemo } from 'react';
import { Volume2, Square } from 'lucide-react';

const SUBJECT_LANG_MAP: Record<string, { code: string; label: string }> = {
  'Английский язык': { code: 'en-US', label: 'EN' },
  'Немецкий язык': { code: 'de-DE', label: 'DE' },
  'Французский язык': { code: 'fr-FR', label: 'FR' },
  'Испанский язык': { code: 'es-ES', label: 'ES' },
  'Китайский язык': { code: 'zh-CN', label: 'ZH' },
  'Русский язык': { code: 'ru-RU', label: 'RU' },
  'Беларуская мова': { code: 'ru-RU', label: 'BY' },
  'Белорусский язык': { code: 'ru-RU', label: 'BY' }
};

export const LanguagePronounceBar: React.FC<{ subject: string; rawText: string }> = ({ subject, rawText }) => {
  const [speaking, setSpeaking] = useState(false);
  const langMeta = SUBJECT_LANG_MAP[subject];

  // Извлекаем фразы на изучаемом языке (курсив *...* или латиницу/иероглифы)
  const samplePhrases = useMemo(() => {
    if (!langMeta) return [];
    const italicMatches = Array.from(rawText.matchAll(/\*([^*]+)\*/g)).map((m) => m[1].trim());
    const cleaned = italicMatches
      .map((s) => s.replace(/[$\\{}]/g, '').trim())
      .filter((s) => s.length >= 2 && s.length <= 90);
    return Array.from(new Set(cleaned)).slice(0, 4);
  }, [rawText, langMeta]);

  if (!langMeta || samplePhrases.length === 0 || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const speakText = (phrase: string) => {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = langMeta.code;
    utter.rate = 0.92;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const stopSpeech = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  return (
    <div style={{
      marginTop: '12px',
      paddingTop: '10px',
      borderTop: '1px dashed var(--border)',
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '6px',
      fontSize: '12px'
    }}>
      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <Volume2 size={13} color="var(--accent)" /> Озвучка ({langMeta.label}):
      </span>

      {samplePhrases.map((phrase, idx) => (
        <button
          key={idx}
          onClick={() => speakText(phrase)}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            padding: '3px 8px',
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            cursor: 'pointer'
          }}
        >
          ▶ {phrase}
        </button>
      ))}

      {speaking && (
        <button
          onClick={stopSpeech}
          style={{
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent)',
            borderRadius: '6px',
            padding: '3px 8px',
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--accent)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px'
          }}
        >
          <Square size={10} /> Стоп
        </button>
      )}
    </div>
  );
};

import React, {useState} from 'react';
import {ArrowLeft, Bookmark, ChevronRight, Pause, Play} from 'lucide-react';
import {MOOD_TOPICS} from '../data/moodTopics';
import {getStrings} from '../data/uiStrings';
import type {GitaVerse, MoodTopic, ReadingPreferences} from '../types/gita';
import type {HumanAudioState} from '../hooks/useHumanAudio';

interface ExploreViewProps {
  versesById: Map<string, GitaVerse>;
  prefs: ReadingPreferences;
  bookmarkSet: Set<string>;
  onOpenVerse: (verse: GitaVerse) => void;
  onToggleBookmark: (verseId: string) => void;
  audioState: HumanAudioState;
  onPlayVerse: (verse: GitaVerse) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  versesById,
  prefs,
  bookmarkSet,
  onOpenVerse,
  onToggleBookmark,
  audioState,
  onPlayVerse,
}) => {
  const [activeTopic, setActiveTopic] = useState<MoodTopic | null>(null);
  const t = getStrings(prefs.uiLocale);
  const isHiUi = prefs.uiLocale === 'hi';

  if (activeTopic) {
    const topicVerses = activeTopic.verseIds
      .map(id => versesById.get(id))
      .filter((v): v is GitaVerse => Boolean(v));

    return (
      <div className="space-y-7">
        <button
          type="button"
          onClick={() => setActiveTopic(null)}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.explore.allTopics}</span>
        </button>

        <header className="pb-5 border-b border-[var(--border-hairline)] space-y-2">
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            {activeTopic.sanskritTerm} · {t.explore.curatedCount(topicVerses.length)}
          </p>
          <h1
            className={`${
              isHiUi ? 'font-devanagari' : 'font-display'
            } text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]`}
          >
            {isHiUi || prefs.language === 'hi' ? activeTopic.titleHi : activeTopic.titleEn}
          </h1>
          {prefs.language === 'both' && !isHiUi && (
            <p className="font-devanagari text-base text-[var(--text-secondary)]">
              {activeTopic.titleHi}
            </p>
          )}
          <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl leading-relaxed pt-1">
            {isHiUi || prefs.language === 'hi'
              ? activeTopic.descriptionHi
              : activeTopic.descriptionEn}
          </p>
        </header>

        <div className="divide-y divide-[var(--border-hairline)]">
          {topicVerses.map(verse => {
            const isBookmarked = bookmarkSet.has(verse.id);
            const isPlaying =
              audioState.activeVerseId === verse.id && audioState.isPlaying;

            return (
              <article
                key={verse.id}
                className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenVerse(verse)}
                  className="text-left flex-1 min-w-0 cursor-pointer group"
                >
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">
                    {t.ask.verseRef(verse.chapter, verse.verse)}
                  </p>
                  <p className="font-devanagari text-base sm:text-lg font-medium text-[var(--text-primary)] mt-1.5 group-hover:text-[var(--accent-primary)] transition-colors">
                    {verse.sanskrit.replace(/\n+/g, ' ')}
                  </p>
                  {(prefs.language === 'both' || prefs.language === 'hi') && (
                    <p className="font-devanagari text-sm text-[var(--text-secondary)] mt-2 max-w-2xl">
                      {verse.hindi}
                    </p>
                  )}
                  {(prefs.language === 'both' || prefs.language === 'en') && (
                    <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed max-w-2xl">
                      {verse.english}
                    </p>
                  )}
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayVerse(verse)}
                    className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                      isPlaying
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{isPlaying ? t.today.playing : t.today.listen}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(verse.id)}
                    aria-label={`Bookmark verse ${verse.id}`}
                    className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border cursor-pointer ${
                      isBookmarked
                        ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={isBookmarked ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-medium text-[var(--text-muted)]">{t.explore.kicker}</p>
        <h1
          className={`${
            isHiUi ? 'font-devanagari' : 'font-display'
          } text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] mt-1`}
        >
          {t.explore.title}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl leading-relaxed">
          {t.explore.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MOOD_TOPICS.map((topic, idx) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => setActiveTopic(topic)}
            className="text-left rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 hover:border-[var(--border-strong)] transition-colors cursor-pointer flex flex-col justify-between gap-4 group"
          >
            <div>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                0{idx + 1} · {topic.sanskritTerm} · {topic.verseIds.length} {t.explore.shloksSuffix}
              </p>
              <h2
                className={`${
                  isHiUi ? 'font-devanagari text-xl' : 'font-display text-2xl'
                } font-semibold text-[var(--text-primary)] mt-2 group-hover:text-[var(--accent-primary)] transition-colors`}
              >
                {isHiUi || prefs.language === 'hi' ? topic.titleHi : topic.titleEn}
              </h2>
              {prefs.language === 'both' && !isHiUi && (
                <p className="font-devanagari text-sm text-[var(--accent-primary)] mt-0.5">
                  {topic.titleHi}
                </p>
              )}
              <p className="text-sm text-[var(--text-secondary)] mt-2.5 leading-relaxed">
                {isHiUi || prefs.language === 'hi' ? topic.descriptionHi : topic.descriptionEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--accent-primary)] pt-2 border-t border-[var(--border-hairline)]">
              <span className="tabular-nums text-[var(--text-muted)] font-normal">
                {t.explore.keyVerses} {topic.verseIds.slice(0, 4).join(', ')}
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                {t.explore.exploreCta} <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

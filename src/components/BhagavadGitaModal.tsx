import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  X,
} from 'lucide-react';
import {
  GITA_CHAPTERS,
  OFFLINE_SAMPLE_VERSES,
  getCachedChapterPage,
  loadGitaProgress,
  saveGitaProgress,
  setCachedChapterPage,
  type GitaReadingProgress,
  type GitaVerse,
} from '../utils/bhagavadGita';

interface BhagavadGitaModalProps {
  isOpen: boolean;
  isAlreadyCompletedToday: boolean;
  onCompleteSession: () => void;
  onClose: () => void;
}

type StudyLanguage = 'en-sa' | 'hindi' | 'full';
type DrawerTab = 'read' | 'chapters' | 'bookmarks';

const PAGE_SIZE = 15;

export function BhagavadGitaModal({
  isOpen,
  isAlreadyCompletedToday,
  onCompleteSession,
  onClose,
}: BhagavadGitaModalProps) {
  const [progress, setProgress] = useState<GitaReadingProgress>(() =>
    loadGitaProgress()
  );
  const [chapter, setChapter] = useState<number>(() => progress.lastChapter || 2);
  const [startVerse, setStartVerse] = useState<number>(
    () => progress.lastStartVerse || 1
  );
  const [language, setLanguage] = useState<StudyLanguage>('en-sa');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('read');
  const [verses, setVerses] = useState<GitaVerse[]>([]);
  const [loading, setLoading] = useState(false);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [expandedPurport, setExpandedPurport] = useState<Record<string, boolean>>({});

  const chapterMeta = useMemo(
    () =>
      GITA_CHAPTERS.find((c) => c.chapterNumber === chapter) ?? GITA_CHAPTERS[1],
    [chapter]
  );

  // Persist reading position automatically
  useEffect(() => {
    setProgress((prev) => {
      const next: GitaReadingProgress = {
        ...prev,
        lastChapter: chapter,
        lastStartVerse: startVerse,
      };
      saveGitaProgress(next);
      return next;
    });
  }, [chapter, startVerse]);

  // Load current 15-verse page from cache or Express Bhagavad Gita proxy
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const cached = getCachedChapterPage(chapter, startVerse, PAGE_SIZE);
    if (cached && cached.length > 0) {
      setVerses(cached);
      setOfflineFallback(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setOfflineFallback(false);

    fetch(`/api/gita/chapter/${chapter}?start=${startVerse}&limit=${PAGE_SIZE}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as { verses?: GitaVerse[] };
      })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.verses) ? data.verses : [];
        if (list.length > 0) {
          setVerses(list);
          setCachedChapterPage(chapter, startVerse, PAGE_SIZE, list);
          setOfflineFallback(false);
        } else {
          setVerses(OFFLINE_SAMPLE_VERSES);
          setOfflineFallback(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setVerses(OFFLINE_SAMPLE_VERSES);
        setOfflineFallback(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, chapter, startVerse]);

  if (!isOpen) return null;

  const totalInChapter = chapterMeta.versesCount;
  const endVerse = Math.min(totalInChapter, startVerse + PAGE_SIZE - 1);

  const isBookmarked = (ch: number, v: number) =>
    progress.bookmarks.some((b) => b.chapter === ch && b.verse === v);

  const toggleBookmark = (item: GitaVerse) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.some(
        (b) => b.chapter === item.chapter && b.verse === item.verse
      );
      const nextBookmarks = exists
        ? prev.bookmarks.filter(
            (b) => !(b.chapter === item.chapter && b.verse === item.verse)
          )
        : [
            {
              chapter: item.chapter,
              verse: item.verse,
              snippet: item.english.slice(0, 120) || item.hindi.slice(0, 120),
            },
            ...prev.bookmarks,
          ];
      const next = { ...prev, bookmarks: nextBookmarks };
      saveGitaProgress(next);
      return next;
    });
  };

  const handleSelectChapter = (chNum: number, initialVerse = 1) => {
    setChapter(chNum);
    setStartVerse(initialVerse);
    setDrawerTab('read');
  };

  const handlePrevPage = () => {
    if (startVerse > 1) {
      setStartVerse(Math.max(1, startVerse - PAGE_SIZE));
    } else if (chapter > 1) {
      const prevMeta =
        GITA_CHAPTERS.find((c) => c.chapterNumber === chapter - 1) ??
        GITA_CHAPTERS[0];
      const lastPageStart =
        Math.floor((prevMeta.versesCount - 1) / PAGE_SIZE) * PAGE_SIZE + 1;
      setChapter(prevMeta.chapterNumber);
      setStartVerse(lastPageStart);
    }
  };

  const handleNextPage = () => {
    if (endVerse < totalInChapter) {
      setStartVerse(endVerse + 1);
    } else {
      // Mark chapter completed when reaching the end
      setProgress((prev) => {
        const nextChapters = prev.chaptersCompleted.includes(chapter)
          ? prev.chaptersCompleted
          : [...prev.chaptersCompleted, chapter];
        const next = { ...prev, chaptersCompleted: nextChapters };
        saveGitaProgress(next);
        return next;
      });
      if (chapter < 18) {
        setChapter(chapter + 1);
        setStartVerse(1);
      }
    }
  };

  const handleCompleteReading = () => {
    if (endVerse >= totalInChapter) {
      setProgress((prev) => {
        const nextChapters = prev.chaptersCompleted.includes(chapter)
          ? prev.chaptersCompleted
          : [...prev.chaptersCompleted, chapter];
        const next = { ...prev, chaptersCompleted: nextChapters };
        saveGitaProgress(next);
        return next;
      });
    }
    onCompleteSession();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bhagavad Gita Full Reader"
      className="fixed inset-0 z-50 bg-black/82 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 28, opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="w-full max-w-[460px] h-[94vh] sm:h-[88vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[#14111B] border border-white/15 text-white overflow-hidden shadow-2xl"
      >
        {/* Top Header */}
        <div className="p-4 pb-3 border-b border-white/10 space-y-3 shrink-0 bg-[#181422]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-2xl bg-[#776BBC] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-white truncate">
                  Bhagavad Gita · Ch. {chapterMeta.chapterNumber}
                </h2>
                <p className="text-[11px] text-amber-300/95 truncate">
                  {chapterMeta.transliteration} · {chapterMeta.meaningEn}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Bhagavad Gita Reader"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Tabs + Language Toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setDrawerTab('read')}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold ${
                  drawerTab === 'read'
                    ? 'bg-[#776BBC] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Read
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('chapters')}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                  drawerTab === 'chapters'
                    ? 'bg-[#776BBC] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>18 Ch</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('bookmarks')}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                  drawerTab === 'bookmarks'
                    ? 'bg-[#776BBC] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                <span>{progress.bookmarks.length}</span>
              </button>
            </div>

            {drawerTab === 'read' && (
              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                {(
                  [
                    { id: 'en-sa', label: 'EN' },
                    { id: 'hindi', label: 'हिन्दी' },
                    { id: 'full', label: 'Study' },
                  ] as Array<{ id: StudyLanguage; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    className={`min-h-[32px] px-2 rounded-lg text-[11px] font-semibold ${
                      language === opt.id
                        ? 'bg-amber-400 text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {drawerTab === 'chapters' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-300">
                Complete 701-verse edition · Select any chapter to read in 15-verse daily sets.
              </p>
              {GITA_CHAPTERS.map((ch) => {
                const isSelected = ch.chapterNumber === chapter;
                const isDone = progress.chaptersCompleted.includes(ch.chapterNumber);
                return (
                  <button
                    key={ch.chapterNumber}
                    type="button"
                    onClick={() => handleSelectChapter(ch.chapterNumber, 1)}
                    className={`w-full rounded-2xl p-3.5 text-left border transition-colors ${
                      isSelected
                        ? 'bg-[#776BBC]/25 border-[#776BBC]'
                        : 'bg-[#1C1826] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        Ch. {ch.chapterNumber}: {ch.meaningEn}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-amber-300 shrink-0">
                        {isDone ? '✓ ' : ''}
                        {ch.versesCount}v
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      {ch.sanskritName} · {ch.transliteration}
                    </p>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {ch.summaryEn}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {drawerTab === 'bookmarks' && (
            <div className="space-y-2.5">
              {progress.bookmarks.length === 0 ? (
                <div className="rounded-2xl bg-[#1C1826] border border-white/10 p-6 text-center space-y-2">
                  <Bookmark className="w-6 h-6 mx-auto text-amber-300" />
                  <p className="text-sm font-semibold text-white">
                    No saved verses yet
                  </p>
                  <p className="text-xs text-slate-400">
                    Tap the bookmark icon on any shloka while reading to keep it close.
                  </p>
                </div>
              ) : (
                progress.bookmarks.map((bm) => (
                  <button
                    key={`${bm.chapter}:${bm.verse}`}
                    type="button"
                    onClick={() => {
                      const pageStart =
                        Math.floor((bm.verse - 1) / PAGE_SIZE) * PAGE_SIZE + 1;
                      handleSelectChapter(bm.chapter, pageStart);
                    }}
                    className="w-full rounded-2xl bg-[#1C1826] border border-white/10 hover:border-amber-400/50 p-3.5 text-left space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                      <span>
                        Chapter {bm.chapter}, Verse {bm.verse}
                      </span>
                      <span className="text-[11px] text-slate-400">Jump to page</span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {bm.snippet}...
                    </p>
                  </button>
                ))
              )}
            </div>
          )}

          {drawerTab === 'read' && (
            <>
              {/* Chapter Intro Banner */}
              <div className="rounded-2xl bg-[#1E1A2A] border border-amber-300/20 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-300">
                    {chapterMeta.sanskritName}
                  </span>
                  <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                    Verses {startVerse}–{endVerse} of {totalInChapter}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {chapterMeta.summaryEn}
                </p>
              </div>

              {offlineFallback && (
                <div className="rounded-2xl bg-amber-500/15 border border-amber-400/35 px-3.5 py-2.5 text-xs text-amber-200">
                  Archive unreachable right now — showing built-in essential verses. Previously opened pages load offline automatically.
                </div>
              )}

              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-300" />
                  <p className="text-xs">
                    Loading Chapter {chapterMeta.chapterNumber} verses {startVerse}–{endVerse}...
                  </p>
                </div>
              ) : (
                verses.map((v) => {
                  const saved = isBookmarked(v.chapter, v.verse);
                  const key = `${v.chapter}:${v.verse}`;
                  const showPurport = Boolean(expandedPurport[key]);
                  return (
                    <article
                      key={key}
                      className="rounded-2xl bg-[#1A1624] border border-white/10 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 font-mono text-[11px] font-bold">
                          BG {v.chapter}.{v.verse}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(v)}
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark verse'}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            saved
                              ? 'bg-amber-400 text-black'
                              : 'bg-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {v.slok && (
                        <p className="text-sm leading-relaxed text-amber-100 whitespace-pre-line font-medium">
                          {v.slok}
                        </p>
                      )}

                      {language === 'full' && v.transliteration && (
                        <p className="text-xs italic text-slate-400 whitespace-pre-line leading-relaxed">
                          {v.transliteration}
                        </p>
                      )}

                      {(language === 'en-sa' || language === 'full') && v.english && (
                        <div className="space-y-1 pt-1 border-t border-white/10">
                          <p className="text-[13px] text-slate-100 leading-relaxed">
                            {v.english}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            — {v.englishAuthor}
                          </p>
                        </div>
                      )}

                      {(language === 'hindi' || language === 'full') && v.hindi && (
                        <div className="space-y-1 pt-1 border-t border-white/10">
                          <p className="text-[13px] text-emerald-100 leading-relaxed">
                            {v.hindi}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            — {v.hindiAuthor}
                          </p>
                        </div>
                      )}

                      {v.purport && (language === 'full' || showPurport) && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPurport((prev) => ({
                                ...prev,
                                [key]: !prev[key],
                              }))
                            }
                            className="text-[11px] font-semibold text-[#A89CE6] hover:underline"
                          >
                            {showPurport ? 'Hide Purport' : 'Read Purport'}
                          </button>
                          {showPurport && (
                            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                              {v.purport}
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </>
          )}
        </div>

        {/* Sticky Bottom Pagination & Complete CTA */}
        <div className="p-3.5 border-t border-white/10 bg-[#181422] space-y-2.5 shrink-0">
          {drawerTab === 'read' && (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={chapter === 1 && startVerse === 1}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 text-xs font-semibold flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev 15</span>
              </button>

              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                Ch. {chapter} · {startVerse}–{endVerse}/{totalInChapter}
              </span>

              <button
                type="button"
                onClick={handleNextPage}
                disabled={chapter === 18 && endVerse >= totalInChapter}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 text-xs font-semibold flex items-center gap-1"
              >
                <span>{endVerse >= totalInChapter && chapter < 18 ? `Ch. ${chapter + 1}` : 'Next 15'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCompleteReading}
            className="w-full min-h-[46px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
          >
            <Check className="w-4 h-4" />
            <span>
              {isAlreadyCompletedToday
                ? '15-Verse Reading Logged Today'
                : 'Mark 15 Verses Read Today'}
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}

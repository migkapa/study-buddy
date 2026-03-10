'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Question } from '@/lib/types';

export default function StudyPage() {
  const { classId } = useParams<{ classId: string }>();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [topicFilter, setTopicFilter] = useState('all');
  const [topics, setTopics] = useState<string[]>([]);
  const [stats, setStats] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    fetch(`/api/stats?classId=${classId}`)
      .then((r) => r.json())
      .then((data) => setTopics(data.topics || []));
  }, [classId]);

  useEffect(() => {
    const params = new URLSearchParams({ classId });
    if (topicFilter !== 'all') params.set('topic', topicFilter);
    fetch(`/api/questions?${params}`)
      .then((r) => r.json())
      .then((data) => {
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        setQuestions(shuffled);
        setCurrentIndex(0);
        setShowAnswer(false);
        setSelectedAnswer(null);
        setStats({ correct: 0, total: 0 });
      });
  }, [classId, topicFilter]);

  const current = questions[currentIndex];

  const handleReveal = () => setShowAnswer(true);

  const handleSelectAnswer = (answer: string) => {
    if (showAnswer) return;
    setSelectedAnswer(answer);
    setShowAnswer(true);
    const isCorrect = answer.trim().toLowerCase() === current.correct_answer.trim().toLowerCase();
    setStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowAnswer(false);
      setSelectedAnswer(null);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setShowAnswer(false);
      setSelectedAnswer(null);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="p-8 max-w-3xl mx-auto text-center py-20">
        <div className="text-sm font-mono text-[#38bdf8] uppercase tracking-wider mb-2">Study Mode</div>
        <p className="text-[#64748b]">No questions available. Upload some PDFs first.</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-px w-8 bg-[#818cf8]" />
            <span className="text-[10px] font-mono text-[#818cf8] uppercase tracking-[0.3em]">
              Study Mode
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#e2e8f0]">Flashcards</h1>
        </div>
        <div className="flex items-center gap-3">
          {stats.total > 0 && (
            <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#34d399]/10 text-[#34d399] border border-[#34d399]/20">
              {stats.correct}/{stats.total} ({Math.round((stats.correct / stats.total) * 100)}%)
            </span>
          )}
          <Select value={topicFilter} onValueChange={(v) => setTopicFilter(v ?? 'all')}>
            <SelectTrigger className="w-48 bg-[#0f172a] border-[#1e293b] text-[#94a3b8] text-xs">
              <SelectValue placeholder="All Topics" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Topics</SelectItem>
              {topics.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Progress */}
      <div className="text-xs font-mono text-[#475569] mb-4">
        Card <span className="text-[#94a3b8]">{currentIndex + 1}</span> of <span className="text-[#94a3b8]">{questions.length}</span>
      </div>

      {/* Flashcard */}
      {current && (
        <div className="card-electric rounded-lg p-6 mb-6">
          <div className="flex gap-2 mb-4">
            {current.topic && (
              <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#f59e0b]/10 text-[#fcd34d] border border-[#f59e0b]/20">
                {current.topic}
              </span>
            )}
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#1e293b] text-[#64748b] capitalize">
              {current.difficulty}
            </span>
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#1e293b] text-[#64748b]">
              {current.question_type.replace('_', ' ')}
            </span>
          </div>

          <p className="text-lg text-[#e2e8f0] mb-6 leading-relaxed">{current.question_text}</p>

          {/* MC Options */}
          {current.options && current.options.length > 0 && (
            <div className="space-y-2 mb-4">
              {current.options.map((opt, i) => {
                let classes = 'w-full text-left p-3.5 rounded-lg border text-sm transition-all duration-200 flex items-center gap-3 ';

                if (showAnswer) {
                  if (opt === current.correct_answer) {
                    classes += 'bg-[#34d399]/10 border-[#34d399]/30 text-[#6ee7b7]';
                  } else if (opt === selectedAnswer) {
                    classes += 'bg-[#ef4444]/10 border-[#ef4444]/30 text-[#fca5a5]';
                  } else {
                    classes += 'opacity-30 border-[#1e293b] text-[#475569]';
                  }
                } else {
                  classes += 'border-[#1e293b] text-[#94a3b8] hover:border-[#38bdf8]/30 hover:bg-[#38bdf8]/5 hover:text-[#e2e8f0] cursor-pointer';
                }

                return (
                  <button
                    key={i}
                    className={classes}
                    onClick={() => handleSelectAnswer(opt)}
                    disabled={showAnswer}
                  >
                    <span className="w-7 h-7 rounded flex items-center justify-center text-xs font-mono font-bold shrink-0 bg-[#1e293b] text-[#475569]">
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {/* Non-MC reveal */}
          {(!current.options || current.options.length === 0) && !showAnswer && (
            <button
              onClick={handleReveal}
              className="w-full py-3 rounded-lg border border-[#1e293b] text-sm text-[#94a3b8] hover:border-[#818cf8]/30 hover:bg-[#818cf8]/5 transition-all"
            >
              Show Answer
            </button>
          )}

          {/* Answer revealed */}
          {showAnswer && (
            <div className="mt-4 p-4 rounded-lg bg-[#34d399]/5 border border-[#34d399]/20">
              <div className="text-[10px] font-mono text-[#34d399] uppercase tracking-wider mb-1">
                Correct Answer
              </div>
              <div className="text-[#6ee7b7]">{current.correct_answer}</div>
              {current.explanation && (
                <div className="mt-2 text-xs text-[#64748b]">{current.explanation}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="px-4 py-2 rounded-lg border border-[#1e293b] text-sm text-[#94a3b8] hover:border-[#38bdf8]/30 hover:text-[#e2e8f0] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        <button
          onClick={handleNext}
          disabled={currentIndex >= questions.length - 1}
          className="px-4 py-2 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Next Card
        </button>
      </div>
    </div>
  );
}

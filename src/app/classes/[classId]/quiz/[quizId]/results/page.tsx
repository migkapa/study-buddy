'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface ResultQuestion {
  question_text: string;
  question_type: string;
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  topic: string | null;
  user_answer: string | null;
  is_correct: number | null;
  question_order: number;
}

interface Results {
  session: { score: number; total_points: number; title: string; completed_at: string; question_count: number };
  questions: ResultQuestion[];
  topicBreakdown: Record<string, { correct: number; total: number }>;
}

export default function ResultsPage() {
  const { classId, quizId } = useParams<{ classId: string; quizId: string }>();
  const [results, setResults] = useState<Results | null>(null);
  const [showWrongOnly, setShowWrongOnly] = useState(false);

  useEffect(() => {
    fetch(`/api/quiz/${quizId}/results`)
      .then((r) => r.json())
      .then(setResults);
  }, [quizId]);

  if (!results) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="text-center py-20">
          <div className="inline-block w-8 h-8 border-2 border-[#38bdf8] border-t-transparent rounded-full animate-spin mb-4" />
          <div className="text-sm font-mono text-[#64748b]">LOADING RESULTS...</div>
        </div>
      </div>
    );
  }

  const { session, questions, topicBreakdown } = results;
  const percentage = session.total_points > 0 ? Math.round((session.score / session.total_points) * 100) : 0;
  const wrong = questions.filter((q) => !q.is_correct);
  const displayQuestions = showWrongOnly ? wrong : questions;

  const getScoreColor = () => {
    if (percentage >= 80) return '#34d399';
    if (percentage >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Score Card */}
      <div className="card-electric rounded-lg p-8 mb-8">
        <div className="text-center">
          <div className="text-[10px] font-mono text-[#475569] uppercase tracking-[0.3em] mb-4">
            QUIZ RESULTS
          </div>

          {/* Score circle */}
          <div className="relative w-36 h-36 mx-auto mb-6">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 144 144">
              <circle cx="72" cy="72" r="62" fill="none" stroke="#1e293b" strokeWidth="8" />
              <circle
                cx="72" cy="72" r="62" fill="none"
                stroke={getScoreColor()}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 62}`}
                strokeDashoffset={`${2 * Math.PI * 62 * (1 - percentage / 100)}`}
                className="transition-all duration-1000"
                style={{ filter: `drop-shadow(0 0 6px ${getScoreColor()}40)` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-bold font-mono" style={{ color: getScoreColor() }}>
                {percentage}%
              </span>
            </div>
          </div>

          <div className="text-lg font-mono text-[#94a3b8] mb-6">
            <span style={{ color: getScoreColor() }}>{session.score}</span>
            <span className="text-[#475569]"> / </span>
            <span>{session.total_points}</span>
            <span className="text-[#475569] text-sm ml-2">correct</span>
          </div>

          <div className="flex gap-3 justify-center">
            <Link
              href={`/classes/${classId}/quiz/new`}
              className="px-5 py-2.5 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors"
            >
              Take Another Quiz
            </Link>
            <Link
              href={`/classes/${classId}/study`}
              className="px-5 py-2.5 rounded-lg border border-[#1e293b] text-sm text-[#94a3b8] hover:border-[#38bdf8]/30 hover:text-[#e2e8f0] transition-all"
            >
              Study Weak Areas
            </Link>
          </div>
        </div>
      </div>

      {/* Topic Breakdown */}
      {Object.keys(topicBreakdown).length > 0 && (
        <div className="card-electric rounded-lg p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-sm font-semibold text-[#e2e8f0]">Performance by Topic</h2>
            <div className="h-px flex-1 bg-[#1e293b]" />
          </div>
          <div className="space-y-3">
            {Object.entries(topicBreakdown).map(([topic, stats]) => {
              const pct = Math.round((stats.correct / stats.total) * 100);
              const barColor = pct >= 70 ? '#34d399' : pct >= 40 ? '#f59e0b' : '#ef4444';
              return (
                <div key={topic} className="flex items-center gap-3">
                  <span className="w-36 text-xs text-[#94a3b8] truncate">{topic}</span>
                  <div className="flex-1 h-1.5 bg-[#1e293b] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <span className="text-xs font-mono w-24 text-right" style={{ color: barColor }}>
                    {stats.correct}/{stats.total} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Question Review */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-[#e2e8f0]">Question Review</h2>
        <button
          onClick={() => setShowWrongOnly(!showWrongOnly)}
          className={`text-xs font-mono px-3 py-1.5 rounded border transition-all ${
            showWrongOnly
              ? 'bg-[#ef4444]/10 border-[#ef4444]/20 text-[#ef4444]'
              : 'border-[#1e293b] text-[#64748b] hover:border-[#38bdf8]/30'
          }`}
        >
          {showWrongOnly ? `Wrong Only (${wrong.length})` : `All (${questions.length})`}
        </button>
      </div>

      <div className="space-y-3">
        {displayQuestions.map((q, i) => (
          <div
            key={i}
            className={`rounded-lg border p-4 ${
              q.is_correct
                ? 'border-[#34d399]/20 bg-[#34d399]/5'
                : 'border-[#ef4444]/20 bg-[#ef4444]/5'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-7 h-7 rounded flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                q.is_correct
                  ? 'bg-[#34d399]/20 text-[#34d399]'
                  : 'bg-[#ef4444]/20 text-[#ef4444]'
              }`}>
                {q.is_correct ? 'O' : 'X'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex gap-2 mb-2">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e293b] text-[#475569]">
                    #{q.question_order + 1}
                  </span>
                  {q.topic && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f59e0b]/10 text-[#fcd34d]">
                      {q.topic}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#e2e8f0] mb-3">{q.question_text}</p>

                {q.options && (
                  <div className="space-y-1 mb-3">
                    {q.options.map((opt, j) => {
                      const isCorrect = opt === q.correct_answer;
                      const isUserAnswer = opt === q.user_answer;
                      let optClass = 'text-xs px-3 py-1.5 rounded ';

                      if (isCorrect) {
                        optClass += 'bg-[#34d399]/10 text-[#6ee7b7] font-medium';
                      } else if (isUserAnswer && !q.is_correct) {
                        optClass += 'bg-[#ef4444]/10 text-[#fca5a5] line-through';
                      } else {
                        optClass += 'text-[#475569]';
                      }

                      return (
                        <div key={j} className={optClass}>
                          {String.fromCharCode(65 + j)}. {opt}
                          {isCorrect && <span className="ml-2 text-[10px] font-mono">(correct)</span>}
                          {isUserAnswer && !isCorrect && <span className="ml-2 text-[10px] font-mono">(your answer)</span>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {!q.options && (
                  <div className="text-xs space-y-1 mb-2">
                    <div>
                      <span className="text-[#64748b]">Your answer: </span>
                      <span className={q.is_correct ? 'text-[#34d399]' : 'text-[#ef4444] line-through'}>
                        {q.user_answer || '(no answer)'}
                      </span>
                    </div>
                    {!q.is_correct && (
                      <div>
                        <span className="text-[#64748b]">Correct: </span>
                        <span className="text-[#34d399] font-medium">{q.correct_answer}</span>
                      </div>
                    )}
                  </div>
                )}

                {q.explanation && (
                  <div className="text-xs text-[#64748b] bg-[#0f172a] p-2 rounded mt-2">
                    {q.explanation}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

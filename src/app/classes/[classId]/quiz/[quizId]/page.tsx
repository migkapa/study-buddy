'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';

interface QuizQuestion {
  id: string;
  question_id: string;
  question_order: number;
  question: {
    id: string;
    question_text: string;
    question_type: string;
    options: string[] | null;
    correct_answer: string;
    explanation: string | null;
    topic: string | null;
    difficulty: string;
    points: number;
  };
}

type AnswerResult = { answer: string; correct: boolean };

export default function QuizPage() {
  const { classId, quizId } = useParams<{ classId: string; quizId: string }>();
  const router = useRouter();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, AnswerResult>>({});
  const [locked, setLocked] = useState<Record<string, boolean>>({});
  const [fillInput, setFillInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/quiz/${quizId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.isCompleted) {
          router.replace(`/classes/${classId}/quiz/${quizId}/results`);
          return;
        }
        setQuestions(data.questions || []);
        setLoading(false);
      });
  }, [quizId, classId, router]);

  const current = questions[currentIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(results).length;
  const correctCount = Object.values(results).filter((r) => r.correct).length;

  useEffect(() => {
    if (current) {
      const hasOptions = current.question.options && current.question.options.length > 0;
      if (!hasOptions) {
        setFillInput(answers[current.question.id] || '');
      }
    }
  }, [currentIndex]);

  const handleSelectOption = (questionId: string, option: string, correctAnswer: string) => {
    if (locked[questionId]) return;
    const isCorrect = option.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    setResults((prev) => ({ ...prev, [questionId]: { answer: option, correct: isCorrect } }));
    setLocked((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleSubmitFill = (questionId: string, correctAnswer: string) => {
    if (locked[questionId] || !fillInput.trim()) return;
    const isCorrect = fillInput.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
    setAnswers((prev) => ({ ...prev, [questionId]: fillInput }));
    setResults((prev) => ({ ...prev, [questionId]: { answer: fillInput, correct: isCorrect } }));
    setLocked((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleSubmitQuiz = async () => {
    if (answeredCount < totalQuestions) {
      const unanswered = totalQuestions - answeredCount;
      if (!confirm(`You have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}. Submit anyway?`)) {
        return;
      }
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quiz/${quizId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      if (res.ok) {
        router.push(`/classes/${classId}/quiz/${quizId}/results`);
      }
    } catch {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="text-center py-20">
          <div className="inline-block w-8 h-8 border-2 border-[#38bdf8] border-t-transparent rounded-full animate-spin mb-4" />
          <div className="text-sm font-mono text-[#64748b]">LOADING QUIZ...</div>
        </div>
      </div>
    );
  }
  if (!current) return <div className="p-8 text-[#64748b] font-mono">No questions found.</div>;

  const qId = current.question.id;
  const isLocked = locked[qId];
  const result = results[qId];
  const hasOptions = current.question.options && current.question.options.length > 0;

  return (
    <div className="p-8 max-w-3xl mx-auto">
      {/* Progress Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-[#38bdf8] uppercase tracking-wider">Question</span>
            <span className="text-2xl font-bold font-mono text-[#e2e8f0]">
              {currentIndex + 1}<span className="text-[#475569]">/{totalQuestions}</span>
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-[#34d399]">{correctCount} correct</span>
            <span className="text-[#475569]">/</span>
            <span className="text-[#94a3b8]">{answeredCount} answered</span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="h-1 bg-[#1e293b] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${(answeredCount / totalQuestions) * 100}%`,
              background: 'linear-gradient(90deg, #38bdf8, #818cf8)',
            }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="card-electric rounded-lg p-6 mb-6">
        {/* Meta badges */}
        <div className="flex items-center gap-2 mb-4">
          <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#38bdf8]/10 text-[#38bdf8] border border-[#38bdf8]/20">
            Q{currentIndex + 1}
          </span>
          {current.question.topic && (
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#f59e0b]/10 text-[#fcd34d] border border-[#f59e0b]/20">
              {current.question.topic}
            </span>
          )}
          <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#1e293b] text-[#64748b] border border-[#334155] capitalize">
            {current.question.difficulty}
          </span>
        </div>

        {/* Question text */}
        <p className="text-lg text-[#e2e8f0] mb-6 leading-relaxed">{current.question.question_text}</p>

        {/* Multiple Choice / True-False */}
        {hasOptions ? (
          <div className="space-y-2">
            {current.question.options!.map((option, i) => {
              let classes = 'w-full text-left p-3.5 rounded-lg border text-sm transition-all duration-200 flex items-center gap-3 ';

              if (isLocked) {
                if (option === current.question.correct_answer) {
                  classes += 'bg-[#34d399]/10 border-[#34d399]/30 text-[#6ee7b7]';
                } else if (option === result?.answer && !result.correct) {
                  classes += 'bg-[#ef4444]/10 border-[#ef4444]/30 text-[#fca5a5] line-through';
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
                  onClick={() => handleSelectOption(qId, option, current.question.correct_answer)}
                  disabled={isLocked}
                >
                  <span className={`w-7 h-7 rounded flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                    isLocked && option === current.question.correct_answer
                      ? 'bg-[#34d399]/20 text-[#34d399]'
                      : isLocked && option === result?.answer && !result.correct
                      ? 'bg-[#ef4444]/20 text-[#ef4444]'
                      : 'bg-[#1e293b] text-[#475569]'
                  }`}>
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{option}</span>
                  {isLocked && option === current.question.correct_answer && (
                    <span className="ml-auto text-[10px] font-mono text-[#34d399]">CORRECT</span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          /* Fill in blank */
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={isLocked ? (answers[qId] || '') : fillInput}
                onChange={(e) => !isLocked && setFillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmitFill(qId, current.question.correct_answer);
                }}
                placeholder="Type your answer..."
                className="text-base bg-[#0f172a] border-[#1e293b] text-[#e2e8f0] placeholder:text-[#334155] focus:border-[#38bdf8]"
                disabled={isLocked}
              />
              {!isLocked && (
                <button
                  onClick={() => handleSubmitFill(qId, current.question.correct_answer)}
                  className="px-5 py-2 rounded-lg bg-[#38bdf8] text-[#0a0e1a] font-semibold text-sm hover:bg-[#7dd3fc] transition-colors"
                >
                  Check
                </button>
              )}
            </div>
            {isLocked && !result?.correct && (
              <div className="text-sm p-3 rounded-lg bg-[#1e293b] border border-[#334155]">
                <span className="text-[#64748b]">Correct answer: </span>
                <span className="font-medium text-[#34d399]">{current.question.correct_answer}</span>
              </div>
            )}
          </div>
        )}

        {/* Feedback after answering */}
        {isLocked && (
          <div className={`mt-4 p-3 rounded-lg border text-sm ${
            result?.correct
              ? 'bg-[#34d399]/5 border-[#34d399]/20'
              : 'bg-[#ef4444]/5 border-[#ef4444]/20'
          }`}>
            <span className={`font-semibold font-mono text-xs uppercase tracking-wider ${
              result?.correct ? 'text-[#34d399]' : 'text-[#ef4444]'
            }`}>
              {result?.correct ? 'Correct!' : 'Incorrect'}
            </span>
            {current.question.explanation && (
              <p className="mt-2 text-[#94a3b8] text-xs leading-relaxed">{current.question.explanation}</p>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
          className="px-4 py-2 rounded-lg border border-[#1e293b] text-sm text-[#94a3b8] hover:border-[#38bdf8]/30 hover:text-[#e2e8f0] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Previous
        </button>

        {/* Question dots */}
        <div className="flex gap-1 flex-wrap justify-center max-w-md">
          {questions.map((q, i) => {
            const r = results[q.question.id];
            let dotClass = 'w-7 h-7 rounded text-[10px] font-mono font-bold transition-all duration-200 ';

            if (i === currentIndex) {
              dotClass += 'bg-[#38bdf8] text-[#0a0e1a] ring-2 ring-[#38bdf8]/30';
            } else if (r?.correct) {
              dotClass += 'bg-[#34d399]/20 text-[#34d399] border border-[#34d399]/30';
            } else if (r && !r.correct) {
              dotClass += 'bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/30';
            } else {
              dotClass += 'bg-[#1e293b] text-[#475569] hover:bg-[#334155]';
            }

            return (
              <button key={i} onClick={() => setCurrentIndex(i)} className={dotClass}>
                {i + 1}
              </button>
            );
          })}
        </div>

        {currentIndex < totalQuestions - 1 ? (
          <button
            onClick={() => setCurrentIndex((prev) => prev + 1)}
            className="px-4 py-2 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors"
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleSubmitQuiz}
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-[#f59e0b] text-[#0a0e1a] text-sm font-semibold hover:bg-[#fbbf24] transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        )}
      </div>
    </div>
  );
}

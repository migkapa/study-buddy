'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';

export default function NewQuizPage() {
  const { classId } = useParams<{ classId: string }>();
  const router = useRouter();
  const [questionCount, setQuestionCount] = useState(20);
  const [topics, setTopics] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedDifficulties, setSelectedDifficulties] = useState<string[]>([]);
  const [prioritizeWeak, setPrioritizeWeak] = useState(true);
  const [avoidRecent, setAvoidRecent] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [totalQuestions, setTotalQuestions] = useState(0);

  useEffect(() => {
    fetch(`/api/stats?classId=${classId}`)
      .then((r) => r.json())
      .then((data) => {
        setTopics(data.topics || []);
        setTotalQuestions(data.questionCount || 0);
      });
  }, [classId]);

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const toggleDifficulty = (d: string) => {
    setSelectedDifficulties((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');

    try {
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId,
          questionCount,
          topicFilter: selectedTopics.length > 0 ? selectedTopics : undefined,
          difficultyFilter: selectedDifficulties.length > 0 ? selectedDifficulties : undefined,
          prioritizeWeakAreas: prioritizeWeak,
          avoidRecentQuestions: avoidRecent,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to generate quiz');
      } else {
        router.push(`/classes/${classId}/quiz/${data.sessionId}`);
      }
    } catch {
      setError('Failed to generate quiz');
    }

    setGenerating(false);
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-px w-8 bg-[#38bdf8]" />
          <span className="text-[10px] font-mono text-[#38bdf8] uppercase tracking-[0.3em]">
            Quiz Generator
          </span>
        </div>
        <h1 className="text-2xl font-bold text-[#e2e8f0]">Generate Practice Quiz</h1>
      </div>

      {totalQuestions === 0 ? (
        <div className="card-electric rounded-lg p-8 text-center">
          <div className="text-sm text-[#64748b] mb-4">No questions in the bank yet. Upload some PDFs first.</div>
          <button
            onClick={() => router.push(`/classes/${classId}/upload`)}
            className="px-5 py-2.5 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors"
          >
            Upload PDFs
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card-electric rounded-lg p-6 space-y-6">
            {/* Question Count */}
            <div>
              <label className="text-xs font-mono text-[#64748b] uppercase tracking-wider block mb-2">
                Number of Questions
              </label>
              <div className="flex items-center gap-3">
                <Input
                  type="number"
                  min={1}
                  max={totalQuestions}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(parseInt(e.target.value) || 1)}
                  className="w-24 bg-[#0f172a] border-[#1e293b] text-[#e2e8f0] font-mono"
                />
                <span className="text-xs text-[#475569] font-mono">
                  / {totalQuestions} available
                </span>
              </div>
              <div className="flex gap-2 mt-3">
                {[10, 20, 30, 40].map((n) => (
                  <button
                    key={n}
                    onClick={() => setQuestionCount(Math.min(n, totalQuestions))}
                    className={`px-3 py-1.5 rounded text-xs font-mono transition-all ${
                      questionCount === n
                        ? 'bg-[#38bdf8] text-[#0a0e1a] font-bold'
                        : 'border border-[#1e293b] text-[#64748b] hover:border-[#38bdf8]/30 hover:text-[#94a3b8]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic Filter */}
            {topics.length > 0 && (
              <div>
                <label className="text-xs font-mono text-[#64748b] uppercase tracking-wider block mb-2">
                  Topics <span className="normal-case">(leave empty for all)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {topics.map((t) => (
                    <button
                      key={t}
                      onClick={() => toggleTopic(t)}
                      className={`text-[11px] font-mono px-2.5 py-1 rounded border transition-all ${
                        selectedTopics.includes(t)
                          ? 'bg-[#f59e0b]/15 text-[#fcd34d] border-[#f59e0b]/30'
                          : 'border-[#1e293b] text-[#64748b] hover:border-[#f59e0b]/20 hover:text-[#94a3b8]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Difficulty */}
            <div>
              <label className="text-xs font-mono text-[#64748b] uppercase tracking-wider block mb-2">
                Difficulty <span className="normal-case">(leave empty for all)</span>
              </label>
              <div className="flex gap-2">
                {['easy', 'medium', 'hard'].map((d) => {
                  const colors: Record<string, string> = { easy: '#34d399', medium: '#f59e0b', hard: '#ef4444' };
                  return (
                    <button
                      key={d}
                      onClick={() => toggleDifficulty(d)}
                      className={`text-[11px] font-mono px-3 py-1.5 rounded border capitalize transition-all ${
                        selectedDifficulties.includes(d)
                          ? `border-[${colors[d]}]/30 text-[${colors[d]}]`
                          : 'border-[#1e293b] text-[#64748b] hover:text-[#94a3b8]'
                      }`}
                      style={selectedDifficulties.includes(d) ? {
                        backgroundColor: `${colors[d]}15`,
                        borderColor: `${colors[d]}40`,
                        color: colors[d],
                      } : {}}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Options */}
            <div className="space-y-3 pt-2 border-t border-[#1e293b]">
              {[
                { checked: prioritizeWeak, onChange: setPrioritizeWeak, label: 'Prioritize weak areas (questions you get wrong more often)' },
                { checked: avoidRecent, onChange: setAvoidRecent, label: 'Avoid recently seen questions' },
              ].map((opt) => (
                <label key={opt.label} className="flex items-center gap-3 cursor-pointer group">
                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                    opt.checked
                      ? 'bg-[#38bdf8] border-[#38bdf8]'
                      : 'border-[#334155] group-hover:border-[#38bdf8]/50'
                  }`}>
                    {opt.checked && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="#0a0e1a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <span className="text-xs text-[#94a3b8]" onClick={() => opt.onChange(!opt.checked)}>
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="text-sm p-3 rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] font-mono">
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full py-3 rounded-lg bg-[#38bdf8] text-[#0a0e1a] font-semibold text-sm hover:bg-[#7dd3fc] transition-colors disabled:opacity-50 glow-blue"
          >
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block w-4 h-4 border-2 border-[#0a0e1a] border-t-transparent rounded-full animate-spin" />
                Generating...
              </span>
            ) : (
              `Start ${questionCount}-Question Quiz`
            )}
          </button>
        </div>
      )}
    </div>
  );
}

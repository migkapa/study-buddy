'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Question } from '@/lib/types';

export default function QuestionBankPage() {
  const { classId } = useParams<{ classId: string }>();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [topics, setTopics] = useState<string[]>([]);
  const [showAnswer, setShowAnswer] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadQuestions();
    fetch(`/api/stats?classId=${classId}`)
      .then((r) => r.json())
      .then((data) => setTopics(data.topics || []));
  }, [classId]);

  const loadQuestions = () => {
    const params = new URLSearchParams({ classId });
    fetch(`/api/questions?${params}`)
      .then((r) => r.json())
      .then(setQuestions);
  };

  const filtered = questions.filter((q) => {
    if (search && !q.question_text.toLowerCase().includes(search.toLowerCase())) return false;
    if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
    if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
    return true;
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    await fetch(`/api/questions/${id}`, { method: 'DELETE' });
    loadQuestions();
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-px w-8 bg-[#f59e0b]" />
            <span className="text-[10px] font-mono text-[#f59e0b] uppercase tracking-[0.3em]">
              Question Bank
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#e2e8f0]">All Questions</h1>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#f59e0b]/10 text-[#fcd34d] border border-[#f59e0b]/20">
          {filtered.length} questions
        </span>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <Input
          placeholder="Search questions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm bg-[#0f172a] border-[#1e293b] text-[#e2e8f0] placeholder:text-[#334155]"
        />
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
        <Select value={difficultyFilter} onValueChange={(v) => setDifficultyFilter(v ?? 'all')}>
          <SelectTrigger className="w-36 bg-[#0f172a] border-[#1e293b] text-[#94a3b8] text-xs">
            <SelectValue placeholder="All Levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="easy">Easy</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="hard">Hard</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Questions */}
      <div className="space-y-2">
        {filtered.map((q) => (
          <div key={q.id} className="card-electric rounded-lg p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex gap-2 mb-2">
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e293b] text-[#475569]">
                    {q.question_type.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e293b] text-[#475569] capitalize">
                    {q.difficulty}
                  </span>
                  {q.topic && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f59e0b]/10 text-[#fcd34d]">
                      {q.topic}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#e2e8f0] mb-2">{q.question_text}</p>

                {q.options && (
                  <div className="ml-3 space-y-0.5 text-xs">
                    {q.options.map((opt, i) => (
                      <div
                        key={i}
                        className={showAnswer[q.id] && opt === q.correct_answer ? 'text-[#34d399] font-medium' : 'text-[#475569]'}
                      >
                        {String.fromCharCode(65 + i)}. {opt}
                      </div>
                    ))}
                  </div>
                )}

                {showAnswer[q.id] && (
                  <div className="mt-2 p-2 bg-[#34d399]/5 border border-[#34d399]/20 rounded text-xs">
                    <span className="font-medium text-[#34d399]">Answer:</span>{' '}
                    <span className="text-[#6ee7b7]">{q.correct_answer}</span>
                    {q.explanation && (
                      <div className="text-[#64748b] mt-1">{q.explanation}</div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => setShowAnswer((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                  className="px-2.5 py-1 rounded text-[10px] font-mono border border-[#1e293b] text-[#64748b] hover:text-[#94a3b8] hover:border-[#38bdf8]/30 transition-all"
                >
                  {showAnswer[q.id] ? 'Hide' : 'Show'}
                </button>
                <button
                  onClick={() => handleDelete(q.id)}
                  className="px-2.5 py-1 rounded text-[10px] font-mono border border-[#1e293b] text-[#ef4444] hover:bg-[#ef4444]/10 hover:border-[#ef4444]/30 transition-all"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-[#64748b] text-sm">
            {questions.length === 0 ? 'No questions yet. Upload PDFs to get started.' : 'No questions match your filters.'}
          </div>
        )}
      </div>
    </div>
  );
}

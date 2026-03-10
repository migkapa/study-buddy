'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface Stats {
  questionCount: number;
  topicCounts: { topic: string; count: number }[];
  quizHistory: { id: string; title: string; score: number; total_points: number; completed_at: string }[];
  weakTopics: { topic: string; accuracy: number }[];
  topics: string[];
}

export default function ClassDetailPage() {
  const { classId } = useParams<{ classId: string }>();
  const [stats, setStats] = useState<Stats | null>(null);
  const [className, setClassName] = useState('');

  useEffect(() => {
    fetch('/api/classes')
      .then((r) => r.json())
      .then((classes) => {
        const cls = classes.find((c: { id: string }) => c.id === classId);
        if (cls) setClassName(cls.name);
      });

    fetch(`/api/stats?classId=${classId}`)
      .then((r) => r.json())
      .then(setStats);
  }, [classId]);

  if (!stats) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <div className="text-center py-20">
          <div className="inline-block w-8 h-8 border-2 border-[#38bdf8] border-t-transparent rounded-full animate-spin mb-4" />
          <div className="text-sm font-mono text-[#64748b]">LOADING...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-px w-8 bg-[#38bdf8]" />
          <span className="text-[10px] font-mono text-[#38bdf8] uppercase tracking-[0.3em]">
            Class Overview
          </span>
        </div>
        <h1 className="text-3xl font-bold text-[#e2e8f0] tracking-tight">{className}</h1>
        <p className="text-[#64748b] mt-1 text-sm">Manage your study materials and take practice quizzes.</p>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3 mb-8">
        {[
          { href: `/classes/${classId}/upload`, label: 'Upload PDFs', primary: true },
          { href: `/classes/${classId}/quiz/new`, label: 'Take Quiz', primary: false },
          { href: `/classes/${classId}/study`, label: 'Study Mode', primary: false },
          { href: `/classes/${classId}/questions`, label: 'Question Bank', primary: false },
        ].map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              action.primary
                ? 'bg-[#38bdf8] text-[#0a0e1a] hover:bg-[#7dd3fc]'
                : 'border border-[#1e293b] text-[#94a3b8] hover:border-[#38bdf8]/30 hover:text-[#e2e8f0]'
            }`}
          >
            {action.label}
          </Link>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'QUESTIONS', value: stats.questionCount, color: '#f59e0b' },
          { label: 'TOPICS', value: stats.topicCounts.length, color: '#38bdf8' },
          { label: 'QUIZZES', value: stats.quizHistory.length, color: '#34d399' },
          {
            label: 'AVG SCORE',
            value: stats.quizHistory.length > 0
              ? Math.round(stats.quizHistory.reduce((s, q) => s + (q.score / q.total_points) * 100, 0) / stats.quizHistory.length) + '%'
              : '--',
            color: '#818cf8',
          },
        ].map((stat) => (
          <div key={stat.label} className="card-electric rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stat.color }} />
              <span className="text-[10px] font-mono text-[#475569] uppercase tracking-[0.15em]">{stat.label}</span>
            </div>
            <div className="text-2xl font-bold font-mono" style={{ color: stat.color }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Topics */}
      {stats.topicCounts.length > 0 && (
        <div className="card-electric rounded-lg p-5 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm font-semibold text-[#e2e8f0]">Topics</span>
            <div className="h-px flex-1 bg-[#1e293b]" />
          </div>
          <div className="flex flex-wrap gap-2">
            {stats.topicCounts.map((t) => (
              <span
                key={t.topic}
                className="text-[10px] font-mono px-2.5 py-1 rounded bg-[#f59e0b]/10 text-[#fcd34d] border border-[#f59e0b]/20"
              >
                {t.topic || 'General'} ({t.count})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Weak Areas */}
      {stats.weakTopics.length > 0 && (
        <div className="card-electric rounded-lg p-5 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm font-semibold text-[#e2e8f0]">Areas to Focus On</span>
            <div className="h-px flex-1 bg-[#1e293b]" />
          </div>
          <div className="space-y-3">
            {stats.weakTopics.slice(0, 5).map((t) => {
              const barColor = t.accuracy >= 70 ? '#34d399' : t.accuracy >= 40 ? '#f59e0b' : '#ef4444';
              return (
                <div key={t.topic} className="flex items-center gap-3">
                  <span className="w-36 text-xs text-[#94a3b8] truncate">{t.topic}</span>
                  <div className="flex-1 h-1.5 bg-[#1e293b] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${t.accuracy}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <span className="text-xs font-mono w-10 text-right" style={{ color: barColor }}>
                    {t.accuracy}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Quizzes */}
      {stats.quizHistory.length > 0 && (
        <div className="card-electric rounded-lg p-5 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm font-semibold text-[#e2e8f0]">Recent Quizzes</span>
            <div className="h-px flex-1 bg-[#1e293b]" />
          </div>
          <div className="space-y-1">
            {stats.quizHistory.slice(0, 10).map((q) => {
              const pct = Math.round((q.score / q.total_points) * 100);
              const scoreColor = pct >= 70 ? '#34d399' : pct >= 50 ? '#f59e0b' : '#ef4444';
              return (
                <Link
                  key={q.id}
                  href={`/classes/${classId}/quiz/${q.id}/results`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-[#1e293b]/50 transition-colors group"
                >
                  <span className="text-sm text-[#94a3b8] group-hover:text-[#e2e8f0] transition-colors">{q.title}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono px-2 py-0.5 rounded" style={{ backgroundColor: `${scoreColor}15`, color: scoreColor, border: `1px solid ${scoreColor}30` }}>
                      {q.score}/{q.total_points} ({pct}%)
                    </span>
                    <span className="text-[10px] font-mono text-[#475569]">
                      {new Date(q.completed_at).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {stats.questionCount === 0 && (
        <div className="rounded-lg border border-dashed border-[#1e293b] p-12 text-center">
          <div className="text-sm text-[#64748b] mb-4">No questions yet. Upload your quiz PDFs to get started!</div>
          <Link
            href={`/classes/${classId}/upload`}
            className="inline-block px-5 py-2.5 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors"
          >
            Upload PDFs
          </Link>
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface ClassItem {
  id: string;
  name: string;
  description: string;
  question_count: number;
  quiz_count: number;
}

export default function Dashboard() {
  const [classes, setClasses] = useState<ClassItem[]>([]);

  useEffect(() => {
    fetch('/api/classes')
      .then((r) => r.json())
      .then(setClasses);
  }, []);

  const totalQuestions = classes.reduce((sum, c) => sum + c.question_count, 0);
  const totalQuizzes = classes.reduce((sum, c) => sum + c.quiz_count, 0);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-px w-8 bg-[#38bdf8]" />
          <span className="text-[10px] font-mono text-[#38bdf8] uppercase tracking-[0.3em]">
            Control Panel
          </span>
        </div>
        <h1 className="text-4xl font-bold text-[#e2e8f0] tracking-tight">
          VOLT<span className="text-[#38bdf8]">QUIZ</span>
        </h1>
        <p className="text-[#64748b] mt-2 text-sm">
          Upload past quizzes, build your question bank, and practice for exams.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        {[
          { label: 'CLASSES', value: classes.length, color: '#38bdf8' },
          { label: 'QUESTIONS', value: totalQuestions, color: '#f59e0b' },
          { label: 'QUIZZES', value: totalQuizzes, color: '#34d399' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="card-electric rounded-lg p-5 group"
          >
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-1.5 h-1.5 rounded-full animate-pulse-glow"
                style={{ backgroundColor: stat.color }}
              />
              <span className="text-[10px] font-mono text-[#475569] uppercase tracking-[0.2em]">
                {stat.label}
              </span>
            </div>
            <div
              className="text-4xl font-bold font-mono"
              style={{ color: stat.color }}
            >
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Classes Section */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-4">
          <h2 className="text-lg font-semibold text-[#e2e8f0]">Your Classes</h2>
          <div className="h-px flex-1 bg-[#1e293b]" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {classes.map((cls) => (
          <Link key={cls.id} href={`/classes/${cls.id}`}>
            <div className="card-electric rounded-lg p-5 group cursor-pointer h-full">
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-base font-semibold text-[#e2e8f0] group-hover:text-[#38bdf8] transition-colors">
                  {cls.name}
                </h3>
                <span className="text-[10px] font-mono px-2 py-1 rounded bg-[#38bdf8]/10 text-[#38bdf8] border border-[#38bdf8]/20">
                  ACTIVE
                </span>
              </div>
              <p className="text-xs text-[#64748b] mb-4 line-clamp-2">{cls.description}</p>
              <div className="flex gap-4 text-xs font-mono">
                <span className="text-[#f59e0b]">{cls.question_count} <span className="text-[#475569]">questions</span></span>
                <span className="text-[#34d399]">{cls.quiz_count} <span className="text-[#475569]">quizzes</span></span>
              </div>
            </div>
          </Link>
        ))}

        <Link href="/classes">
          <div className="rounded-lg p-5 border border-dashed border-[#1e293b] hover:border-[#38bdf8]/30 hover:bg-[#38bdf8]/5 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[160px] group">
            <div className="w-12 h-12 rounded-lg border border-dashed border-[#1e293b] group-hover:border-[#38bdf8]/30 flex items-center justify-center mb-3 transition-colors">
              <span className="text-2xl font-light text-[#475569] group-hover:text-[#38bdf8] transition-colors">+</span>
            </div>
            <span className="text-xs font-mono text-[#475569] group-hover:text-[#94a3b8] transition-colors uppercase tracking-wider">
              Add New Class
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

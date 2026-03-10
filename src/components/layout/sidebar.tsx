'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

interface ClassItem {
  id: string;
  name: string;
  question_count: number;
  quiz_count: number;
}

const navItems = [
  { label: 'Upload PDFs', path: '/upload', icon: '>' },
  { label: 'Question Bank', path: '/questions', icon: '>' },
  { label: 'Take Quiz', path: '/quiz/new', icon: '>' },
  { label: 'Study Mode', path: '/study', icon: '>' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    fetch('/api/classes')
      .then((r) => r.json())
      .then(setClasses)
      .catch(() => {});
  }, [pathname]);

  return (
    <aside
      className={`border-r border-[#1e293b] bg-[#070b14] flex flex-col transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Logo */}
      <div className="p-4 border-b border-[#1e293b] flex items-center justify-between">
        {!collapsed && (
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded bg-[#38bdf8]/10 border border-[#38bdf8]/30 flex items-center justify-center text-[#38bdf8] font-mono text-sm font-bold group-hover:bg-[#38bdf8]/20 transition-colors">
              V
            </div>
            <span className="font-mono font-bold text-sm tracking-wider text-[#e2e8f0]">
              VOLT<span className="text-[#38bdf8]">QUIZ</span>
            </span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-[#475569] hover:text-[#94a3b8] p-1 font-mono text-xs transition-colors"
        >
          {collapsed ? '>>' : '<<'}
        </button>
      </div>

      {!collapsed && (
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {/* Dashboard link */}
          <Link
            href="/"
            className={`flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium transition-all duration-150 ${
              pathname === '/'
                ? 'bg-[#38bdf8]/10 text-[#38bdf8] border border-[#38bdf8]/20'
                : 'text-[#64748b] hover:text-[#94a3b8] hover:bg-[#1e293b]/50'
            }`}
          >
            <span className="font-mono text-xs opacity-60">//</span>
            Dashboard
          </Link>

          {/* Classes section */}
          <div className="pt-5 pb-2 px-3">
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-[#1e293b]" />
              <span className="text-[10px] font-mono font-semibold text-[#475569] uppercase tracking-[0.2em]">
                Classes
              </span>
              <div className="h-px flex-1 bg-[#1e293b]" />
            </div>
          </div>

          {classes.map((cls) => {
            const isActive = pathname.startsWith(`/classes/${cls.id}`);
            return (
              <div key={cls.id}>
                <Link
                  href={`/classes/${cls.id}`}
                  className={`flex items-center justify-between px-3 py-2.5 rounded text-sm transition-all duration-150 ${
                    isActive
                      ? 'bg-[#38bdf8]/10 text-[#e2e8f0] border border-[#38bdf8]/20'
                      : 'text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-[#1e293b]/50'
                  }`}
                >
                  <span className="font-medium truncate">{cls.name}</span>
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-[#38bdf8]/20 text-[#38bdf8]'
                      : 'bg-[#1e293b] text-[#475569]'
                  }`}>
                    {cls.question_count}q
                  </span>
                </Link>
                {isActive && (
                  <div className="ml-3 mt-1 space-y-0.5 border-l border-[#1e293b] pl-3">
                    {navItems.map((item) => {
                      const itemActive = pathname.includes(item.path);
                      return (
                        <Link
                          key={item.path}
                          href={`/classes/${cls.id}${item.path}`}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded text-xs transition-all duration-150 ${
                            itemActive
                              ? 'text-[#38bdf8] bg-[#38bdf8]/5 font-medium'
                              : 'text-[#475569] hover:text-[#94a3b8] hover:bg-[#1e293b]/30'
                          }`}
                        >
                          <span className={`font-mono text-[10px] ${itemActive ? 'text-[#38bdf8]' : 'text-[#334155]'}`}>
                            {item.icon}
                          </span>
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add Class button */}
          <Link
            href="/classes"
            className="flex items-center justify-center gap-2 mt-4 px-3 py-2 rounded border border-dashed border-[#1e293b] text-xs text-[#475569] hover:text-[#94a3b8] hover:border-[#38bdf8]/30 hover:bg-[#38bdf8]/5 transition-all"
          >
            <span className="font-mono">+</span>
            Add Class
          </Link>
        </nav>
      )}

      {/* Footer */}
      {!collapsed && (
        <div className="p-3 border-t border-[#1e293b]">
          <div className="text-[10px] font-mono text-[#334155] text-center tracking-wider">
            v1.0 // EXAM PREP SYSTEM
          </div>
        </div>
      )}
    </aside>
  );
}

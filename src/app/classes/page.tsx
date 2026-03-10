'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function NewClassPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    const res = await fetch('/api/classes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    });

    if (res.ok) {
      const cls = await res.json();
      router.push(`/classes/${cls.id}`);
    }
    setLoading(false);
  };

  return (
    <div className="p-8 max-w-lg mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-px w-8 bg-[#38bdf8]" />
          <span className="text-[10px] font-mono text-[#38bdf8] uppercase tracking-[0.3em]">
            New Class
          </span>
        </div>
        <h1 className="text-2xl font-bold text-[#e2e8f0]">Create New Class</h1>
      </div>

      <div className="card-electric rounded-lg p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-xs font-mono text-[#64748b] uppercase tracking-wider block mb-2">
              Class Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., DC 1 Theory, Physics 101"
              required
              className="bg-[#0f172a] border-[#1e293b] text-[#e2e8f0] placeholder:text-[#334155] focus:border-[#38bdf8]"
            />
          </div>
          <div>
            <label className="text-xs font-mono text-[#64748b] uppercase tracking-wider block mb-2">
              Description <span className="text-[#334155]">(optional)</span>
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the class"
              rows={3}
              className="bg-[#0f172a] border-[#1e293b] text-[#e2e8f0] placeholder:text-[#334155] focus:border-[#38bdf8] resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full py-2.5 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Class'}
          </button>
        </form>
      </div>
    </div>
  );
}

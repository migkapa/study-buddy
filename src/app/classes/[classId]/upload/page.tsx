'use client';

import { useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ExtractedQuestion } from '@/lib/types';

interface FileResult {
  fileId: string;
  filename: string;
  fileType: string;
  questions: ExtractedQuestion[];
  error?: string;
}

export default function UploadPage() {
  const { classId } = useParams<{ classId: string }>();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0, filename: '' });
  const [results, setResults] = useState<FileResult[]>([]);
  const [editedQuestions, setEditedQuestions] = useState<(ExtractedQuestion & { _fileId?: string; _filename?: string })[]>([]);
  const [importing, setImporting] = useState(false);
  const [importDone, setImportDone] = useState(false);
  const [importCount, setImportCount] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const handleUploadFiles = async (files: File[]) => {
    const pdfFiles = files.filter((f) => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    if (pdfFiles.length === 0) return;

    setUploading(true);
    setResults([]);
    setEditedQuestions([]);
    setImportDone(false);
    setUploadProgress({ current: 0, total: pdfFiles.length, filename: '' });

    const allResults: FileResult[] = [];
    const allQuestions: (ExtractedQuestion & { _fileId?: string; _filename?: string })[] = [];

    for (let i = 0; i < pdfFiles.length; i++) {
      const file = pdfFiles[i];
      setUploadProgress({ current: i + 1, total: pdfFiles.length, filename: file.name });

      const formData = new FormData();
      formData.append('file', file);
      formData.append('classId', classId);

      try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();

        if (!res.ok) {
          allResults.push({ fileId: '', filename: file.name, fileType: 'error', questions: [], error: data.error });
        } else {
          allResults.push(data);
          const tagged = (data.questions || []).map((q: ExtractedQuestion) => ({
            ...q,
            _fileId: data.fileId,
            _filename: data.filename,
          }));
          allQuestions.push(...tagged);
        }
      } catch {
        allResults.push({ fileId: '', filename: file.name, fileType: 'error', questions: [], error: 'Upload failed' });
      }
    }

    setResults(allResults);
    setEditedQuestions(allQuestions);
    setUploading(false);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) handleUploadFiles(files);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) handleUploadFiles(files);
  }, [classId]);

  const updateQuestion = (index: number, field: string, value: unknown) => {
    setEditedQuestions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeQuestion = (index: number) => {
    setEditedQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleImport = async () => {
    if (editedQuestions.length === 0) return;
    setImporting(true);

    const questionsToImport = editedQuestions.map((q) => ({
      ...q,
      class_id: classId,
      source_file_id: q._fileId || null,
      _fileId: undefined,
      _filename: undefined,
    }));

    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(questionsToImport),
      });

      if (res.ok) {
        setImportCount(editedQuestions.length);
        setImportDone(true);
      }
    } catch {
      // Error handling
    }

    setImporting(false);
  };

  const handleReset = () => {
    setResults([]);
    setEditedQuestions([]);
    setImportDone(false);
    setImportCount(0);
  };

  const totalExtracted = results.reduce((sum, r) => sum + r.questions.length, 0);
  const filesWithErrors = results.filter((r) => r.error && r.questions.length === 0);
  const skippedFiles = results.filter((r) => r.fileType === 'summary_only' && !r.error);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-px w-8 bg-[#38bdf8]" />
          <span className="text-[10px] font-mono text-[#38bdf8] uppercase tracking-[0.3em]">
            Upload
          </span>
        </div>
        <h1 className="text-2xl font-bold text-[#e2e8f0]">Upload Quiz PDFs</h1>
      </div>

      {/* Upload Zone */}
      {results.length === 0 && !uploading && (
        <div
          className={`border-2 border-dashed rounded-lg p-16 text-center transition-all ${
            dragActive
              ? 'border-[#38bdf8] bg-[#38bdf8]/5'
              : 'border-[#1e293b] hover:border-[#38bdf8]/30'
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-lg border border-[#1e293b] flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="text-sm font-medium text-[#e2e8f0] mb-1">Drop your PDFs here</div>
          <p className="text-xs text-[#475569] mb-4">Select one or multiple PDF files</p>
          <Input
            type="file"
            accept=".pdf"
            multiple
            onChange={handleFileInput}
            className="max-w-xs mx-auto bg-[#0f172a] border-[#1e293b] text-[#94a3b8] text-xs"
          />
        </div>
      )}

      {/* Uploading Progress */}
      {uploading && (
        <div className="card-electric rounded-lg p-8 text-center">
          <div className="inline-block w-10 h-10 border-2 border-[#38bdf8] border-t-transparent rounded-full animate-spin mb-4" />
          <div className="text-sm font-medium text-[#e2e8f0] mb-1">
            Extracting questions with AI...
          </div>
          <p className="text-xs text-[#64748b] mb-4">
            Processing {uploadProgress.current} of {uploadProgress.total}: <span className="text-[#94a3b8]">{uploadProgress.filename}</span>
          </p>
          <div className="h-1 bg-[#1e293b] rounded-full max-w-md mx-auto overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(uploadProgress.current / uploadProgress.total) * 100}%`,
                background: 'linear-gradient(90deg, #38bdf8, #818cf8)',
              }}
            />
          </div>
          <p className="text-[10px] font-mono text-[#334155] mt-3">
            This may take a moment per file
          </p>
        </div>
      )}

      {/* Import Done */}
      {importDone && (
        <div className="card-electric rounded-lg p-8 text-center border-[#34d399]/30">
          <div className="text-3xl font-bold font-mono text-[#34d399] mb-2">{importCount}</div>
          <div className="text-sm text-[#94a3b8] mb-6">questions imported successfully</div>
          <div className="flex gap-3 justify-center">
            <button onClick={handleReset} className="px-4 py-2 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors">
              Upload More PDFs
            </button>
            <button onClick={() => window.location.href = `/classes/${classId}/questions`} className="px-4 py-2 rounded-lg border border-[#1e293b] text-sm text-[#94a3b8] hover:border-[#38bdf8]/30 transition-all">
              View Question Bank
            </button>
            <button onClick={() => window.location.href = `/classes/${classId}/quiz/new`} className="px-4 py-2 rounded-lg border border-[#1e293b] text-sm text-[#94a3b8] hover:border-[#38bdf8]/30 transition-all">
              Take a Quiz
            </button>
          </div>
        </div>
      )}

      {/* Results Summary + Review */}
      {results.length > 0 && editedQuestions.length > 0 && !importDone && (
        <div>
          {/* Summary bar */}
          <div className="card-electric rounded-lg p-4 mb-6">
            <div className="flex flex-wrap gap-4 text-xs font-mono">
              <span className="text-[#94a3b8]">{results.length} file{results.length > 1 ? 's' : ''} processed</span>
              <span className="text-[#34d399]">{totalExtracted} questions extracted</span>
              {skippedFiles.length > 0 && (
                <span className="text-[#f59e0b]">{skippedFiles.length} summary-only (skipped)</span>
              )}
              {filesWithErrors.length > 0 && (
                <span className="text-[#ef4444]">{filesWithErrors.length} failed</span>
              )}
            </div>

            <div className="mt-3 space-y-1">
              {results.map((r, i) => (
                <div key={i} className="flex items-center gap-2 text-[10px] font-mono">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    r.questions.length > 0 ? 'bg-[#34d399]' : r.error ? 'bg-[#ef4444]' : 'bg-[#f59e0b]'
                  }`} />
                  <span className="truncate max-w-xs text-[#94a3b8]">{r.filename}</span>
                  <span className="text-[#475569]">
                    {r.questions.length > 0
                      ? `${r.questions.length} questions`
                      : r.error
                      ? 'error'
                      : 'no questions found'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Action bar */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#e2e8f0]">
                {editedQuestions.length} questions ready to review
              </h2>
              <p className="text-xs text-[#64748b] mt-1">Review and edit before importing.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleReset} className="px-3 py-1.5 rounded-lg border border-[#1e293b] text-xs text-[#64748b] hover:text-[#94a3b8] transition-all">
                Cancel
              </button>
              <button onClick={handleImport} disabled={importing} className="px-4 py-1.5 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-xs font-semibold hover:bg-[#7dd3fc] transition-colors disabled:opacity-50">
                {importing ? 'Importing...' : `Import ${editedQuestions.length} Questions`}
              </button>
            </div>
          </div>

          {/* Question cards */}
          <div className="space-y-3">
            {editedQuestions.map((q, i) => (
              <div key={i} className="card-electric rounded-lg p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#38bdf8]/10 text-[#38bdf8]">#{i + 1}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e293b] text-[#64748b]">{q.question_type.replace('_', ' ')}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1e293b] text-[#64748b]">{q.difficulty}</span>
                      {q.topic && <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#f59e0b]/10 text-[#fcd34d]">{q.topic}</span>}
                      {q._filename && (
                        <span className="text-[10px] text-[#334155] truncate max-w-[200px]">
                          from {q._filename}
                        </span>
                      )}
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-[#475569] uppercase">Question</label>
                      <textarea
                        value={q.question_text}
                        onChange={(e) => updateQuestion(i, 'question_text', e.target.value)}
                        className="w-full mt-1 p-2 text-sm border border-[#1e293b] rounded-lg bg-[#0f172a] text-[#e2e8f0] resize-y min-h-[60px] focus:border-[#38bdf8] outline-none"
                      />
                    </div>

                    {q.options && (
                      <div>
                        <label className="text-[10px] font-mono text-[#475569] uppercase">Options</label>
                        <div className="space-y-1 mt-1">
                          {q.options.map((opt, j) => (
                            <div key={j} className="flex items-center gap-2">
                              <span className={`text-[10px] font-mono w-4 ${opt === q.correct_answer ? 'text-[#34d399] font-bold' : 'text-[#475569]'}`}>
                                {String.fromCharCode(65 + j)}
                              </span>
                              <Input
                                value={opt}
                                onChange={(e) => {
                                  const newOptions = [...q.options!];
                                  const wasCorrect = newOptions[j] === q.correct_answer;
                                  newOptions[j] = e.target.value;
                                  updateQuestion(i, 'options', newOptions);
                                  if (wasCorrect) updateQuestion(i, 'correct_answer', e.target.value);
                                }}
                                className="h-7 text-xs bg-[#0f172a] border-[#1e293b] text-[#e2e8f0]"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[10px] font-mono text-[#475569] uppercase">Correct Answer</label>
                        {q.options ? (
                          <Select
                            value={q.correct_answer}
                            onValueChange={(v) => updateQuestion(i, 'correct_answer', v)}
                          >
                            <SelectTrigger className="h-7 text-xs mt-1 bg-[#0f172a] border-[#1e293b] text-[#e2e8f0]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {q.options.map((opt) => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            value={q.correct_answer}
                            onChange={(e) => updateQuestion(i, 'correct_answer', e.target.value)}
                            className="h-7 text-xs mt-1 bg-[#0f172a] border-[#1e293b] text-[#e2e8f0]"
                          />
                        )}
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-[#475569] uppercase">Topic</label>
                        <Input
                          value={q.topic || ''}
                          onChange={(e) => updateQuestion(i, 'topic', e.target.value)}
                          className="h-7 text-xs mt-1 bg-[#0f172a] border-[#1e293b] text-[#e2e8f0]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-[#475569] uppercase">Difficulty</label>
                        <Select
                          value={q.difficulty}
                          onValueChange={(v) => updateQuestion(i, 'difficulty', v)}
                        >
                          <SelectTrigger className="h-7 text-xs mt-1 bg-[#0f172a] border-[#1e293b] text-[#e2e8f0]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="easy">Easy</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="hard">Hard</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => removeQuestion(i)}
                    className="text-[10px] font-mono text-[#ef4444] px-2 py-1 rounded border border-[#1e293b] hover:bg-[#ef4444]/10 hover:border-[#ef4444]/30 transition-all shrink-0"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end mt-6 gap-2">
            <button onClick={handleReset} className="px-3 py-2 rounded-lg border border-[#1e293b] text-xs text-[#64748b] hover:text-[#94a3b8] transition-all">
              Cancel
            </button>
            <button onClick={handleImport} disabled={importing} className="px-5 py-2 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors disabled:opacity-50">
              {importing ? 'Importing...' : `Import ${editedQuestions.length} Questions`}
            </button>
          </div>
        </div>
      )}

      {/* All files were summary-only or errored */}
      {results.length > 0 && editedQuestions.length === 0 && !importDone && !uploading && (
        <div className="card-electric rounded-lg p-8 text-center">
          <div className="text-sm font-medium text-[#e2e8f0] mb-2">No questions extracted</div>
          <p className="text-xs text-[#64748b] mb-2">
            {skippedFiles.length > 0 && `${skippedFiles.length} file(s) were summary pages without questions. `}
            {filesWithErrors.length > 0 && `${filesWithErrors.length} file(s) had errors.`}
          </p>
          {filesWithErrors.map((f, i) => (
            <p key={i} className="text-xs text-[#ef4444]">{f.filename}: {f.error}</p>
          ))}
          <button onClick={handleReset} className="mt-4 px-4 py-2 rounded-lg bg-[#38bdf8] text-[#0a0e1a] text-sm font-semibold hover:bg-[#7dd3fc] transition-colors">
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

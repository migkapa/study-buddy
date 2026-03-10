import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { v4 as uuid } from 'uuid';
import { getDb } from '@/lib/db';
import { extractQuestionsFromPdf } from '@/lib/question-extractor';

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  const classId = formData.get('classId') as string | null;

  if (!file || !classId) {
    return NextResponse.json({ error: 'File and classId are required' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY not configured. Add your key to .env.local' },
      { status: 500 }
    );
  }

  // Save file to uploads directory
  const uploadsDir = path.join(process.cwd(), 'uploads');
  await mkdir(uploadsDir, { recursive: true });

  const fileId = uuid();
  const ext = path.extname(file.name);
  const savedFilename = `${fileId}${ext}`;
  const filePath = path.join(uploadsDir, savedFilename);

  const bytes = await file.arrayBuffer();
  await writeFile(filePath, Buffer.from(bytes));

  // Extract questions using Gemini
  const quizName = file.name.replace(/\.pdf$/i, '');
  const result = await extractQuestionsFromPdf(filePath, apiKey, quizName);

  // Save source file record
  const db = getDb();
  const fileType = result.questions.length === 0 ? 'summary_only' : 'quiz_results';
  db.prepare(
    `INSERT INTO source_files (id, class_id, filename, file_path, file_type, parsed_at, question_count)
     VALUES (?, ?, ?, ?, ?, datetime('now'), ?)`
  ).run(fileId, classId, file.name, filePath, fileType, result.questions.length);

  return NextResponse.json({
    fileId,
    filename: file.name,
    fileType,
    questions: result.questions,
    error: result.error,
  });
}

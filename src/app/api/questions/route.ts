import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { v4 as uuid } from 'uuid';
import { QuestionRow, rowToQuestion } from '@/lib/types';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const classId = searchParams.get('classId');
  const topic = searchParams.get('topic');
  const difficulty = searchParams.get('difficulty');
  const type = searchParams.get('type');
  const search = searchParams.get('search');

  const db = getDb();
  let query = 'SELECT * FROM questions WHERE 1=1';
  const params: unknown[] = [];

  if (classId) {
    query += ' AND class_id = ?';
    params.push(classId);
  }
  if (topic) {
    query += ' AND topic = ?';
    params.push(topic);
  }
  if (difficulty) {
    query += ' AND difficulty = ?';
    params.push(difficulty);
  }
  if (type) {
    query += ' AND question_type = ?';
    params.push(type);
  }
  if (search) {
    query += ' AND question_text LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY created_at DESC';

  const rows = db.prepare(query).all(...params) as QuestionRow[];
  const questions = rows.map(rowToQuestion);

  return NextResponse.json(questions);
}

export async function POST(request: Request) {
  const body = await request.json();

  // Support bulk import (array) or single question
  const items = Array.isArray(body) ? body : [body];
  const db = getDb();

  const insert = db.prepare(
    `INSERT INTO questions (id, class_id, source_file_id, question_text, question_type, options, correct_answer, explanation, topic, difficulty, points, source_quiz_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const ids: string[] = [];
  const insertAll = db.transaction(() => {
    for (const q of items) {
      const id = uuid();
      ids.push(id);
      insert.run(
        id,
        q.class_id,
        q.source_file_id || null,
        q.question_text,
        q.question_type,
        q.options ? JSON.stringify(q.options) : null,
        q.correct_answer,
        q.explanation || null,
        q.topic || null,
        q.difficulty || 'medium',
        q.points || 1,
        q.source_quiz_name || null
      );
    }
  });
  insertAll();

  // Update source file question count if applicable
  if (items[0]?.source_file_id) {
    db.prepare(
      `UPDATE source_files SET question_count = (
        SELECT COUNT(*) FROM questions WHERE source_file_id = ?
      ) WHERE id = ?`
    ).run(items[0].source_file_id, items[0].source_file_id);
  }

  return NextResponse.json({ imported: ids.length, ids }, { status: 201 });
}

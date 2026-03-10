import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { QuestionRow, rowToQuestion } from '@/lib/types';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ questionId: string }> }
) {
  const { questionId } = await params;
  const body = await request.json();
  const db = getDb();

  const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(questionId);
  if (!existing) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 });
  }

  db.prepare(
    `UPDATE questions SET question_text = ?, question_type = ?, options = ?, correct_answer = ?, explanation = ?, topic = ?, difficulty = ?, points = ?
     WHERE id = ?`
  ).run(
    body.question_text,
    body.question_type,
    body.options ? JSON.stringify(body.options) : null,
    body.correct_answer,
    body.explanation || null,
    body.topic || null,
    body.difficulty || 'medium',
    body.points || 1,
    questionId
  );

  const updated = db.prepare('SELECT * FROM questions WHERE id = ?').get(questionId) as QuestionRow;
  return NextResponse.json(rowToQuestion(updated));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ questionId: string }> }
) {
  const { questionId } = await params;
  const db = getDb();
  db.prepare('DELETE FROM questions WHERE id = ?').run(questionId);
  return NextResponse.json({ deleted: true });
}

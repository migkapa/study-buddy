import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params;
  const db = getDb();

  const session = db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').get(quizId) as Record<string, unknown>;
  if (!session) {
    return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
  }

  const questions = db
    .prepare(
      `SELECT qsq.*, q.question_text, q.question_type, q.options, q.correct_answer, q.explanation, q.topic, q.difficulty, q.points
       FROM quiz_session_questions qsq
       JOIN questions q ON q.id = qsq.question_id
       WHERE qsq.quiz_session_id = ?
       ORDER BY qsq.question_order`
    )
    .all(quizId) as Record<string, unknown>[];

  // Parse options JSON
  const parsed = questions.map((q) => ({
    ...q,
    options: q.options ? JSON.parse(q.options as string) : null,
  })) as Record<string, unknown>[];

  // Topic breakdown
  const topicBreakdown: Record<string, { correct: number; total: number }> = {};
  for (const q of parsed) {
    const topic = (q.topic as string) || 'General';
    if (!topicBreakdown[topic]) {
      topicBreakdown[topic] = { correct: 0, total: 0 };
    }
    topicBreakdown[topic].total++;
    if (q.is_correct) topicBreakdown[topic].correct++;
  }

  return NextResponse.json({
    session,
    questions: parsed,
    topicBreakdown,
  });
}

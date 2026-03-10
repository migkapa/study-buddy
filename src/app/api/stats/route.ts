import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const classId = request.nextUrl.searchParams.get('classId');
  const db = getDb();

  // Total questions
  let questionCount = 0;
  let topicCounts: Record<string, number>[] = [];
  let quizHistory: Record<string, unknown>[] = [];
  let weakTopics: { topic: string; accuracy: number }[] = [];

  if (classId) {
    questionCount = (
      db.prepare('SELECT COUNT(*) as count FROM questions WHERE class_id = ?').get(classId) as { count: number }
    ).count;

    topicCounts = db
      .prepare('SELECT topic, COUNT(*) as count FROM questions WHERE class_id = ? GROUP BY topic ORDER BY count DESC')
      .all(classId) as Record<string, number>[];

    quizHistory = db
      .prepare(
        `SELECT id, title, score, total_points, completed_at, question_count
         FROM quiz_sessions WHERE class_id = ? AND completed_at IS NOT NULL
         ORDER BY completed_at DESC LIMIT 20`
      )
      .all(classId) as Record<string, unknown>[];

    // Weak topics from study progress
    weakTopics = db
      .prepare(
        `SELECT q.topic,
          ROUND(100.0 * SUM(sp.times_correct) / MAX(SUM(sp.times_seen), 1)) as accuracy
         FROM study_progress sp
         JOIN questions q ON q.id = sp.question_id
         WHERE sp.class_id = ? AND q.topic IS NOT NULL
         GROUP BY q.topic
         ORDER BY accuracy ASC`
      )
      .all(classId) as { topic: string; accuracy: number }[];
  }

  // Get all topics for the class
  const topics = classId
    ? (db.prepare('SELECT DISTINCT topic FROM questions WHERE class_id = ? AND topic IS NOT NULL ORDER BY topic').all(classId) as { topic: string }[]).map(t => t.topic)
    : [];

  return NextResponse.json({
    questionCount,
    topicCounts,
    quizHistory,
    weakTopics,
    topics,
  });
}

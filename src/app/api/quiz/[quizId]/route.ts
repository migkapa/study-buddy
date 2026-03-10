import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params;
  const db = getDb();

  const session = db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').get(quizId);
  if (!session) {
    return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
  }

  const quizQuestions = db
    .prepare(
      `SELECT qsq.id as sq_id, qsq.question_id, qsq.question_order, qsq.user_answer,
              q.question_text, q.question_type, q.options, q.correct_answer, q.explanation, q.topic, q.difficulty, q.points
       FROM quiz_session_questions qsq
       JOIN questions q ON q.id = qsq.question_id
       WHERE qsq.quiz_session_id = ?
       ORDER BY qsq.question_order`
    )
    .all(quizId) as Record<string, unknown>[];

  const isCompleted = (session as { completed_at: string | null }).completed_at !== null;

  const questions = quizQuestions.map((sq) => ({
    id: sq.sq_id,
    question_id: sq.question_id,
    question_order: sq.question_order,
    user_answer: sq.user_answer,
    question: {
      id: sq.question_id,
      question_text: sq.question_text,
      question_type: sq.question_type,
      options: sq.options ? JSON.parse(sq.options as string) : null,
      correct_answer: sq.correct_answer,
      explanation: sq.explanation,
      topic: sq.topic,
      difficulty: sq.difficulty,
      points: sq.points,
    },
  }));

  return NextResponse.json({ session, questions, isCompleted });
}

// Submit quiz answers
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params;
  const { answers } = await request.json(); // { questionId: answer }
  const db = getDb();

  const session = db.prepare('SELECT * FROM quiz_sessions WHERE id = ?').get(quizId) as {
    id: string;
    class_id: string;
    completed_at: string | null;
  };
  if (!session) {
    return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
  }
  if (session.completed_at) {
    return NextResponse.json({ error: 'Quiz already completed' }, { status: 400 });
  }

  // Get all session questions with correct answers
  const sessionQuestions = db
    .prepare(
      `SELECT qsq.id as sq_id, qsq.question_id, q.correct_answer, q.points
       FROM quiz_session_questions qsq
       JOIN questions q ON q.id = qsq.question_id
       WHERE qsq.quiz_session_id = ?`
    )
    .all(quizId) as { sq_id: string; question_id: string; correct_answer: string; points: number }[];

  let score = 0;
  let totalPoints = 0;

  const updateAnswer = db.prepare(
    `UPDATE quiz_session_questions SET user_answer = ?, is_correct = ?, answered_at = datetime('now')
     WHERE id = ?`
  );

  const upsertProgress = db.prepare(
    `INSERT INTO study_progress (id, class_id, question_id, times_seen, times_correct, last_seen_at)
     VALUES (?, ?, ?, 1, ?, datetime('now'))
     ON CONFLICT(class_id, question_id) DO UPDATE SET
       times_seen = times_seen + 1,
       times_correct = times_correct + ?,
       last_seen_at = datetime('now')`
  );

  const submitAll = db.transaction(() => {
    for (const sq of sessionQuestions) {
      const userAnswer = answers[sq.question_id] || '';
      const isCorrect =
        userAnswer.trim().toLowerCase() === sq.correct_answer.trim().toLowerCase() ? 1 : 0;

      updateAnswer.run(userAnswer, isCorrect, sq.sq_id);

      if (isCorrect) score += sq.points;
      totalPoints += sq.points;

      // Update study progress
      const progressId = `${session.class_id}_${sq.question_id}`;
      upsertProgress.run(progressId, session.class_id, sq.question_id, isCorrect, isCorrect);
    }

    // Mark session as completed
    db.prepare(
      `UPDATE quiz_sessions SET completed_at = datetime('now'), score = ?, total_points = ? WHERE id = ?`
    ).run(score, totalPoints, quizId);
  });
  submitAll();

  return NextResponse.json({ score, totalPoints, percentage: Math.round((score / totalPoints) * 100) });
}

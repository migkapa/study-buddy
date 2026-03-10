import { getDb } from './db';
import { QuestionRow, rowToQuestion, Question } from './types';
import { v4 as uuid } from 'uuid';

interface GenerateConfig {
  classId: string;
  questionCount: number;
  topicFilter?: string[];
  difficultyFilter?: string[];
  prioritizeWeakAreas?: boolean;
  avoidRecentQuestions?: boolean;
}

export function generateQuiz(config: GenerateConfig): {
  sessionId: string;
  questions: Question[];
} {
  const db = getDb();

  // Build query for eligible questions
  let query = `SELECT q.* FROM questions q WHERE q.class_id = ?`;
  const params: unknown[] = [config.classId];

  if (config.topicFilter && config.topicFilter.length > 0) {
    const placeholders = config.topicFilter.map(() => '?').join(', ');
    query += ` AND q.topic IN (${placeholders})`;
    params.push(...config.topicFilter);
  }

  if (config.difficultyFilter && config.difficultyFilter.length > 0) {
    const placeholders = config.difficultyFilter.map(() => '?').join(', ');
    query += ` AND q.difficulty IN (${placeholders})`;
    params.push(...config.difficultyFilter);
  }

  const allRows = db.prepare(query).all(...params) as QuestionRow[];

  if (allRows.length === 0) {
    throw new Error('No questions available matching your filters');
  }

  // Get study progress for weighting
  let progressMap: Record<string, { seen: number; correct: number }> = {};
  if (config.prioritizeWeakAreas) {
    const progress = db
      .prepare('SELECT question_id, times_seen, times_correct FROM study_progress WHERE class_id = ?')
      .all(config.classId) as { question_id: string; times_seen: number; times_correct: number }[];
    progressMap = Object.fromEntries(
      progress.map((p) => [p.question_id, { seen: p.times_seen, correct: p.times_correct }])
    );
  }

  // Get recently seen question IDs to avoid
  let recentIds = new Set<string>();
  if (config.avoidRecentQuestions) {
    const recentSessions = db
      .prepare(
        `SELECT DISTINCT qsq.question_id FROM quiz_session_questions qsq
         JOIN quiz_sessions qs ON qs.id = qsq.quiz_session_id
         WHERE qs.class_id = ?
         ORDER BY qs.created_at DESC LIMIT 3`
      )
      .all(config.classId) as { question_id: string }[];
    recentIds = new Set(recentSessions.map((r) => r.question_id));
  }

  // Calculate weights
  const weighted = allRows.map((row) => {
    let weight = 1.0;

    // Avoid recently seen (reduce weight but don't eliminate)
    if (recentIds.has(row.id)) {
      weight *= 0.3;
    }

    // Prioritize weak areas
    if (config.prioritizeWeakAreas) {
      const prog = progressMap[row.id];
      if (prog && prog.seen > 0) {
        const correctRatio = prog.correct / prog.seen;
        weight *= 1.0 + (1.0 - correctRatio) * 2.0; // Wrong answers get up to 3x weight
      } else {
        weight *= 1.5; // Unseen questions get a boost
      }
    }

    return { row, weight };
  });

  // Weighted random selection without replacement
  const selected: QuestionRow[] = [];
  const count = Math.min(config.questionCount, weighted.length);
  const pool = [...weighted];

  for (let i = 0; i < count; i++) {
    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let random = Math.random() * totalWeight;

    let selectedIndex = 0;
    for (let j = 0; j < pool.length; j++) {
      random -= pool[j].weight;
      if (random <= 0) {
        selectedIndex = j;
        break;
      }
    }

    selected.push(pool[selectedIndex].row);
    pool.splice(selectedIndex, 1);
  }

  // Shuffle
  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }

  const questions = selected.map(rowToQuestion);

  // Shuffle MC options for each question
  questions.forEach((q) => {
    if (q.options && q.options.length > 1) {
      for (let i = q.options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [q.options[i], q.options[j]] = [q.options[j], q.options[i]];
      }
    }
  });

  // Create quiz session
  const sessionId = uuid();
  const title = `Practice Quiz - ${new Date().toLocaleDateString()}`;

  db.prepare(
    `INSERT INTO quiz_sessions (id, class_id, title, question_count, topic_filter, difficulty_filter)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    sessionId,
    config.classId,
    title,
    count,
    config.topicFilter ? JSON.stringify(config.topicFilter) : null,
    config.difficultyFilter ? JSON.stringify(config.difficultyFilter) : null
  );

  // Insert session questions
  const insertQ = db.prepare(
    `INSERT INTO quiz_session_questions (id, quiz_session_id, question_id, question_order)
     VALUES (?, ?, ?, ?)`
  );

  const insertMany = db.transaction(() => {
    questions.forEach((q, index) => {
      insertQ.run(uuid(), sessionId, q.id, index);
    });
  });
  insertMany();

  return { sessionId, questions };
}

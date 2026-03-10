import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuid } from 'uuid';

const DB_PATH = path.join(process.cwd(), 'data', 'study.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      description   TEXT,
      created_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS source_files (
      id            TEXT PRIMARY KEY,
      class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      filename      TEXT NOT NULL,
      file_path     TEXT NOT NULL,
      file_type     TEXT NOT NULL DEFAULT 'unknown',
      parsed_at     TEXT,
      question_count INTEGER DEFAULT 0,
      created_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id            TEXT PRIMARY KEY,
      class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      source_file_id TEXT REFERENCES source_files(id) ON DELETE SET NULL,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL,
      options       TEXT,
      correct_answer TEXT NOT NULL,
      explanation   TEXT,
      topic         TEXT,
      difficulty    TEXT DEFAULT 'medium',
      points        INTEGER DEFAULT 1,
      source_quiz_name TEXT,
      created_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quiz_sessions (
      id            TEXT PRIMARY KEY,
      class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      title         TEXT NOT NULL,
      question_count INTEGER NOT NULL,
      topic_filter  TEXT,
      difficulty_filter TEXT,
      created_at    TEXT DEFAULT (datetime('now')),
      completed_at  TEXT,
      score         INTEGER,
      total_points  INTEGER
    );

    CREATE TABLE IF NOT EXISTS quiz_session_questions (
      id              TEXT PRIMARY KEY,
      quiz_session_id TEXT NOT NULL REFERENCES quiz_sessions(id) ON DELETE CASCADE,
      question_id     TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      question_order  INTEGER NOT NULL,
      user_answer     TEXT,
      is_correct      INTEGER,
      answered_at     TEXT
    );

    CREATE TABLE IF NOT EXISTS study_progress (
      id            TEXT PRIMARY KEY,
      class_id      TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
      question_id   TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      times_seen    INTEGER DEFAULT 0,
      times_correct INTEGER DEFAULT 0,
      last_seen_at  TEXT,
      confidence    TEXT DEFAULT 'low',
      UNIQUE(class_id, question_id)
    );

    CREATE INDEX IF NOT EXISTS idx_questions_class ON questions(class_id);
    CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic);
    CREATE INDEX IF NOT EXISTS idx_quiz_sessions_class ON quiz_sessions(class_id);
    CREATE INDEX IF NOT EXISTS idx_study_progress_question ON study_progress(question_id);
  `);

  // Seed default class if none exist
  const count = db.prepare('SELECT COUNT(*) as count FROM classes').get() as { count: number };
  if (count.count === 0) {
    db.prepare('INSERT INTO classes (id, name, description) VALUES (?, ?, ?)').run(
      uuid(),
      'DC 1 Theory',
      'DC/AC 1 DC Theory - Electricity fundamentals, circuits, and components'
    );
  }

  return db;
}

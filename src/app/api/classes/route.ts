import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { v4 as uuid } from 'uuid';

export async function GET() {
  const db = getDb();
  const classes = db
    .prepare(
      `SELECT c.*,
       (SELECT COUNT(*) FROM questions q WHERE q.class_id = c.id) as question_count,
       (SELECT COUNT(*) FROM quiz_sessions qs WHERE qs.class_id = c.id) as quiz_count
       FROM classes c ORDER BY c.created_at DESC`
    )
    .all();
  return NextResponse.json(classes);
}

export async function POST(request: Request) {
  const { name, description } = await request.json();
  if (!name || typeof name !== 'string') {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }
  const db = getDb();
  const id = uuid();
  db.prepare('INSERT INTO classes (id, name, description) VALUES (?, ?, ?)').run(
    id,
    name.trim(),
    description?.trim() || null
  );
  const created = db.prepare('SELECT * FROM classes WHERE id = ?').get(id);
  return NextResponse.json(created, { status: 201 });
}

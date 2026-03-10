import { NextResponse } from 'next/server';
import { generateQuiz } from '@/lib/quiz-generator';

export async function POST(request: Request) {
  try {
    const config = await request.json();

    if (!config.classId || !config.questionCount) {
      return NextResponse.json({ error: 'classId and questionCount are required' }, { status: 400 });
    }

    const result = generateQuiz({
      classId: config.classId,
      questionCount: config.questionCount,
      topicFilter: config.topicFilter,
      difficultyFilter: config.difficultyFilter,
      prioritizeWeakAreas: config.prioritizeWeakAreas ?? true,
      avoidRecentQuestions: config.avoidRecentQuestions ?? true,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate quiz';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

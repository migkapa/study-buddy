export interface Class {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

export interface SourceFile {
  id: string;
  class_id: string;
  filename: string;
  file_path: string;
  file_type: 'quiz_results' | 'practice_hw' | 'summary_only' | 'unknown';
  parsed_at: string | null;
  question_count: number;
  created_at: string;
}

export interface Question {
  id: string;
  class_id: string;
  source_file_id: string | null;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'fill_in_blank' | 'multi_part';
  options: string[] | null; // JSON array for MC
  correct_answer: string;
  explanation: string | null;
  topic: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  source_quiz_name: string | null;
  created_at: string;
}

export interface QuizSession {
  id: string;
  class_id: string;
  title: string;
  question_count: number;
  topic_filter: string[] | null;
  difficulty_filter: string[] | null;
  created_at: string;
  completed_at: string | null;
  score: number | null;
  total_points: number | null;
}

export interface QuizSessionQuestion {
  id: string;
  quiz_session_id: string;
  question_id: string;
  question_order: number;
  user_answer: string | null;
  is_correct: number | null;
  answered_at: string | null;
}

export interface StudyProgress {
  id: string;
  class_id: string;
  question_id: string;
  times_seen: number;
  times_correct: number;
  last_seen_at: string | null;
  confidence: 'low' | 'medium' | 'high';
}

// For PDF extraction
export interface ExtractedQuestion {
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'fill_in_blank' | 'multi_part';
  options: string[] | null;
  correct_answer: string;
  explanation: string | null;
  topic: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  source_quiz_name: string | null;
}

// For quiz generation config
export interface QuizConfig {
  classId: string;
  questionCount: number;
  topicFilter?: string[];
  difficultyFilter?: string[];
  avoidRecentQuestions?: boolean;
  prioritizeWeakAreas?: boolean;
}

// For quiz results
export interface QuizResult {
  session: QuizSession;
  questions: (QuizSessionQuestion & {
    question: Question;
  })[];
  score: number;
  total: number;
  topicBreakdown: Record<string, { correct: number; total: number }>;
}

// DB row types (options stored as JSON string)
export interface QuestionRow {
  id: string;
  class_id: string;
  source_file_id: string | null;
  question_text: string;
  question_type: string;
  options: string | null;
  correct_answer: string;
  explanation: string | null;
  topic: string | null;
  difficulty: string;
  points: number;
  source_quiz_name: string | null;
  created_at: string;
}

export function rowToQuestion(row: QuestionRow): Question {
  return {
    ...row,
    question_type: row.question_type as Question['question_type'],
    difficulty: row.difficulty as Question['difficulty'],
    options: row.options ? JSON.parse(row.options) : null,
  };
}

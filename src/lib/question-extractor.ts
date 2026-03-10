import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import { ExtractedQuestion } from './types';

const EXTRACTION_PROMPT = `You are a quiz question extractor. Analyze this PDF document which contains quiz or homework questions from an educational course.

Extract ALL questions you can find. For each question, provide:
1. The full question text
2. The question type: "multiple_choice", "true_false", "fill_in_blank", or "multi_part"
3. For multiple choice / true-false: all the answer options as an array
4. The correct answer (look for checkmarks, feedback sections, or "correct answer" indicators)
5. Any explanation or feedback provided
6. The topic/subject area of the question
7. Difficulty estimate: "easy", "medium", or "hard"
8. Point value if shown

IMPORTANT RULES:
- If a PDF is just a summary/landing page with no actual questions, return an empty array
- For multiple choice, the correct answer must exactly match one of the options
- For true/false, options should be ["True", "False"]
- Look for D2L learning management system patterns: "Feedback" sections contain correct answers, checkmarks indicate correct choices
- If you can't determine the correct answer with confidence, still include the question but note it in the explanation

Return ONLY valid JSON in this exact format (no markdown, no explanation, just the JSON array):
[
  {
    "question_text": "What is...",
    "question_type": "multiple_choice",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": "Option B",
    "explanation": "Feedback text if any",
    "topic": "Topic Name",
    "difficulty": "medium",
    "points": 1
  }
]`;

export async function extractQuestionsFromPdf(
  pdfPath: string,
  apiKey: string,
  sourceQuizName?: string
): Promise<{ questions: ExtractedQuestion[]; error?: string }> {
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite-preview' });

    const pdfBuffer = fs.readFileSync(pdfPath);
    const pdfBase64 = pdfBuffer.toString('base64');

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: 'application/pdf',
          data: pdfBase64,
        },
      },
      { text: EXTRACTION_PROMPT },
    ]);

    const responseText = result.response.text().trim();

    // Clean up response - remove markdown code blocks if present
    let jsonText = responseText;
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const parsed = JSON.parse(jsonText);

    if (!Array.isArray(parsed)) {
      return { questions: [], error: 'AI returned non-array response' };
    }

    const questions: ExtractedQuestion[] = parsed.map((q: Record<string, unknown>) => ({
      question_text: String(q.question_text || ''),
      question_type: validateQuestionType(String(q.question_type || 'multiple_choice')),
      options: Array.isArray(q.options) ? q.options.map(String) : null,
      correct_answer: String(q.correct_answer || ''),
      explanation: q.explanation ? String(q.explanation) : null,
      topic: q.topic ? String(q.topic) : null,
      difficulty: validateDifficulty(String(q.difficulty || 'medium')),
      points: typeof q.points === 'number' ? q.points : 1,
      source_quiz_name: sourceQuizName || null,
    }));

    return { questions };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return { questions: [], error: `Extraction failed: ${message}` };
  }
}

function validateQuestionType(type: string): ExtractedQuestion['question_type'] {
  const valid = ['multiple_choice', 'true_false', 'fill_in_blank', 'multi_part'];
  return valid.includes(type) ? (type as ExtractedQuestion['question_type']) : 'multiple_choice';
}

function validateDifficulty(diff: string): ExtractedQuestion['difficulty'] {
  const valid = ['easy', 'medium', 'hard'];
  return valid.includes(diff) ? (diff as ExtractedQuestion['difficulty']) : 'medium';
}

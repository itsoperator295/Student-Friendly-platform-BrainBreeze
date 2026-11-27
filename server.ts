import 'dotenv/config';
import express from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (attempt < maxRetries && (status === 429 || status === 503 || !status)) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function handleGeminiError(res: express.Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unknown server error';
  if (message === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({
      error:
        'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets to enable AI features.',
    });
    return;
  }
  const status = (err as { status?: number })?.status;
  if (status === 403 || status === 400) {
    res.status(status).json({
      error:
        'Unable to authenticate with Gemini API. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (status === 429) {
    res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again.',
    });
    return;
  }
  console.error('Gemini API error:', message);
  res.status(500).json({
    error: 'The AI service encountered an error. Please try again in a moment.',
  });
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw.trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. AI Study Planner Generator
  app.post('/api/ai/study-plan', async (req, res) => {
    try {
      const { subjects, preferences, assignments, studentName } = req.body ?? {};
      if (!Array.isArray(subjects) || subjects.length === 0) {
        res.status(400).json({ error: 'Please add at least one subject before generating a timetable.' });
        return;
      }
      if (!preferences || !Array.isArray(preferences.preferredDays) || preferences.preferredDays.length === 0) {
        res.status(400).json({ error: 'Please select at least one preferred study day.' });
        return;
      }

      const ai = getAiClient();
      const todayIso = new Date().toISOString().slice(0, 10);

      const prompt = `Create a realistic, balanced weekly university study timetable for ${String(studentName || 'Student').slice(0, 60)}.
Today's date: ${todayIso}.

Subjects (with optional exam dates):
${JSON.stringify(subjects.slice(0, 12))}

Pending Assignments:
${JSON.stringify((Array.isArray(assignments) ? assignments : []).filter((a: { completed?: boolean }) => !a.completed).slice(0, 15))}

Student Preferences:
- Available study hours per study day: ${Number(preferences.dailyHours) || 3} hours
- Preferred study days: ${preferences.preferredDays.join(', ')}
- Preferred time of day: ${preferences.preferredTimeOfDay || 'afternoon'}
- Target session length: ${Number(preferences.sessionLengthMinutes) || 50} minutes
- Break duration between blocks: ${Number(preferences.breakDurationMinutes) || 15} minutes
- Notes: ${String(preferences.studyNotes || '').slice(0, 300)}

Strict Requirements:
1. Only schedule sessions on the preferred study days listed above.
2. Never overlap startTime and endTime on the same day. Use 24-hour HH:MM format (e.g. "09:00", "10:15").
3. Prioritize subjects with closer exam dates or approaching assignment deadlines.
4. Include dedicated "revision" sessions and explicit "break" blocks ("MindBreak Pause") between longer study blocks.
5. Keep daily total study time realistic and within the student's available hours.
6. Match each subjectName and subjectId cleanly to the provided subjects (use "break" as subjectId and "BrainBreeze Pause" as subjectName for break blocks).`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are an expert academic study planner for university students. Output strictly valid JSON matching the requested schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                strategyNote: {
                  type: Type.STRING,
                  description: 'A friendly 1-2 sentence explanation of how the schedule prioritizes exams and breaks.',
                },
                sessions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      subjectId: { type: Type.STRING },
                      subjectName: { type: Type.STRING },
                      day: {
                        type: Type.STRING,
                        description: 'One of Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday',
                      },
                      startTime: { type: Type.STRING, description: 'HH:MM 24-hour format' },
                      endTime: { type: Type.STRING, description: 'HH:MM 24-hour format' },
                      topic: { type: Type.STRING },
                      type: { type: Type.STRING, description: 'study, revision, or break' },
                    },
                    required: ['subjectId', 'subjectName', 'day', 'startTime', 'endTime', 'topic', 'type'],
                  },
                },
              },
              required: ['strategyNote', 'sessions'],
            },
          },
        }),
      );

      const data = safeJsonParse<{ strategyNote: string; sessions: unknown[] }>(response.text, {
        strategyNote: 'Balanced your upcoming exams and deadlines with built-in breaks.',
        sessions: [],
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. AI Assignment Prioritization & Task Breakdown
  app.post('/api/ai/assignment-plan', async (req, res) => {
    try {
      const { assignments, focusAssignmentId } = req.body ?? {};
      if (!Array.isArray(assignments) || assignments.length === 0) {
        res.status(400).json({ error: 'Add at least one assignment to generate an AI plan.' });
        return;
      }

      const pending = assignments.filter((a: { completed?: boolean }) => !a.completed).slice(0, 20);
      if (pending.length === 0) {
        res.status(400).json({ error: 'All assignments are already completed!' });
        return;
      }

      const ai = getAiClient();
      const todayIso = new Date().toISOString();
      const target =
        pending.find((a: { id?: string }) => a.id === focusAssignmentId) || pending[0];

      const prompt = `Current date/time: ${todayIso}.
Pending student assignments:
${JSON.stringify(pending)}

Primary assignment to break down into small actionable subtasks:
${JSON.stringify(target)}

Tasks:
1. Rank the pending assignments from highest urgency/impact to lowest, giving a concise 1-sentence reason for each.
2. Suggest 3 realistic daily goals the student can accomplish today without burning out.
3. Break down the primary assignment ("${target.title}") into 3 to 6 concrete, manageable sub-tasks with realistic minute estimates (15–60 min each).`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a practical, encouraging university productivity coach. Keep advice concrete, realistic, and concise.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                priorityRanking: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      assignmentId: { type: Type.STRING },
                      title: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ['assignmentId', 'title', 'reason'],
                  },
                },
                dailyGoals: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                breakdownAssignmentId: { type: Type.STRING },
                breakdown: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      estimatedMinutes: { type: Type.INTEGER },
                    },
                    required: ['title', 'estimatedMinutes'],
                  },
                },
              },
              required: ['priorityRanking', 'dailyGoals', 'breakdownAssignmentId', 'breakdown'],
            },
          },
        }),
      );

      const data = safeJsonParse(response.text, {
        priorityRanking: [],
        dailyGoals: [],
        breakdownAssignmentId: target.id,
        breakdown: [],
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3. MindBreak AI Companion (Context-Aware Chat with Confirmation Flow)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, context } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Message history is required.' });
        return;
      }

      const ai = getAiClient();
      const recentMessages = messages.slice(-14).map((m: { role?: string; content?: string }) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '').slice(0, 2000) }],
      }));

      const todayIso = new Date().toISOString();
      const systemInstruction = `You are BrainBreeze AI Companion, a friendly, intelligent, supportive university student companion.
Current local/ISO time: ${todayIso}.

Personality & Tone:
- Warm, clear, encouraging, and easy to understand.
- Sprinkle in light, relatable student humor occasionally (never forced or unprofessional).
- Supportive and non-clinical regarding stress or overwhelm (never act as a medical or mental health diagnostic tool).

Capabilities:
- Study Assistance: explain complex academic or programming concepts clearly, generate practice/revision questions, suggest active recall or study strategies.
- Timetable Assistance: answer questions using ONLY the student's saved timetable below, suggest schedule improvements, and propose rescheduling/adding/removing sessions.
- Assignment Assistance: review saved deadlines, suggest priorities, break large assignments into smaller tasks, create daily completion plans.
- Student Wellness: offer grounding encouragement, short stretch/breathing breaks, or recommend one of the BrainBreeze games ("Bubble Pop", "Memory Match", "Color Harmony", "Campus Runner", "Speed Type", or "Scenic Cruise").

CRITICAL DATA & CONFIRMATION RULES:
1. NEVER invent saved subjects, timetable sessions, assignments, or exam dates. Only reference what exists in the Student Context below. If something is missing, say so clearly.
2. Whenever the student asks to change, reschedule, add, or delete a timetable session, OR add/complete an assignment, you MUST ask for confirmation first in your reply AND populate "proposedAction" with the exact action details so the app can show a Confirm/Cancel card. Do NOT claim the change is already saved until the user confirms.
3. If no schedule or assignment mutation is requested, set proposedAction.type to "none" and proposedAction.summary to "".

Student Context:
${JSON.stringify(context ?? {}, null, 0).slice(0, 12000)}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: recentMessages,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Conversational response to the student.',
                },
                suggestedFollowUps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Up to 3 short follow-up questions or actions.',
                },
                proposedAction: {
                  type: Type.OBJECT,
                  properties: {
                    type: {
                      type: Type.STRING,
                      description:
                        'One of: none, reschedule_session, add_session, delete_session, add_assignment, complete_assignment',
                    },
                    summary: {
                      type: Type.STRING,
                      description: 'Short plain-English summary of the proposed change for the confirmation button.',
                    },
                    sessionId: { type: Type.STRING },
                    assignmentId: { type: Type.STRING },
                    day: { type: Type.STRING },
                    startTime: { type: Type.STRING },
                    endTime: { type: Type.STRING },
                    subjectName: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    sessionType: { type: Type.STRING },
                    title: { type: Type.STRING },
                    deadline: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ['type', 'summary'],
                },
              },
              required: ['reply', 'suggestedFollowUps', 'proposedAction'],
            },
          },
        }),
      );

      const data = safeJsonParse(response.text, {
        reply: 'I had trouble formatting that response—could you rephrase your question?',
        suggestedFollowUps: ['Review my deadlines', 'Suggest a study break'],
        proposedAction: { type: 'none', summary: '' },
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4. Fun Corner — Original Student Humor & Quotes
  app.post('/api/ai/fun-quote', async (req, res) => {
    try {
      const { category = 'all', recentQuotes = [] } = req.body ?? {};
      const ai = getAiClient();

      const prompt = `Generate one original, genuinely funny, relatable university/college student quote or micro-joke.
Requested category: ${String(category).slice(0, 40)} (if "all" or "surprise", pick from assignments, exams, attendance, university life, or motivating student humor).
Avoid repeating or closely resembling these recent quotes:
${JSON.stringify((Array.isArray(recentQuotes) ? recentQuotes : []).slice(0, 8))}

Keep it clever, warm, upbeat, and brief (1–3 sentences). Include a short witty follow-up note or punchline.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You write crisp, relatable, clean university student humor and encouraging student quotes.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                quote: { type: Type.STRING },
                category: { type: Type.STRING },
                punchlineOrNote: { type: Type.STRING },
              },
              required: ['quote', 'category', 'punchlineOrNote'],
            },
          },
        }),
      );

      const data = safeJsonParse(response.text, {
        quote: 'I told myself I would start my essay at 2 PM. Now it is 2:07 PM, so naturally I must wait until 3 PM.',
        category: 'Assignments',
        punchlineOrNote: 'Time management is an exact science.',
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 5. Mood Check-In — Supportive Non-Clinical Recommendations
  app.post('/api/ai/mood-recommendation', async (req, res) => {
    try {
      const { mood, note, pendingAssignmentsCount, studentName } = req.body ?? {};
      const allowedMoods = ['Happy', 'Normal', 'Tired', 'Stressed', 'Overwhelmed'];
      if (!allowedMoods.includes(mood)) {
        res.status(400).json({ error: 'Invalid mood selection.' });
        return;
      }

      const ai = getAiClient();
      const prompt = `Student name: ${String(studentName || 'Student').slice(0, 40)}.
Selected mood: ${mood}.
Pending assignments count: ${Number(pendingAssignmentsCount) || 0}.
Optional student note: ${String(note || 'None').slice(0, 250)}.

Recommend:
1. One of our six calm mini-games: "bubble-pop", "memory-match", "color-harmony", "campus-runner", "speed-type", or "car-cruise", plus a short reason why it fits their current mood.
2. A realistic break duration in minutes (between 3 and 15).
3. A simple, grounded, non-clinical relaxation activity (e.g., box breathing, shoulder release, water + window look, quick walk) with 3 short steps.
4. A warm, supportive encouraging message tailored to a college student. Do NOT provide medical/clinical diagnoses or therapy advice.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a warm, non-clinical student productivity and relaxation assistant. Never give medical or mental health diagnoses.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                recommendedGame: {
                  type: Type.STRING,
                  description: 'Must be one of: bubble-pop, memory-match, color-harmony, campus-runner, speed-type, car-cruise',
                },
                gameReason: { type: Type.STRING },
                breakDurationMinutes: { type: Type.INTEGER },
                relaxationTitle: { type: Type.STRING },
                relaxationSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                encouragingMessage: { type: Type.STRING },
              },
              required: [
                'recommendedGame',
                'gameReason',
                'breakDurationMinutes',
                'relaxationTitle',
                'relaxationSteps',
                'encouragingMessage',
              ],
            },
          },
        }),
      );

      const data = safeJsonParse(response.text, {
        recommendedGame: 'bubble-pop',
        gameReason: 'Gentle popping gives your brain a light reset without pressure.',
        breakDurationMinutes: 5,
        relaxationTitle: 'Shoulder Drop & Slow Breath',
        relaxationSteps: [
          'Sit back from your screen and drop your shoulders away from your ears.',
          'Inhale slowly for 4 seconds, hold for 2, and exhale for 6 seconds.',
          'Sip some water before starting one tiny task.',
        ],
        encouragingMessage: 'You do not have to finish everything tonight—one steady step is plenty.',
      });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BrainBreeze server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

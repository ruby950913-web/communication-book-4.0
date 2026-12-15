import { GoogleGenAI, ThinkingLevel } from '@google/genai';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('系統尚未設定 GEMINI_API_KEY，請先於環境設定或 Settings > Secrets 配置金鑰。');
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

export async function organizeCaregiverNote(params: {
  elderName: string;
  rawText: string;
  activityName?: string;
  moodStatus?: string;
  mealLunch?: string;
}): Promise<string> {
  const { elderName, rawText, activityName, moodStatus, mealLunch } = params;
  const ai = getClient();

  const contextLines = [
    `長輩稱呼：${elderName}`,
    activityName ? `今日活動：${activityName}` : '',
    moodStatus ? `情緒表現：${moodStatus}` : '',
    mealLunch ? `午餐狀況：${mealLunch}` : '',
    `照服員原始紀錄：「${rawText}」`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `請將以下日照中心照服員的原始紀錄，整理為一段溫柔、專業、適合給家屬閱讀的繁體中文每日聯絡簿文字（約 40～90 字）。\n\n${contextLines}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: [
        '你是台灣成人日間照顧中心的資深照服員文字助理。',
        '任務：將口語或簡短的照顧紀錄潤飾為親切、清楚、令人安心的繁體中文家屬聯絡簿備註。',
        '嚴格規範：',
        '1. 絕對不可捏造或腦補原始紀錄中沒有提及的行為、事件、飲食量或數值。',
        '2. 絕對不可進行任何醫療診斷、推測疾病或給予藥物建議。',
        '3. 僅能整理與修飾使用者實際提供的資訊，保持客觀溫柔語氣。',
        '4. 直接輸出整理後的段落文字即可，不要加引號、標題或前綴說明。',
      ].join('\n'),
    },
  });

  const text = (response.text || '').trim();
  if (!text) {
    throw new Error('AI 未能產生整理內容，請稍後再試或直接手動編輯。');
  }
  return text;
}

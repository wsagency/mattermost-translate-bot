const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const LANGUAGES = {
  hr: { name: 'Croatian', native: 'Hrvatski' },
  en: { name: 'English', native: 'English' },
  ru: { name: 'Russian', native: 'Русский' },
  hi: { name: 'Hindi', native: 'हिन्दी' },
  uk: { name: 'Ukrainian', native: 'Українська' },
  de: { name: 'German', native: 'Deutsch' },
  fr: { name: 'French', native: 'Français' },
  es: { name: 'Spanish', native: 'Español' },
};

async function translate(text, targetLang) {
  const lang = LANGUAGES[targetLang];
  if (!lang) {
    throw new Error(`Unsupported language: ${targetLang}`);
  }

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.3,
    max_tokens: 1000,
    messages: [
      {
        role: 'system',
        content: `You are a translator. Translate the following text to ${lang.name}. Return ONLY the translation, nothing else. Preserve any markdown formatting.`,
      },
      { role: 'user', content: text },
    ],
  });

  return response.choices[0].message.content.trim();
}

function isValidLanguage(code) {
  return code in LANGUAGES;
}

function getLanguageList() {
  return Object.entries(LANGUAGES)
    .map(([code, { name, native }]) => `\`${code}\` — ${name} (${native})`)
    .join('\n');
}

module.exports = { translate, isValidLanguage, getLanguageList, LANGUAGES };

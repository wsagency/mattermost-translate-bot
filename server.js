const express = require('express');
const axios = require('axios');
require('dotenv').config();

const { translate, isValidLanguage, getLanguageList, LANGUAGES } = require('./translator');
const { getPreference, setPreference } = require('./preferences');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const MATTERMOST_URL = process.env.MATTERMOST_URL;
const MATTERMOST_BOT_TOKEN = process.env.MATTERMOST_BOT_TOKEN;

async function getPost(postId) {
  const resp = await axios.get(`${MATTERMOST_URL}/api/v4/posts/${postId}`, {
    headers: { Authorization: `Bearer ${MATTERMOST_BOT_TOKEN}` },
  });
  return resp.data;
}

async function getUserName(userId) {
  const resp = await axios.get(`${MATTERMOST_URL}/api/v4/users/${userId}`, {
    headers: { Authorization: `Bearer ${MATTERMOST_BOT_TOKEN}` },
  });
  return resp.data.username;
}

app.post('/translate', async (req, res) => {
  const { token, user_id, user_name, text, root_id } = req.body;

  if (token !== process.env.MATTERMOST_SLASH_TOKEN) {
    return res.status(403).json({ text: 'Invalid token' });
  }

  const args = (text || '').trim().split(/\s+/);
  const subcommand = args[0]?.toLowerCase();

  // /translate languages
  if (subcommand === 'languages') {
    return res.json({
      response_type: 'ephemeral',
      text: `### Supported Languages\n${getLanguageList()}`,
    });
  }

  // /translate settings [lang]
  if (subcommand === 'settings') {
    const lang = args[1]?.toLowerCase();
    if (!lang) {
      const pref = getPreference(user_id);
      const langInfo = LANGUAGES[pref.targetLang];
      return res.json({
        response_type: 'ephemeral',
        text: `Your default target language: \`${pref.targetLang}\` (${langInfo?.name || 'Unknown'})`,
      });
    }
    if (!isValidLanguage(lang)) {
      return res.json({
        response_type: 'ephemeral',
        text: `Unknown language \`${lang}\`. Use \`/translate languages\` to see supported languages.`,
      });
    }
    setPreference(user_id, lang);
    return res.json({
      response_type: 'ephemeral',
      text: `Default target language set to \`${lang}\` (${LANGUAGES[lang].name})`,
    });
  }

  // Determine target language and source text
  let targetLang;
  let sourceText;

  if (subcommand && isValidLanguage(subcommand)) {
    targetLang = subcommand;
    sourceText = args.slice(1).join(' ');
  } else if (text?.trim()) {
    targetLang = getPreference(user_id).targetLang;
    sourceText = text.trim();
  }

  // If no source text, try to get parent post (reply context)
  if (!sourceText && root_id) {
    try {
      const parentPost = await getPost(root_id);
      sourceText = parentPost.message;
      if (!targetLang) targetLang = getPreference(user_id).targetLang;
    } catch (err) {
      console.error('Error fetching parent post:', err.message);
      return res.json({
        response_type: 'ephemeral',
        text: 'Could not fetch the parent message. Make sure the bot has permission to read posts.',
      });
    }
  }

  if (!sourceText) {
    return res.json({
      response_type: 'ephemeral',
      text: [
        '### Usage',
        '`/translate en Привет мир` — Translate to English',
        '`/translate ru Hello world` — Translate to Russian',
        '`/translate` (as reply) — Translate replied message to your default language',
        '`/translate settings en` — Set default target language',
        '`/translate languages` — List supported languages',
      ].join('\n'),
    });
  }

  // Respond immediately, then translate async
  res.json({ response_type: 'ephemeral', text: 'Translating...' });

  try {
    const translation = await translate(sourceText, targetLang);
    const langName = LANGUAGES[targetLang].name;

    let responseText;
    if (root_id) {
      try {
        const parentPost = await getPost(root_id);
        const authorName = await getUserName(parentPost.user_id);
        responseText = `**Translation** (${langName}):\n> ${translation}\n\n_Original by @${authorName}_`;
      } catch {
        responseText = `**Translation** (${langName}):\n> ${translation}`;
      }
    } else {
      responseText = `**Translation** (${langName}):\n> ${translation}`;
    }

    await axios.post(req.body.response_url, {
      response_type: 'in_channel',
      text: responseText,
    });
  } catch (error) {
    console.error('Translation error:', error.message);
    try {
      await axios.post(req.body.response_url, {
        response_type: 'ephemeral',
        text: `Translation failed: ${error.message}`,
      });
    } catch (callbackErr) {
      console.error('Failed to send error response:', callbackErr.message);
    }
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'translate-bot' });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`Translate Bot listening on port ${PORT}`);
});

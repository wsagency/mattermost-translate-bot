const fs = require('fs');
const path = require('path');

const PREFS_FILE = path.join(process.env.DATA_DIR || '/app/data', 'preferences.json');
const DEFAULT_LANG = 'en';

function loadPrefs() {
  try {
    return JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  const dir = path.dirname(PREFS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(PREFS_FILE, JSON.stringify(prefs, null, 2));
}

function getPreference(userId) {
  const prefs = loadPrefs();
  return prefs[userId] || { targetLang: DEFAULT_LANG };
}

function setPreference(userId, targetLang) {
  const prefs = loadPrefs();
  prefs[userId] = { targetLang };
  savePrefs(prefs);
}

module.exports = { getPreference, setPreference };

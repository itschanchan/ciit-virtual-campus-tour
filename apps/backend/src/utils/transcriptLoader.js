import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// src/utils -> src -> backend -> apps, then into the frontend public folder.
const TRANSCRIPTS_DIR = path.join(__dirname, '../../../frontend/public/transcripts');

export async function loadDefaultTranscript(filename) {
  if (!filename) {
    return '';
  }

  const filePath = path.join(TRANSCRIPTS_DIR, filename);

  try {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return content;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return '';
    }
    throw error;
  }
}

export function getTranscriptsDirectory() {
  return TRANSCRIPTS_DIR;
}
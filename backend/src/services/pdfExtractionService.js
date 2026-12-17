import fs from 'fs';
import pdfParse from 'pdf-parse';

export const extractTextFromPDF = async (filePath) => {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error('File not found on server.');
    }

    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(dataBuffer);

    if (!pdfData || !pdfData.text || pdfData.text.trim().length === 0) {
      throw new Error('Could not extract readable text from this PDF. It may be password protected, scanned as an image, or empty.');
    }

    return {
      text: pdfData.text.trim(),
      numpages: pdfData.numpages,
      info: pdfData.info,
    };
  } catch (error) {
    throw new Error(`PDF Extraction Error: ${error.message}`);
  }
};

export const chunkText = (text, maxChunkChars = 8000) => {
  if (text.length <= maxChunkChars) {
    return [text];
  }

  const chunks = [];
  const paragraphs = text.split(/\n\s*\n/);
  let currentChunk = '';

  for (const para of paragraphs) {
    if ((currentChunk + '\n\n' + para).length > maxChunkChars) {
      if (currentChunk.trim().length > 0) {
        chunks.push(currentChunk.trim());
      }
      currentChunk = para;
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + para;
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
};

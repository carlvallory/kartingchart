import { createWorker } from 'tesseract.js';
import type { RaceResult } from '../types';

export interface ParsedOCRResult {
  rawText: string;
  results: RaceResult[];
}

/**
 * Runs client-side OCR on an image file or blob and parses the text into race results.
 */
export const performOCR = async (
  imageFile: File,
  onProgress: (progress: number) => void
): Promise<ParsedOCRResult> => {
  const worker = await createWorker('spa+eng', undefined, {
    logger: m => {
      if (m.status === 'recognizing text') {
        onProgress(Math.round(m.progress * 100));
      }
    }
  });
  
  try {
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ:.,- ',
    });

    const { data: { text } } = await worker.recognize(imageFile);
    await worker.terminate();
    
    const results = parseOCRText(text);
    return { rawText: text, results };
  } catch (e) {
    await worker.terminate();
    throw e;
  }
};

/**
 * Robust heuristics-based parser to turn OCR text lines into structured RaceResults.
 */
export const parseOCRText = (text: string): RaceResult[] => {
  const lines = text.split('\n');
  const results: RaceResult[] = [];
  
  lines.forEach(line => {
    // Clean line: replace commas with dots, remove leading/trailing whitespace, reduce double spaces
    const cleanLine = line
      .replace(/,/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
      
    if (!cleanLine) return;
    
    // Split into tokens
    const tokens = cleanLine.split(' ');
    
    // We need at least 3 tokens to make a race result line (e.g. Pos, Kart, BestLap)
    if (tokens.length < 3) return;
    
    // Try to identify numbers.
    // Typical patterns:
    // [Pos] [Kart] [BestLap] [AvgLap]
    // [Pos] [Kart] [Driver Name] [BestLap] [AvgLap]
    // Let's filter out token indices and check values.
    
    // Helper to check if a token looks like a lap time (e.g. 21.15, 34:12, 1:04.52)
    const isLapTime = (str: string): boolean => {
      // Matches 12.34, 1:23.45, 1.23.45
      return /^(\d{1,2}[:.])?\d{1,2}[.]\d{1,3}$/.test(str);
    };
    
    // Convert lap time string (e.g. 31.42 or 1:02.15) to seconds
    const parseLapTimeToSeconds = (str: string): number => {
      const parts = str.replace(/:/g, '.').split('.');
      if (parts.length === 3) {
        // Min.Sec.Ms -> e.g. 1.02.15 -> 60 + 2.15
        const minutes = parseInt(parts[0], 10);
        const seconds = parseFloat(`${parts[1]}.${parts[2]}`);
        return (minutes * 60) + seconds;
      } else if (parts.length === 2) {
        // Sec.Ms -> e.g. 31.42
        return parseFloat(`${parts[0]}.${parts[1]}`);
      }
      return parseFloat(str) || 0;
    };
    
    // Find all tokens that look like lap times
    const lapTimeIndices: number[] = [];
    tokens.forEach((token, index) => {
      if (isLapTime(token)) {
        lapTimeIndices.push(index);
      }
    });
    
    // We expect 1 or 2 lap times (Best lap, and optionally Average lap)
    if (lapTimeIndices.length === 0) {
      // Let's try a fallback: find any tokens that can parse as float numbers and are greater than 10 (since lap times are usually > 10s)
      tokens.forEach((token, index) => {
        const num = parseFloat(token);
        if (!isNaN(num) && num > 10 && num < 120 && token.includes('.')) {
          lapTimeIndices.push(index);
        }
      });
    }
    
    if (lapTimeIndices.length === 0) return; // No lap times found on this line
    
    // Parse Position: should be the first token if it is a number
    let position = parseInt(tokens[0], 10);
    let kartTokenIdx = 1;
    
    // If the first token isn't a valid position, check if any token starts with a number.
    if (isNaN(position) || position <= 0 || position > 50) {
      // Maybe position is omitted, let's default or try to find it
      position = results.length + 1;
      kartTokenIdx = 0; // The first token might be the kart
    }
    
    // Parse Kart Number: should be the token after position, or the first integer
    let kartNumber = tokens[kartTokenIdx] || '';
    // Let's clean the kart number: it should be alphanumeric (usually numeric like 5 or 88, sometimes starts with K, etc.)
    kartNumber = kartNumber.replace(/[^a-zA-Z0-9]/g, '');
    
    // If kart number is empty or looks like a lap time index, set a default
    if (!kartNumber || lapTimeIndices.includes(kartTokenIdx)) {
      kartNumber = '?';
    }
    
    // Best lap and Average lap parsing
    let bestLap = 0;
    let averageLap = 0;
    
    if (lapTimeIndices.length >= 2) {
      // Usually, Best Lap comes first, then Average Lap (or vice-versa, but we can assume best lap is the smaller one!)
      const time1 = parseLapTimeToSeconds(tokens[lapTimeIndices[0]]);
      const time2 = parseLapTimeToSeconds(tokens[lapTimeIndices[1]]);
      bestLap = Math.min(time1, time2);
      averageLap = Math.max(time1, time2);
    } else {
      // Only 1 lap time found
      bestLap = parseLapTimeToSeconds(tokens[lapTimeIndices[0]]);
      averageLap = bestLap; // fallback average
    }
    
    // Avoid registration of columns headers as results
    if (position === 0 || isNaN(bestLap) || bestLap <= 5 || bestLap > 300) {
      return;
    }
    
    results.push({
      position,
      kartNumber,
      driverId: null, // to be mapped manually by the user
      bestLap,
      averageLap,
    });
  });
  
  // Sort results by position
  return results.sort((a, b) => a.position - b.position);
};

/**
 * Generate simulated OCR results for demonstration/testing.
 */
export const getSimulatedParsedResults = (): RaceResult[] => {
  return [
    { position: 1, kartNumber: '14', driverId: null, bestLap: 32.12, averageLap: 33.45 },
    { position: 2, kartNumber: '99', driverId: null, bestLap: 32.40, averageLap: 33.80 },
    { position: 3, kartNumber: '5', driverId: null, bestLap: 33.05, averageLap: 34.20 },
    { position: 4, kartNumber: '7', driverId: null, bestLap: 33.90, averageLap: 35.10 },
    { position: 5, kartNumber: '11', driverId: null, bestLap: 34.50, averageLap: 36.20 },
  ];
};

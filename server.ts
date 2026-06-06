/**
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize the GoogleGenAI client on the server side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON requests
  app.use(express.json({ limit: '10mb' }));

  // API Route: Extract prices using Gemini 3.5 Flash from raw text
  app.post('/api/gemini/extract-prices', async (req, res) => {
    try {
      const { text, title } = req.body;

      if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'Text content is required for price extraction.' });
      }

      const prompt = `
        Analyze the following text from a travel package document (Title: "${title || 'Unknown Tour'}") and extract the pricing information.
        The document is written in Kurdish/Arabic/English. Find:
        1. Adult price (the main tour price per person or adult).
        2. Child price (if specified, or return null if not mentioned).
        3. Currency symbol/code (typically '$' or 'د.ع').
        
        Text content:
        """
        ${text}
        """
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: 'You are an accurate tour price extractor. You analyze travel itineraries (often in Kurdish or contains prices in USD or Iraqi Dinars) and extract exact adult and child prices. If only one price is mentioned, assume it is for adults and set childPrice to null. Always output valid JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              adultPrice: {
                type: Type.NUMBER,
                description: 'The price for an adult person as a pure number. Example: 250',
              },
              childPrice: {
                type: Type.NUMBER,
                description: 'The price for a child as a pure number, or null if not explicitly specified.',
              },
              currency: {
                type: Type.STRING,
                description: 'The currency abbreviation or symbol, usually "$" or "د.ع" or "USD" or "IQD".',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Confidence score between 0.0 and 1.0 of the extraction.',
              }
            },
            required: ['adultPrice', 'currency'],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error('Empty response from Gemini model');
      }

      console.log('Gemini pricing extraction succeeded:', resultText);
      const parsedResult = JSON.parse(resultText.trim());
      return res.json(parsedResult);
    } catch (error: any) {
      console.error('Gemini extraction failed:', error);
      return res.status(500).json({ error: error.message || 'Internal server error while extracting prices.' });
    }
  });

  // API Route: Fetch PDF directly from absolute URL and extract prices via native Gemini PDF understanding
  app.post('/api/gemini/extract-prices-from-url', async (req, res) => {
    try {
      const { url, title } = req.body;

      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'URL is required for price extraction.' });
      }

      console.log(`Analyzing PDF URL: ${url} (Title: ${title || 'unnamed'})`);

      // 1. Transform Google Drive link to direct download link
      let targetUrl = url;
      if (url.includes('drive.google.com')) {
        const viewMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
        if (viewMatch && viewMatch[1]) {
          targetUrl = `https://drive.google.com/uc?export=download&id=${viewMatch[1]}`;
        } else {
          const queryMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
          if (queryMatch && queryMatch[1]) {
            targetUrl = `https://drive.google.com/uc?export=download&id=${queryMatch[1]}`;
          }
        }
      }

      console.log(`Downloading PDF from target URL: ${targetUrl}`);

      // 2. Fetch the PDF binary file
      let base64Pdf: string;
      let byteLength = 0;

      if (!targetUrl.startsWith('http')) {
        const fs = await import('fs/promises');
        const possiblePaths = [
          path.join(process.cwd(), targetUrl),
          path.join(process.cwd(), 'public', targetUrl),
          path.join(process.cwd(), 'dist', targetUrl),
          // Strip any leading slash if needed
          path.join(process.cwd(), 'public', targetUrl.replace(/^\//, '')),
          path.join(process.cwd(), 'dist', targetUrl.replace(/^\//, '')),
        ];

        let fileBuffer: Buffer | null = null;
        for (const p of possiblePaths) {
          try {
            fileBuffer = await fs.readFile(p);
            console.log(`Successfully read local file at: ${p}`);
            break;
          } catch {}
        }

        if (!fileBuffer) {
          // If local reading fails, try to fetch from dev server
          const devUrl = `http://127.0.0.1:3000${targetUrl.startsWith('/') ? '' : '/'}${targetUrl}`;
          console.log(`Local file read failed. Trying to fetch from local server: ${devUrl}`);
          const responsePdf = await fetch(devUrl);
          if (!responsePdf.ok) {
            throw new Error(`ناتوانرێت فایلی PDF دابگیرێت لە ناوخۆدا.`);
          }
          const arrayBuffer = await responsePdf.arrayBuffer();
          fileBuffer = Buffer.from(arrayBuffer);
        }

        base64Pdf = fileBuffer.toString('base64');
        byteLength = fileBuffer.byteLength;
      } else {
        const responsePdf = await fetch(targetUrl);
        if (!responsePdf.ok) {
          throw new Error(`ناتوانرێت فایلی PDF دابگیرێت (HTTP Code ${responsePdf.status})`);
        }
        const arrayBuffer = await responsePdf.arrayBuffer();
        base64Pdf = Buffer.from(arrayBuffer).toString('base64');
        byteLength = arrayBuffer.byteLength;
      }

      console.log(`PDF fetched successfully. Buffer size: ${byteLength} bytes. Invoking Gemini.`);

      // 3. Generate content by passing base64 PDF directly to Gemini (Multimodal Native PDF analysis)
      const promptText = `
        Please analyze the attached travel itinerary PDF document for the tour titled: "${title || 'Unknown Tour'}".
        Find and extract the travel package pricing:
        1. "adultPrice" - the main or standard price for one adult person (e.g. 290 or 450).
        2. "childPrice" - the specific price for a child (often 50% or explicit e.g. 150). If not mentioned, set childPrice to null (or calculate it as half of adult price only if appropriate, but preferred null if not specified).
        3. "currency" - currency symbol or abbreviation, usually "$" or "د.ع".
        
        The document is written in Kurdish/Arabic or English. Look closely for numeric currency values and descriptive text like "نرخی گەشت", "نرخ بۆ هەر کەسێک", "$" or "دۆلار".
        Output your result ONLY as a clean, compliant JSON object.
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: [
          {
            inlineData: {
              data: base64Pdf,
              mimeType: 'application/pdf',
            },
          },
          promptText,
        ],
        config: {
          systemInstruction: 'You are an expert travel document pricing analyst. You read travel itineraries inside PDF format (written in Kurdish, English, or Arabic) and extract exact pricing structures. Always organize your final output as valid, parseable JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              adultPrice: {
                type: Type.NUMBER,
                description: 'The price for an adult person as a pure number.',
              },
              childPrice: {
                type: Type.NUMBER,
                description: 'The price for a child as a pure number, or null if not specified.',
              },
              currency: {
                type: Type.STRING,
                description: 'The currency abbreviation or symbol, usually "$" or "د.ع".',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Confidence score between 0.0 and 1.0 of the extraction.',
              }
            },
            required: ['adultPrice', 'currency'],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error('Empty response from Gemini model');
      }

      console.log('Gemini native URL PDF price extraction succeeded:', resultText);
      const parsedResult = JSON.parse(resultText.trim());
      return res.json(parsedResult);
    } catch (error: any) {
      console.error('Gemini URL price extraction failed:', error);
      return res.status(500).json({ error: error.message || 'Internal server error while extracting prices from PDF link.' });
    }
  });

  // Serve static files / Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for all SPA routes in Express v4
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Full-Stack Server] Ready at http://localhost:${PORT}`);
  });
}

startServer();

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

  // In-memory cache for eSIM plans
  let esimCache: { timestamp: number; data: any[] } | null = null;
  const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

  // API Route: Yesim eSIM plans with currency conversion (EUR -> USD + $3 -> IQD)
  app.get('/api/esim/plans', async (req, res) => {
    try {
      const now = Date.now();
      const defaultToken = 'c6062bd4-af3d-4ef3-a730-39abeb01e449-69bd845c-03b6-48d8-a849-b3372dcf9658';
      const token = process.env.YESIM_API_KEY || defaultToken;

      const usdToIqdRate = parseFloat(req.query.usdToIqd as string) || 1450;
      const eurToUsdRate = parseFloat(req.query.eurToUsd as string) || 1.08;
      const additionalUsdFee = req.query.additionalFee !== undefined && req.query.additionalFee !== ''
        ? (parseFloat(req.query.additionalFee as string) || 0)
        : 5;

      let rawPlans: any[] = [];

      if (esimCache && (now - esimCache.timestamp < CACHE_TTL_MS)) {
        rawPlans = esimCache.data;
      } else {
        const yesimUrl = `https://api.izisim.app/plans?token=${encodeURIComponent(token)}`;
        console.log('[eSIM API] Fetching fresh plans from Yesim endpoint...');
        const response = await fetch(yesimUrl, {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'CoachTravel-eSIM/1.0',
          },
        });

        if (!response.ok) {
          throw new Error(`Yesim API returned HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error('Invalid response format from Yesim API');
        }

        rawPlans = data;
        esimCache = { timestamp: now, data: rawPlans };
        console.log(`[eSIM API] Successfully cached ${rawPlans.length} eSIM plans.`);
      }

      // Transform plans: extract name, prices, details, and apply currency conversion
      const plans = rawPlans.map((p: any) => {
        const rawPriceNum = parseFloat(p.price) || 0;
        const rawCurrency = (p.currency || 'EUR').toUpperCase();

        let priceUsd = rawPriceNum;
        if (rawCurrency === 'EUR') {
          // Turn EUR to USD and add +$3 as requested
          priceUsd = (rawPriceNum * eurToUsdRate) + additionalUsdFee;
        } else {
          // If already in USD or another currency, add +$3
          priceUsd = rawPriceNum + additionalUsdFee;
        }

        // Round USD price to 2 decimal places
        priceUsd = Math.round(priceUsd * 100) / 100;

        // Convert USD price to IQD (rounded to nearest 250 IQD for realistic Iraqi Dinar cash representation)
        const exactIqd = priceUsd * usdToIqdRate;
        const priceIqd = Math.round(exactIqd / 250) * 250;

        // Clean display name (remove trailing timestamp like _20250318)
        const cleanName = (p.name || '')
          .replace(/_\d{8,}$/, '')
          .replace(/_/g, ' ')
          .trim();

        const rawCountriesIncluded = (p.countries_included || '').trim();
        const countriesList = rawCountriesIncluded
          ? rawCountriesIncluded.split(',').map((c: string) => c.trim()).filter(Boolean)
          : (p.countryIso2 ? [p.countryIso2] : []);

        const isMultiCountry = (p.plan_type === 'region') || (countriesList.length > 1);

        // Derive clean region name and display title
        let regionName = '';
        let displayCountry = rawCountriesIncluded || p.countryIso2 || 'International';

        if (isMultiCountry) {
          const nameWithoutData = cleanName
            .replace(/\b\d+(\.\d+)?\s*(GB|MB)\b/gi, '')
            .replace(/\b\d+\s*days?\s*unlim\b/gi, '')
            .replace(/\s+/g, ' ')
            .trim();

          const lower = nameWithoutData.toLowerCase();
          if (lower.includes('middle east')) regionName = 'Middle East';
          else if (lower.includes('europe')) regionName = 'Europe';
          else if (lower.includes('north america')) regionName = 'North America';
          else if (lower.includes('balkan')) regionName = 'Balkans';
          else if (lower.includes('asia pacific')) regionName = 'Asia Pacific';
          else if (lower.includes('sea')) regionName = 'Southeast Asia (SEA)';
          else if (lower.includes('asia')) regionName = 'Asia';
          else if (lower.includes('global lite')) regionName = 'Global Lite';
          else if (lower.includes('global')) regionName = 'Global';
          else if (lower.includes('latam') || lower.includes('latin')) regionName = 'Latin America';
          else if (lower.includes('cis')) regionName = 'CIS (Eurasia)';
          else if (lower.includes('japan') && countriesList.includes('South Korea')) regionName = 'Japan & South Korea';
          else regionName = nameWithoutData || 'Regional';

          displayCountry = regionName;
        }

        const rawDataStr = String(p.data || '').toLowerCase().trim();
        const rawUnitStr = String(p.data_unit || '').toLowerCase().trim();
        const rawNameStr = String(p.name || '').toLowerCase().trim();
        const cleanNameLower = cleanName.toLowerCase();

        const isUnlimited = 
          rawDataStr.includes('unlim') ||
          rawDataStr.includes('infinity') ||
          rawDataStr === '999' ||
          rawDataStr === '1000' ||
          rawUnitStr.includes('unlim') ||
          rawNameStr.includes('unlim') ||
          rawNameStr.includes('unlimited') ||
          cleanNameLower.includes('unlim') ||
          cleanNameLower.includes('unlimited');

        let dataDisplay = p.data || '1';
        let unitDisplay = p.data_unit || 'GB';
        if (isUnlimited) {
          dataDisplay = 'بێسنوور (Unlimited)';
          unitDisplay = 'ئینتەرنێت';
        }

        return {
          id: p.id,
          name: p.name,
          displayName: cleanName || `${displayCountry} ${dataDisplay} ${unitDisplay}`,
          country: displayCountry,
          countryIso2: p.countryIso2 || '',
          iso3: p.iso3 || '',
          image: p.image || (isMultiCountry ? 'https://cdn.yesim.app/flags/region/GLOBAL.png' : `https://cdn.yesim.app/flags/${p.iso3 || 'GLO'}.png`),
          data: dataDisplay,
          dataUnit: unitDisplay,
          days: parseInt(p.days, 10) || 7,
          operators: p.operators || 'Local 4G/5G Network',
          apn: p.apn || 'plus',
          planType: (isMultiCountry ? 'region' : (p.plan_type || 'country')),
          isMultiCountry,
          isUnlimited,
          regionName: regionName || undefined,
          countriesIncluded: countriesList,
          rawPrice: rawPriceNum,
          rawCurrency: rawCurrency,
          priceUsd: priceUsd,
          priceIqd: priceIqd,
        };
      });

      return res.json({
        success: true,
        count: plans.length,
        plans,
        rates: {
          eurToUsd: eurToUsdRate,
          usdToIqd: usdToIqdRate,
          additionalUsdFee: additionalUsdFee,
        },
      });
    } catch (error: any) {
      console.error('[eSIM API] Error fetching eSIM plans:', error);
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to fetch eSIM plans.',
      });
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

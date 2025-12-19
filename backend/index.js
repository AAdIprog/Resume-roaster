const express = require('express');
const multer = require('multer');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.get('/', (req, res) => {
  res.send('Resume Roaster API is alive! 🔥 Use /roast to submit resumes.');
});

// Rate limiting: 5 requests per minute per IP
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // Limit each IP to 5 requests per windowMs
  message: { error: "Too many roasts! Slow down, your ego can only take so much." }
});

// Apply rate limiter specifically to the roast endpoint
app.use('/roast', limiter);

// Multer configuration for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

app.post('/roast', upload.single('resume'), async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in the backend' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No resume file uploaded' });
    }

    // Using Gemini 2.5 Flash for the ultimate roasting experience
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Prepare the file for Gemini
    const filePart = {
      inlineData: {
        data: req.file.buffer.toString('base64'),
        mimeType: req.file.mimetype
      }
    };

    const prompt = `
      You are "The Resume Roast Master". Someone has uploaded their resume to you.
      Your job is to look at this resume and roast them brutally but hilariously. 
      Focus on things like:
      - Boring formatting
      - Cliché buzzwords (e.g., "team player", "passionate")
      - Over-inflated job titles or bullet points
      - The fact that they probably spent 4 hours on this just to get rejected by an ATS
      - Any gaps or weird skills they listed.

      Keep the roast concise (2-3 paragraphs or a few punchy bullet points). 
      Make it feel like a meme or a viral Twitter/X thread.
      If it's a PDF or Image, extract the text and roast the content.
    `;

    const result = await model.generateContent([prompt, filePart]);
    const response = await result.response;
    const text = response.text();

    res.json({ roast: text });
  } catch (error) {
    console.error('Error roasting resume:', error);

    // Check for 429 Too Many Requests from Google
    if (error.status === 429 || (error.errorDetails && error.errorDetails[0] && error.errorDetails[0].reason === 'RATE_LIMIT_EXCEEDED')) {
      return res.status(429).json({ error: 'Gemini is swamped with failures (429 Rate Limit). Wait 60 seconds and try again.' });
    }

    res.status(500).json({ error: 'Failed to roast resume. Check server logs.' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', api_key_configured: !!process.env.GEMINI_API_KEY });
});

app.listen(port, () => {
  console.log(`Backend listening at http://localhost:${port}`);
});

module.exports = app;

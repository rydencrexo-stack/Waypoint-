import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getServerConfig() {
  return {
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (keeps iframe compatibility)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Safe config status endpoint (never exposes any secret values)
  app.get('/api/health', (_req: Request, res: Response) => {
    const config = getServerConfig();
    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      ...config,
    });
  });

  // AI-assisted Opportunity Matching (students -> projects)
  app.post('/api/ai/match-opportunities', async (req: Request, res: Response) => {
    const config = getServerConfig();
    if (!config.geminiConfigured) {
      res.status(503).json({
        configured: false,
        fallback: 'rule-based',
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }
    const { student, projects } = req.body as {
      student?: { skills?: string[]; educationLevel?: string; specialisation?: string; workPreference?: string; availability?: string };
      projects?: { id: string; title: string; category: string; requiredSkills?: string[]; budget?: number; workMode?: string }[];
    };
    if (!student || !Array.isArray(projects) || projects.length === 0) {
      res.status(400).json({ error: 'Student profile and candidate projects are required.' });
      return;
    }
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `You are a marketplace matching engine. Given this student profile and open projects, return ONLY a JSON array of up to 8 objects sorted best-first with shape [{"id": string, "score": number (0-100), "reasons": string[] (max 2 concise factual reasons)}]. Do not invent skills or facts.
Student: ${JSON.stringify(student).slice(0, 1200)}
Projects: ${JSON.stringify(projects.slice(0, 20)).slice(0, 4500)}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-2.5-flash',
        input: prompt,
      });

      const rawText = (interaction as unknown as { output_text?: string; outputs?: { text?: string }[] }).output_text
        || (interaction as unknown as { outputs?: { text?: string }[] }).outputs?.map((o) => o.text || '').join('')
        || '';
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        res.status(502).json({ error: 'AI response did not return structured JSON rankings.' });
        return;
      }
      const parsed = JSON.parse(jsonMatch[0]);
      res.json({ configured: true, mode: 'ai-assisted', matches: Array.isArray(parsed) ? parsed : [] });
    } catch (err) {
      console.error('AI opportunity matching error:', err);
      res.status(500).json({
        configured: true,
        fallback: 'rule-based',
        error: 'AI matching request failed. Falling back to deterministic matching.',
      });
    }
  });

  // AI-assisted Talent Matching (businesses -> students)
  app.post('/api/ai/match-talent', async (req: Request, res: Response) => {
    const config = getServerConfig();
    if (!config.geminiConfigured) {
      res.status(503).json({
        configured: false,
        fallback: 'rule-based',
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }
    const { criteria, students } = req.body as {
      criteria?: { requiredSkills?: string[]; budget?: number; availability?: string; workMode?: string };
      students?: { userId: string; fullName: string; skills?: string[]; verifiedSkills?: string[]; availability?: string; completedProjects?: number }[];
    };
    if (!criteria || !Array.isArray(students) || students.length === 0) {
      res.status(400).json({ error: 'Matching criteria and student candidates are required.' });
      return;
    }
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `You are a talent matching engine. Given the hiring criteria and student candidates, return ONLY a JSON array of up to 8 objects sorted best-first with shape [{"userId": string, "score": number (0-100), "reasons": string[] (max 2 concise factual reasons)}]. Do not invent experience or ratings.
Criteria: ${JSON.stringify(criteria).slice(0, 1200)}
Students: ${JSON.stringify(students.slice(0, 20)).slice(0, 4500)}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-2.5-flash',
        input: prompt,
      });

      const rawText = (interaction as unknown as { output_text?: string; outputs?: { text?: string }[] }).output_text
        || (interaction as unknown as { outputs?: { text?: string }[] }).outputs?.map((o) => o.text || '').join('')
        || '';
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        res.status(502).json({ error: 'AI response did not return structured JSON rankings.' });
        return;
      }
      const parsed = JSON.parse(jsonMatch[0]);
      res.json({ configured: true, mode: 'ai-assisted', matches: Array.isArray(parsed) ? parsed : [] });
    } catch (err) {
      console.error('AI talent matching error:', err);
      res.status(500).json({
        configured: true,
        fallback: 'rule-based',
        error: 'AI talent matching request failed. Falling back to deterministic matching.',
      });
    }
  });

  // Payment Gateway Order Creation (Razorpay REST when configured; honest 503 otherwise)
  app.post('/api/payments/create-order', async (req: Request, res: Response) => {
    const config = getServerConfig();
    if (!config.razorpayConfigured) {
      res.status(503).json({
        configured: false,
        error: 'Payment gateway credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured.',
      });
      return;
    }
    const { amountInr, receipt, notes } = req.body as {
      amountInr?: number;
      receipt?: string;
      notes?: Record<string, string>;
    };
    const numericAmount = Number(amountInr);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 10000000) {
      res.status(400).json({ error: 'Invalid payment amount (must be between 1 and 10,000,000 INR).' });
      return;
    }
    try {
      const authHeader = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
      ).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(numericAmount * 100),
          currency: 'INR',
          receipt: String(receipt || `wp_${Date.now()}`).slice(0, 40),
          notes: notes && typeof notes === 'object' ? notes : {},
        }),
      });
      const data = (await rzpRes.json()) as { id?: string; error?: { description?: string } };
      if (!rzpRes.ok || !data.id) {
        res.status(502).json({ error: data.error?.description || 'Failed to create Razorpay order.' });
        return;
      }
      res.json({ configured: true, provider: 'razorpay', orderId: data.id, amount: Math.round(numericAmount * 100), currency: 'INR' });
    } catch (err) {
      console.error('Payment order creation error:', err);
      res.status(500).json({ error: 'Unable to communicate with payment gateway.' });
    }
  });

  // Transactional Email Dispatch (Resend REST when configured; honest 503 otherwise)
  app.post('/api/email/send', async (req: Request, res: Response) => {
    const config = getServerConfig();
    if (!config.emailConfigured) {
      res.status(503).json({
        configured: false,
        error: 'Email service credentials (RESEND_API_KEY / EMAIL_FROM) are not configured.',
      });
      return;
    }
    const { to, subject, text } = req.body as { to?: string; subject?: string; text?: string };
    if (!to || !isValidEmail(to) || !subject?.trim() || !text?.trim()) {
      res.status(400).json({ error: 'Valid recipient email, subject, and message text are required.' });
      return;
    }
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [to.trim()],
          subject: subject.trim().slice(0, 140),
          text: text.trim().slice(0, 4000),
        }),
      });
      const payload = (await resendRes.json()) as { id?: string; message?: string };
      if (!resendRes.ok) {
        res.status(502).json({ error: payload.message || 'Email provider rejected the message.' });
        return;
      }
      res.json({ sent: true, id: payload.id });
    } catch (err) {
      console.error('Email dispatch error:', err);
      res.status(500).json({ error: 'Unable to reach email provider.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get(/^(?!\/api\/).*/, (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WAYPOINT server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WAYPOINT server:', err);
  process.exit(1);
});

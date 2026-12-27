import type { Request, Response } from 'express';
import { createApp } from '../server.ts';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: Request, res: Response) {
  try {
    appPromise = appPromise || createApp();
    const app = await appPromise;
    app(req, res);
  } catch (error) {
    console.error('WAYPOINT API initialization failed:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'WAYPOINT API failed to initialize.' });
    }
  }
}
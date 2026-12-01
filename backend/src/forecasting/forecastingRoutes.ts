import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { ForecastingService } from './forecastingService.js';

export const forecastingRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED' });
    return null;
  }
  return user;
}

forecastingRouter.get('/', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await ForecastingService.getForecast(user);
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

forecastingRouter.put('/targets', async (req: Request, res: Response) => {
  try {
    const user = getUser(req, res); if (!user) return;
    const data = await ForecastingService.upsertTarget(user, req.body || {});
    return res.json({ success: true, data });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code || 'INTERNAL_ERROR' });
  }
});

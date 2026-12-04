import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { TimesheetService } from './timesheetService.js';

export const timesheetRouter = Router();

function getUser(req: Request, res: Response) {
  const user = extractSecurityContext(req);
  if (!user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return null;
  }
  return user;
}

timesheetRouter.get('/timesheets', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await TimesheetService.listTimesheets(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

timesheetRouter.post('/timesheets', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await TimesheetService.logTimesheet(user, req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

timesheetRouter.delete('/timesheets/:id', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await TimesheetService.deleteTimesheet(user, String(req.params.id));
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

timesheetRouter.get('/attendance', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await TimesheetService.listAttendance(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

timesheetRouter.post('/attendance/check-in', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await TimesheetService.checkIn(user);
    res.status(201).json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

timesheetRouter.post('/attendance/check-out', async (req: Request, res: Response) => {
  const user = getUser(req, res); if (!user) return;
  try {
    const data = await TimesheetService.checkOut(user);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(err.status || 500).json({ success: false, code: err.code, message: err.message });
  }
});

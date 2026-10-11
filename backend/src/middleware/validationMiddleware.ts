import { Request, Response, NextFunction } from 'express';
import { z, ZodError } from 'zod';

export const validate = (schema: z.ZodTypeAny | any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error) {
      if (error instanceof ZodError || (error && typeof error === 'object' && 'issues' in error)) {
        const issues: any[] = (error as any).issues || (error as any).errors || [];
        const formattedErrors: Record<string, string> = {};
        issues.forEach((err: any) => {
          if (err.path && err.path.length > 0) {
            const key = err.path.join('.');
            formattedErrors[key] = err.message;
          }
        });
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            fields: formattedErrors
          }
        });
      }
      return res.status(400).json({ success: false, message: 'Invalid request payload' });
    }
  };
};

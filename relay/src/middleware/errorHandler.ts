import { Request, Response, NextFunction } from 'express';

export class ProxyError extends Error {
  statusCode: number;
  
  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const errorHandler = (
  err: Error | ProxyError,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error('Proxy Error:', err);

  if (err instanceof ProxyError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  return res.status(500).json({ error: 'Internal server error' });
};

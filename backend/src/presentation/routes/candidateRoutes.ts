import { Router, Request, Response, NextFunction } from 'express';
import { createCandidate } from '../../application/candidate/createCandidate';

export const candidateRouter = Router();

candidateRouter.post(
  '/',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await createCandidate(req.body);
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  }
);

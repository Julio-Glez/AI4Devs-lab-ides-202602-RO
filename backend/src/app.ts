import './env';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getAllowedCorsOrigins } from './config/corsConfig';
import { errorMiddleware } from './middleware/errorMiddleware';
import { createSensitivePostRateLimiter } from './middleware/sensitivePostRateLimit';
import { candidateRouter } from './presentation/routes/candidateRoutes';
import { uploadRouter } from './presentation/routes/uploadRoutes';

export const app = express();

const corsOrigins = getAllowedCorsOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  })
);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(express.json({ limit: '512kb' }));

const uploadPostLimiter = createSensitivePostRateLimiter();
const candidatePostLimiter = createSensitivePostRateLimiter();

app.get('/', (_req, res) => {
  res.send('Hola LTI!');
});

app.use('/upload', uploadPostLimiter, uploadRouter);
app.use('/candidates', candidatePostLimiter, candidateRouter);

app.use(errorMiddleware);

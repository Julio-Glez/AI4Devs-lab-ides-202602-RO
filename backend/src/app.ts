import cors from 'cors';
import express from 'express';
import { errorMiddleware } from './middleware/errorMiddleware';
import { candidateRouter } from './presentation/routes/candidateRoutes';
import { uploadRouter } from './presentation/routes/uploadRoutes';

export const app = express();

app.use(cors({ origin: true, credentials: true }));

app.use(express.json());

app.get('/', (_req, res) => {
  res.send('Hola LTI!');
});

app.use('/upload', uploadRouter);
app.use('/candidates', candidateRouter);

app.use(errorMiddleware);

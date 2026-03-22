import dotenv from 'dotenv';
import { validateEnv } from './config/validateEnv';

dotenv.config();
validateEnv();

// src/@types/express/index.d.ts
import { Request } from 'express'; // needed to make this a module

declare module 'express-serve-static-core' {
  export interface Request {
    userId?: number;
  }
}

import { JwtPayload, TenantInfo } from '../shared/types';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      institution?: TenantInfo;
    }
  }
}

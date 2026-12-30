import type { DbUser } from '../domain/schemas/user-schemas.ts';

// The user that passport puts into the request (deserialized in user-controller)
declare global {
  namespace Express {
    interface User extends DbUser {}
  }
}

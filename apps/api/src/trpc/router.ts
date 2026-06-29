import { router } from './index';
import { authRouter } from './auth';
import { workflowRouter } from './workflow';
import { executionRouter } from './execution';
import { credentialRouter } from './credential';
import { aiRouter } from './ai';
import { environmentRouter } from './environment';
import { rbacRouter } from './rbac';

export const appRouter = router({
  auth: authRouter,
  workflow: workflowRouter,
  execution: executionRouter,
  credential: credentialRouter,
  ai: aiRouter,
  environment: environmentRouter,
  rbac: rbacRouter
});

export type AppRouter = typeof appRouter;

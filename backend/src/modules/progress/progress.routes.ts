import { Hono, MiddlewareHandler } from 'hono';
import { ProgressController } from './progress.controller';
import { AppEnv } from '../../app';

export function progressRoutes(
  controller: ProgressController,
  authMiddleware: MiddlewareHandler
) {
  const router = new Hono<AppEnv>();

  // Endpoint katalog soal kuis (tanpa membocorkan correctIndex)
  router.get('/quiz-questions', controller.getQuizQuestions);

  // Semua endpoint progress lainnya mewajibkan token login valid (Bearer token)
  router.use('*', authMiddleware);

  router.get('/', controller.get);
  router.post('/step', controller.updateStep);
  router.put('/sync', controller.sync);
  router.post('/quiz-attempt', controller.submitQuizAttempt);
  router.post('/quiz-spreadsheet', controller.submitQuizSpreadsheet);
  router.post('/troubleshoot-attempt', controller.submitTroubleshootAttempt);
  router.post('/reset', controller.reset);

  return router;
}

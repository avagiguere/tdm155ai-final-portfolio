import { logger } from "./logger.js";
import { errorMessage } from "./util.js";

// The one serialized job queue (carried over from the hypomnesis ensemble, where it replaced per-bot
// hand-rolled queues): jobs run one at a time per queue, in order, and an
// optional dedup key stops the same work being scheduled twice. Per-process and
// in-memory — jobs are lost on restart, which is fine while the raw capture in
// slack_events makes side effects re-derivable. This module is the single seam
// to swap for durable jobs (pgmq/pg_cron) later.
export function createQueue(name) {
  const scheduled = new Set();
  let chain = Promise.resolve();

  return {
    isScheduled(key) {
      return scheduled.has(key);
    },
    // Un-schedule a key so a failed job can be retried on a later event.
    forget(key) {
      scheduled.delete(key);
    },
    // Returns false when the key is already scheduled. Errors never escape the
    // chain: onError gets them, or they're logged under <name>.job.failed.
    push(job, { key, onError } = {}) {
      if (key != null) {
        if (scheduled.has(key)) return false;
        scheduled.add(key);
      }
      chain = chain.then(job).catch((error) => {
        if (onError) {
          try {
            onError(error);
          } catch (handlerError) {
            logger.error(`${name}.job.error_handler_failed`, {
              key,
              error: errorMessage(handlerError),
            });
          }
        } else {
          logger.error(`${name}.job.failed`, { key, error: errorMessage(error) });
        }
      });
      return true;
    },
  };
}

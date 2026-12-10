/**
 * Ratings (spec §5, §6). The authority for each is a `platform_settings` row;
 * these copies let a screen quote the rule. A stale constant here makes a label
 * wrong, never a limit loose — `submit_job_rating()` reads the setting itself.
 */

/** `rating.window_days`. Either side may rate for this long after a job ends. */
export const RATING_WINDOW_DAYS = 14;

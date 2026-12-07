export type RatingDirection = "client_to_worker" | "worker_to_client";

export type RatingTag = {
  code: string;
  label: string;
  sentiment: "positive" | "neutral" | "negative";
};

export type RatingSnapshot = {
  stars: number;
  comment: string | null;
  tagLabels: string[];
  createdAt: string;
};

/**
 * Everything one screen needs to show the rating panel for one job, from the
 * viewer's side. `theirs` is null until the reveal — RLS returns nothing
 * before it, so "not rated yet" and "rated but blind" look identical here on
 * purpose, and the copy says so.
 */
export type RatingState = {
  jobId: string;
  direction: RatingDirection;
  counterpartName: string;
  /** Completed or cancelled. The panel only renders once the job has ended. */
  jobEnded: boolean;
  /** False once the window has closed, or for a job that never had a worker. */
  canRate: boolean;
  windowEndsAt: string | null;
  mine: RatingSnapshot | null;
  theirs: RatingSnapshot | null;
  tags: RatingTag[];
};

export type RatingInput = {
  stars: number;
  tagCodes: string[];
  comment: string | null;
};

export type SubmitRatingResult =
  | { ok: true }
  | { ok: false; error: string };

import type { RatingInput } from "@/lib/ratings/types";

export const RATING_COMMENT_MAX_LENGTH = 500;
export const RATING_MAX_TAGS = 3;

const TAG_CODE_PATTERN = /^[a-z_]{2,40}$/;

/**
 * The browser's half of a rating, checked before it reaches
 * `submit_job_rating()`. The function checks all of this again under the job's
 * row lock — this exists to give a sentence instead of a status code.
 */
export function parseRatingInput(raw: {
  stars: unknown;
  tagCodes: unknown;
  comment: unknown;
}): { ok: true; value: RatingInput } | { ok: false; error: string } {
  const stars = typeof raw.stars === "number" ? raw.stars : Number.NaN;
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, error: "Pick between one and five stars." };
  }

  if (!Array.isArray(raw.tagCodes)) {
    return { ok: false, error: "Those tags didn't come through. Try again." };
  }
  const tagCodes = [...new Set(raw.tagCodes)];
  if (tagCodes.length > RATING_MAX_TAGS) {
    return { ok: false, error: `Pick at most ${RATING_MAX_TAGS} tags.` };
  }
  if (!tagCodes.every((code) => typeof code === "string" && TAG_CODE_PATTERN.test(code))) {
    return { ok: false, error: "Those tags didn't come through. Try again." };
  }

  let comment: string | null = null;
  if (raw.comment !== undefined && raw.comment !== null) {
    if (typeof raw.comment !== "string") {
      return { ok: false, error: "That comment didn't come through. Try again." };
    }
    const trimmed = raw.comment.trim();
    if (trimmed.length > RATING_COMMENT_MAX_LENGTH) {
      return {
        ok: false,
        error: `Keep the comment under ${RATING_COMMENT_MAX_LENGTH} characters.`,
      };
    }
    comment = trimmed.length > 0 ? trimmed : null;
  }

  return { ok: true, value: { stars, tagCodes: tagCodes as string[], comment } };
}

/** What `submit_job_rating()` returns, as something a person can read. */
export function describeRatingStatus(status: string): string | null {
  switch (status) {
    case "rated":
      return null;
    case "already_rated":
      return "You've already rated this job. Ratings can't be changed.";
    case "window_closed":
      return "The window for rating this job has closed.";
    case "not_rateable":
      return "This job can't be rated yet.";
    case "forbidden":
    case "not_found":
      return "That job doesn't exist.";
    case "invalid_tags":
    case "too_many_tags":
      return "Those tags didn't come through. Reload and try again.";
    case "comment_too_long":
      return `Keep the comment under ${RATING_COMMENT_MAX_LENGTH} characters.`;
    case "invalid_stars":
      return "Pick between one and five stars.";
    default:
      return "We couldn't save that rating. Try again.";
  }
}

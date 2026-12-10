"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";
import { submitRating } from "@/lib/ratings/actions";
import type { RatingSnapshot, RatingState } from "@/lib/ratings/types";
import { RATING_COMMENT_MAX_LENGTH, RATING_MAX_TAGS } from "@/lib/ratings/validation";
import { formatDate } from "@/lib/utils/format";

const STAR_LABELS = ["", "Poor", "Below expectations", "Okay", "Good", "Excellent"];

/**
 * Spec §5: blind both ways, 1–5 stars plus three quick tags.
 *
 * Blind is the whole design. Neither side sees the other's rating until both
 * have rated or the window closes, so nobody rates in retaliation and nobody
 * rates up to protect themselves. The copy says that before the form, because
 * a rating someone believes is private is a more honest one.
 */
export function RatingPanel({ state }: { state: RatingState }) {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const who = state.counterpartName;
  const isClient = state.direction === "client_to_worker";

  function toggleTag(code: string) {
    setTags((current) =>
      current.includes(code)
        ? current.filter((existing) => existing !== code)
        : current.length >= RATING_MAX_TAGS
          ? current
          : [...current, code],
    );
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const result = await submitRating({
      jobId: state.jobId,
      stars,
      tagCodes: tags,
      comment: comment.trim() ? comment : null,
    });
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
    }
    // On success the action revalidates and the panel re-renders as "rated".
  }

  return (
    <section className="border-border space-y-4 rounded-xl border p-4" aria-labelledby="rating-heading">
      <div className="space-y-1">
        <h2 id="rating-heading" className="text-sm font-medium">
          {state.mine ? "Your rating" : `Rate ${who}`}
        </h2>
        {!state.mine ? (
          <p className="text-muted text-xs">
            {who} won&apos;t see this until they&apos;ve rated you too, or until{" "}
            {state.windowEndsAt ? formatDate(state.windowEndsAt) : "the rating window closes"}.
            Ratings can&apos;t be edited afterwards.
            {isClient ? " Ratings build a freelancer's reputation, so be fair and specific." : ""}
          </p>
        ) : null}
      </div>

      {state.mine ? (
        <RatingSummary rating={state.mine} />
      ) : state.canRate ? (
        <div className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="sr-only">Stars</legend>
            <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((value) => {
                const lit = value <= (hover || stars);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} star${value === 1 ? "" : "s"} — ${STAR_LABELS[value]}`}
                    aria-pressed={stars === value}
                    onMouseEnter={() => setHover(value)}
                    onClick={() => setStars(value)}
                    disabled={busy}
                    className={`min-h-11 min-w-11 rounded-lg text-2xl leading-none transition-colors ${
                      lit ? "text-amber-500" : "text-muted"
                    } focus-visible:ring-accent focus-visible:ring-2 focus-visible:outline-none`}
                  >
                    ★
                  </button>
                );
              })}
              <span className="text-muted ml-2 text-sm">{STAR_LABELS[hover || stars]}</span>
            </div>
          </fieldset>

          {state.tags.length > 0 ? (
            <fieldset className="space-y-2">
              <legend className="text-muted text-xs">
                Up to {RATING_MAX_TAGS} tags (optional)
              </legend>
              <div className="flex flex-wrap gap-2">
                {state.tags.map((tag) => {
                  const on = tags.includes(tag.code);
                  return (
                    <button
                      key={tag.code}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleTag(tag.code)}
                      disabled={busy || (!on && tags.length >= RATING_MAX_TAGS)}
                      className={`min-h-9 rounded-full border px-3 text-xs transition-colors disabled:opacity-50 ${
                        on ? "border-accent bg-accent/10 text-foreground" : "border-border text-muted"
                      }`}
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          <TextArea
            name="rating-comment"
            label="Anything else? (optional)"
            rows={3}
            value={comment}
            maxLength={RATING_COMMENT_MAX_LENGTH}
            onChange={(event) => setComment(event.target.value)}
            footer={`${comment.length}/${RATING_COMMENT_MAX_LENGTH}`}
            disabled={busy}
          />

          {error ? <Alert tone="error">{error}</Alert> : null}

          <Button onClick={() => void submit()} disabled={busy || stars === 0}>
            {busy ? "Saving…" : "Submit rating"}
          </Button>
        </div>
      ) : (
        <p className="text-muted text-sm">The window for rating this job has closed.</p>
      )}

      {state.mine || !state.canRate ? (
        <div className="border-border space-y-1 border-t pt-3">
          <h3 className="text-xs font-medium">{who}&apos;s rating of you</h3>
          {state.theirs ? (
            <RatingSummary rating={state.theirs} />
          ) : (
            <p className="text-muted text-xs">
              Hidden until they rate you or the window closes — whichever comes first.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function RatingSummary({ rating }: { rating: RatingSnapshot }) {
  return (
    <div className="space-y-1">
      <p className="text-sm" aria-label={`${rating.stars} out of 5 stars`}>
        <span className="text-amber-500">{"★".repeat(rating.stars)}</span>
        <span className="text-muted">{"★".repeat(5 - rating.stars)}</span>
        <span className="text-muted ml-2 text-xs">{formatDate(rating.createdAt)}</span>
      </p>
      {rating.tagLabels.length > 0 ? (
        <p className="text-muted text-xs">{rating.tagLabels.join(" · ")}</p>
      ) : null}
      {rating.comment ? (
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{rating.comment}</p>
      ) : null}
    </div>
  );
}

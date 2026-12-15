import React from "react";
import { BadgeCheck, ThumbsUp } from "lucide-react";
import { Rating } from "@components/ui";
import {
  describeBipolar,
  formatReviewDate,
  pluralize,
  reviewAnchorId,
  STORE_NAME
} from "@lib/reviews";
import type {
  Review,
  ReviewAttributeSummary,
  ReviewPhoto
} from "../../types/reviews";
import { ReviewActions } from "./ReviewActions";

interface ReviewCardProps {
  review: Review;
  /** Attribute definitions from the summary, for labels like "Fit". */
  attributes: ReviewAttributeSummary[];
  productName?: string;
  onOpenPhoto: (photos: ReviewPhoto[], index: number) => void;
  /** The signed-in viewer wrote this one: no vote or report buttons. */
  isOwn?: boolean;
}

/** "Fit: Runs small", "Quality: 4/5", in the summary's attribute order. */
const attributeLines = (
  review: Review,
  attributes: ReviewAttributeSummary[]
) => {
  const ratings = review.attribute_ratings || {};
  return attributes
    .filter((attribute) => typeof ratings[attribute.key] === "number")
    .map((attribute) => {
      const value = ratings[attribute.key];
      const text =
        attribute.kind === "bipolar"
          ? describeBipolar(attribute, value)
          : `${value}/5`;
      return text ? { key: attribute.key, label: attribute.label, text } : null;
    })
    .filter(Boolean) as Array<{ key: string; label: string; text: string }>;
};

export const ReviewCard = ({
  review,
  attributes,
  productName,
  onOpenPhoto,
  isOwn = false
}: ReviewCardProps) => {
  const date = formatReviewDate(review.published_at);
  const lines = attributeLines(review, attributes);
  const photos = review.photos || [];
  const hasBody = !!review.body && review.body.trim().length > 0;

  return (
    <article
      id={reviewAnchorId(review.id)}
      tabIndex={-1}
      className="m-0 grid max-w-none scroll-mt-24 gap-3 border-t border-glass-border py-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)] sm:gap-6"
    >
      <div className="grid content-start gap-1.5 font-body text-sm">
        <span className="font-title text-sm text-white">
          {review.display_name}
        </span>
        {review.verified_purchase && (
          <span className="inline-flex w-max items-center gap-1 text-xs text-neon-lime">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified buyer
          </span>
        )}
        {review.channel === "wholesale" && (
          <span className="inline-flex w-max rounded border border-blue px-1.5 py-px font-micro5 text-base uppercase tracking-wider text-blue">
            Wholesale buyer
          </span>
        )}
        {review.variant_label && (
          <span className="text-muted-foreground">
            Purchased: {review.variant_label}
          </span>
        )}
      </div>

      <div className="grid min-w-0 gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <Rating value={review.rating} size="sm" />
          {date && (
            <time
              dateTime={review.published_at || undefined}
              className="font-body text-xs text-muted-foreground"
            >
              {date}
              {review.edited && <span> · Edited</span>}
            </time>
          )}
        </div>

        {review.title && (
          <h3 className="font-title text-base text-white">{review.title}</h3>
        )}

        {hasBody ? (
          <p className="m-0 whitespace-pre-line break-words font-body text-sm leading-relaxed text-foreground/80">
            {review.body}
          </p>
        ) : (
          <p className="m-0 font-body text-sm text-muted-foreground">
            Rated without a written review.
          </p>
        )}

        {lines.length > 0 && (
          <dl className="flex flex-wrap gap-x-4 gap-y-1 font-body text-xs text-muted-foreground">
            {lines.map((line) => (
              <div key={line.key} className="flex items-baseline gap-1.5">
                <dt className="font-micro5 text-base uppercase tracking-wider">
                  {line.label}
                </dt>
                <dd>{line.text}</dd>
              </div>
            ))}
          </dl>
        )}

        {photos.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {photos.map((photo, index) => {
              const alt =
                photo.alt ||
                (productName
                  ? `Customer photo of ${productName}`
                  : "Customer photo");
              return (
                <li key={photo.id}>
                  <button
                    type="button"
                    onClick={() => onOpenPhoto(photos, index)}
                    className="block h-16 w-16 overflow-hidden rounded-md bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    aria-label={`${alt} (opens a larger view)`}
                  >
                    <img
                      src={photo.thumb_url || photo.card_url}
                      alt={alt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {review.incentivized && (
          <p className="m-0 font-body text-xs italic text-muted-foreground">
            Earned {STORE_NAME} points for this review
          </p>
        )}

        {review.reply?.body && (
          <div className="grid gap-1 rounded-r-lg border-l-2 border-neon-cyan bg-white/[0.03] py-2 pl-3.5 pr-3 font-body text-sm">
            <span className="font-micro5 text-base uppercase tracking-wider text-neon-cyan">
              Response from {STORE_NAME}
            </span>
            <p className="m-0 whitespace-pre-line break-words text-foreground/80">
              {review.reply.body}
            </p>
          </div>
        )}

        {isOwn ? (
          <p className="m-0 inline-flex items-center gap-1.5 font-body text-xs text-muted-foreground">
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            Your review
            {review.helpful_count > 0 &&
              ` · ${pluralize(
                review.helpful_count,
                "person",
                "people"
              )} found it helpful`}
          </p>
        ) : (
          <ReviewActions review={review} />
        )}
      </div>
    </article>
  );
};

export default ReviewCard;

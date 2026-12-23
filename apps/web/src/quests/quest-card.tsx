import { StageBadge } from "@/components/stage-badge";

import type { Quest } from "./use-quests";

const formatDate = (value: string, timeZone?: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        timeZone,
      });
};

/** One quest in the list: image, stage, title, reward and dates. */
export function QuestCard({ quest }: { quest: Quest }) {
  const isDefaultImage = quest.imgSrc.startsWith("/brand/");

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-lg border border-edge bg-surface motion-color hover:border-primary/40">
      <div className="relative aspect-video overflow-hidden bg-foundation">
        {isDefaultImage ? (
          <div className="absolute inset-0 grid place-items-center bg-hero-glow-mint [background-position:50%_-600px,50%_-160px]">
            <img src={quest.imgSrc} alt="" className="h-14 w-14 rounded-lg" />
          </div>
        ) : (
          <img
            src={quest.imgSrc}
            alt=""
            className="h-full w-full object-cover transition-transform duration-(--duration-lg) group-hover:scale-103"
          />
        )}
        <span className="absolute top-3 left-3">
          <StageBadge stage={quest.stage} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg leading-snug font-semibold tracking-tight text-contrast">
          {quest.title}
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted">
          {quest.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
          <span className="font-medium text-primary">
            {quest.reward ||
              (quest.stage === "proposed" ? "Open for votes" : "")}
          </span>
          {quest.startDate && (
            <span className="font-mono text-xs text-muted tabular-nums">
              {formatDate(quest.startDate, quest.timeZone)} →{" "}
              {formatDate(quest.endDate, quest.timeZone)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

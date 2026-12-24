import { cn } from "@/lib/utils";

/** Section title without the decorative bar (PS-2): title, highlighted word in the ink tone, short subtitle */
export function SectionHeading({
  title,
  highlight,
  subtitle,
  id,
  align = "center",
}: {
  title: string;
  highlight?: string;
  subtitle?: string;
  id?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("mb-8 max-w-2xl", align === "center" && "mx-auto text-center")}>
      <h2 id={id} className="text-balance font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        {title}
        {highlight && (
          <>
            {" "}
            <span className="text-primary-ink">{highlight}</span>
          </>
        )}
      </h2>
      {subtitle && <p className="mt-3 text-pretty text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

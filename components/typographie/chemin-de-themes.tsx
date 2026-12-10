import { cn } from "@/lib/fusion-des-classes";

/**
 * Les thèmes d'un concept, lus comme un chemin : du plus large au plus précis,
 * séparés d'une barre. Des mots, pas des étiquettes en pastilles, et les traits
 * d'union du découpage n'y disent rien.
 */
export function CheminDeThemes({ tags, className }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;

  return (
    <p
      className={cn(
        "text-petit gap-x-pas-2 flex flex-wrap items-center font-semibold text-stone-500",
        className,
      )}
    >
      {tags.map((tag, rang) => (
        <span key={tag} className="gap-x-pas-2 inline-flex items-center">
          {rang > 0 ? (
            <span aria-hidden className="font-normal text-stone-900/25">
              /
            </span>
          ) : null}
          {/* Élément flexible, donc bloc : la capitale initiale s'y applique. */}
          <span className="first-letter:uppercase">{tag.replaceAll("-", " ")}</span>
        </span>
      ))}
    </p>
  );
}

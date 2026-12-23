import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@waveso/ui/breadcrumb";

export interface ItemPageProps {
  /** The page its view is on, for the way back. */
  page: { href: string; label: string };
  title: string;
  description?: string;
  /** What is known of it, as `ItemProperty`s. */
  properties: ReactNode;
  /** What one does with it, under the description. */
  children: ReactNode;
}

/**
 * An item's own page, laid out as Linear's: what it is, then what one does
 * with it, and its properties in a panel beside them. On a narrow column the
 * properties come between the two.
 */
export function ItemPage({
  page,
  title,
  description,
  properties,
  children,
}: ItemPageProps) {
  return (
    <div className="w-full py-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to={page.href} />}>
              {page.label}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {/* the second row takes what the panel is taller by, so nothing opens under the description */}
      <div className="mt-6 grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:grid-rows-[auto_1fr] @4xl:gap-x-10">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight text-contrast">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-prose text-base leading-relaxed text-pretty whitespace-pre-line text-muted">
              {description}
            </p>
          )}
        </header>
        <aside
          aria-label="Properties"
          className="rounded-lg bg-secondary/50 p-4 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:self-start"
        >
          <dl className="space-y-3 text-sm">{properties}</dl>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export interface ItemPropertyProps {
  label: string;
  children: ReactNode;
}

/** One property in an item's panel: its name, then what it is. */
export function ItemProperty({ label, children }: ItemPropertyProps) {
  return (
    <div className="grid grid-cols-[6.25rem_minmax(0,1fr)] gap-x-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-contrast">{children}</dd>
    </div>
  );
}

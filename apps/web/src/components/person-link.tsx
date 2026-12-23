import { Link } from "react-router";

import { AccountAvatar } from "@intuition-box/ui/account-avatar";

export interface PersonLinkProps {
  address: string;
  /** Their name on Intuition, or their short address. */
  name: string;
  isMember?: boolean;
  /** False where their face is already beside it, or their name is in a sentence. */
  hasFace?: boolean;
}

/** Someone by their face and name, which lead to their page. */
export function PersonLink({
  address,
  name,
  isMember = false,
  hasFace = true,
}: PersonLinkProps) {
  if (!hasFace)
    return (
      <Link
        to={`/members/${address}`}
        title={address}
        className="rounded-sm font-medium text-contrast underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden"
      >
        {name}
      </Link>
    );
  return (
    <Link
      to={`/members/${address}`}
      title={address}
      className="inline-flex max-w-full items-center gap-2 rounded-sm underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-focus/50 focus-visible:outline-hidden"
    >
      <AccountAvatar address={address} size="inline" member={isMember} />
      <span className="truncate">{name}</span>
    </Link>
  );
}

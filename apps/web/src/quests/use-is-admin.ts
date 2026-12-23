import { useAccount } from "wagmi";

import { QUEST_ADMINS } from "@/lib/constants";

/** Whether the connected wallet is a quest admin (glossary, Admin). */
export function useIsAdmin(): { isAdmin: boolean } {
  const { address } = useAccount();
  return { isAdmin: !!address && QUEST_ADMINS.includes(address.toLowerCase()) };
}

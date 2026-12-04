import { useQuery } from "@tanstack/react-query";

import { apiClient, unwrap } from "@/lib/api-client";
import { ApiLevel } from "@/lib/api-types";

/** Study levels managed by the admin (public). */
export function useLevels() {
  return useQuery({
    queryKey: ["levels"],
    queryFn: () => unwrap<{ levels: ApiLevel[] }>(apiClient.get("/levels")).then((d) => d.levels),
    staleTime: 5 * 60 * 1000,
  });
}

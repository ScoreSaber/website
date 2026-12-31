import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/ApiInstance';
import { optionalApiData } from '@/shared/result/api';

export function useLiveMap(hash: string | undefined) {
   return useQuery({
      queryKey: ['liveMap', hash],
      queryFn: () => optionalApiData(api.map.mapControllerGetMapByHash({ hash: hash ?? '' })),
      enabled: Boolean(hash),
      staleTime: Infinity
   });
}

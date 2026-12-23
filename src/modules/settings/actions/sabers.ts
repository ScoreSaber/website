import { createServerFn } from '@tanstack/react-start';

import { api } from '@/shared/api/server-api';
import { actionApiData } from '@/shared/result/action';

export const deleteSaber = createServerFn({ method: 'POST' })
   .validator((saberId: string) => saberId)
   .handler(({ data: saberId }) => actionApiData(api.sabers.saberControllerDeleteSaber({ saberId })));

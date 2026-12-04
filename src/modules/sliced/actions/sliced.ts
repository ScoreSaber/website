import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { loadSlicedHome, loadSlicedLinkCard, loadSlicedPlayerYear, loadSlicedPromo, loadSlicedStory } from '@/modules/sliced/actions/sliced.server';

const steamId = z.string().regex(/^\d+$/);

export const getSlicedStory = createServerFn({ method: 'GET' })
   .validator(z.object({ playerId: z.string(), year: z.number().int().nullable() }))
   .handler(({ data }) => loadSlicedStory(data.playerId, data.year));

export const getSlicedLinkCard = createServerFn({ method: 'GET' })
   .validator(z.object({ playerId: steamId, year: z.number().int() }))
   .handler(({ data }) => loadSlicedLinkCard(data.playerId, data.year));

export const getSlicedHome = createServerFn({ method: 'GET' }).handler(loadSlicedHome);

export const getSlicedPromo = createServerFn({ method: 'GET' }).handler(loadSlicedPromo);

export const getSlicedPlayerYear = createServerFn({ method: 'GET' })
   .validator(z.object({ playerId: steamId }))
   .handler(({ data }) => loadSlicedPlayerYear(data.playerId));

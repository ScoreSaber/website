import { createStoredToggle } from '@/shared/ui-adjacent/stored-toggle';

export const { useEnabled: useAutoplayNext, setEnabled: setAutoplayNext } = createStoredToggle('autoplay-replays', false);

import { createStoredToggle } from '@/shared/ui-adjacent/stored-toggle';

export const { useEnabled: useReelSound, setEnabled: setReelSound } = createStoredToggle('feed-sound', false);

export const { useEnabled: useReelView, setEnabled: setReelView } = createStoredToggle('feed-reel', false);

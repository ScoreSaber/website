import { createStoredToggle } from '@/shared/ui-adjacent/stored-toggle';

export const { useEnabled: useSnowEnabled, setEnabled: setSnowEnabled } = createStoredToggle('snow', true);

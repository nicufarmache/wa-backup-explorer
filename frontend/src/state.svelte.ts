import type { Contact } from './types';

export const appState = $state<{ contacts: Contact[] | null }>({
  contacts: null,
});

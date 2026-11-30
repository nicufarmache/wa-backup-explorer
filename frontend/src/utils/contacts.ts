import type { Contact } from '../types';

export const match = (searchNumber: string | null | undefined, contacts: Contact[]): number | null => {
  if (!searchNumber) return null;

  let index = contacts.findIndex((contact) => contact.phones.includes(searchNumber));
  if (index !== -1) return index;

  index = contacts.findIndex((contact) =>
    contact.phones.some((phone) => searchNumber.endsWith(phone)),
  );
  if (index !== -1) return index;

  return null;
};

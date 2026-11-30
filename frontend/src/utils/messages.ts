import type { ApiMessage, Contact, MessageData } from '../types';
import { match } from './contacts';

export const processMessages = (list: ApiMessage[], contacts: Contact[]): MessageData[] => {
  const generateColor = (colorIndex: number | null): string =>
    colorIndex === null ? '#777777' : `hsl(${(colorIndex * 105) % 360}, 50%, 50%)`;

  const parseUser = (user: string | null): [string | null, string] => {
    const id = match(user, contacts);
    const name = id !== null ? contacts[id].name : user ? `+${user}` : null;
    const numericUser = user ? Number(user) : NaN;
    const color = generateColor(Number.isFinite(numericUser) ? numericUser % 10000 : null);
    return [name, color];
  };

  const replaceTags = (text: string | null): string | null => {
    if (!text) return text;
    const regex = /@(\d{7,})/g;
    return text.replaceAll(regex, (_matchedText, matchedNumber: string) => {
      const id = match(matchedNumber, contacts);
      const name = id !== null ? contacts[id].name : matchedNumber;
      return `@${name}`;
    });
  };

  let lastUser: string | null = null;
  let lastDate: string | null = null;

  return [...list].reverse().map((dbLine) => {
    const date = Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(dbLine.timestamp);
    const time = Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(dbLine.timestamp);
    const [name, color] = parseUser(dbLine.user);
    const isStatus = dbLine.from_me === 1 && dbLine.status === 6;
    const isSent = dbLine.from_me === 1 && dbLine.status !== 6;
    const hasQuote = !!dbLine.quoted;
    const text_data = replaceTags(dbLine.text_data);

    let quoted = dbLine.quoted;
    if (quoted) {
      const [quotedName, quotedColor] = parseUser(quoted.user);
      quoted = {
        ...quoted,
        name: quotedName,
        color: quotedColor,
        text_data: replaceTags(quoted.text_data),
      };
    }

    const isFirstOnDay = lastDate !== date;
    lastDate = date;

    let isFirstFromUser = false;
    if (!isStatus) {
      isFirstFromUser = lastUser !== dbLine.user;
      lastUser = dbLine.user;
    }

    return {
      ...dbLine,
      date,
      time,
      name,
      color,
      isStatus,
      isSent,
      hasQuote,
      text_data,
      quoted,
      isFirstOnDay,
      isFirstFromUser,
    };
  });
};

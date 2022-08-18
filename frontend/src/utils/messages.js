export const processMessages = (list, contacts) => {
  const match = (searchNumber) => {
    if (searchNumber === null) return null;
    let index;
    index = contacts
      .findIndex(contact => contact.phones.includes(searchNumber));
    if (index !== -1) return index;
    index = contacts
      .findIndex(contact => contact.phones.findIndex(phone => searchNumber.endsWith(phone)));
    if (index !== -1) return index;
    return null;
  };

  const generateColor = (colorIndex) => ((colorIndex === null) ? '#777777' : `hsl(${(colorIndex * 105) % 360}, 50%, 50%)`);
  const parseUser = (user) => {
    const id = match(user);
    const name = id ? contacts[id].name : user && `+${user}`;
    const color = generateColor((user && user % 10000) || null);
    return [ name, color ];
  };

  let lastUser = null;
  let lastDate = null;

  return list.reverse().map(dbLine => {
    const newLine = dbLine;
    newLine.date = Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(dbLine.timestamp);
    newLine.time = Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(dbLine.timestamp);
    [ newLine.name, newLine.color ] = parseUser(dbLine.user, dbLine.contact);
    newLine.isStatus = (dbLine.from_me === 1) && (dbLine.status === 6);
    newLine.isSent = (dbLine.from_me === 1) && (dbLine.status !== 6);
    newLine.hasQuote = !!dbLine.quoted;

    if (newLine.hasQuote) {
      // eslint-disable-next-line max-len
      [ newLine.quoted.name, newLine.quoted.color ] = parseUser(dbLine.quoted.user, dbLine.quoted.contact);
    }

    // calculate firsts
    newLine.isFirstOnDay = (lastDate !== newLine.date);
    lastDate = newLine.date;
    if (!newLine.isStatus) {
      newLine.isFirstFromUser = (lastUser !== dbLine.user);
      lastUser = dbLine.user;
    }
    return newLine;
  });
};

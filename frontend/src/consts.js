export const TYPE_INT = {
  TEXT: 0,
  IMAGE: 1,
  AUDIO: 2,
  VIDEO: 3,
  CONTACT: 4,
  LOCATION: 5,
  CALL: 8,
  FILE: 9,
  MISSED_CALL: 10,
  GIF: 13,
  DELETED: 15,
  LIVE_LOCATION: 16,
  STICKER: 20,
};

export const TYPE = Object.keys(TYPE_INT).reduce((acc, key) => {
  acc[key] = `${TYPE_INT[key]}`;
  return acc;
}, {});

export const STATUS = {
  READ: 0,
  SERVER: 4,
  DEVICE: 5,
  CONTROL: 6,
};

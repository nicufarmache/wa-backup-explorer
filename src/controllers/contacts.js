import parse from 'csv-parse';
import fs from 'fs';

import { contactsFile } from '../settings';

export const contactsPage = (req, res) => {
  fs.readFile(contactsFile, { encoding: 'utf-8' }, (err, data) => {
    if (err) {
      res.status(200).json({ error: 'no-contacts-found', contacts: [] });
    } else {
      parse(data, {}, (parseErr, output) => {
        if (parseErr) {
          res.status(200).json({ error: 'contacts-parse-failed', contacts: [] });
        } else {
          output.shift();
          const arranged = output
            .map(line => {
              const phoneString = `${line[40]}:${line[42]}:${line[44]}:${line[46]}`.replace(/[^\d+:]/g, '');
              return {
                name: line[0],
                phones: phoneString
                  .split(':')
                  .map(phone => phone.replace(/^0+/, ''))
                  .map(phone => phone.replace(/[^\d]/g, ''))
                  .filter(phone => phone !== '')
              };
            })
            .filter(line => line.name && line.phones.length > 0);
          res.status(200).json({ contacts: arranged });
        }
      });
    }
  });
};

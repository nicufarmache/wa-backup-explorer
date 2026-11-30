import { parse } from 'csv-parse';
import fs from 'fs';

import { contactsFile } from '../settings.js';

class Contacts {
  constructor() {
    this.loading = true;
    this.error = null;
    this.list = [];
    this.callback = null;

    fs.readFile(contactsFile, { encoding: 'utf-8' }, (err, data) => {
      if (err) {
        this.loading = false;
        this.error = 'no-contacts-found';
        this.doCallback();
      } else {
        parse(data, {}, (parseErr, output) => {
          if (parseErr) {
            this.loading = false;
            this.error = 'contacts-parse-failed';
            this.doCallback();
          } else {
            console.log('parsed contacts file:');
            const header = output.shift();

            const nameIndexes = {
              'Name': header.indexOf('Name'),
              'First Name': header.indexOf('First Name'),
              'Middle Name': header.indexOf('Middle Name'),
              'Last Name': header.indexOf('Last Name'),
            }

            const getName = (line) => {
              if (nameIndexes['Name'] !== -1) {
                return line[nameIndexes['Name']];
              } else if (nameIndexes['First Name'] !== -1 && nameIndexes['Last Name'] !== -1 && nameIndexes['Middle Name'] !== -1) {
                return [line[nameIndexes['First Name']], line[nameIndexes['Middle Name']], line[nameIndexes['Last Name']]]
                  .map(name => name.trim())
                  .filter(name => name !== '')
                  .join(' ');
              } else {
                return '';
              }
            }

            const phonesIndexes = header
              .map((value, index) => 
                (['Phone 1 - Value',
                  'Phone 2 - Value',
                  'Phone 3 - Value',
                  'Phone 4 - Value'
                ].includes(value) ? index : 0))
              .filter((value) => value !== 0);
            console.log('found phones indexes');
            console.log(phonesIndexes);

            const arranged = output
              .map(line => {
                const phoneString = `${phonesIndexes.map(index => line[index]).join(':')}`.replace(/[^\d+:]/g, '');
                return {
                  name: getName(line),
                  phones: phoneString
                    .split(':')
                    .map(phone => phone.replace(/^0+/, ''))
                    .map(phone => phone.replace(/[^\d]/g, ''))
                    .filter(phone => phone !== '')
                };
              })
              .filter(line => line.name && line.phones.length > 0);
            this.loading = false;
            this.list = arranged;
            this.doCallback();
          }
        });
      }
    });
  }

  doCallback() {
    if (this.callback) this.callback();
  }

  onReady(callback) {
    this.callback = callback;
    if (this.loading === false) {
      process.nextTick(this.callback);
    }
  }

  match(searchNumber) {
    if (!searchNumber) return null;
    let index = this.list
      .findIndex(contact => contact.phones.includes(searchNumber));
    if (index !== -1) return index;
    index = this.list
      .findIndex(contact => contact.phones.some(phone => searchNumber.endsWith(phone)));
    if (index !== -1) return index;
    return null;
  }
}

export const contacts = new Contacts();

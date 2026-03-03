#!/bin/sh

cd /usr/src/app
pipx run --spec wa_crypt_tools wadecrypt --no-mem -v Key/encrypted_backup.key Files/WhatsApp/Databases/msgstore.db.crypt15 Files/msgstore.db
npm run start
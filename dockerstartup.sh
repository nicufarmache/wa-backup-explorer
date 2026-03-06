#!/bin/sh

cd /usr/src/app
pipx run --spec wa_crypt_tools wadecrypt -v --no-mem Key/encrypted_backup.key Files/WhatsApp/Databases/msgstore.db.crypt15 Files/msgstore.db
npm run start
#!/bin/sh

cd /usr/src/app
pipx run --spec git+https://github.com/ElDavoo/wa-crypt-tools.git@e2fe32fde00a556155697a7f05eae3b5dd2dc079 wadecrypt -v --no-mem Key/encrypted_backup.key Files/WhatsApp/Databases/msgstore.db.crypt15 Files/msgstore.db
npm run start
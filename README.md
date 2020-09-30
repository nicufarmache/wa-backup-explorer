# WhatsApp Backup Explorer
To install:
1. Run `git clone https://gitlab.com/nicufrm/wabackupexplorer.git` to clone the repository

1. Run `cd wabackupexplorer`

1. Run `npm install` to install node modules

1. Copy all these to  to `Files/` :
    * `WhatsApp` folder fropm the phone's storage
    * `/data/data/com.whatsapp/files/key` from the phone (root required)
    * `contacts.csv` from https://contacts.google.com/ (export as Google CSV)


1. Run `node decrypt.js`

1. Run `npm run startdev` and in a different console run `npm run fedev`

1. Go to http://localhost:3000/fe/

# WhatsApp Backup Explorer

### To install:

1. Run `git clone https://gitlab.com/nicufrm/wabackupexplorer.git`
1. Run `cd wabackupexplorer`
1. Run `npm install`
1. Copy `key` file from `/data/data/com.whatsapp/files/` from the phone (root required) to `Key/` (see below how to extact it)
1. Copy the following to `Files/` :
  *  `WhatsApp` folder from the phone's storage `Android/media/com.whatsapp/`
  *  `contacts.csv` from https://contacts.google.com/ (export as Google CSV)
1. Run `node decrypt.js`
1. Run `npm run startdev` and at the same time in a different console run `npm run fedev`
1. Go to http://localhost:3000/fe/


### How to extract key

1. Install noxplayer (https://www.bignox.com/)
1. Run and enable root in settings
1. Log in with Google account
1. Install Whatsapp
1. Restore backup
1. Open Amaze file manager
1. Go to `/data/data/com.whatsapp/files/`
1. Copy the file named `key`
1. Paste file in `/mnt/shared/Other`
1. File will be available on host in `/Users/<user>/Library/Application Support/NoxAppPlayer/Nox_share/Other/` (On Mac)
1. Close noxplayer and reactivate WhatsApp on phone


### How to copy WhatsApp folder from phone if it contains to many files

1. Install RCX in on you phone https://x0b.github.io/
1. Allow file system accees permissions
1. Install a webdav server (for ex. https://schimera.com/products/webdav-nav-server/)
1. Add the webdav server as a remote in RCX
1. Browse to a folder on the webdav remote in RCX
1. Tap (+) and Upload Files
1. Select the WhatsApp folder in `Android/media/com.whatsapp/`
1. (Optional) Enable stay Stay awake from Developer options
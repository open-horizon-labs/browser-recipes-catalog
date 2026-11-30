# Google Drive

List the files shown in an open Google Drive folder, and download one of them as it is stored, unconverted. Use it when the file you need isn't open in an editor, for example a second copy of a spreadsheet sitting next to the original.

## List the files in the open folder

Open the folder in Google Drive in **list view**, then run [List the folder's files](recipes/list-folder-files.json). `outputs.files` is one row per file shown, with the row's text (name, owner, date) and `attributes["data-id"]`, the file's Drive ID. It lists only the rows the page has drawn, so scroll a long folder first.

## Download one listed file

Run [Download a listed file](recipes/download-listed-file.json) on the same tab with `file-id` set to a `data-id` from the list. `outputs.file` is `{kind:"file",name,mimeType,base64}`: the file's own bytes and its Drive filename. Nothing is converted or re-exported.

The recipe uses the `readFile` operation with a listed file: the page must show a file row whose `data-id` is exactly `file-id`, or the run fails with `TARGET_UNAVAILABLE` and nothing is fetched. The extension then downloads `https://drive.usercontent.google.com/download?id=<id>&export=download&authuser=<n>` with the browser's own Google session, taking `<n>` from a `/drive/u/<n>/…` path and using account 0 otherwise. The caller can't download a file the open folder doesn't show.

## Setup

Grant the adapter in Browser Recipes **Site access**. The grant covers `drive.google.com` and the download host `drive.usercontent.google.com`, and both need **Read documents and attachments** turned on. The recipes need a Browser Recipes version whose `readFile` supports listed files (`files.item`).

The folder pages it accepts are `/drive/folders/<id>`, `/drive/my-drive`, `/drive/home` and `/drive/recent`, each also under `/drive/u/<n>/`.

## Limits and errors

- Files up to 8 MiB. Larger files fail with `OUTPUT_TOO_LARGE`.
- Native Google Docs, Sheets and Slides files, and folders, have no stored file to download. Drive answers with a page, and the run fails with `FILE_UNAVAILABLE`. That also covers files whose owner turned off downloads.
- Grid view draws files differently; switch to list view if the list comes back empty.

Live run: in a signed-in browser, the list returned the two files in a folder, and the download returned an `.xlsx` byte-identical to the one that had been uploaded there.

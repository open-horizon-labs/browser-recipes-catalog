# Google Docs, Sheets and Slides

Download the original file behind an Office document that's open in Google's editors: an Excel file open in Sheets, a Word file in Docs, or a PowerPoint file in Slides. Use it when another tool needs to edit the file in its own format, after which a person uploads the result back with **Manage versions → Upload new version** in Google Drive.

## Download the open file

Open the file in its editor, then run [Download the original file](recipes/download-original-file.json) on that tab. It takes no inputs and doesn't change the document or the tab.

`outputs.file` is `{kind:"file",name,mimeType,base64}`: the file's own bytes and its Drive filename, for example an `.xlsx` with every tab, formula and format intact. Nothing is converted to Markdown or re-exported by Google.

The recipe uses the `readFile` operation. The extension reads the file ID from the tab's path (`/spreadsheets/d/<id>/…`, or `/spreadsheets/u/<n>/d/<id>/…` for another signed-in account) and downloads `https://drive.usercontent.google.com/download?id=<id>&export=download&authuser=<n>` with the browser's own Google session. Without a `/u/<n>/` segment it uses account 0. The caller can't name another file.

## Setup

Grant the adapter in Browser Recipes **Site access**. The grant covers `docs.google.com` and the download host `drive.usercontent.google.com`, and both need **Read documents and attachments** turned on. The recipe needs a Browser Recipes version with the `readFile` operation.

## Limits and errors

- Files up to 8 MiB. Larger files fail with `OUTPUT_TOO_LARGE`.
- A native Google Doc, Sheet or Slides file has no original file to download. Drive answers with a page instead, and the run fails with `FILE_UNAVAILABLE`. Use the editor's **File → Download** for those.
- `FILE_UNAVAILABLE` also means Drive refused the download, for example when the account in the tab's path can't download the file or its owner turned off downloads.
- A tab outside `/spreadsheets/`, `/document/` or `/presentation/` file pages fails with `PATH_NOT_ALLOWED`. If the tab moves to another file during the download, the run fails with `ORIGIN_CHANGED` and nothing is returned.

Discovery used a signed-in Chrome on an Excel file open in Sheets. The download address answered with status 200 in that session, and the editor page can't read that host directly, so the extension's background fetches it. The extension path itself still needs a live run in a browser with this Browser Recipes build.

# Google Photos shared albums

Open a shared album in grid view and run [List shared album photos](recipes/list-shared-album-photos.json). Each row in `outputs.photos` contains an absolute link and its accessible label in `attributes.href` and `attributes["aria-label"]`. Treat the links like the album share link.

Google Photos can load more thumbnails as you scroll. Deduplicate successive results by link. An empty grid produces a list-incomplete error after four seconds. A list of more than 500 visible photos fails with an output-too-large error instead of being truncated.

## Fetch one photo

To read one photo, run [Fetch shared album photo](recipes/fetch-shared-album-photo.json) on the same album tab. Pass a link from the list unchanged as the `photo-url` input. The recipe does not open the photo or change the album. It finds the grid tile whose link equals `photo-url` exactly, checks that the link points into the open album, and downloads that tile's image at up to 2048 pixels on the long edge, using the tab's signed-in session.

`outputs.image` is `{kind:"file",name,mimeType,base64,width,height}`. The recipe returns image bytes, not a URL, because Google Photos image URLs fail without the browser's cookies. Labels and timestamps are never used to choose a photo.

The tile must be loaded in the grid. If the album has scrolled or reloaded since the list ran, the run fails with `TARGET_UNAVAILABLE`. List again, then fetch. A link to another album fails with `PATH_NOT_ALLOWED`. A missing or unreadable thumbnail, or a sign-in page in place of the image, fails with `IMAGE_UNAVAILABLE`. The recipe needs **Read documents and attachments** for photos.google.com in Settings, and a Browser Recipes extension with the `readImage` operation.

## Sign-in

The adapter only runs on `/share/` pages. If the run stops for sign-in, Google Photos opens its home page afterward. Open the album link again before resuming.

Tested the runtime DOM reader on an English-language shared album in BrowserOS neo. It returned ten photo links with timestamp labels.

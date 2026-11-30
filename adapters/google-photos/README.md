# Google Photos shared albums

Open a shared album in grid view and run [List shared album photos](recipes/list-shared-album-photos.json). Each row in `outputs.photos` contains an absolute link and its accessible label in `attributes.href` and `attributes["aria-label"]`. Treat the links like the album share link.

Google Photos renders only the thumbnails near the viewport, so the list scrolls the album from the top and collects every photo once, by link (Browser Recipes 0.3.0 or later). It puts the scroll position back afterwards. An empty grid produces a list-incomplete error after four seconds. An album of more than 500 photos fails with an output-too-large error instead of being truncated.

## Fetch one photo

To read one photo, run [Fetch shared album photo](recipes/fetch-shared-album-photo.json) on the same album tab. Pass a link from the list unchanged as the `photo-url` input. The recipe does not open the photo or change the album. It finds the grid tile whose link equals `photo-url` exactly, checks that the link points into the open album, and downloads that tile's image at up to 2048 pixels on the long edge, using the tab's signed-in session.

`outputs.image` is `{kind:"file",name,mimeType,base64,width,height}`. The recipe returns image bytes, not a URL, because Google Photos image URLs fail without the browser's cookies. Labels and timestamps are never used to choose a photo.

If the photo's tile isn't loaded, the fetch scrolls the album until it is (Browser Recipes 0.3.0 or later). If the photo isn't in the album, the run fails with `TARGET_UNAVAILABLE`. A link to another album fails with `PATH_NOT_ALLOWED`. A missing or unreadable thumbnail, or a sign-in page in place of the image, fails with `IMAGE_UNAVAILABLE`. The recipe needs **Read documents and attachments** for photos.google.com in Settings, and a Browser Recipes extension with the `readImage` operation.

## Sign-in

The adapter only runs on `/share/` pages. If the run stops for sign-in, Google Photos opens its home page afterward. Open the album link again before resuming.

Tested the runtime DOM reader on an English-language shared album in BrowserOS neo. It returned ten photo links with timestamp labels.

# Google Photos shared albums

Open a shared album in grid view and run [List shared album photos](recipes/list-shared-album-photos.json). Each row in `outputs.photos` contains an absolute link and its accessible label in `attributes.href` and `attributes["aria-label"]`. Treat the links like the album share link.

Google Photos can load more thumbnails as you scroll. Deduplicate successive results by link. An empty grid produces a list-incomplete error after four seconds. A list of more than 500 visible photos fails with an output-too-large error instead of being truncated.

The adapter only runs on `/share/` pages. If the run stops for sign-in, Google Photos opens its home page afterward. Open the album link again before resuming.

Tested the runtime DOM reader on an English-language shared album in BrowserOS neo. It returned ten photo links with timestamp labels.

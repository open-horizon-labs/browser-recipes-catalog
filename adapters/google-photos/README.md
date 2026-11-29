# Google Photos shared albums

Open a shared album in grid view and run [List shared album photos](recipes/list-shared-album-photos.json). Each row in `outputs.photos` contains an absolute link and its accessible label in `attributes.href` and `attributes["aria-label"]`. Treat the links like the album share link.

Google Photos can load more thumbnails as you scroll. Deduplicate successive results by link. An empty grid produces a list-incomplete error after four seconds. The runtime caps a single list at 500 rows.

Tested the runtime DOM reader on an English-language shared album in BrowserOS neo. It returned ten photo links with timestamp labels.

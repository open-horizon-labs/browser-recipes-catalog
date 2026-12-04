# Publish a Chrome extension

Use the `chrome-extension-publish` catalog workflow to submit a new version of an existing Chrome Web Store item. One workflow serves multiple extensions. Each release has its own target, package, and approval.

Build the extension ZIP and create a private `release.json` alongside the preset. For example:

```json
{
  "publisherId": "YOUR-PUBLISHER-UUID",
  "itemId": "YOUR-32-LETTER-STORE-ITEM-ID",
  "manifestName": "Example Extension",
  "zip": "release/example-extension.zip"
}
```

Copy the sample from `presets/chrome-extension-publish.json`. Set its bridge profile and point both handoffs to the catalog script and the same release configuration. Relative ZIP paths resolve from the configuration directory. Use the name exactly as written in the packaged manifest, including a localization key if present. Supply a publisher OAuth access token with the `https://www.googleapis.com/auth/chromewebstore` scope through `CWS_ACCESS_TOKEN`. [Google API setup](https://developer.chrome.com/docs/webstore/using-api)

```sh
jq '{workflow:.}' workflows/chrome-extension-publish.json | browser-recipes --profile publisher workflows.install -
browser-recipes workflow run chrome-extension-publish --preset /path/to/private-preset.json
```

Inspect the publisher, item, name, version, and ZIP digest in Runs. Approve that release and invoke the same command again. Google reviews the submission and publishes automatically on approval. If Google requires new listing or permission declarations, complete those in the publisher dashboard.

Keep the ZIP and its submission journal together. If a response is lost, check the dashboard before retrying. The helper returns a saved receipt for a completed attempt. [Upload API](https://developer.chrome.com/docs/webstore/api/reference/rest/v2/media/upload) · [Publish API](https://developer.chrome.com/docs/webstore/api/reference/rest/v2/publishers.items/publish)

For an existing `publish-browser-recipes` preset, finish or reconcile any pending submission first. Install the new workflow, switch the preset to the new workflow and helper, and put the Browser Recipes item ID (`lgddpblpdcbipdfbpnchigiiphakkohd`), manifest name (`Browser Recipes`), publisher ID, and ZIP path in the release configuration.

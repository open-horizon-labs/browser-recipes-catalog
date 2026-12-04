# Publish Browser Recipes

This catalog workflow targets the existing Browser Recipes Chrome Web Store item. It inspects a release ZIP locally, pauses for release approval, then uploads and submits the approved bytes using the Chrome Web Store v2 API. Google publishes the update after review. Dashboard policy and permission declarations still belong to the publisher.

1. From merged runtime code, run `npm ci && npm test && npm run build && npm run package:store`. Keep the generated ZIP in a stable directory.
2. Install the catalog workflow and copy its sample preset to a private location. Set the bridge profile and absolute paths to the catalog script and the ZIP in both handoff bindings. Leave the approval handoff unbound so it pauses in Runs.
3. Set `CWS_PUBLISHER_ID` to the UUID shown in the dashboard and supply a short-lived `CWS_ACCESS_TOKEN` with the `https://www.googleapis.com/auth/chromewebstore` scope through the CLI environment. The preset and run history need no credentials. [Google API setup](https://developer.chrome.com/docs/webstore/using-api)
4. Run the commands below, changing the profile and preset path for your installation. Check the version, item ID and digest at the approval step, continue in Runs, then invoke the same command again.

```sh
jq '{workflow:.}' workflows/publish-browser-recipes.json | browser-recipes --profile publisher workflows.install -
browser-recipes workflow run publish-browser-recipes --preset /path/to/private-preset.json
```

The helper records an attempt beside the ZIP before the first remote write and saves the receipt on success. Keep the ZIP and journal together. If the upload is still processing, Google requires another declaration, or the response is lost, inspect the existing draft and submission in the dashboard. Reconcile that attempt before starting another upload. [Upload API](https://developer.chrome.com/docs/webstore/api/reference/rest/v2/media/upload) · [Publish API](https://developer.chrome.com/docs/webstore/api/reference/rest/v2/publishers.items/publish)

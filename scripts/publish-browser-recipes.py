"""Local handoffs for the Browser Recipes store release workflow."""
import argparse
import hashlib
import io
import json
import os
import re
import sys
import uuid
import zipfile
from pathlib import Path
from urllib import error, request

ITEM = "lgddpblpdcbipdfbpnchigiiphakkohd"
HOST = "https://chromewebstore.googleapis.com"


def inspect(package):
    with zipfile.ZipFile(io.BytesIO(package)) as archive:
        if archive.namelist().count("manifest.json") != 1:
            raise ValueError("Expected one root manifest.")
        manifest = json.loads(archive.read("manifest.json"))
    if manifest["name"] != "Browser Recipes" or manifest["manifest_version"] != 3:
        raise ValueError("Choose the Browser Recipes store ZIP.")
    return {"itemId": ITEM, "version": manifest["version"], "sha256": hashlib.sha256(package).hexdigest()}


def api(url, token, body=None, content_type="application/json"):
    req = request.Request(url, data=body, headers={
        "Authorization": "Bearer " + token, "Content-Type": content_type,
    })
    try:
        with request.urlopen(req, timeout=20) as response:
            return json.load(response)
    except error.HTTPError as exc:
        detail = json.loads(exc.read()).get("error", {})
        raise ValueError(f"Store API {exc.code}: {detail.get('message', exc.reason)}") from exc


def submit(path, package, approved, publisher, token, call=api):
    release = inspect(package)
    if release != approved:
        raise ValueError("The package changed after inspection.")
    name = f"publishers/{uuid.UUID(publisher)}/items/{ITEM}"
    if not token:
        raise ValueError("Set CWS_ACCESS_TOKEN to a publisher OAuth access token.")
    # Keep this journal across retries, including a lost response after a remote write.
    journal = path.parent / f".{ITEM}-{release['version']}.submission.json"
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]+){0,3}", release["version"]):
        raise ValueError("Unexpected extension version.")
    if journal.exists():
        saved = json.loads(journal.read_text())
        if saved.get("release") == release and saved.get("name") == name and "receipt" in saved:
            return saved["receipt"]
        raise ValueError(f"Previous attempt needs verification in the dashboard. See {journal}")
    status = call(f"{HOST}/v2/{name}:fetchStatus", token)
    if status.get("itemId") != ITEM or status.get("submittedItemRevisionStatus"):
        raise ValueError("Verify the item and existing submission in the dashboard.")
    record = {"name": name, "release": release}
    with journal.open("x") as stream:
        json.dump(record, stream)
    uploaded = call(f"{HOST}/upload/v2/{name}:upload?uploadType=media", token, package, "application/zip")
    if (uploaded.get("itemId"), uploaded.get("crxVersion"), uploaded.get("uploadState")) != (
        ITEM, release["version"], "SUCCEEDED"
    ):
        raise ValueError("Upload needs verification. Check the draft version and upload state in the dashboard.")
    options = {"publishType":"DEFAULT_PUBLISH", "skipReview":False, "blockOnWarnings":True}
    receipt = call(f"{HOST}/v2/{name}:publish", token, json.dumps(options).encode())
    if receipt.get("itemId") != ITEM or not receipt.get("state"):
        raise ValueError("Verify the submission receipt in the dashboard.")
    pending = journal.with_suffix(".tmp")
    pending.write_text(json.dumps({**record, "receipt": receipt}))
    pending.replace(journal)
    return receipt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=["inspect", "submit"])
    parser.add_argument("zip", type=Path)
    args = parser.parse_args()
    try:
        package = args.zip.read_bytes()
        result = inspect(package) if args.operation == "inspect" else submit(
            args.zip, package, json.load(sys.stdin)["release"], os.environ["CWS_PUBLISHER_ID"],
            os.environ.get("CWS_ACCESS_TOKEN"))
        print(json.dumps(result))
    except (KeyError, OSError, ValueError, zipfile.BadZipFile) as exc:
        sys.exit(str(exc))

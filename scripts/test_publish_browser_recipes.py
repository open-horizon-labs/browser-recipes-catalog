import io
import json
import runpy
import tempfile
import unittest
import zipfile
from pathlib import Path

release = runpy.run_path(str(Path(__file__).with_name("publish-browser-recipes.py")))


class Publish(unittest.TestCase):
    def test_retry_and_uncertain_upload(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            z.writestr("manifest.json", json.dumps(dict(name="Browser Recipes", manifest_version=3, version="1.2.3")))
        data = buf.getvalue()
        receipt = dict(itemId=release["ITEM"], state="PENDING_REVIEW")
        calls = []
        def api(url, token, body=None, content_type=None):
            calls.append(url)
            if url.endswith(":fetchStatus"):
                return dict(itemId=release["ITEM"])
            if ":upload?" in url:
                self.assertEqual(body, data)
                return dict(itemId=release["ITEM"], crxVersion="1.2.3", uploadState="SUCCEEDED")
            self.assertEqual(json.loads(body), dict(publishType="DEFAULT_PUBLISH",skipReview=False,blockOnWarnings=True))
            return receipt

        with tempfile.TemporaryDirectory() as d:
            def submit(call):
                return release["submit"](Path(d)/"release.zip", data, release["inspect"](data),
                                         "00000000-0000-0000-0000-000000000001", "test", call)
            self.assertEqual(submit(api), receipt)
            self.assertEqual(submit(api), receipt)
            self.assertEqual(len(calls), 3)
        with tempfile.TemporaryDirectory() as d:
            def disconnect(url, *args):
                if ":upload?" in url:
                    raise TimeoutError("lost upload response")
                return api(url, *args)
            with self.assertRaises(TimeoutError):
                submit(disconnect)
            with self.assertRaisesRegex(ValueError, "Previous attempt"):
                submit(api)

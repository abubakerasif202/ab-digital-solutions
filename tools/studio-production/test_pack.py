"""Exercise pack rejection on temporary data. Run from the repository root."""
import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import zipfile

import pack


class ImportTests(unittest.TestCase):
    def test_integrity_and_paths(self):
        original = pack.target.read_bytes()
        with TemporaryDirectory() as temp, patch.object(pack, "target", Path(temp) / "screen.glb"):
            path = Path(temp) / "test.zip"
            for data, name, digest in [
                (original, "../escape.glb", hashlib.sha256(original).hexdigest()),
                (original, "reception.glb", "0" * 64),
                (original[:-1], "reception.glb", hashlib.sha256(original[:-1]).hexdigest()),
            ]:
                with zipfile.ZipFile(path, "w") as bundle:
                    bundle.writestr(name, data)
                    bundle.writestr("sha256", digest)
                with self.assertRaises(ValueError):
                    pack.install(path)
                self.assertFalse(pack.target.exists())
            with zipfile.ZipFile(path, "w") as bundle:
                bundle.writestr("reception.glb", original)
                bundle.writestr("sha256", hashlib.sha256(original).hexdigest())
            pack.install(path)
            pack.install(path)
            self.assertEqual(original, pack.target.read_bytes())
            pack.target.write_bytes(b"prior revision")
            with self.assertRaises(ValueError):
                pack.install(path)
            self.assertEqual(pack.target.read_bytes(), b"prior revision")


if __name__ == "__main__":
    unittest.main()

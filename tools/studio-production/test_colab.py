"""Offline contract checks. No account or VM required."""
import unittest
from unittest.mock import patch

import colab


class Pilot(unittest.TestCase):
    def test_no_implicit_allocation(self):
        with patch.dict(colab.env, AB_COLAB_APPROVAL=""), patch("subprocess.run") as run:
            for action in ("upload", "render", "bake", "gpu-test"):
                with self.assertRaises(SystemExit):
                    colab.main(action)
            run.assert_not_called()

    def test_job_contract(self):
        with patch.dict(colab.env, AB_COLAB_APPROVAL="five-units"), patch("subprocess.run") as run:
            for action in ("render", "bake"):
                colab.main(action)
                command = run.call_args.args[0]
                self.assertEqual(command[:6], ["colab", "--auth", "adc", "exec", "-s", "ab-studio-pilot"])
                self.assertIn("--timeout", command)
                options = run.call_args.kwargs
                self.assertNotIn("GOOGLE_APPLICATION_CREDENTIALS", options["env"])
                self.assertTrue(options["env"]["CLOUDSDK_CONFIG"].endswith("/.config/gcloud-colab"))
                self.assertIn('AB_REQUIRE_GPU="1"', options["input"])
                compile(options["input"], action, "exec")


if __name__ == "__main__":
    unittest.main()

"""Offline pilot budget and cleanup tests. No CLI calls."""
from decimal import Decimal as D
import unittest
from unittest.mock import patch
import pilot


class Budget(unittest.TestCase):
    def test_unverified_or_impossible_budget_rejected(self):
        for balance,rate in [("195.90",None),("195.90",D(0)),("190.90",D(1)),("195.9",D(100))]:
            with self.assertRaises(ValueError):
                pilot.deadline(D(balance),rate)
        self.assertEqual(pilot.deadline(D("195.90"),D(10)),1320)
        self.assertEqual(pilot.deadline(D("193.40"),D(10)),600)

    def test_refuse_unpriced_accelerator(self):
        with patch.object(pilot,"usage",return_value=(D("195.9"),D(0),0)),patch("subprocess.run") as cmd:
            with self.assertRaises(ValueError):
                pilot.supervise(None,None)
            cmd.assert_not_called()

    def test_shutdown_on_provision_failure_or_rate_change(self):
        for failed in [True,False]:
            with patch.dict(pilot.env,AB_COLAB_APPROVAL="five-units"),patch("signal.signal"),patch("signal.alarm") as alarm,patch.object(pilot,"stop") as stop,patch.object(pilot,"usage",side_effect=[
                (D("195.9"),D(0),0),(D("195.8"),D(11),1),(D("195.8"),D(0),0)
            ]),patch("subprocess.run",side_effect=RuntimeError("test") if failed else None) as cmd:
                with self.assertRaises(RuntimeError):
                    pilot.supervise("T4",D(10))
                stop.assert_called_once()
                self.assertEqual(cmd.call_count,1)
                self.assertEqual(alarm.call_args_list[0].args,(1320,))
                alarm.assert_called_with(0)


if __name__=="__main__":
    unittest.main()

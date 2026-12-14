import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


def run(*args):
    return subprocess.run([sys.executable, "-B", "-m", "jfet", *args],
                          capture_output=True, text=True, timeout=40)


class CommandTests(unittest.TestCase):
    def test_bias_steps_reflect_both_roots_and_changed_inputs(self):
        for args, valid, rejected in [
            ([], ("2 mA", "-2 V"), ("8 mA", "-8 V")),
            (["--idss", "12", "--vp", "-6", "--rd", "1.5", "--vdd", "18"],
             ("3 mA", "-3 V"), ("12 mA", "-12 V")),
            (["--rs", "2", "--vp", "-8", "--vdd", "20"],
             ("2 mA", "-4 V"), ("8 mA", "-16 V")),
        ]:
            with self.subTest(args=args):
                result = run("bias", *args, "--steps", "--no-plot")
                self.assertEqual(result.returncode, 0, result.stderr)
                rows = [" ".join(line.split()) for line in result.stdout.splitlines()]
                self.assertIn(" ".join(valid) + " In range", rows)
                self.assertIn(" ".join(rejected) + " Reject (VGS < VP)", rows)
                self.assertIn("VDS = ", result.stdout)

    def test_j10_keeps_supply_precision_and_hides_trials_below_boundary(self):
        args = ("bias", "--idss", "9.6", "--vp", "-0.8", "--rd", "22",
                "--rs", "1", "--no-plot", "--steps")
        at = run(*args, "--vdd", "14")
        self.assertEqual(at.returncode, 0, at.stderr)
        self.assertIn("VDSQ = 0.2 V", at.stdout)
        self.assertIn("Margin = +0 V", at.stdout)
        below = run(*args, "--vdd", "13.9999999999")
        self.assertEqual(below.returncode, 1)
        self.assertIn("VDD = 13.9999999999 V", below.stdout)
        self.assertEqual(below.stdout.count("WARNING"), 1)
        self.assertNotIn("0.6 mA", below.stdout)
        self.assertNotIn("IDQ", below.stdout)

    def test_transfer_steps_cover_probe_cutoff_and_sweep_only(self):
        for args, expected in [
            (["--vgs", "-2"], "8 * (1 - (-2) / (-4))^2 = 2 mA"),
            (["--vgs", "-5"], "VGS <= VP"),
            ([], "201 samples"),
        ]:
            result = run("transfer", "--steps", "--no-plot", *args)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn(expected, result.stdout)
            self.assertIn("Transfer model", result.stdout)

    def test_bias_default_accepts_j4(self):
        result = run("bias", "--no-plot")
        self.assertEqual(result.returncode, 0, result.stderr)
        for value in ("SATURATION", "IDQ = 2 mA", "VGSQ = -2 V", "VDSQ = 9 V"):
            self.assertIn(value, result.stdout)

    def test_warning_has_no_success_q_point_and_generates_a_plot(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "warning.png"
            result = run("bias", "--vdd", "6", "--out", image)
            self.assertEqual(result.returncode, 1, result.stderr)
            self.assertIn("WARNING", result.stdout)
            self.assertNotIn("IDQ", result.stdout)
            self.assertIn("VDS >= 2 V", result.stdout)
            self.assertNotIn("ID =", result.stdout)
            self.assertNotIn("VGS = -2 V", result.stdout)
            self.assertNotIn("VDS = 0 V", result.stdout)
            self.assertTrue(image.is_file())

    def test_cli_uses_custom_parameters(self):
        result = run("bias", "--vp", "-6", "--idss", "12", "--vdd", "18",
                     "--rd", "1.5", "--rs", "1", "--no-plot")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("VDSQ = 10.5 V", result.stdout)

    def test_transfer_samples_and_probe(self):
        result = run("transfer", "--idss", "12", "--vgs", "-2", "--no-plot")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("ID = 3 mA", result.stdout)
        self.assertIn("201", result.stdout)
        self.assertNotIn("IDQ", result.stdout)

    def test_invalid_inputs_do_not_replace_a_previous_image(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "previous.png"
            image.write_bytes(b"old plot")
            for option, value in [("--vp", "0"), ("--vgs", "0.1")]:
                with self.subTest(option=option):
                    result = run("transfer", option, value, "--out", image)
                    self.assertEqual(result.returncode, 2)
                    self.assertIn(option[2:].upper(), result.stderr)
                    self.assertNotIn("Traceback", result.stderr)
                    self.assertEqual(image.read_bytes(), b"old plot")

    def test_custom_cutoff_plot(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "lab" / "result.png"
            result = run("transfer", "--sweep", "-6", "-4", "--vgs", "-5", "--out", image)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("CUTOFF", result.stdout)
            self.assertEqual(image.read_bytes()[:8], b"\x89PNG\r\n\x1a\n")

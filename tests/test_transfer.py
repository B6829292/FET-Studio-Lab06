import unittest

from jfet import model


class TransferTests(unittest.TestCase):
    def test_j1_to_j3_and_below_cutoff(self):
        device = model.JFET(8, -4)
        for vgs, expected in [(0, 8), (-4, 0), (-5, 0), (-2, 2), (-1, 4.5)]:
            with self.subTest(vgs=vgs):
                self.assertAlmostEqual(device.drain_current(vgs), expected)

    def test_samples_include_both_ends_and_use_changed_device(self):
        points = model.JFET(12, -4).transfer_curve()
        self.assertEqual(len(points), 201)
        self.assertEqual(points[0], (-4, 0))
        self.assertEqual(points[100], (-2, 3))
        self.assertEqual(points[-1], (0, 12))

    def test_custom_sweep_includes_cutoff_and_is_monotone(self):
        points = model.JFET(10, -3).transfer_curve(-5, -1.5)
        self.assertEqual(points[0], (-5, 0))
        self.assertEqual(points[-1], (-1.5, 2.5))
        for (v1, i1), (v2, i2) in zip(points, points[1:]):
            self.assertLess(v1, v2)
            self.assertLessEqual(i1, i2)

    def test_j6_rejects_bad_device_even_in_cutoff(self):
        for idss, vp in [(0, -4), (-2, -4), (8, 0), (8, 4), (float('nan'), -4),
                         (8, -float('inf'))]:
            with self.subTest(idss=idss, vp=vp), self.assertRaises(ValueError):
                model.JFET(idss, vp)

    def test_j6_rejects_positive_and_nonfinite_gate_voltage(self):
        for vgs in [0.1, float('nan'), -float('inf')]:
            with self.subTest(vgs=vgs), self.assertRaisesRegex(ValueError, 'VGS'):
                model.JFET(8, -4).drain_current(vgs)

    def test_invalid_sweep(self):
        for span in [(-3, -4), (0, 0), (-2, 1), (-float('inf'), 0)]:
            with self.subTest(span=span), self.assertRaises(ValueError):
                model.JFET(8, -4).transfer_curve(*span)

import unittest

from jfet.model import JFET
from jfet.bias import Circuit, solve_bias


class BiasTests(unittest.TestCase):
    def test_j4_selects_2_ma_instead_of_8_ma(self):
        point = solve_bias(JFET(8, -4), Circuit(15, 2, 1))
        self.assertAlmostEqual(point.current_ma, 2)
        self.assertAlmostEqual(point.vgs_v, -2)
        self.assertAlmostEqual(point.vds_v, 9)
        self.assertAlmostEqual(point.minimum_vds_v, 2)
        self.assertAlmostEqual(point.margin_v, 7)
        self.assertTrue(point.saturated)

    def test_j5_low_supply_rejects_the_same_intersection(self):
        point = solve_bias(JFET(8, -4), Circuit(6, 2, 1))
        self.assertFalse(point.saturated)
        self.assertAlmostEqual(point.vds_v, 0)
        self.assertAlmostEqual(point.margin_v, -2)

    def test_j7_equality_counts_as_saturation_but_just_below_does_not(self):
        device = JFET(8, -4)
        self.assertTrue(solve_bias(device, Circuit(8, 2, 1)).saturated)
        self.assertFalse(solve_bias(device, Circuit(7.999999, 2, 1)).saturated)
        self.assertFalse(solve_bias(device, Circuit(15, 6, 1)).saturated)

    def test_decimal_boundary_does_not_trigger_a_spurious_warning(self):
        # Decimal inputs give ID = 3.7 mA and VDS = 11.1 - 2*3.7 = 3.7 V.
        device = JFET(14.8, -7.4)
        q = solve_bias(device, Circuit(11.1, 1, 1))
        self.assertTrue(q.saturated)
        self.assertEqual(q.margin_v, 0)
        self.assertFalse(solve_bias(device, Circuit(11.1 - 1e-10, 1, 1)).saturated)

    def test_j10_small_vds_after_large_drain_drop(self):
        # 0.6 mA * 22 kOhm = 13.2 V. VDS = 14 - 13.2 - 0.6 = 0.2 V.
        device = JFET(9.6, -0.8)
        q = solve_bias(device, Circuit(14, 22, 1))
        self.assertTrue(q.saturated)
        self.assertAlmostEqual(q.current_ma, 0.6)
        self.assertAlmostEqual(q.vds_v, 0.2)
        self.assertEqual(q.margin_v, 0)
        self.assertLess(solve_bias(device, Circuit(14 - 1e-10, 22, 1)).margin_v, 0)
        self.assertGreater(solve_bias(device, Circuit(14 + 1e-10, 22, 1)).margin_v, 0)

    def test_changed_device_and_resistors(self):
        # ID = 3 mA gives VGS = -3 V, half of VP, so ID = IDSS/4.
        point = solve_bias(JFET(12, -6), Circuit(18, 1.5, 1))
        self.assertAlmostEqual(point.current_ma, 3)
        self.assertAlmostEqual(point.vds_v, 10.5)
        self.assertAlmostEqual(point.minimum_vds_v, 3)

    def test_solution_obeys_both_equations_across_source_resistors(self):
        for rs in (0.01, 0.82, 3.3, 100):
            with self.subTest(rs=rs):
                q = solve_bias(JFET(9.3, -5.1), Circuit(24, 1, rs))
                self.assertTrue(-5.1 <= q.vgs_v <= 0)
                self.assertAlmostEqual(q.current_ma, 9.3 * (1 + q.vgs_v / 5.1)**2)
                self.assertAlmostEqual(q.vgs_v, -q.current_ma * rs)
                self.assertAlmostEqual(q.vds_v, 24 - q.current_ma * (1 + rs))

    def test_invalid_circuit_inputs(self):
        for values in [(0, 2, 1), (15, -1, 1), (15, 2, 0),
                       (float("inf"), 2, 1), (15, 2, float("nan"))]:
            with self.subTest(values=values), self.assertRaises(ValueError):
                Circuit(*values)

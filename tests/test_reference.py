"""Compare the bisection solver with a separate closed-form DC calculation."""
import unittest
from itertools import product
from math import isclose, sqrt

from jfet.bias import Circuit, solve_bias
from jfet.model import JFET


class ClosedFormTests(unittest.TestCase):
    def test_physical_root_and_supply_threshold(self):
        devices = product((0.1, 0.5, 1, 4, 7.5, 8, 12, 30),
                          (-0.5, -1, -2.3, -4, -5.4, -8))
        circuits = list(product((0.01, 0.22, 0.47, 1, 2.2, 6.8, 12),
                                (0.1, 1, 2, 10), (3, 6, 8, 15, 24)))
        for idss, vp in devices:
            for rs, rd, vdd in circuits:
                with self.subTest(idss=idss, vp=vp, rs=rs, rd=rd, vdd=vdd):
                    # x = sqrt(ID / IDSS) lies in [0, 1]. Solve k*x² + x - 1 = 0.
                    k = idss * rs / (-vp)
                    x = 2 / (1 + sqrt(1 + 4 * k))
                    current = idss * x**2
                    # Cancel the source voltage on both sides of VDS >= VGS - VP.
                    supply_min = current * rd - vp
                    passes = vdd >= supply_min or isclose(vdd, supply_min, rel_tol=1e-14)

                    q = solve_bias(JFET(idss, vp), Circuit(vdd, rd, rs))
                    self.assertAlmostEqual(q.current_ma, current, delta=1e-10)
                    self.assertAlmostEqual(q.vgs_v, -current * rs, delta=1e-10)
                    self.assertAlmostEqual(q.vds_v, vdd - current * (rd + rs), delta=1e-10)
                    self.assertAlmostEqual(q.margin_v, vdd - supply_min, delta=1e-10)
                    self.assertEqual(q.saturated, passes)

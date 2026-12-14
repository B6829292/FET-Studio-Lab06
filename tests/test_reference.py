"""Compare the bisection solver with a separate closed-form DC calculation."""
import unittest
from fractions import Fraction
from itertools import product
from math import isclose, sqrt

from jfet.bias import Circuit, solve_bias
from jfet.model import JFET


def decimal_values(sequence):
    return tuple(Fraction(token) for token in sequence.split())


def boundary_cases():
    """Exact intersections with 3–24 V supplies, representable to two decimals."""
    currents = decimal_values(
        "0.02 0.05 0.1 0.125 0.2 0.25 0.3 0.4 "
        "0.5 0.6 0.7 0.8 1 1.2 1.5 2 2.5 3 3.5 4 5")
    sources = decimal_values(
        "0.1 0.22 0.39 0.47 0.5 0.56 0.68 0.82 1 1.2 "
        "1.5 1.8 2 2.2 2.7 3.3 4.7 5.6 6.8 8.2 10 12 15 22")
    drains = decimal_values(
        "0.1 0.47 0.82 1 1.2 1.5 1.8 2 2.2 2.7 3.3 4.7 "
        "5.6 6.8 8.2 10 12 15 18 22 27 33 39 47 56 68 82 100")
    for n, current, rs in product((2, 3, 4, 5, 6, 8, 10), currents, sources):
        # Set sqrt(ID / IDSS) to 1/n, then solve for VP. All exact fractions.
        idss = current * n**2
        vp = -current * rs * n / (n - 1)
        if idss > 30 or not (Fraction(1, 2) <= -vp <= 8) or vp != round(vp, 2):
            continue
        vgs = -current * rs
        assert vp <= vgs <= 0 and current == idss * (1 - vgs / vp)**2
        for rd in drains:
            vdd = current * rd - vp
            if 3 <= vdd <= 24 and vdd == round(vdd, 2):
                assert vdd - current * (rd + rs) == vgs - vp
                yield tuple(map(float, (idss, vp, vdd, rd, rs)))


class ClosedFormTests(unittest.TestCase):
    def test_exact_boundaries_and_neighbouring_supplies(self):
        count = 0
        for idss, vp, vdd, rd, rs in boundary_cases():
            device = JFET(idss, vp)
            case = (idss, vp, vdd, rd, rs)
            for delta in (-1e-10, 0, 1e-10):
                q = solve_bias(device, Circuit(vdd + delta, rd, rs))
                self.assertEqual(q.saturated, delta >= 0, (case, delta))
                self.assertEqual(q.margin_v == 0, delta == 0, (case, delta))
                self.assertAlmostEqual(q.margin_v, delta, delta=1e-12, msg=case)
            count += 1
        self.assertEqual(count, 9670)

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

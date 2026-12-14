import unittest

from matplotlib.figure import Figure

from jfet.bias import Circuit, solve_bias
from jfet.model import JFET
from jfet.plot import curve, show_bias


class PlotTests(unittest.TestCase):
    def diagram(self, supply):
        device = JFET(8, -4)
        circuit = Circuit(supply, 2, 1)
        fig = Figure()
        ax = fig.subplots()
        curve(ax, device.transfer_curve())
        show_bias(fig, ax, circuit, solve_bias(device, circuit))
        return fig, ax

    def test_warning_has_only_lines_and_the_saturation_requirement(self):
        fig, ax = self.diagram(6)
        for line in ax.lines:
            self.assertIn(line.get_marker(), ("None", None, ""))
        self.assertEqual(len(ax.texts), 0)
        labels = " ".join(text.get_text() for text in fig.texts)
        self.assertIn("WARNING", labels)
        self.assertIn("2 V", labels)
        self.assertNotIn("Trial", labels)

    def test_valid_case_marks_the_true_intersection(self):
        fig, ax = self.diagram(15)
        markers = [line for line in ax.lines if line.get_marker() == "o"]
        self.assertEqual(len(markers), 1)
        self.assertEqual(list(markers[0].get_xdata()), [-2])
        self.assertEqual(list(markers[0].get_ydata()), [2])
        self.assertIn("Q", [text.get_text() for text in ax.texts])

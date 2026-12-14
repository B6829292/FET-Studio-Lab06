"""Exercise the same keyboard and mouse actions used in Windows Terminal."""
import tempfile
import unittest
from pathlib import Path

from textual.widgets import Button, Input, Static

from jfet.ui import Analyzer


class InteractiveTests(unittest.IsolatedAsyncioTestCase):
    async def test_f6_shows_the_current_calculation_and_preserves_inputs(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(80, 24)) as pilot:
            await pilot.press("f6")
            await pilot.pause()
            details = app.screen.query_one("#step-body", Static).content.plain
            self.assertIn("8 mA", details)
            self.assertIn("Reject (VGS < VP)", details)
            self.assertIn("9 V ≥ 2 V", details)
            self.assertIn("1 kΩ", details)
            self.assertIn("−4 V ≤ VGS ≤ 0 V", details)
            await pilot.press("escape")
            app.field("vdd").value = "6"
            await pilot.pause()
            self.assertTrue(await pilot.click("#steps"))
            await pilot.pause()
            warning = app.screen.query_one("#step-body", Static).content.plain
            self.assertIn("WARNING", warning)
            self.assertNotIn("2 mA", warning)
            self.assertNotIn("9 V", warning)
            await pilot.press("f6")
            self.assertEqual(app.calculation.circuit.vdd_v, 6)
            await pilot.press("f1")
            app.field("idss").value = "12"
            await pilot.pause()
            await pilot.press("f6")
            await pilot.pause()
            self.assertIn("= 3 mA", app.screen.query_one("#step-body", Static).content.plain)
            self.assertTrue(await pilot.click("#close-steps"))
            self.assertEqual(len(app.screen_stack), 1)
            app.field("vp").value = "0"
            await pilot.pause()
            self.assertTrue(app.query_one("#steps", Button).disabled)
            await pilot.press("f6")
            self.assertEqual(len(app.screen_stack), 1)

    async def test_short_steps_view_scrolls_to_the_saturation_check(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(62, 18)) as pilot:
            await pilot.press("f6")
            await pilot.pause()
            pane = app.screen.query_one("#step-scroll")
            frame = app.screen.query_one("#step-card")
            self.assertLess(pane.region.bottom, frame.region.bottom)
            self.assertGreater(pane.max_scroll_y, 0)
            pane.scroll_end(animate=False)
            await pilot.pause()
            self.assertEqual(pane.scroll_y, pane.max_scroll_y)
            await pilot.resize_terminal(100, 30)
            await pilot.pause()
            self.assertEqual(pane.max_scroll_y, 0)

    async def test_enter_advances_and_invalid_input_hides_old_answer(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(100, 28)) as pilot:
            self.assertEqual(app.calculation.point.vds_v, 9)
            await pilot.click("#idss")
            await pilot.press("enter")
            self.assertEqual(app.focused.id, "vp")
            app.query_one("#vp", Input).value = "4"
            await pilot.pause()
            self.assertIsNone(app.calculation)
            self.assertTrue(app.query_one("#plot", Button).disabled)
            self.assertIn("VP", str(app.query_one("#reading", Static).content))
            await pilot.press("f4")
            self.assertTrue(app.calculation.point.saturated)

    async def test_supply_buttons_keyboard_and_editing(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(112, 30)) as pilot:
            await pilot.pause()
            self.assertTrue(await pilot.click("#preset6", offset=(2, 0)))
            await pilot.pause()
            self.assertFalse(app.calculation.point.saturated)
            result = str(app.query_one("#reading", Static).content)
            self.assertIn("WARNING", result)
            self.assertNotIn("IDQ", result)
            self.assertIsNone(app.calculation.marker)
            await pilot.click("#preset8")
            await pilot.pause()
            self.assertEqual(app.calculation.point.margin_v, 0)
            await pilot.click("#preset15")
            await pilot.pause()
            self.assertEqual(app.calculation.point.margin_v, 7)
            await pilot.press("f1")
            await pilot.click("#preset12")
            await pilot.pause()
            self.assertEqual(app.calculation.probe, (-2, 3))
            await pilot.press("f2")
            self.assertEqual(app.calculation.device.idss_ma, 12)
            self.assertEqual(app.calculation.circuit.vdd_v, 15)

    async def test_sweep_and_probe_validation(self):
        app = Analyzer(auto_open=False)
        async with app.run_test() as pilot:
            await pilot.pause()
            await pilot.click("#transfer")
            app.query_one("#start", Input).value = "-6"
            app.query_one("#vgs", Input).value = "-5"
            await pilot.pause()
            self.assertEqual(app.calculation.points[0], (-6, 0))
            self.assertEqual(app.calculation.probe, (-5, 0))
            for bad in ("1", "nan", "text", "", "-inf"):
                app.query_one("#stop", Input).value = bad
                await pilot.pause()
                self.assertIsNone(app.calculation, bad)
            await pilot.press("f4")
            self.assertEqual(app.calculation.points[-1], (0, 8))

    async def test_save_on_demand_and_reject_invalid_values(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "run.png"
            app = Analyzer(output=output, auto_open=False)
            async with app.run_test() as pilot:
                self.assertFalse(output.exists())
                await pilot.press("f5")
                await app.workers.wait_for_complete()
                before = output.read_bytes()
                self.assertEqual(before[:8], b"\x89PNG\r\n\x1a\n")
                app.query_one("#rs", Input).value = "0"
                await pilot.pause()
                await pilot.press("f5")
                self.assertEqual(output.read_bytes(), before)

    async def test_short_screen_fits_buttons_and_resizes(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(80, 24)) as pilot:
            await pilot.pause()
            self.assertLessEqual(app.query_one("#plot").region.bottom, 23)
            await pilot.click("#preset6")
            await pilot.pause()
            self.assertFalse(app.calculation.point.saturated)
            await pilot.resize_terminal(68, 24)
            await pilot.pause()
            self.assertGreaterEqual(app.query_one("#instrument").region.y,
                                    app.query_one("#controls").region.bottom)

    async def test_the_sweep_follows_vp_until_a_custom_start_is_set(self):
        app = Analyzer(auto_open=False)
        async with app.run_test() as pilot:
            await pilot.press("f1")
            app.field("vp").value = "-6"
            await pilot.pause()
            self.assertEqual(app.calculation.points[0], (-6, 0))
            app.field("start").value = "-7"
            app.field("vp").value = "-5"
            await pilot.pause()
            self.assertEqual(app.calculation.points[0], (-7, 0))

    async def test_keyboard_edit_and_result_fit_at_80_columns(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(80, 24)) as pilot:
            await pilot.press("1", "2", "enter")
            self.assertEqual(app.calculation.device.idss_ma, 12)
            self.assertEqual(app.focused.id, "vp")
            readout = app.query_one("#reading", Static)
            for line in readout.content.plain.splitlines():
                self.assertLessEqual(len(line), readout.content_size.width)
            self.assertGreaterEqual(app.query_one("#preset15").content_size.width, 4)

    async def test_enter_submits_final_field_and_writes_warning_plot(self):
        with tempfile.TemporaryDirectory() as tmp:
            output = Path(tmp) / "warning.png"
            app = Analyzer(output=output, auto_open=False)
            async with app.run_test() as pilot:
                await pilot.press("enter", "enter", "6", "enter", "enter", "enter")
                await app.workers.wait_for_complete()
                self.assertFalse(app.calculation.point.saturated)
                self.assertTrue(output.is_file())

    async def test_validation_runs_the_real_lab_suites_and_returns_to_inputs(self):
        app = Analyzer(auto_open=False)
        async with app.run_test() as pilot:
            app.field("rd").value = "1.5"
            await pilot.press("f3")
            await app.workers.wait_for_complete()
            report = app.query_one("#report", Static).content.plain
            self.assertEqual(report.count("PASS"), 4)
            self.assertIn("checks passed", report)
            await pilot.press("f2")
            self.assertEqual(app.calculation.circuit.rd_kohm, 1.5)

    async def test_narrow_terminal_and_mode_switch(self):
        app = Analyzer(auto_open=False)
        async with app.run_test(size=(64, 24)) as pilot:
            await pilot.press("f1")
            await pilot.resize_terminal(120, 32)
            self.assertIsNotNone(app.calculation.probe)
            await pilot.press("f2")
            self.assertEqual(app.calculation.marker, (-2, 2))

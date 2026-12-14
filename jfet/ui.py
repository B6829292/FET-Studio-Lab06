"""Interactive terminal for Lab 05. Both screens use the original DC model."""
import os
import sys
import unittest
import webbrowser
from dataclasses import dataclass
from math import isfinite
from pathlib import Path

from rich.text import Text
from textual import on, work
from textual.app import App, ComposeResult
from textual.containers import Horizontal, Vertical, VerticalScroll
from textual.screen import ModalScreen
from textual.widgets import Button, Input, Static

from .bias import BiasResult, Circuit, solve_bias
from .model import JFET
from .scope import AMBER, DIM, INK, MINT, Scope
from .steps import calculation_steps

FIELDS = {
    "idss": ("IDSS", "mA", "8"), "vp": ("VP", "V", "-4"),
    "vdd": ("VDD", "V", "15"), "rd": ("RD", "kΩ", "2"), "rs": ("RS", "kΩ", "1"),
    "vgs": ("VGS", "V", "-2"), "start": ("From", "V", ""), "stop": ("To", "V", "0"),
}
MODES = {
    "bias": ("idss", "vp", "vdd", "rd", "rs"),
    "transfer": ("idss", "vp", "vgs", "start", "stop"),
}
HINT = "Enter  Next     Tab  Navigate     F5  Plot"
NAV = {
    "transfer": ("F1  Transfer", "F1 Curve"),
    "bias": ("F2  Self-bias", "F2 Bias"),
    "tests": ("F3  Validation", "F3 Tests"),
    "exit": ("Esc  Exit", "Esc"),
}
SUITES = [
    ("Transfer & cutoff", "tests.test_transfer"), ("Self-bias & saturation", "tests.test_bias"),
    ("Plot markers", "tests.test_plot"), ("CLI & exported files", "tests.test_cli"),
]


@dataclass
class Calculation:
    device: JFET
    points: list[tuple[float, float]]
    probe: tuple[float, float] | None = None
    circuit: Circuit | None = None
    point: BiasResult | None = None

    @property
    def marker(self):
        if self.point and self.point.saturated:
            return (self.point.vgs_v, self.point.current_ma)
        return self.probe


def calculate(mode, values):
    device = JFET(values["idss"], values["vp"])
    if mode == "bias":
        circuit = Circuit(values["vdd"], values["rd"], values["rs"])
        return Calculation(device, device.transfer_curve(), circuit=circuit,
                           point=solve_bias(device, circuit))
    voltage = values["vgs"]
    return Calculation(device, device.transfer_curve(values["start"], values["stop"]),
                       probe=(voltage, device.drain_current(voltage)))


def reading(result, roomy=False):
    """Separate the warning path so no trial currents appear as Q values."""
    newline = "\n\n" if roomy else "\n"
    q = result.point
    if q and not q.saturated:
        return Text.assemble(("WARNING   ", f"bold {AMBER}"), ("Outside saturation" + newline, INK),
                             (f"Required VDS ≥ {q.minimum_vds_v:.6g} V  (VGS − VP)", AMBER))
    if q:
        title = "SATURATION"
        detail = f"VDS ≥ {q.minimum_vds_v:.4g} V   Margin {q.margin_v:+.4g} V"
        data = [("IDQ", q.current_ma, "mA"), ("VGSQ", q.vgs_v, "V"), ("VDSQ", q.vds_v, "V")]
    else:
        vgs, current = result.probe
        title = "CUTOFF" if vgs <= result.device.vp_v else "SHOCKLEY"
        detail = "201 samples" if result.points[0][0] <= vgs <= result.points[-1][0] else "Probe outside sweep"
        data = [("VGS", vgs, "V"), ("ID", current, "mA")]
    out = Text.assemble((title, f"bold {MINT}"), ("   " + detail + newline, DIM))
    for i, (name, value, unit) in enumerate(data):
        separator = "    │    " if roomy else "  "
        out.append((separator if i else "") + name + " ", DIM)
        number = f"{value:.6g}" if roomy else f"{value:.4g}"
        out.append(f"{number} {unit}", f"bold {INK}")
    return out


class StepsScreen(ModalScreen):
    """Read-only explanation of the validated inputs at the time of opening."""
    BINDINGS = [("escape", "close", "Back"), ("f6", "close", "Back")]

    def __init__(self, data):
        super().__init__()
        self.data = data

    def compose(self):
        colors = {"section": f"bold {INK}", "normal": "#bee2fc", "pass": f"bold {MINT}",
                  "muted": DIM, "reject": "#ff9c8c", "warning": f"bold {AMBER}"}
        data = self.data
        body = Text()
        for role, line in calculation_steps(data.device, data.points, data.probe,
                                            data.circuit, data.point):
            if body:
                body.append("\n\n" if role == "section" else "\n")
            # Keep --steps ASCII-safe while the terminal uses mathematical symbols.
            line = (line.replace("kOhm", "kΩ").replace(">=", "≥").replace("<=", "≤")
                    .replace("*", "×").replace("^2", "²").replace(" -", " −").replace("(-", "(−"))
            body.append(line, colors[role])
        with Vertical(id="step-card"):
            with Horizontal(id="step-heading"):
                yield Static("Calculation steps", id="step-title")
                yield Button("Esc  Back", id="close-steps", flat=True)
            with VerticalScroll(id="step-scroll"):
                yield Static(body, id="step-body", markup=False)

    def on_resize(self, event):
        # Reserve two border rows and the three-row heading inside the modal.
        height = max(3, event.size.height * 95 // 100 - 5)
        self.query_one("#step-scroll").styles.max_height = height

    @on(Button.Pressed, "#close-steps")
    def action_close(self):
        self.dismiss()


class Analyzer(App):
    TITLE = "JFET Analyzer"
    CSS_PATH = "ui.tcss"
    BINDINGS = [
        ("f1", "mode('transfer')", "Transfer"), ("f2", "mode('bias')", "Self-bias"),
        ("f3", "mode('tests')", "Validation"), ("f4", "reset", "Reset"),
        ("f5", "plot", "Run & plot"), ("f6", "steps", "Calculation steps"),
        ("escape", "quit", "Exit"),
    ]

    def __init__(self, output=Path("outputs/run.png"), auto_open=True):
        super().__init__()
        self.output, self.auto_open = output, auto_open
        self.mode = "bias"
        self.calculation = None
        self.busy = False

    def compose(self) -> ComposeResult:
        with Horizontal(id="bar"):
            yield Static("[#57f3c3]    ╷\n ──▶┃\n    ╵[/]", id="symbol")
            yield Static("[b #57f3c3]JFET[/] [b]Analyzer[/]", id="brand")
            for key, labels in NAV.items():
                yield Button(labels[0], id=key, flat=True)
        with VerticalScroll(id="page"):
            with Horizontal(id="bench"):
                with Vertical(id="controls"):
                    with Horizontal(id="form-title"):
                        yield Static("Parameters", id="parameters")
                        yield Button("F4 Reset", id="reset", flat=True)
                    for key, (label, unit, default) in FIELDS.items():
                        with Horizontal(id=f"row-{key}", classes="field"):
                            yield Static(label, classes="symbol")
                            yield Input(default, id=key, compact=True, max_length=18)
                            yield Static(unit, classes="unit")
                    with Horizontal(id="presets"):
                        yield Static("VDD", id="preset-label")
                        for v in (6, 8, 15, 12):
                            yield Button(str(v), id=f"preset{v}", flat=True)
                    yield Button("F5   Run & open plot" if self.auto_open else "F5   Save plot",
                                 id="plot", flat=True)
                with Vertical(id="instrument"):
                    yield Static(id="legend")
                    yield Scope(id="graph")
                    yield Static(id="reading", markup=False)
            with Vertical(id="checks"):
                yield Static("Model validation", id="check-title")
                yield Static("Reference cases from the Lab 05 test suites", id="check-help")
                yield Static(id="report", markup=False)
                yield Button("Run checks again", id="rerun", flat=True)
        with Horizontal(id="footer"):
            yield Static(id="message", markup=False)
            yield Button("F6  Steps", id="steps", flat=True)
            yield Static("ENG29 2121  /  LAB 05", id="course")

    def on_mount(self):
        self.adapt(self.size)
        self.action_mode("bias")

    def on_resize(self, event):
        if self.is_mounted:
            self.adapt(event.size)

    def adapt(self, size):
        self.screen.set_class(size.width < 79, "narrow")
        self.screen.set_class(size.width < 97, "compact")
        self.screen.set_class(size.height < 28, "short")
        if self.calculation:
            self.query_one("#reading", Static).update(reading(self.calculation, self.roomy))
        for button in self.query("#bar Button"):
            button.label = NAV[button.id][1 if size.width < 68 else 0]

    @property
    def roomy(self):
        return self.size.height >= 28 and self.size.width >= 100

    def message(self, value):
        self.query_one("#message", Static).update(value)

    def field(self, key):
        return self.query_one("#" + key, Input)

    def action_mode(self, mode):
        if mode == "tests" and self.busy:
            return
        self.mode = mode
        for key in ("bias", "transfer", "tests"):
            self.query_one("#" + key).set_class(key == mode, "selected")
        self.query_one("#checks").display = mode == "tests"
        self.query_one("#steps").display = mode != "tests"
        self.query_one("#bench").display = mode != "tests"
        self.query_one("#page").scroll_home(animate=False)
        if mode == "tests":
            self.run_checks()
            return
        bias = mode == "bias"
        for key in FIELDS:
            self.query_one("#row-" + key).display = key in MODES[mode]
        self.query_one("#preset-label", Static).update("VDD" if bias else "IDSS")
        for v in (6, 8, 15, 12):
            button = self.query_one(f"#preset{v}", Button)
            button.display = v in ((6, 8, 15) if bias else (8, 12))
            button.label = f"{v} V" if bias else f"{v} mA"
        self.refresh_values()
        self.field("idss").focus()

    @on(Input.Changed)
    def update_input(self):
        if self.is_mounted and self.mode in MODES:
            self.refresh_values()

    def refresh_values(self):
        values = {}
        for item in self.query(Input):
            item.remove_class("bad")
        try:
            for key in MODES[self.mode]:
                raw = self.field(key).value.strip().replace("−", "-")
                if key == "start":
                    self.field("start").placeholder = f'{values["vp"]:g} (VP)'
                    if not raw:
                        values[key] = values["vp"]
                        continue
                try:
                    value = float(raw)
                    if not isfinite(value):
                        raise ValueError
                except ValueError:
                    raise ValueError(f"{FIELDS[key][0]} needs a finite number") from None
                values[key] = value
            self.calculation = calculate(self.mode, values)
            text = reading(self.calculation, self.roomy)
        except ValueError as exc:
            self.calculation = None
            error = str(exc)
            if error.startswith("VGS sweep"):
                key = "stop" if values["stop"] > 0 else "start"
            else:
                name = error.split()[0].lower()
                if name in values:
                    key = name
            self.field(key).add_class("bad")
            text = Text("INPUT ERROR\n" + error, style=AMBER)
        bias = self.mode == "bias"
        chosen = values.get("vdd" if bias else "idss")
        for v in (6, 8, 15, 12):
            self.query_one(f"#preset{v}").set_class(chosen == v, "chosen")
        legend = "[b]ID (mA)[/]  [#57f3c3]━━ Shockley[/]"
        if bias:
            legend += "  [#ffb65b]━━ Self-bias[/]"
        if (self.calculation and self.calculation.marker and
                self.calculation.points[0][0] <= self.calculation.marker[0] <= self.calculation.points[-1][0]):
            legend += "  [#b8c7ff]● " + ("Q" if bias else "Probe") + "[/]"
        self.query_one("#legend", Static).update(legend)
        warning = self.calculation and self.calculation.point and not self.calculation.point.saturated
        panel = self.query_one("#reading", Static)
        panel.set_class(bool(warning) or not self.calculation, "warning")
        panel.update(text)
        self.query_one("#graph").refresh()
        self.query_one("#steps", Button).disabled = self.calculation is None or self.busy
        self.query_one("#plot", Button).disabled = not self.calculation or self.busy
        if not self.busy:
            self.message(HINT)

    @on(Input.Submitted)
    def next_field(self, event):
        order = MODES[self.mode]
        key = event.input.id
        if event.input.has_class("bad"):
            event.input.action_select_all()
        elif key == order[-1]:
            self.action_plot()
        else:
            self.field(order[order.index(key) + 1]).focus()

    @on(Button.Pressed)
    async def button_pressed(self, event):
        key = event.button.id
        if key in ("transfer", "bias", "tests"):
            self.action_mode(key)
        elif key == "exit":
            self.exit()
        elif key.startswith("preset"):
            self.field("vdd" if self.mode == "bias" else "idss").value = key[6:]
            self.refresh_values()
        elif key == "steps":
            await self.action_steps()
        elif key == "plot":
            self.action_plot()
        elif key == "reset":
            self.action_reset()
        elif key == "rerun":
            self.run_checks()

    def action_reset(self):
        if self.mode in MODES:
            for key in MODES[self.mode]:
                self.field(key).value = FIELDS[key][2]
            self.field("idss").focus()

    def set_busy(self, busy, status):
        self.busy = busy
        self.query_one("#plot", Button).disabled = busy or not self.calculation
        self.query_one("#rerun", Button).disabled = busy
        self.query_one("#steps", Button).disabled = busy or self.calculation is None
        self.message(status)

    async def action_steps(self):
        if self.busy or self.mode not in MODES:
            return
        self.refresh_values()
        if self.calculation is not None:
            await self.push_screen(StepsScreen(self.calculation))

    def action_plot(self):
        if self.busy or self.mode not in MODES:
            return
        self.refresh_values()
        if self.calculation is not None:
            self.set_busy(True, "Rendering plot…")
            self.export(self.calculation)

    @work(thread=True)
    def export(self, data):
        try:
            from .plot import save_plot
            save_plot(self.output, data.device, data.points, data.probe, data.circuit, data.point)
            status = f"Saved   {self.output}"
            if self.auto_open:
                try:
                    if sys.platform == "win32":
                        os.startfile(str(self.output.resolve()))
                    elif not webbrowser.open(self.output.resolve().as_uri()):
                        raise OSError
                except OSError:
                    status = f"Open manually   {self.output}"
        except (OSError, ValueError, ImportError, OverflowError, RuntimeError) as error:
            status = f"Plot failed   {error}"
        self.call_from_thread(self.export_done, data, status)

    def export_done(self, data, status):
        if data != self.calculation and status.startswith("Saved"):
            status = "Earlier inputs saved. Press F5 for current inputs."
        self.set_busy(False, status)

    def run_checks(self):
        if self.busy:
            return
        self.set_busy(True, "Running the lab tests…")
        self.query_one("#report", Static).update("Running…")
        self.check_suites()

    @work(thread=True)
    def check_suites(self):
        checks = Text()
        passed = total = 0
        for label, module in SUITES:
            self.call_from_thread(self.update_report, checks.copy().append(label + "…", DIM))
            suite = unittest.TestLoader().loadTestsFromName(module)
            result = unittest.TestResult()
            suite.run(result)
            count = result.testsRun
            ok = count - len(result.failures + result.errors + result.skipped)
            passed += ok
            total += count
            good = ok == count and count > 0
            checks.append(f"{label:<26} {ok:>2} / {count:<2}   ", INK)
            checks.append("PASS\n\n" if good else "CHECK\n\n", MINT if good else AMBER)
        checks.append(f"{passed} of {total} checks passed", style="bold")
        self.call_from_thread(self.show_checks, checks)

    def update_report(self, checks):
        self.query_one("#report", Static).update(checks)

    def show_checks(self, checks):
        self.update_report(checks)
        self.set_busy(False, "F1  Transfer     F2  Self-bias     Esc  Exit" if self.mode == "tests"
                      else HINT)

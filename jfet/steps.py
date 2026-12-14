"""Worked DC calculations shared by the terminal and the standard-library CLI."""
from math import isfinite


def input_number(value):
    """Keep distinct inputs distinct, including supplies near the threshold."""
    return str(value).removesuffix(".0")


def calculation_steps(device, points, probe=None, circuit=None, point=None):
    """Yield (role, text) rows using the same unrounded result as the graph."""
    idss = input_number(device.idss_ma)
    vp = input_number(device.vp_v)
    if point is None:
        yield "section", "01   Transfer model"
        yield "normal", f"IDSS = {idss} mA     VP = {vp} V"
        yield "normal", f"{len(points)} samples from {points[0][0]:g} V to {points[-1][0]:g} V"
        yield "section", "02   Drain current"
        if probe is not None and probe[0] <= device.vp_v:
            yield "normal", f"VGS = {probe[0]:g} V     VGS <= VP"
            yield "pass", "CUTOFF     ID = 0 mA"
            return
        yield "normal", "ID = IDSS * (1 - VGS / VP)^2   for VP < VGS <= 0"
        if probe is not None:
            voltage, current = probe
            yield "pass", f"{idss} * (1 - ({input_number(voltage)}) / ({vp}))^2 = {current:.8g} mA"
        else:
            yield "normal", "ID = 0 mA for VGS <= VP"
        yield "muted", "Saturation is assumed above cutoff."
        return

    if not point.saturated:
        yield "warning", "WARNING   Outside saturation"
        yield "normal", f"Required VDS >= VGS - VP = {point.minimum_vds_v:.8g} V"
        yield "muted", "The transfer intersection fails the voltage check."
        yield "muted", "This model cannot determine the actual operating point."
        return

    rs = input_number(circuit.rs_kohm)
    rd = input_number(circuit.rd_kohm)
    vdd = input_number(circuit.vdd_v)
    current = point.current_ma
    yield "section", "01   Self-bias equation"
    yield "normal", f"VGS = -ID * RS     RS = {rs} kOhm     ID in mA"
    yield "normal", f"ID = {idss} * (1 - ID * {rs} / {input_number(-device.vp_v)})^2"
    yield "section", f"02   Physical root      {vp} V <= VGS <= 0 V"
    yield "muted", f"{'ID':>13}   {'VGS':>13}     Range check"

    def row(i, v, verdict):
        return f"{i:10.6g} mA   {v:11.6g} V     {verdict}"

    yield "pass", row(current, point.vgs_v, "In range")
    # Vieta's identity for the extended quadratic gives I1*I2 = (VP/RS)^2.
    # Only the root found by bisection can be used by the physical model.
    limit = -device.vp_v / circuit.rs_kohm
    other = limit * (limit / current)
    other_vgs = -other * circuit.rs_kohm
    if isfinite(other) and isfinite(other_vgs) and other_vgs < device.vp_v:
        yield "reject", row(other, other_vgs, "Reject (VGS < VP)")
    else:
        yield "muted", "Second root outside numerical range"
    yield "section", "03   Saturation check"
    yield "normal", f"VDS = {vdd} - {current:.8g} * ({rd} + {rs}) = {point.vds_v:.8g} V"
    yield "normal", f"VGS - VP = {point.vgs_v:.8g} - ({vp}) = {point.minimum_vds_v:.8g} V"
    yield "pass", (f"SATURATION    {point.vds_v:.8g} V >= {point.minimum_vds_v:.8g} V"
                   f"    Margin {point.margin_v:+.6g} V")

"""DC self-bias with negligible gate current and a grounded gate resistor."""
from dataclasses import dataclass
from math import isclose, isfinite

from .model import JFET, require_positive


@dataclass(frozen=True)
class Circuit:
    vdd_v: float
    rd_kohm: float
    rs_kohm: float

    def __post_init__(self):
        require_positive("VDD (V)", self.vdd_v)
        require_positive("RD (kOhm)", self.rd_kohm)
        require_positive("RS (kOhm)", self.rs_kohm)


@dataclass(frozen=True)
class BiasResult:
    """A transfer-line intersection is a Q-point only when saturated is true."""
    current_ma: float
    vgs_v: float
    vds_v: float
    minimum_vds_v: float

    @property
    def margin_v(self):
        return self.vds_v - self.minimum_vds_v

    @property
    def saturated(self):
        return self.margin_v >= 0


def _find_current(device: JFET, rs_kohm: float) -> float:
    """Bisect ID(-I*RS) - I on the physical interval. Return a trial current in mA."""
    low = 0.0
    high = min(device.idss_ma, -device.vp_v / rs_kohm)
    for _ in range(80):
        current = low + (high - low) / 2
        vgs = -current * rs_kohm
        predicted = device.drain_current(vgs)
        if predicted == current:
            break
        if predicted > current:
            low = current
        else:
            high = current

    # Fail explicitly if floating-point resolution could not locate the root.
    if not (device.vp_v <= vgs <= 0 and current > 0
            and isclose(predicted, current, rel_tol=1e-9)):
        raise ValueError("Cannot resolve a physical root with these parameters")
    return current


def solve_bias(device: JFET, circuit: Circuit) -> BiasResult:
    """Calculate voltages for a validated circuit. BiasResult checks saturation."""
    current = _find_current(device, circuit.rs_kohm)
    drain_drop = current * circuit.rd_kohm
    vd = circuit.vdd_v - drain_drop
    vs = current * circuit.rs_kohm
    vgs = -vs
    vds = vd - vs
    if not isfinite(vds):
        raise ValueError("VDS outside numeric range")
    minimum = vgs - device.vp_v
    # VDS >= VGS - VP simplifies to VDD >= ID*RD - VP. Comparing before
    # subtracting two large drops avoids magnifying roundoff at small VDS.
    if isclose(circuit.vdd_v, drain_drop - device.vp_v, rel_tol=1e-14):
        vds = minimum
    return BiasResult(current, vgs, vds, minimum)

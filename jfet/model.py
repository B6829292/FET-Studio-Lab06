"""N-channel Shockley model. Use mA, kΩ and V throughout."""
from dataclasses import dataclass
from math import isfinite


def require_positive(name: str, value: float) -> None:
    if not isfinite(value) or value <= 0:
        raise ValueError(f"{name} must be finite and > 0")


@dataclass(frozen=True)
class JFET:
    idss_ma: float
    vp_v: float

    def __post_init__(self):
        require_positive("IDSS (mA)", self.idss_ma)
        if not isfinite(self.vp_v) or self.vp_v >= 0:
            raise ValueError("VP must be finite and < 0 V for an N-channel JFET")

    def drain_current(self, vgs_v: float) -> float:
        """Return ID in mA, assuming saturation above cutoff."""
        if not isfinite(vgs_v) or vgs_v > 0:
            raise ValueError("VGS must be finite and <= 0 V")
        if vgs_v <= self.vp_v:
            return 0.0
        return self.idss_ma * (1 - vgs_v / self.vp_v) ** 2

    def transfer_curve(self, start: float | None = None, stop: float = 0.0
                       ) -> list[tuple[float, float]]:
        """Sample the closed interval [start, stop] as (VGS in V, ID in mA)."""
        if start is None:
            start = self.vp_v
        if not (isfinite(start) and isfinite(stop) and start < stop <= 0):
            raise ValueError("VGS sweep needs finite START < STOP <= 0 V")
        points = []
        intervals = 200
        for index in range(intervals):
            vgs = start + (stop - start) * (index / intervals)
            points.append((vgs, self.drain_current(vgs)))
        # Use stop directly to keep the exact endpoint even for fractional sweeps.
        points.append((stop, self.drain_current(stop)))
        return points

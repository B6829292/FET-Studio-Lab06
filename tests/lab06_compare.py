"""Check the EE02 browser model against the original Lab 05 JFET solver."""
from itertools import product
import json
from math import isclose
from pathlib import Path
import subprocess

from jfet.bias import Circuit, solve_bias
from jfet.model import JFET


def compare():
    cases = [
        dict(idss=i, vp=p, vdd=v, rd=d, rs=s, rg=1000)
        for i, p, v, d, s in product(
            (2, 5, 8, 12), (-2, -4, -6), (3, 6, 8, 12, 15, 24),
            (0.5, 1, 2, 5), (0.1, 0.3, 1, 2, 4)
        )
    ]
    command = """
        const {analyze}=require('./lab06/model.js');
        const batch=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
        console.log(JSON.stringify(batch.map(p=>analyze('EE02', p))));
    """
    proc = subprocess.run(
        ["node", "-e", command], cwd=Path(__file__).resolve().parents[1],
        input=json.dumps(cases), capture_output=True, check=True, text=True,
    )
    for p, actual in zip(cases, json.loads(proc.stdout), strict=True):
        device = JFET(p["idss"], p["vp"])
        circuit = Circuit(p["vdd"], p["rd"], p["rs"])
        expected = solve_bias(device, circuit)
        status = "saturation" if expected.saturated else "region"
        if actual["status"] != status:
            raise AssertionError((p, actual["status"], status))
        if expected.saturated:
            values = [actual["q"][key] for key in ("id", "vgs", "vds")]
            reference = [expected.current_ma, expected.vgs_v, expected.vds_v]
        else:
            if actual["q"] is not None:
                raise AssertionError(("Unexpected Q", p))
            values = [actual["trialVds"], actual["required"]]
            reference = [expected.vds_v, expected.minimum_vds_v]
        if not all(isclose(a, b, abs_tol=1e-10) for a, b in zip(values, reference, strict=True)):
            raise AssertionError((p, values, reference))
    print(f"EE02 matched Lab 05 on {len(cases)} parameter sets.")


if __name__ == "__main__":
    compare()

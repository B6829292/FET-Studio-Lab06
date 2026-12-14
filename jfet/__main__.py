"""Run with python -m jfet. All CLI values use mA, kOhm and V."""
import argparse
import sys
from pathlib import Path

from .model import JFET


def parse_args():
    parser = argparse.ArgumentParser(prog="python -m jfet", description="Lab 05 | N-channel JFET DC analysis")
    commands = parser.add_subparsers(dest="mode", required=True)
    ui = commands.add_parser("ui", help="interactive terminal with live plots")
    ui.add_argument("--no-open", action="store_true", help="save PNG without opening a viewer")
    transfer = commands.add_parser("transfer", help="Shockley curve and optional probe")
    transfer.add_argument("--vgs", type=float, help="probe voltage (V)")
    transfer.add_argument("--sweep", nargs=2, type=float, metavar=("START", "STOP"),
                          default=(None, 0), help="voltage interval (V), default VP to 0")
    bias = commands.add_parser("bias", help="self-bias operating point and region check")
    bias.add_argument("--vdd", type=float, default=15, help="supply in V (15)")
    bias.add_argument("--rd", type=float, default=2, help="drain resistance in kOhm (2)")
    bias.add_argument("--rs", type=float, default=1, help="source resistance in kOhm (1)")
    for sub in (transfer, bias):
        sub.add_argument("--idss", type=float, default=8, help="IDSS in mA (8)")
        sub.add_argument("--vp", type=float, default=-4, help="negative VP in V (-4)")
        output = sub.add_mutually_exclusive_group()
        output.add_argument("--out", type=Path, default=Path("outputs/run.png"),
                            help="PNG destination (default outputs/run.png)")
        output.add_argument("--no-plot", action="store_true", help="print numbers only")
    return parser.parse_args(sys.argv[1:] or ["bias"])


def report_bias(circuit, point):
    print(f"VDD = {circuit.vdd_v:g} V | RD = {circuit.rd_kohm:g} kOhm | "
          f"RS = {circuit.rs_kohm:g} kOhm")
    if point.saturated:
        print("SATURATION | Self-bias Q-point")
        print(f"IDQ = {point.current_ma:.8g} mA | VGSQ = {point.vgs_v:.8g} V | "
              f"VDSQ = {point.vds_v:.8g} V")
        print(f"Required VDS >= {point.minimum_vds_v:.8g} V | Margin = {point.margin_v:+.8g} V")
    else:
        print("WARNING | Saturation model not applicable. No valid Q-point reported.")
        print(f"Required VDS >= {point.minimum_vds_v:.8g} V (VGS - VP)")


def main():
    args = parse_args()
    if args.mode == "ui":
        from .ui import Analyzer
        Analyzer(auto_open=not args.no_open).run()
        return 0
    device = JFET(args.idss, args.vp)
    probe = circuit = point = None
    if args.mode == "transfer":
        points = device.transfer_curve(*args.sweep)
        if args.vgs is not None:
            probe = (args.vgs, device.drain_current(args.vgs))
    else:
        from .bias import Circuit, solve_bias
        circuit = Circuit(args.vdd, args.rd, args.rs)
        point = solve_bias(device, circuit)
        points = device.transfer_curve()

    print(f"IDSS = {device.idss_ma:g} mA | VP = {device.vp_v:g} V")
    print(f"Transfer: {len(points)} samples | VGS = {points[0][0]:g} to {points[-1][0]:g} V")
    if probe:
        state = "CUTOFF" if probe[0] <= device.vp_v else "SHOCKLEY"
        print(f"VGS = {probe[0]:g} V | ID = {probe[1]:.8g} mA | {state}")

    if point:
        report_bias(circuit, point)
    if not args.no_plot:
        from .plot import save_plot
        save_plot(args.out, device, points, probe, circuit, point)
        print(f"Plot: {args.out}")
    return 1 if point and not point.saturated else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, OverflowError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        sys.exit(2)
    except ModuleNotFoundError as error:
        print(f"Missing {error.name}. Run python -m pip install -r requirements.txt "
              "or use python -m jfet bias --no-plot.", file=sys.stderr)
        sys.exit(2)

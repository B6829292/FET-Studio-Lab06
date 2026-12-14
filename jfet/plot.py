"""DC lab figure, generated from the same samples as the command line."""
from matplotlib.figure import Figure
from matplotlib.lines import Line2D
from matplotlib.patches import Rectangle
from matplotlib.ticker import MaxNLocator

NAVY = "#103658"
TEAL = "#08796d"
GREY = "#4a6479"
LINE = "#ccdce5"
AMBER = "#b85316"


def marker(ax, vgs, current):
    ax.vlines(vgs, 0, current, color=NAVY, ls=":", lw=1.2)
    ax.hlines(current, ax.get_xlim()[0], vgs, color=NAVY, ls=":", lw=1.2)
    ax.plot(vgs, current, "o", color=NAVY, mec="white", mew=1.8, ms=11,
            clip_on=False, zorder=5)


def curve(ax, points):
    voltage, current = zip(*points)
    ax.set_axisbelow(True)
    ax.set_xlim(voltage[0], voltage[-1])
    ax.set_ylim(0, (max(current) or 1) * 1.08)
    ax.xaxis.set_major_locator(MaxNLocator(nbins=8))
    ax.yaxis.set_major_locator(MaxNLocator(nbins=9, steps=[1, 2, 2.5, 5, 10]))
    ax.grid(color="#dce7ef", linewidth=.8)
    ax.tick_params(colors=GREY, length=0, pad=8, labelsize=11)
    for spine in ax.spines.values():
        spine.set_color(LINE)
    ax.set_xlabel(r"Gate–source voltage   $V_{GS}$  (V)", color=NAVY, labelpad=10, size=12)
    ax.set_ylabel(r"Drain current   $I_D$  (mA)", color=NAVY, labelpad=10, size=12)
    ax.plot(voltage, current, color=TEAL, lw=3, label="Shockley model", zorder=3, clip_on=False)


def circuit_diagram(fig, circuit):
    """Draw a continuous N-channel, inward gate arrow and common ground."""
    ax = fig.add_axes([.04, .17, .285, .62])
    ax.set(xlim=(0, 100), ylim=(0, 135), aspect="equal")
    ax.axis("off")

    def wire(xs, ys, width=1.8):
        ax.plot(xs, ys, color=NAVY, lw=width, solid_capstyle="round")

    def label(x, y, text, color=NAVY, size=11, align="left"):
        ax.text(x, y, text, color=color, fontsize=size, va="center", ha=align)

    def resistor(x, y):
        ax.add_patch(Rectangle((x-3, y), 6, 16, ec=NAVY, fc="#eef7fa", lw=1.6))

    wire([58, 58], [119, 108])
    wire([58, 58], [92, 40])
    wire([58, 58], [24, 12])
    wire([58, 58], [81, 52], 3.6)
    wire([18, 18, 58], [40, 66, 66])
    wire([18, 18], [12, 24])
    ax.fill([49, 58, 49], [69.5, 66, 62.5], color=NAVY, zorder=3)
    wire([18, 58], [12, 12])
    wire([38, 38], [12, 8])
    for y, half in [(8, 5), (5.6, 3.4), (3.2, 1.7)]:
        wire([38-half, 38+half], [y, y], 1.5)
    for x, y in [(58, 92), (58, 24), (18, 24)]:
        resistor(x, y)
    ax.plot([58, 18, 38], [119, 66, 12], "o", color=TEAL, ms=5.5)
    label(58, 128, rf"$V_{{DD}}$ = {circuit.vdd_v:g} V", TEAL, 12, "center")
    label(65, 100, r"$R_D$" + "\n" + f"{circuit.rd_kohm:g} kΩ")
    label(65, 32, r"$R_S$" + "\n" + f"{circuit.rs_kohm:g} kΩ")
    label(11, 32, r"$R_G$", align="right")
    label(64, 81, "D", GREY, 10)
    label(64, 52, "S", GREY, 10)
    label(64, 66, "N-JFET", TEAL)
    label(12, 66, "G", GREY, 10, "right")
    label(18, 81, r"$I_G \approx 0$", GREY)
    label(18, 73, r"$V_G \approx 0$ V", GREY)
    fig.add_artist(Line2D([.338, .338], [.182, .774], color=LINE))


def show_bias(fig, ax, circuit, point):
    circuit_diagram(fig, circuit)
    # Draw only the visible portion of ID = -VGS / RS.
    left = max(ax.get_xlim()[0], -ax.get_ylim()[1] * circuit.rs_kohm)
    ax.plot([left, 0], [-left / circuit.rs_kohm, 0], ls=(0, (5, 3)),
            lw=2, color=AMBER, label=r"Self-bias   $I_D = -V_{GS}/R_S$")
    if point.saturated:
        check = f"Margin   {point.margin_v:+.5g} V"
        marker(ax, point.vgs_v, point.current_ma)
        ax.annotate("Q", (point.vgs_v, point.current_ma), xytext=(0, 11),
                    textcoords="offset points", ha="center", weight="bold", color=NAVY, size=12)
        status, color, tint = "SATURATION", TEAL, "#eaf6f2"
        readout = (rf"$I_{{DQ}}$ = {point.current_ma:.5g} mA      "
                   rf"$V_{{GSQ}}$ = {point.vgs_v:.5g} V      "
                   rf"$V_{{DSQ}}$ = {point.vds_v:.5g} V")
    else:
        status, color, tint = "WARNING", AMBER, "#fff2e8"
        readout = "Outside the saturation model"
        check = rf"Required   $V_{{DS}} \geq V_{{GS}} - V_P$ = {point.minimum_vds_v:.5g} V"
    fig.add_artist(Rectangle((.05, .033), .9, .093, facecolor=tint, zorder=-1))
    fig.text(.07, .069, status, size=12, weight="bold", color=color)
    fig.text(.255, .069, readout, color=NAVY, size=12)
    fig.text(.93, .069, check, ha="right", color=color, size=12)


def save_plot(path, device, points, probe=None, circuit=None, point=None):
    if path.suffix.lower() != ".png":
        raise ValueError("--out requires a .png filename")
    fig = Figure(figsize=(12, 7), facecolor="white")
    fig.text(.05, .927, "ENG29 2121    /    LAB 05",
             color=TEAL, size=11, weight="bold")
    title = "DC self-bias" if circuit else "Transfer characteristic"
    fig.text(.05, .855, f"N-channel JFET   /   {title}", color=NAVY,
             size=21, weight="bold")
    fig.text(.95, .862, rf"$I_{{DSS}}$ = {device.idss_ma:g} mA      $V_P$ = {device.vp_v:g} V",
             color=GREY, size=13, ha="right")
    fig.add_artist(Line2D([.05, .95], [.812, .812], color=LINE))
    left = .43 if circuit else .115
    ax = fig.add_axes([left, .255, .94 - left, .455])
    curve(ax, points)
    if circuit:
        show_bias(fig, ax, circuit, point)
    else:
        show_transfer(fig, ax, points, probe)
    ax.legend(frameon=False, loc="lower left", bbox_to_anchor=(0, 1.055),
              fontsize=10.5, labelcolor=NAVY, ncols=3, borderaxespad=0,
              borderpad=0, handlelength=2, columnspacing=1.25)
    path.parent.mkdir(exist_ok=True, parents=True)
    fig.savefig(path, dpi=130, format="png")


def show_transfer(fig, ax, points, probe):
    if probe and points[0][0] <= probe[0] <= points[-1][0]:
        marker(ax, *probe)
    fig.add_artist(Rectangle((.05, .035), .9, .085, facecolor="#eaf6f2", zorder=-1))
    fig.text(.075, .069, r"$I_D = I_{DSS}(1 - V_{GS}/V_P)^2$   ·   $V_P \leq V_{GS} \leq 0$",
             color=TEAL, size=13)
    summary = (rf"$V_{{GS}}$ = {probe[0]:g} V      $I_D$ = {probe[1]:.6g} mA"
               if probe else f"{len(points)} samples   /   Saturation assumed above cutoff")
    fig.text(.925, .069, summary, ha="right", size=12, color=NAVY)

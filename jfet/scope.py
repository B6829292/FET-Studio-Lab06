"""Compact terminal plot of the lab's Transfer samples and self-bias line."""
from rich.text import Text
from textual.widgets import Static

MINT = "#57f3c3"
AMBER = "#ffb65b"
INK = "#e2f1fa"
DIM = "#96b5ca"
GRID = "#29445b"
DOT = ((1, 2, 4, 64), (8, 16, 32, 128))  # Unicode Braille, columns left to right


def trace(values, rows, top):
    """Rasterize to 2×4 dots per terminal cell, connecting adjacent samples."""
    cells = {}
    previous = None
    for x, value in enumerate(values):
        y = round((1 - min(2, value / top)) * (rows * 4 - 1))
        if previous is None:
            previous = y
        for pixel in range(max(0, min(y, previous)), min(rows * 4, max(y, previous) + 1)):
            key = (x // 2, pixel // 4)
            cells[key] = cells.get(key, 0) | DOT[x % 2][pixel % 4]
        previous = y
    return cells


class Scope(Static):
    """Plot the same physical quantities as the exported PNG, in terminal cells."""

    def render(self):
        result = self.app.calculation
        if result is None:
            return Text("Check the highlighted input to resume.", style=DIM)

        columns = self.content_size.width - 9
        rows = self.content_size.height - 2
        if columns < 16 or rows < 4:
            return Text("Increase terminal size to see the plot.", style=DIM)

        samples = result.points
        start, end = samples[0][0], samples[-1][0]
        top = samples[-1][1] or result.device.idss_ma
        # Interpolate between the 201 model samples so that the plot fills the window.
        values = []
        for i in range(columns * 2):
            pos = i / (columns * 2 - 1) * (len(samples) - 1)
            a = min(int(pos), len(samples) - 2)
            first, last = samples[a][1], samples[a + 1][1]
            values.append(first + (last - first) * (pos - a))
        curve = trace(values, rows, top)
        bias = {}
        if result.circuit:
            rs = result.circuit.rs_kohm
            bias = trace((-(start + (end-start)*i/(len(values)-1))/rs
                          for i in range(len(values))), rows, top)

        mx = my = -1
        if result.marker:
            vgs, current = result.marker
            if start <= vgs <= end:
                mx = round((vgs-start) / (end-start) * (2*columns-1)) // 2
                my = round((1 - current/top) * (4*rows-1)) // 4

        graph = Text(no_wrap=True)
        divisions = 4 if rows >= 9 else 2
        ticks = {round(i*(rows-1)/divisions): top*(1-i/divisions) for i in range(divisions+1)}
        if 0 < my < rows-1:
            ticks[my] = current
        for y in range(rows):
            tick = f"{ticks[y]:.3g}" if y in ticks else ""
            if len(tick) > 7:
                tick = f"{ticks[y]:.0e}"
            graph.append(f"{tick:>7} ", "#b8c7ff" if y == my else DIM)
            graph.append("│", GRID)
            for x in range(columns):
                cell = (x, y)
                if cell == (mx, my):
                    graph.append("●", f"bold {INK} on #5063ad")
                elif cell in curve:
                    graph.append(chr(0x2800 + curve[cell]), f"bold {MINT}")
                elif cell in bias:
                    graph.append(chr(0x2800 + bias[cell]), AMBER)
                elif x == mx and y > my:
                    graph.append("┊", DIM)
                elif y == my and x < mx:
                    graph.append("┄", DIM)
                elif y in ticks and x % 3 == 0:
                    graph.append("·", GRID)
                else:
                    graph.append(" ")
            graph.append("\n")
        graph.append("        └" + "─"*columns + "\n", GRID)
        left, right = f"{start:.4g}", f"{end:.4g}"
        space = columns - len(left) - len(right)
        label = "VGS (V)" if space >= 9 else ""
        axis = list(left + label.center(max(0, space)) + right)
        if columns >= 48:
            for index in (1, 3):
                value = f"{start + (end-start)*(index/4):.4g}"
                pos = index * columns // 4 - len(value) // 2
                if not "".join(axis[pos:pos+len(value)]).strip():
                    axis[pos:pos+len(value)] = value
        graph.append(" "*9 + "".join(axis), DIM)
        return graph

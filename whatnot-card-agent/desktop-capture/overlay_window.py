import tkinter as tk


class OverlayWindow:
    """A small always-on-top, borderless window showing the latest result."""

    def __init__(self):
        self.root = tk.Tk()
        self.root.overrideredirect(True)
        self.root.attributes("-topmost", True)
        self.root.attributes("-alpha", 0.92)
        self.root.configure(bg="#141414")
        self.root.geometry("280x160+40+40")

        self.vars = {
            "card": tk.StringVar(value="—"),
            "bid": tk.StringVar(value="—"),
            "market": tk.StringVar(value="—"),
            "max": tk.StringVar(value="—"),
            "note": tk.StringVar(value="Waiting for first scan..."),
        }

        self._row("Card", self.vars["card"])
        self._row("Current bid", self.vars["bid"])
        self._row("Market est.", self.vars["market"])
        self._row("Suggested max", self.vars["max"], highlight=True)

        note = tk.Label(self.root, textvariable=self.vars["note"], fg="#999999", bg="#141414",
                         font=("Helvetica", 8), wraplength=260, justify="left")
        note.pack(fill=tk.X, padx=10, pady=(6, 8))

        # Let the user drag the borderless window around.
        self.root.bind("<ButtonPress-1>", self._start_move)
        self.root.bind("<B1-Motion>", self._do_move)

    def _row(self, label, var, highlight=False):
        frame = tk.Frame(self.root, bg="#141414")
        frame.pack(fill=tk.X, padx=10, pady=2)
        color = "#7CFC9B" if highlight else "#ffffff"
        tk.Label(frame, text=label, fg="#999999", bg="#141414", font=("Helvetica", 10)).pack(side=tk.LEFT)
        tk.Label(frame, textvariable=var, fg=color, bg="#141414", font=("Helvetica", 10, "bold")).pack(side=tk.RIGHT)

    def _start_move(self, event):
        self._drag = (event.x, event.y)

    def _do_move(self, event):
        x = self.root.winfo_x() + event.x - self._drag[0]
        y = self.root.winfo_y() + event.y - self._drag[1]
        self.root.geometry(f"+{x}+{y}")

    def update_result(self, data: dict):
        card = data.get("card", {})
        market = data.get("market_price", {})
        rec = data.get("recommendation", {})

        self.vars["card"].set(f"{card.get('name')} ({card.get('set_name')})" if card.get("matched") else "Not recognized")
        bid = data.get("current_bid")
        self.vars["bid"].set(f"${bid:.2f}" if bid is not None else "—")
        estimate = market.get("estimate")
        self.vars["market"].set(f"${estimate:.2f}" if estimate is not None else "—")
        max_bid = rec.get("max_bid")
        self.vars["max"].set(f"${max_bid:.2f}" if max_bid is not None else "—")
        self.vars["note"].set(market.get("note") or "")

    def tick(self, interval_ms: int, callback):
        """Schedule `callback()` on the Tk event loop every interval_ms."""

        def _run():
            callback()
            self.root.after(interval_ms, _run)

        self.root.after(100, _run)

    def run(self):
        self.root.mainloop()

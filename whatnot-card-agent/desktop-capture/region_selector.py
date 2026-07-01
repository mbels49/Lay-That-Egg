"""Drag a rectangle over whatever is showing the auction (a mirrored phone
screen, a browser window, OBS preview, whatever) to pick the capture region.
"""

import tkinter as tk


def select_region() -> tuple[int, int, int, int]:
    """Returns (left, top, width, height) in screen pixels."""
    root = tk.Tk()
    root.attributes("-fullscreen", True)
    root.attributes("-alpha", 0.3)
    root.configure(bg="black")
    root.attributes("-topmost", True)

    canvas = tk.Canvas(root, cursor="cross", bg="black")
    canvas.pack(fill=tk.BOTH, expand=True)

    start = {}
    rect_id = {}
    result: dict = {}

    def on_press(event):
        start["x"], start["y"] = event.x, event.y
        rect_id["id"] = canvas.create_rectangle(event.x, event.y, event.x, event.y, outline="red", width=2)

    def on_drag(event):
        if "id" in rect_id:
            canvas.coords(rect_id["id"], start["x"], start["y"], event.x, event.y)

    def on_release(event):
        x0, y0 = start["x"], start["y"]
        x1, y1 = event.x, event.y
        left, top = min(x0, x1), min(y0, y1)
        width, height = abs(x1 - x0), abs(y1 - y0)
        result["region"] = (left, top, width, height)
        root.destroy()

    canvas.bind("<ButtonPress-1>", on_press)
    canvas.bind("<B1-Motion>", on_drag)
    canvas.bind("<ButtonRelease-1>", on_release)

    label = tk.Label(root, text="Drag a box around the listing title / bid area, then release.",
                      fg="white", bg="black", font=("Helvetica", 14))
    label.place(relx=0.5, rely=0.05, anchor="n")

    root.mainloop()

    if "region" not in result or result["region"][2] == 0 or result["region"][3] == 0:
        raise RuntimeError("No region selected")
    return result["region"]

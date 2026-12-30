# File: planet_card.py 
# Program: GalaxyHop 
# Author: Bernadette Burks 
# Created: 5-17-2026 
# Description: Planet Card Logic for the GalaxyHop Dashboard 

# Reusable GUI component

import tkinter as tk

from numpy.char import title

def create_planet_card(parent, body_data):
        frame = tk.Frame(
        parent,
        bg="white",
        borderwidth=1,
        relief="solid"
    )

        title = tk.Label(
        frame,
        text=body_data["display_name"]
    )

        title.pack()

        frame.pack(pady=10)
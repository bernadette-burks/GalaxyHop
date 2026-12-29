# File: main.py 
# Program: GalaxyHop 
# Author: Bernadette Burks 
# Created: 5-17-2026 
# Description: Web dashboard entry point for the GalaxyHop Dashboard

# Import the run function from the server module to start the web server
from src.web.server import run

# If the script is run directly, call the run function to start the server
if __name__ == "__main__":
    run()

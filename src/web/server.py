# File: server.py 
# Program: GalaxyHop 
# Author: Bernadette Burks 
# Created: 5-17-2026 
# Description: Server and API endpoints for the GalaxyHop Dashboard 

# Import necessary modules for HTTP server functionality, file handling, and URL parsing
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen
import json
import os

# Define the root directory of the project and the web root directory for serving static files
ROOT = Path(__file__).resolve().parents[2]
WEB_ROOT = ROOT / "src" / "web"

# Define a custom HTTP request handler class that extends SimpleHTTPRequestHandler
class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_ROOT), **kwargs)
    # Override the do_GET method to handle GET requests for various API endpoints and static assets
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/bodies":
            self.send_json(load_bodies())
            return
        if parsed.path in ("/api/nasa/apod", "/api/nasa/rover"):
            self.proxy_nasa(parsed.path, parse_qs(parsed.query))
            return
        if parsed.path == "/api/nasa/images":
            query = parse_qs(parsed.query).get("q", ["planet"])[0]
            url = "https://images-api.nasa.gov/search?" + urlencode({"q": query, "media_type": "image", "page_size": 12})
            try:
                with urlopen(Request(url, headers={"User-Agent": "GalaxyHop/1.0"}), timeout=12) as response:
                    self.send_json(json.loads(response.read().decode("utf-8")))
            except (HTTPError, URLError, TimeoutError, json.JSONDecodeError) as exc:
                self.send_json({"error": "NASA image library is unavailable right now", "detail": str(exc)}, 502)
            return
        if parsed.path.startswith("/assets/"):
            asset = (ROOT / "src" / parsed.path.lstrip("/")).resolve()
            if ROOT.resolve() in asset.parents and asset.is_file():
                self.path = "/" + asset.relative_to(WEB_ROOT).as_posix() if WEB_ROOT in asset.parents else parsed.path
                # Assets are served explicitly because they live beside the app source.
                self.send_asset(asset)
                return
        if parsed.path == "/":
            self.path = "/index.html"
        return super().do_GET()
    # Define a method to send static assets with appropriate headers
    def send_asset(self, path):
        import mimetypes
        body = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mimetypes.guess_type(path.name)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    # Define a method to send JSON responses with appropriate headers and status codes
    def send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
    # Define a method to proxy requests to the NASA API, handling different endpoints and query parameters
    def proxy_nasa(self, path, query):
        key = query.get("api_key", [os.environ.get("NASA_API_KEY", "DEMO_KEY")])[0]
        if path.endswith("apod"):
            params = {"api_key": key}
            url = "https://api.nasa.gov/planetary/apod?" + urlencode(params)
        else:
            rover = query.get("rover", ["curiosity"])[0]
            params = {"api_key": key, "sol": query.get("sol", ["1000"])[0]}
            url = f"https://api.nasa.gov/mars-photos/api/v1/rovers/{rover}/photos?" + urlencode(params)
        try:
            with urlopen(Request(url, headers={"User-Agent": "GalaxyHop/1.0"}), timeout=12) as response:
                data = json.loads(response.read().decode("utf-8"))
            self.send_json(data)
        except (HTTPError, URLError, TimeoutError, json.JSONDecodeError) as exc:
            self.send_json({"error": "NASA API is unavailable right now", "detail": str(exc)}, 502)

# Define a function to load celestial body data, combining source data with additional educational reference values
def load_bodies():
    # Supplied gravity and temperature values stay the source of truth. The
    # extra fields are concise educational reference values for the dashboard.
    from src.data.planets import CELESTIAL_BODIES
    # Define a dictionary of extra educational reference values for each celestial body
    extras = {
        "mercury": ("88 days", "Very high", "Trace exosphere", "0%", "One solar day on Mercury lasts 176 Earth days."),
        "venus": ("225 days", "Extreme", "Carbon dioxide", "0%", "Venus spins backwards and has a day longer than its year."),
        "earth": ("365 days", "Moderate", "Nitrogen + oxygen", "100%", "Earth is the only world known to host life."),
        "mars": ("687 days", "High", "Mostly carbon dioxide", "12%", "Olympus Mons is the tallest volcano in the solar system."),
        "jupiter": ("11.9 years", "Extreme", "Hydrogen + helium", "0%", "Jupiter has a faint ring system and dozens of moons."),
        "saturn": ("29.4 years", "Extreme", "Hydrogen + helium", "0%", "Saturn's rings are mostly water ice and rock."),
        "uranus": ("84 years", "Very high", "Hydrogen + methane", "0%", "Uranus rotates on its side relative to its orbit."),
        "neptune": ("165 years", "Very high", "Hydrogen + methane", "0%", "Neptune has supersonic winds in its atmosphere."),
        "pluto": ("248 years", "High", "Thin nitrogen", "0%", "Pluto and its moon Charon orbit a shared point in space."),
        "moon": ("27.3 days", "High", "None", "0%", "The Moon is slowly moving away from Earth."),
        "hyperion": ("21.3 days", "High", "None", "0%", "Hyperion tumbles chaotically instead of rotating steadily."),
    }
    result = {}
    for key, body in CELESTIAL_BODIES.items():
        e = extras.get(key, ("Varies", "Unknown", body["environment"]["atmosphere"], "0%", body["fun_fact"]))
        result[key] = {
            "id": key,
            "name": body["display_name"],
            "category": body["category"],
            "gravity": body["physics"]["gravity"],
            "temperature": body["environment"]["temperature"],
            "atmosphere": e[2],
            "radiation": e[1],
            "dayLength": e[0],
            "survivability": e[3],
            "fact": e[4],
            "model": "/assets/3d/hyperion.glb" if key == "hyperion" else None,
            "image": "/assets/images/hyperion.jpg" if key == "hyperion" else None,
        }
    return result

# Define the main function to run the HTTP server, listening on a specified port and handling requests using the custom Handler class
def run():
    port = int(os.environ.get("GALAXYHOP_PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"GalaxyHop is ready at http://127.0.0.1:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nGalaxyHop closed.")
    finally:
        server.server_close()

# If the script is run directly, call the run function to start the server
if __name__ == "__main__":
    run()

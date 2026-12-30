# File: streamlit_app.py 
# Program: GalaxyHop 
# Author: Bernadette Burks 
# Created: 5-17-2026 
# Description: Windowing framework for the GalaxyHop Dashboard

"""Streamlit launcher that presents the existing GalaxyHop dashboard full-bleed."""

from __future__ import annotations

import base64
import json
from pathlib import Path
import re

import streamlit as st

from src.web.server import load_bodies


ROOT = Path(__file__).resolve().parent
WEB = ROOT / "src" / "web"
MODEL = ROOT / "src" / "assets" / "3d" / "hyperion.glb"


@st.cache_data(show_spinner=False)
def dashboard_document() -> str:
    source = (WEB / "index.html").read_text(encoding="utf-8")
    styles = (WEB / "styles.css").read_text(encoding="utf-8")
    script = (WEB / "app.js").read_text(encoding="utf-8")
    body = re.search(r"<body[^>]*>(.*?)</body>", source, re.IGNORECASE | re.DOTALL).group(1)
    import_map = re.search(r'<script\b[^>]*type="importmap"[^>]*>(.*?)</script>', source, re.IGNORECASE | re.DOTALL).group(1)

    catalog = load_bodies()
    encoded_model = base64.b64encode(MODEL.read_bytes()).decode("ascii")
    catalog["hyperion"]["model"] = "data:model/gltf-binary;base64," + encoded_model
    script = "window.GALAXYHOP_STREAMLIT=true;window.GALAXYHOP_BODIES=" + json.dumps(catalog, separators=(",", ":")) + ";\n" + script
    return f'''<!doctype html><html><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <script type="importmap">{import_map}</script><style>{styles}</style>
    <style>html,body{{margin:0!important;padding:0!important;overflow-x:hidden;background:#101012!important}}</style>
    </head><body>{body}<script type="module">{script}</script></body></html>'''


st.set_page_config(page_title="GalaxyHop · Mission Control", page_icon="💫", layout="wide", initial_sidebar_state="collapsed")
st.markdown(
    """<style>
    .stApp,.stMain,.stMainBlockContainer{background:#101012!important}
    .stAppHeader,footer,#MainMenu,[data-testid="stToolbar"],[data-testid="stDecoration"]{display:none!important}
    [data-testid="stMainBlockContainer"]{max-width:none!important;padding:0!important}
    iframe{border:0!important;box-shadow:none!important;display:block}
    </style>""",
    unsafe_allow_html=True,
)
st.iframe(dashboard_document(), width="stretch", height=930, alt="GalaxyHop interactive solar system dashboard")

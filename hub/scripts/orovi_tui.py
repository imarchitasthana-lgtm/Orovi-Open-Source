#!/usr/bin/env python3
"""Orovi TUI — terminal UI dashboard using Textual (optional dependency).

Usage: python -m scripts.orovi_tui  OR  orovi tui

Panels:
    1: Overview (hub, model, storage, sync, tokens)
    2: Briefing (morning/evening, scrollable)
    3: Agents (focus status, proposals with approve/dismiss)
    4: Capture (voice/text/file/link quick actions)
    5: Graph (navigate entities with search)
    6: Integrations (status, sync progress, quick actions)
    l: Logs (unified log stream)
    :: Command palette (fuzzy find any hub API)
"""

from __future__ import annotations

import sys

# Check if textual is available (optional)
try:
    from textual.app import App, ComposeResult
    from textual.widgets import Header, Footer, Static, DataTable, Input, Button
    from textual.containers import VerticalScroll, Horizontal
    from textual import work
    HAS_TEXTUAL = True
except ImportError:
    HAS_TEXTUAL = False


class OroviTUIApp(App):
    """Main TUI dashboard."""

    CSS = """
    Screen { align: center middle; }
    .panel { padding: 1; border: solid green; }
    .panel-title { text-style: bold underline; }
    """

    BINDINGS = [
        ("1", "show_overview", "Overview"),
        ("2", "show_briefing", "Briefing"),
        ("3", "show_agents", "Focus"),
        ("4", "show_capture", "Capture"),
        ("5", "show_graph", "Graph"),
        ("6", "show_integrations", "Integrations"),
        ("l", "show_logs", "Logs"),
        (":", "command_palette", "Commands"),
        ("q", "quit", "Quit"),
    ]

    def compose(self) -> ComposeResult:
        yield Header(show_clock=True)
        yield Static("=== Orovi TUI Dashboard ===", id="header")
        with VerticalScroll(id="main-panel"):
            yield Static("Overview — press 1-6 for panels, : for commands", id="content")
        yield Footer()

    def on_key(self, event) -> None:
        if event.key in ("1", "2", "3", "4", "5", "6", "l", ":"):
            self.update_content(event.key)

    def update_content(self, panel_key: str) -> None:
        content = self.query_one("#content", Static)
        panels = {
            "1": "Overview — Hub status, model, storage, sync, token budget",
            "2": "Briefing — Morning/evening briefing content (scrollable)",
            "3": "Agents — Planner, Researcher, Coder, Health, Finance (approve/dismiss proposals)",
            "4": "Capture — Voice (v) / Text (t) / File (f) / Link (l)",
            "5": "Graph — Knowledge graph explorer (search: /, navigate: arrows, detail: enter)",
            "6": "Integrations — Connection status + sync progress + quick actions",
            "l": "Logs — Unified log stream (filterable)",
            ":": "Command Palette — Any hub API call (fuzzy search)",
        }
        content.update(panels.get(panel_key, "Unknown panel"))


def main():
    if not HAS_TEXTUAL:
        print("Textual not installed. To install: pip install textual")
        print("TUI unavailable — use 'orovi status --watch' for CLI monitoring")
        return 1
    app = OroviTUIApp()
    app.run()
    return 0


if __name__ == "__main__":
    sys.exit(main())

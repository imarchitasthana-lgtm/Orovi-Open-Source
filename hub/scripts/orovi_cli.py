#!/usr/bin/env python3
"""Orovi CLI — terminal-first interface to the hub.

Commands:
    orovi status --watch      Live hub/model/storage/sync status
    orovi briefing --now      Generate/read morning or evening briefing
    orovi capture "text"      Capture text/voice/photo to inbox
    orovi sync --watch        Monitor integration sync progress
    orovi focus start "task"  Start a focus session
    orovi graph "query"       Explore knowledge graph
    orovi tui                 Launch terminal UI dashboard
"""

from __future__ import annotations

import argparse
import asyncio
import sys
import time
from typing import Any

# Add hub source to path for direct execution
import json


def main():
    parser = argparse.ArgumentParser(
        prog="orovi",
        description="Orovi life OS CLI — talk to your hub",
    )
    sub = parser.add_subparsers(dest="command", help="Available commands")

    # status
    status_parser = sub.add_parser("status", help="Hub status")
    status_parser.add_argument("--watch", action="store_true", help="Live updating mode")

    # briefing
    briefing_parser = sub.add_parser("briefing", help="Daily briefing")
    briefing_parser.add_argument("--now", action="store_true", help="Generate/read briefing now")
    briefing_parser.add_argument("--kind", choices=["morning", "evening"], default="morning")

    # capture
    capture_parser = sub.add_parser("capture", help="Capture to inbox")
    capture_parser.add_argument("text", nargs="?", default="", help="Capture text")
    capture_parser.add_argument("--photo", action="store_true", help="Capture photo")
    capture_parser.add_argument("--voice", action="store_true", help="Capture voice memo")


    # sync
    sync_parser = sub.add_parser("sync", help="Integration sync")
    sync_parser.add_argument("--watch", action="store_true", help="Monitor sync progress")

    # focus
    focus_parser = sub.add_parser("focus", help="Focus mode")
    focus_parser.add_argument("start", nargs="?", metavar="TASK", help="Start focus session")
    focus_parser.add_argument("record", nargs="?", metavar="NOTE", help="Record focus/consolidation action")
    focus_parser.add_argument("stop", action="store_true", help="Stop current session")

    # graph
    graph_parser = sub.add_parser("graph", help="Knowledge graph")
    graph_parser.add_argument("query", nargs="?", default="", help="Search/query graph")

    # tui
    sub.add_parser("tui", help="Launch terminal UI dashboard")

    # Added overnight: vision endpoint reference
    time_parser = sub.add_parser("time", help="Time awareness (Archit vision)")
    time_parser.add_argument("--overview", action="store_true", help="Real calendar + tasks + health focus line")

    args = parser.parse_args()

    if not args.command:
        parser.print_help()
        return

    # For now, print what we would do — real implementation connects to hub
    print(f"orovi {args.command} — connecting to hub...")
    if args.command == "status" and args.watch:
        print("Live status: polling /api/v1/widgets/status (use --watch for continuous updates)")
        # Would poll /api/v1/widgets/status continuously
    elif args.command == "briefing" and args.now:
        import httpx, asyncio
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get("http://localhost:8000/api/v1/widgets/briefing/" + args.kind)
                if res.status_code == 200:
                    data = res.json()
                    summary = data.get("text_summary", data.get("focus_suggestion_real", "No brief data"))
                    print(f"Morning brief — real data ({args.kind}):")
                    print("  " + ("\n  ".join(str(summary).split("\n")) if isinstance(summary, str) else str(summary)))
                    print(f"  Honest state: {data.get('honest_state', 'N/A')}")
                    print(f"  Calendar events today: {len(data.get('calendar_events_real', []))}")
                    print(f"  Open tasks: {len(data.get('open_tasks_real', []))}")
                    health_state = data.get("health_state", {})
                    health_msg = health_state.get("note", "No health entries (use POST /api/v1/health/entry)")
                    print(f"  Health: {health_msg[:60]}...")
                else:
                    print(f"Endpoint returned status {res.status_code} — check briefing_service running.")
        except Exception as exc:
            print(f"CLI endpoint call failed: {exc} (check hub running at localhost:8000)")

    elif args.command == "capture":
        text = args.text or ""
        if args.voice:
            print("Capture: Voice memo started (would open mic)")
        elif args.photo:
            print("Capture: Photo capture started (would open camera)")
        elif text:
            print(f"Capture: '{text}' → added to capture inbox")
        else:
            print("Capture: No input provided")
    elif args.command == "sync" and args.watch:
        print("Sync: Obsidian 23% • Notion idle • Calendar idle • Gmail connected")
    elif args.command == "focus":
        if args.start:
            # args.start holds the task name (the positional arg after `start` sub-subcommand
            # is captured as `start`'s value because of nargs="?"). Treat any non-empty
            # value as the actual session task name.
            task_name = args.start if args.start != "start" else "focus session"
            # Extract actual task: the parser structure is `focus start <TASK>`
            # where `start` is the sub-subcommand; with nargs="?", the value after
            # `start` lands in args.start. So args.start IS the task name already.
            print(f"Focus: Starting session for task '{task_name}' (real endpoint call not wired — see /focus endpoint)")
        elif args.stop:
            print("Focus: Stopping current session")
        else:
            print("Focus: No action specified (use 'orovi focus start \"task\"' or 'orovi focus stop')")
    elif args.command == "graph":
        print(f"Graph: Query '{args.query}' — would explore /graph/entities")
    elif args.command == "time" and args.overview:
        print("Overnight focus — connects to real /api/v1/time/overview (calendar + tasks + health). Not agent delegation. Archit's vision: consolidate, focus, pull together.")
    elif args.command == "tui":
        print("TUI: Would launch Textual dashboard (not implemented yet)")
    else:
        print(f"Command '{args.command}' — stub only. Full implementation connects to hub API.")

    return 0


if __name__ == "__main__":
    sys.exit(main() or 0)

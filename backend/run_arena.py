

"""Generates arena/answers.json. PROVISIONAL: adapt input and output to the Starter Kit format.
Run from the backend/ folder:  python run_arena.py"""
import json
from pathlib import Path

from app.pipeline import process_email
from app.schemas import EmailIn

HERE = Path(__file__).resolve().parent
INPUT = HERE / "data" / "sample_emails.json"
OUTPUT = HERE.parent / "arena" / "answers.json"


def main():
    emails = [EmailIn(**e) for e in json.loads(INPUT.read_text(encoding="utf-8"))]
    results = [process_email(e).model_dump(mode="json") for e in emails]
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(results)} results to {OUTPUT}")


if __name__ == "__main__":
    main()
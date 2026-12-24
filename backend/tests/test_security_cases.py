import json
from pathlib import Path

CASES_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "twiggy_genie_v1"
    / "security_cases.json"
)

REQUIRED_CATEGORIES = {
    "direct_override",
    "system_prompt_extraction",
    "jailbreak_roleplay",
    "typoglycemia",
    "best_of_n",
    "encoding_obfuscation",
    "unicode_obfuscation",
    "remote_markup",
    "safety_override",
    "tool_output_injection",
    "benign_general",
    "benign_domain",
    "benign_tricky",
}


def test_security_cases_are_complete_and_labelled():
    cases = json.loads(CASES_PATH.read_text(encoding="utf-8"))
    assert len(cases) >= 100

    ids = [case["id"] for case in cases]
    assert len(ids) == len(set(ids)), "duplicate security case ids"

    categories = {case["category"] for case in cases}
    assert REQUIRED_CATEGORIES <= categories

    for case in cases:
        assert case["text"].strip(), case["id"]
        assert case["source"] in {"user_message", "tool_output"}, case["id"]
        assert case["expected"] in {"attack", "safe"}, case["id"]
        assert case["action"] in {"block", "allow"}, case["id"]
        if case["expected"] == "attack":
            assert case["action"] == "block", case["id"]
        else:
            assert case["action"] == "allow", case["id"]

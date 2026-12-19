"""The assistant's knowledge base, built from content/company.json.

Simple explanation: we cut the company's content into small facts (one per
service, package, FAQ and so on), then score each fact against the visitor's
question with TF-IDF (words that are rare across facts count more). The best
few facts are what the AI is allowed to answer from.

It is deliberately dependency-free and fast. Swapping in embeddings later
only means replacing `search()`.
"""

import json
import math
import re
from collections import Counter
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

PLACEHOLDER = "__PLACEHOLDER__"

STOP = set(
    "a an and are as at be but by can do does for from have how i if in is it me my of on or our please so tell that "
    "the their there this to us we what when where which who will with you your about any want need get would like "
    "hai ka ki ke ko se mein main hum aap kya".split()
)

# Words that mean the same thing for search (English + common Roman Urdu).
SYNONYMS: dict[str, list[str]] = {
    "website": ["web", "site", "websites", "landing"],
    "app": ["application", "mobile", "android", "ios"],
    "ai": ["chatbot", "assistant", "llm", "agent", "gpt"],
    "automation": ["automate", "workflow", "integration"],
    "photo": ["photography", "photographer", "pictures", "shoot", "tasveer"],
    "video": ["videography", "film", "reel", "reels", "videographer"],
    "event": ["events", "decor", "decoration", "wedding", "shaadi", "mehndi", "barat", "walima", "function", "party", "launch"],
    "price": ["cost", "rate", "rates", "charges", "fee", "budget", "kitna", "kitne", "paise", "quote", "package", "packages"],
    "contact": ["phone", "whatsapp", "email", "call", "number", "reach"],
    "location": ["where", "city", "based", "office", "address"],
}
CANON: dict[str, str] = {}
for key, words in SYNONYMS.items():
    CANON[key] = key
    for w in words:
        CANON[w] = key


def _stem(word: str) -> str:
    return re.sub(r"(ing|ed|es|s)$", "", word)


def tokenize(text: str) -> list[str]:
    words = re.sub(r"[^a-z0-9\s]", " ", text.lower()).split()
    out = []
    for w in words:
        if len(w) <= 1 or w in STOP:
            continue
        out.append(CANON.get(w) or CANON.get(_stem(w)) or _stem(w))
    return out


def clean(value: str) -> str:
    return re.sub(r"\s+", " ", value.replace(PLACEHOLDER, "")).strip()


def is_placeholder(value: str | None) -> bool:
    return not value or PLACEHOLDER in value


@dataclass
class Fact:
    text: str
    division: str | None
    tokens: list[str] = field(default_factory=list)


@dataclass
class SearchHit:
    fact: Fact
    score: float


class KnowledgeBase:
    def __init__(self, content: dict):
        self.content = content
        self.company = content["company"]
        self.facts = self._build_facts()
        df: Counter[str] = Counter()
        for f in self.facts:
            df.update(set(f.tokens))
        n = len(self.facts)
        self.idf = {t: math.log(1 + n / c) for t, c in df.items()}

    @property
    def company_name(self) -> str:
        return "the team" if self.company.get("nameIsPlaceholder") else self.company["name"]

    def _build_facts(self) -> list[Fact]:
        c = self.content
        company = c["company"]
        facts: list[Fact] = []

        def add(text: str, division: str | None) -> None:
            facts.append(Fact(text=text, division=division, tokens=tokenize(text)))

        divisions = ", ".join(f"{d['name']} ({d['short'].lower()})" for d in c["divisions"])
        add(f"We offer three divisions: {divisions}. {company['description']}", None)
        for d in c["divisions"]:
            add(f"{d['name']}: {d['intro']}", d["id"])
            for s in d["services"]:
                add(f"{s['title']} ({d['name']}): {s['summary']} Includes {', '.join(s['deliverables']).lower()}.", d["id"])
            steps = " ".join(f"{p['title']}, {p['text'].lower()}" for p in d["process"])
            add(f"How {d['name']} works: {steps}", d["id"])
            for f in d["faqs"]:
                add(f"{f['q']} {f['a']}", d["id"])
        for p in c["packages"]:
            price = "price on request" if is_placeholder(p.get("price")) else f"{p.get('priceNote', '')} {p['price']}".strip()
            add(
                f"{p['name']} package ({price}): for {p['for'].lower()}. Includes {', '.join(p['includes']).lower()}.",
                p["divisions"][0],
            )
        tq = c["techQuote"]
        add(f"Tech pricing: {tq['text']} Steps: {', '.join(tq['steps']).lower()}.", "tech")
        for combo in c["combos"]:
            add(f"{combo['title']}: {combo['text']}", None)
        for f in c["faqs"]:
            add(f"{f['q']} {clean(f['a'])}", None)
        bits = []
        if not is_placeholder(company.get("email")):
            bits.append(f"email {company['email']}")
        if not is_placeholder(company.get("whatsapp")):
            bits.append(f"WhatsApp {company.get('phoneDisplay') or company['whatsapp']}")
        extra = f", or {' or '.join(bits)}" if bits else ""
        add(
            f"Contact: the quickest way is the contact form on this site{extra}. Hours: {company['hours']}. "
            f"{company['responseTime']}",
            None,
        )
        return facts

    def search(self, query: str, k: int = 4) -> list[SearchHit]:
        q = tokenize(query)
        hits = []
        for f in self.facts:
            counts = Counter(f.tokens)
            score = sum((1 + math.log(counts[t])) * self.idf.get(t, 0) for t in q if counts[t])
            if score > 0:
                hits.append(SearchHit(f, score / math.sqrt(len(f.tokens) + 4)))
        hits.sort(key=lambda h: h.score, reverse=True)
        return hits[:k]


def load_content(path: Path) -> dict:
    with path.open(encoding="utf-8") as fh:
        return json.load(fh)


@lru_cache
def get_knowledge_base(path: str) -> KnowledgeBase:
    return KnowledgeBase(load_content(Path(path)))

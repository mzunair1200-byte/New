from app.core.config import get_settings
from app.services.knowledge import get_knowledge_base, tokenize


def test_synonyms_and_roman_urdu():
    assert "event" in tokenize("Shaadi decoration")
    assert "price" in tokenize("kitne ka package")
    assert "photo" in tokenize("photographer")


def test_search_finds_relevant_fact():
    kb = get_knowledge_base(str(get_settings().content_path))
    top = kb.search("automate my invoices workflow")[0]
    assert top.fact.division == "tech"
    assert "automat" in top.fact.text.lower()


def test_placeholder_prices_are_not_invented():
    kb = get_knowledge_base(str(get_settings().content_path))
    package_facts = [f.text for f in kb.facts if "package (" in f.text]
    assert package_facts and all("price on request" in t for t in package_facts)

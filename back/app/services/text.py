import unicodedata


def clean_text(text: str) -> str:
    """Supprime les espaces en début/fin et réduit les espaces multiples (comme `cleanText` du front)."""
    return " ".join(text.split())


def normalize_label(label: str) -> str:
    """Compare des noms sans tenir compte de la casse, des accents ni des espaces superflus."""
    decomposed = unicodedata.normalize("NFD", clean_text(label).lower())
    return "".join(c for c in decomposed if not unicodedata.combining(c))

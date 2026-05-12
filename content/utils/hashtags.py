import re


HASHTAG_PATTERN = re.compile(r"(?<!\w)#([\w\u0600-\u06FF]{1,100})", re.UNICODE)


def extract_hashtag_names(text: str) -> list[str]:
    if not text:
        return []

    names = []

    for match in HASHTAG_PATTERN.finditer(text):
        name = match.group(1).strip().lower()

        if name and not name.replace("_", "").isdigit():
            names.append(name)

    return list(dict.fromkeys(names))
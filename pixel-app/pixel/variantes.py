"""Variations on a calculation from a photo or the keyboard. Only the two operands and operator
come from outside. The pattern, questions, distractors and corrections are all computed here."""
import math
import random
import re

from . import exos, problemes

KIND = {"+": "addition", "−": "soustraction", "×": "table", "÷": "division"}
LEVEL = {"facile": -1, "identique": 0, "difficile": 1}
SIGNS = str.maketrans("-–—xX*·⋅:/", "−−−×××××÷÷")
NUMBER = r"(?:[0-9]{1,4}|[0-9] [0-9]{3})"
IGNORED = r"(?:[?□…._]+|[0-9]{1,8}|[0-9]{1,3}(?: [0-9]{3}){1,2})"
CALC = re.compile(rf"({NUMBER}) *([+−×÷]) *({NUMBER})(?: *\?| *= *{IGNORED}?)?")
FORMAT = "Écris un calcul avec deux entiers de 0 à 9 999, par exemple 38 + 27 ou 56 ÷ 7."


def operandes(expression):
    """Keep only two operands and a sign for review, even if a digit still needs correcting."""
    if not isinstance(expression, str) or len(expression) > 80:
        raise ValueError(FORMAT)
    s = re.sub(r"[ \t\u00a0\u202f]+", " ", expression.strip().translate(SIGNS))
    m = CALC.fullmatch(s)
    if not m:
        raise ValueError(FORMAT)
    return int(m[1].replace(" ", "")), m[2], int(m[3].replace(" ", ""))


def _parse(expression):
    a, op, b = operandes(expression)
    if op == "−" and a < b:
        raise ValueError("Choisis une soustraction dont le résultat est positif ou nul.")
    if op == "÷" and b == 0:
        raise ValueError("Impossible de diviser par zéro.")
    if op == "÷" and a % b:
        raise ValueError("Choisis une division qui tombe juste, sans reste.")
    return a, op, b


def _carries(a, op, b):
    """Outgoing carry (or borrow) of each column, from the units up. Includes the final carry."""
    for digit in range(max(len(str(a)), len(str(b)))):
        base = 10 ** (digit + 1)
        yield a % base + b % base >= base if op == "+" else a % base < b % base


def _table(a, b):
    # For 7 × 8 vary the second factor. For 38 × 7 vary the first.
    return a if 1 <= a <= 12 else b if 1 <= b <= 12 else None


def analyse(expression):
    """The editable source and what the child is about to practise. Never trust a copied result."""
    a, op, b = _parse(expression)

    def digits(n):
        n = len(str(n))
        return f"{n} chiffre{'s' if n > 1 else ''}"

    size = f"{digits(a)} et {digits(b)}"
    if op in "+−":
        name, skill = ("Addition", "retenue") if op == "+" else ("Soustraction", "emprunt")
        desc = f"{name} · {size} {'avec' if any(_carries(a, op, b)) else 'sans'} {skill}"
    elif op == "×":
        table = _table(a, b)
        desc = f"Table de {table}" if table else f"Multiplication · {size}"
    else:
        desc = f"Division exacte par {b}"
    return {"expression": f"{a} {op} {b}", "kind": KIND[op], "description": desc}


def _columns(a, op, b, delta):
    """Choose digit pairs column by column. Even a cascading borrow (1 000 − 17) keeps its
    exact pattern without rejecting thousands of random pairs of whole numbers."""
    x, y = _width(a, delta), _width(b, delta)
    carries = list(_carries(a, op, b))
    incoming = 0

    def digits(i, width):
        if i >= width:
            return (0,)
        return range(int(i == width - 1), 10)       # no leading zero

    for i in range(max(x, y)):
        if delta == 0:
            outgoing = carries[i]
        elif delta < 0:
            outgoing = False
        else:                                      # a carry in every shared column, never a negative difference
            outgoing = i < min(x, y) and (op == "+" or i < max(x, y) - 1)
        pairs = []
        for u in digits(i, x):
            for v in digits(i, y):
                carry = u + v + incoming >= 10 if op == "+" else u - v - incoming < 0
                if carry == outgoing:
                    pairs.append((u * 10**i, v * 10**i))
        yield pairs
        incoming = int(outgoing)


def _width(value, delta):
    return min(4, max(1, len(str(value)) + delta))


def _numbers(value, delta):
    width = _width(value, delta)
    return range(10 ** (width - 1), 10**width)


def _pairs(a, op, b, delta, rng, limit):
    """Sample without replacement even in a tiny table. Only materialize the chosen indices,
    not the millions of possible exercises in a four-digit by four-digit calculation."""
    if op in "+−":
        columns = list(_columns(a, op, b, delta))
        size = math.prod(len(c) for c in columns)
        for index in rng.sample(range(size), min(limit, size)):
            left = right = 0
            for column in columns:
                index, offset = divmod(index, len(column))
                x, y = column[offset]
                left += x
                right += y
            yield left, right
        return

    table = _table(a, b)
    if op == "×" and table is None:
        left, right = _numbers(a, delta), _numbers(b, delta)
        size = len(left) * len(right)
        for index in rng.sample(range(size), min(limit, size)):
            x, y = divmod(index, len(right))
            yield left[x], right[y]
        return

    # A multiplication table or its inverse. Construct exact divisions from the quotient.
    factor = a // b if op == "÷" else b if table == a else a
    if factor <= 12:
        pool = {-1: range(1, 7), 0: range(1, 13), 1: range(13, 100)}[delta]
    else:
        pool = _numbers(factor, delta)
    if op == "÷":
        pool = range(pool.start, min(pool.stop, 9999 // b + 1))
        if not pool:
            raise ValueError("Cette division est déjà très grande. Choisis une autre difficulté.")
    for k in rng.sample(pool, min(len(pool), limit)):
        if op == "÷":
            yield b * k, b
        else:
            yield (a, k) if table == a else (k, b)


def _question(a, op, b, rng):
    """Build choices with the maths game's usual mistakes and verify the displayed calculation independently."""
    q = f"{a} {op} {b}"
    if op in "+−":
        sub = op == "−"
        result = a - b if sub else a + b
        wrong = [exos._nocarry(a, b, sub), result + 10, result - 10, result + 1]
        hint = f"Pars de {a} et {'recule' if sub else 'avance'} de {b}." if b < 10 else "Commence par les unités."
        if any(_carries(a, op, b)):
            hint += " Emprunte à la colonne de gauche si besoin." if sub else " Pense à la retenue."
        first, rest = exos._split(b)
        middle = a - first if sub else a + first
        explanation = f"{q} = {result}."
        if rest:
            explanation += f" D’abord {a} {op} {first} = {middle}, puis {middle} {op} {rest} = {result}."
        elif sub:
            explanation += f" Vérifie avec {result} + {b} = {a}."
    elif op == "×":
        _, result, wrong, hint, explanation, _, _ = exos.g_table(1, rng, table=a, k=b)
        if a % 10 == 0:
            hint = f"Calcule {a // 10} × {b}, puis multiplie par 10."
            explanation = f"{q} = {result}. D’abord {a // 10} × {b} = {result // 10}, puis {result // 10} × 10 = {result}."
    else:
        result = a // b
        hint = f"Quel nombre multiplié par {b} donne {a} ?"
        explanation = f"{q} = {result} car {b} × {result} = {a}."
        wrong = [result - 1, result + 1, result + 10]
    if problemes.compute(q) != result:
        raise ValueError("Je n’ai pas pu vérifier cette correction. Essaie un autre calcul.")
    answer, choices = exos._choices(rng, result, wrong)
    return {"question": q + " = ?", "bonne_reponse": answer, "mauvaises_reponses": [c for c in choices if c != answer],
            "indice": hint, "explication": explanation}


def _key(a, op, b):
    return (b, op, a) if op in "+×" and a > b else (a, op, b)


def serie(expression, nombre=5, difficulte="identique", *, rng=None, exclude=()):
    """A series ready for Exos.quiz. Never pad a small table with copies of the original or repeats."""
    a, op, b = _parse(expression)
    if type(nombre) is not int or not 1 <= nombre <= 10:
        raise ValueError("Choisis entre 1 et 10 exercices.")
    if not isinstance(difficulte, str) or difficulte not in LEVEL:
        raise ValueError("Choisis une difficulté proposée.")
    rng = rng if rng is not None else random.Random()
    previous = set()
    for old in exclude:
        try:
            previous.add(_key(*_parse(old)))
        except ValueError:
            continue
    seen = {_key(a, op, b)}
    new, reused = [], []
    # Each key has at most two orientations. This many draws exhaust the pool or yield
    # enough fresh questions after skipping the original and the preceding series.
    limit = 2 * (1 + len(previous) + nombre)
    for x, y in _pairs(a, op, b, LEVEL[difficulte], rng, limit):
        key = _key(x, op, y)
        if key in seen:
            continue
        seen.add(key)
        (reused if key in previous else new).append((x, y))
        if len(new) == nombre:
            break
    if len(new) + len(reused) < nombre:
        raise ValueError("Pas assez de calculs différents. Choisis une série plus courte ou change la difficulté.")
    questions = [_question(x, op, y, rng) for x, y in (new + reused)[:nombre]]
    return exos.clean_quiz("Calculs similaires", questions)[1]

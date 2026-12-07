"""Sound cues for the Chain of Responsibility video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("scribble", A(0, 8)), ("buzz", A(1, 0)), ("pop", A(1, 6)),
            ("pop", A(2, 4)), ("pop", A(2, 7)), ("pop", A(2, 10)),
            ("ding", A(3, 7)), ("ding", A(3, 12)),
            ("bonk", A(4, 4)), ("pop", A(4, 9)),
            ("ding", A(5, 3) + .2), ("pop", A(5, 7)), ("bonk", A(5, 11)),
            ("whoosh", A(6, 1)), ("pop", A(6, 9)),
            ("ding", A(7, 3) + .15), ("ding", A(7, 4) + .15), ("ding", A(7, 5) + .35), ("jingle", A(7, 7)), ("pop", A(7, 10)),
            ("thud", A(8, 5) + .2), ("pop", A(8, 14)),
            ("pop", A(9, 1)), ("pop", A(9, 7)), ("pop", A(9, 13)), ("buzz", A(9, 16)),
            ("pop", A(10, 6)), ("ding", A(10, 10))]

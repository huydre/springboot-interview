"""Sound cues for the transaction proxy video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("pop", A(0, 1)), ("buzz", A(0, 8)), ("whoosh", A(0, 13)), ("pop", A(1, 1)), ("whoosh", A(1, 8)),
            ("jingle", A(2, 1)), ("jingle", A(2, 7)), ("bonk", A(2, 15) - .05), ("pop", A(3, 1)), ("thud", A(3, 4) + .2), ("jingle", A(3, 9)),
            ("pop", A(4, 3)), ("pop", A(4, 11)),
            ("pop", A(5, 4)), ("whoosh", A(5, 11)), ("pop", A(5, 14)), ("buzz", A(6, 3)), ("pop", A(6, 8)), ("pop", A(6, 11)),
            ("pop", 31.25), ("pop", 31.6), ("bonk", A(7, 4)), ("pop", A(7, 9)), ("buzz", A(7, 13)),
            ("thud", A(8, 4) + .2), ("pop", A(9, 8)), ("whoosh", A(9, 11)), ("ding", A(9, 15)),
            ("buzz", A(10, 3)), ("ding", A(10, 11))]

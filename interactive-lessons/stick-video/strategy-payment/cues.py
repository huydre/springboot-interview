"""Sound cues for the Strategy video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("pop", A(0, 3)), ("pop", A(0, 9)), ("scribble", A(1, 1)), ("pop", A(1, 6)), ("pop", A(1, 7) + .25),
            ("pop", A(2, 1)), ("buzz", A(2, 8)),
            ("pop", A(3, 5)), ("ding", A(3, 10)),
            ("pop", A(4, 7) - .3), ("pop", A(4, 7) - .08), ("pop", A(4, 7) + .14), ("pop", A(4, 10)),
            ("pop", A(5, 2)), ("jingle", A(5, 7)), ("pop", A(6, 3)), ("pop", A(6, 5)), ("jingle", A(6, 7)),
            ("thud", A(7, 5) + .2), ("pop", A(7, 10)),
            ("pop", A(8, 0)), ("pop", A(8, 7)), ("pop", A(8, 9)), ("buzz", A(8, 14)),
            ("pop", A(9, 6)), ("ding", A(9, 13))]

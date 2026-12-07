"""Sound cues for the webhook video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("whoosh", A(0, 3)), ("pop", A(0, 17)), ("scribble", A(1, 0)), ("buzz", A(1, 10)), ("whoosh", A(1, 13)),
            ("pop", A(2, 4)), ("pop", A(2, 12)), ("pop", A(2, 15)), ("pop", A(2, 18) - .35), ("pop", A(2, 18)), ("pop", A(2, 20)), ("pop", A(2, 22)),
            ("ding", A(3, 9) + .6), ("bonk", A(3, 10) + .6), ("bonk", A(4, 6) + .6), ("ding", A(4, 9) + .6), ("pop", A(4, 20)), ("pop", A(5, 6)),
            ("pop", A(6, 1)), ("pop", A(6, 10)), ("scribble", A(7, 3)), ("pop", A(7, 10)), ("ding", A(7, 12)),
            ("whoosh", A(8, 1)), ("pop", A(8, 5)), ("clank", A(8, 8)), ("whoosh", A(8, 12)),
            ("pop", A(9, 3)), ("buzz", A(9, 10)), ("ding", A(9, 15)),
            ("whoosh", A(10, 0)), ("bang", A(10, 6)), ("buzz", A(10, 12))]

"""Sound cues for the seat hold video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("pop", A(0, 8)), ("pop", A(0, 17)), ("pop", A(1, 3)), ("pop", A(1, 10)),
            ("scribble", A(2, 1)), ("scribble", A(2, 6)), ("bonk", A(2, 9)),
            ("pop", A(3, 3)), ("pop", A(3, 3) + .15), ("buzz", A(3, 8)),
            ("thud", A(4, 4) + .2), ("pop", A(4, 7)), ("pop", A(4, 10)), ("whoosh", A(4, 12)),
            ("pop", A(5, 5)), ("ding", A(5, 11)), ("pop", A(5, 14)),
            ("pop", A(6, 2)), ("buzz", A(6, 9)), ("pop", A(6, 15)),
            ("pop", A(7, 4)), ("pop", A(7, 7)), ("ding", A(7, 12)), ("ding", A(7, 16)),
            ("pop", A(8, 3)), ("pop", A(8, 10)), ("pop", A(8, 16)), ("bonk", A(8, 20)),
            ("pop", A(9, 9)), ("pop", A(9, 21)), ("clank", A(10, 6)), ("pop", A(10, 8)),
            ("thud", A(11, 2) + .2), ("ding", A(11, 4) + .2), ("ding", A(11, 11) + .2), ("ding", A(11, 15) + .2)]

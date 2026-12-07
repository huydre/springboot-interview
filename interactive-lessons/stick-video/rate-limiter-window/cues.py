"""Sound cues for the rate limiter video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    v1, v2 = A(1, 1), A(3, 1)
    return [("pop", A(0, 6))] + [("pop", v1 + i * .22 + .45) for i in range(5)] + \
           [("pop", A(1, 6)), ("whoosh", A(2, 7))] + [("pop", v2 + i * .22 + .45) for i in range(5)] + \
           [("buzz", A(3, 6)), ("pop", A(4, 3)), ("whoosh", A(4, 9)), ("pop", A(5, 1)), ("bonk", A(5, 11)), ("pop", A(5, 15)),
            ("pop", A(6, 7)), ("pop", A(7, 3)), ("scribble", A(7, 6)), ("buzz", A(7, 12)),
            ("pop", A(8, 0)), ("bonk", A(8, 5)), ("pop", A(8, 7)), ("pop", A(8, 9)), ("pop", A(8, 12)), ("clank", A(8, 13)),
            ("pop", A(9, 2)), ("bonk", A(9, 11)), ("pop", A(9, 15)), ("pop", A(10, 8)), ("ding", A(10, 12))]

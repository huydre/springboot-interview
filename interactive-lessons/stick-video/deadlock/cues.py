"""Sound cues for the deadlock video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    la, lb = A(2, 1), A(2, 6)
    return [("pop", A(0, 1)), ("pop", A(0, 15)), ("pop", A(1, 4)), ("pop", A(1, 5)),
            ("clank", la), ("clank", lb),
            ("whoosh", A(3, 2)), ("buzz", A(3, 7)), ("whoosh", A(3, 11)), ("buzz", A(3, 16)),
            ("pop", A(4, 0)), ("thud", A(5, 2) + .2),
            ("pop", A(6, 1)), ("pop", A(6, 5)), ("pop", A(6, 7)), ("pop", A(6, 12)),
            ("pop", A(7, 2)), ("pop", A(7, 6)),
            ("clank", A(8, 5)), ("pop", A(8, 13)),
            ("clank", A(9, 4)), ("jingle", A(9, 6)), ("ding", A(9, 9)), ("clank", A(9, 13) + .9), ("clank", A(9, 13) + 1.25), ("jingle", A(9, 13) + 1.5),
            ("pop", A(10, 4)), ("pop", A(10, 4) + .15), ("ding", A(10, 10))]

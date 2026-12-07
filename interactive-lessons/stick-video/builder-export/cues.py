"""Sound cues for the Builder video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("pop", A(0, 3)), ("pop", A(1, 1)), ("whoosh", A(1, 1) + .1), ("bonk", A(1, 1) + .8), ("buzz", A(1, 7)),
            ("pop", A(2, 1)), ("ding", A(2, 2)), ("pop", A(3, 4)), ("buzz", A(3, 7)), ("pop", A(4, 2)), ("pop", A(4, 7)),
            ("pop", A(5, 1)), ("scribble", A(6, 2)), ("scribble", A(6, 4)), ("scribble", A(6, 10)),
            ("clank", A(7, 1)), ("bonk", A(7, 8)), ("scribble", A(8, 0)), ("clank", A(8, 3)), ("ding", A(8, 7)),
            ("thud", A(9, 2) + .2), ("pop", A(9, 4)), ("pop", A(9, 8)),
            ("pop", A(10, 5)), ("pop", A(10, 7)), ("ding", A(10, 9))]

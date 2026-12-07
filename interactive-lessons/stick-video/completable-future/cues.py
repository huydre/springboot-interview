"""Sound cues for the CompletableFuture video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("pop", A(0, 1)), ("pop", A(0, 11)), ("pop", A(0, 15)),
            ("pop", 8.05), ("pop", 10.5), ("pop", 11.9), ("pop", 12.0), ("buzz", A(2, 4)),
            ("pop", A(3, 3)), ("bang", A(3, 8)), ("pop", 18.35), ("pop", 19.25), ("pop", 19.75), ("pop", 20.6), ("ding", A(4, 7)),
            ("pop", A(5, 7)), ("pop", A(5, 15)),
            ("pop", A(6, 3)), ("pop", A(6, 6)), ("pop", A(6, 6) + .1), ("ding", A(6, 11)),
            ("buzz", A(7, 6)), ("pop", A(8, 4)), ("clank", A(8, 6) + .1), ("jingle", A(8, 6) + .15),
            ("pop", A(9, 4)), ("buzz", A(9, 11)),
            ("pop", A(10, 2)), ("pop", A(10, 6)),
            ("thud", A(11, 1) + .3), ("pop", A(11, 6)), ("buzz", A(11, 11)), ("pop", A(11, 13))]

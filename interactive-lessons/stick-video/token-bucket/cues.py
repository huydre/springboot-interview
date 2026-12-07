"""Sound cues for the token bucket video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    press = [A(2, 1) + i * .3 for i in range(5)] + [max(A(2, 1) + 1.5, A(2, 10) - .5)]
    return [("pop", A(0, 1)), ("buzz", A(0, 10)),
            ("pop", A(1, 2)), ("jingle", A(1, 8)), ("pop", A(1, 11))] + \
           [("pop", p) for p in press[:5]] + [("bonk", press[5] + .5), ("pop", A(2, 7))] + \
           [("jingle", A(3, 0)), ("pop", A(3, 5)), ("pop", A(3, 5) + .3), ("bonk", A(3, 5) + 1.1),
            ("thud", A(4, 4) + .2), ("pop", A(4, 10)), ("ding", A(4, 15)),
            ("pop", A(5, 0)), ("pop", A(5, 6)), ("pop", A(5, 10)),
            ("pop", A(6, 4)), ("pop", A(6, 8)), ("whoosh", A(7, 4)), ("pop", A(7, 14)),
            ("clank", A(8, 6)), ("buzz", A(8, 10)), ("pop", A(9, 5)), ("ding", A(9, 13))]

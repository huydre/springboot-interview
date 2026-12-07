"""Sound cues for the race-condition video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    return [("pop", A(0, 3)), ("pop", A(0, 6)), ("pop", A(0, 8)), ("bang", A(0, 13)),
             ("pop", A(1, 3)), ("pop", A(1, 9)), ("pop", A(2, 1)), ("pop", A(2, 7)),
             ("scribble", A(2, 4) - .3), ("scribble", A(2, 11) - .3), ("buzz", A(2, 11) + .05),
             ("pop", A(3, 7)), ("buzz", A(3, 9)), ("bonk", 15.15), ("thud", A(4, 4) + .2),
             ("pop", A(5, 0)), ("pop", A(5, 12)), ("pop", A(5, 13)), ("pop", A(5, 15)),
             *[("pop", A(6, 0) + k * .27) for k in range(6)], ("buzz", A(6, 11)),
             ("clank", A(7, 2) + .25), ("jingle", A(7, 8)), ("pop", A(7, 14)),
             ("scribble", A(8, 2) - .3), ("jingle", A(8, 3)), ("pop", A(8, 6)), ("scribble", A(8, 9) - .3),
             ("ding", A(8, 10)), ("clank", A(9, 3)), ("pop", A(9, 6))]

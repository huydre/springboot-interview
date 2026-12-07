"""Sound cues for the thread pool video: (sound, seconds); A(line, word) is a spoken word start."""


def cues(A):
    seat = [("pop", A(5, 0) + (n - 3) * .13 + .5) for n in range(3, 13)]
    door = [("bonk", A(7, 0) + k * .17 + .3) for k in range(6)]
    return [("pop", A(0, 4) - .3), ("pop", A(0, 7)), ("pop", A(0, 9)), ("pop", A(0, 12)),
            ("pop", A(1, 0)), ("pop", A(1, 7)), ("pop", A(2, 1)), ("pop", A(2, 12)),
            ("pop", A(3, 1)), ("pop", A(4, 0) + .5), ("pop", A(4, 0) + .65), *seat,
            ("buzz", A(6, 0)), ("clank", A(6, 6)), ("pop", A(6, 12) + .5), ("pop", A(6, 12) + .7),
            *door, ("buzz", A(7, 7)),
            ("pop", A(8, 2)), ("pop", A(8, 12)), ("ding", A(8, 14)),
            ("pop", A(9, 0)), ("pop", A(9, 1)), ("pop", A(9, 8)), ("pop", A(9, 9)),
            ("pop", A(10, 3)), ("thud", A(10, 13)), ("buzz", A(10, 25))]

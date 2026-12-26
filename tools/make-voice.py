"""Enregistre les annonces dans voice/ (pip install edge-tts, puis python3 tools/make-voice.py)."""
import asyncio, os
import edge_tts

VOIX = "fr-FR-YvetteNeural"

def style(energie):
    # (vitesse, hauteur)
    return [("-8%", "-4Hz"), ("+0%", "+2Hz"), ("+4%", "+10Hz"), ("+8%", "+20Hz"), ("+10%", "+30Hz"), ("+6%", "+40Hz")][energie]

def clips():
    for n in range(181):
        e = 0 if n < 27 else 1 if n < 60 else 2 if n < 100 else 3 if n < 140 else 4 if n < 180 else 5
        if n == 0:     txt = "Zéro…"
        elif e < 2:    txt = "%d." % n
        elif n == 180: txt = "Cent quatre-vingts !!!"
        else:          txt = "%d !" % n
        yield "n%d" % n, txt, e
    marques = ["Aucune marque…", "Une marque.", "Deux marques.", "Trois marques !", "Quatre marques !",
               "Cinq marques !", "Six marques !", "Sept marques !", "Huit marques !", "Neuf marques ! Incroyable !"]
    for i, t in enumerate(marques):
        yield "m%d" % i, t, [0, 1, 1, 2, 2, 3, 3, 4, 4, 5][i]
    for i, t in enumerate(["Raté, zéro sur trois…", "Un sur trois.", "Deux sur trois !", "Sans faute !"]):
        yield "a%d" % i, t, [0, 1, 2, 4][i]
    yield "bust", "Oh non… bust !", 0
    yield "win", "Victoire ! Bravo !", 4
    yield "draw", "Égalité !", 2
    yield "end", "Partie terminée.", 1
    yield "last", "Attention, dernière manche !", 3
    for n, nom in [(15, "Quinze"), (16, "Seize"), (17, "Dix-sept"), (18, "Dix-huit"), (19, "Dix-neuf"), (20, "Vingt")]:
        yield "o%d" % n, "%s, ouvert !" % nom, 3
        yield "f%d" % n, "%s, fermé !" % nom, 1
    yield "o25", "La bulle est ouverte !", 3
    yield "f25", "La bulle est fermée !", 1
    yield "halve", "Aïe ! Score divisé par deux…", 0
    yield "killer", "Attention… nouveau killer !", 4
    yield "life", "Une vie en moins !", 3
    yield "out", "Éliminé !", 2
    yield "shanghai", "Shanghaï !!!", 5

async def main():
    os.makedirs("voice", exist_ok=True)
    sem = asyncio.Semaphore(4)
    async def one(nom, txt, e):
        if os.path.exists("voice/%s.mp3" % nom): return
        rate, pitch = style(e)
        async with sem:
            for essai in range(4):
                try:
                    await edge_tts.Communicate(txt, VOIX, rate=rate, pitch=pitch).save("voice/%s.mp3" % nom)
                    return
                except Exception:
                    if essai == 3: raise
                    await asyncio.sleep(2)
    await asyncio.gather(*(one(*c) for c in clips()))

asyncio.run(main())

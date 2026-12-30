"""Circuit breaker (sopstvena implementacija), stanje se čuva u Redis-u.

Stanja:
- zatvoren:   pozivi ka spoljnom servisu idu normalno. Uzastopni neuspesi se broje,
              a kada dostignu prag, prekidač se otvara.
- otvoren:    pozivi se uopšte ne šalju (odmah se vraća neuspeh), da se ne bi čekalo na timeout
              servisa koji ne radi. Posle zadatog vremena prelazi se u poluotvoreno stanje.
- poluotvoren: propušta se samo jedan probni poziv. Ako uspe, prekidač se zatvara,
              a ako ne uspe, ponovo se otvara.

Stanje je u Redis-u (heš "cb:<naziv>"), pa ga dele sve niti i svi procesi Engine-a,
i ostaje sačuvano i posle ponovnog pokretanja servera.
"""
import time

from ..extensions import redis_klijent

ZATVOREN = "zatvoren"
OTVOREN = "otvoren"
POLUOTVOREN = "poluotvoren"


class CircuitBreaker:
    def __init__(self, naziv, prag_gresaka, vreme_otvorenosti):
        self.kljuc = f"cb:{naziv}"
        # Ključ koji obezbeđuje da u poluotvorenom stanju prođe samo jedan probni poziv
        self.kljuc_probe = f"cb:{naziv}:proba"
        self.prag_gresaka = prag_gresaka
        self.vreme_otvorenosti = vreme_otvorenosti

    def stanje(self):
        """Trenutno stanje; otvoren prekidač kome je isteklo vreme postaje poluotvoren."""
        podaci = redis_klijent.hgetall(self.kljuc)
        stanje = podaci.get("stanje", ZATVOREN)
        if stanje == OTVOREN and time.time() >= float(podaci.get("otvoren_do", 0)):
            redis_klijent.hset(self.kljuc, "stanje", POLUOTVOREN)
            return POLUOTVOREN
        return stanje

    def dozvoli_poziv(self):
        """Da li sme da se pošalje poziv ka spoljnom servisu."""
        stanje = self.stanje()
        if stanje == ZATVOREN:
            return True
        if stanje == POLUOTVOREN:
            # SET NX uspeva samo jednom, pa probni poziv šalje samo jedan zahtev.
            # Ključ ističe sam, za slučaj da se proces sruši pre nego što javi ishod probe
            return bool(redis_klijent.set(self.kljuc_probe, "1", nx=True, ex=self.vreme_otvorenosti))
        return False

    def zabelezi_uspeh(self):
        redis_klijent.hset(self.kljuc, mapping={"stanje": ZATVOREN, "greske": 0, "otvoren_do": 0})
        redis_klijent.delete(self.kljuc_probe)

    def zabelezi_neuspeh(self):
        # Neuspeh probnog poziva odmah ponovo otvara prekidač
        if self.stanje() == POLUOTVOREN:
            self._otvori()
            return
        greske = redis_klijent.hincrby(self.kljuc, "greske", 1)
        if greske >= self.prag_gresaka:
            self._otvori()

    def _otvori(self):
        redis_klijent.hset(
            self.kljuc,
            mapping={"stanje": OTVOREN, "greske": 0, "otvoren_do": time.time() + self.vreme_otvorenosti},
        )
        redis_klijent.delete(self.kljuc_probe)

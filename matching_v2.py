
# ================================================================ matching détaillé (v2)
# Les définitions ci-dessous remplacent celles du haut du fichier :
#  - zones et équipements avec leurs variantes d'écriture (Route de l'Ourika = route d'ourika = ourika…)
#  - mots libres : ce qui suit « avec » dans la demande est aussi cherché dans le titre + la description
#  - critères obligatoires : « absolument », « obligatoire », « impératif », « indispensable »
#  - raisons détaillées affichées dans Commercial

ZONES = {
    # Marrakech
    "Palmeraie": ["palmeraie", "nakhil", "ennakhil", "bab atlas", "circuit de la palmeraie"],
    "Route de Fès": ["route de fes", "rte de fes"],
    "Route de l'Ourika": ["route de l ourika", "route d ourika", "route ourika", "ourika"],
    "Route d'Amizmiz": ["route d amizmiz", "route amizmiz", "amizmiz"],
    "Route de Tahanaout": ["route de tahanaout", "tahanaout", "tahannaout"],
    "Route d'Ouarzazate": ["route d ouarzazate", "route de ouarzazate", "route ouarzazate"],
    "Route de Casablanca": ["route de casablanca"],
    "Route de l'Ecomusée / Sidi Abdellah Ghiat": ["sidi abdellah ghiat", "sidi abdallah ghiat"],
    "Targa": ["targa"],
    "Guéliz": ["gueliz", "guéliz"],
    "Hivernage": ["hivernage"],
    "Agdal": ["agdal"],
    "Cherifia": ["cherifia"],
    "Médina": ["medina", "mouassine", "riad zitoun", "kasbah", "bab doukkala", "dar el bacha", "sidi mimoun"],
    "Semlalia": ["semlalia"],
    "Victor Hugo": ["victor hugo"],
    "Amelkis": ["amelkis"],
    "Al Maaden": ["al maaden", "almaaden"],
    "Royal Palm": ["royal palm"],
    "Assoufid": ["assoufid"],
    "Prestigia": ["prestigia"],
    "Golf": ["golf"],
    "Noria": ["noria"],
    "Majorelle": ["majorelle"],
    "M'hamid": ["mhamid", "m hamid"],
    "Massira": ["massira"],
    "Daoudiate": ["daoudiate"],
    "Issil": ["issil"],
    "Tamansourt": ["tamansourt"],
    "Oumnas": ["oumnas"],
    "Sidi Ghanem": ["sidi ghanem"],
    # Casablanca
    "Anfa": ["anfa", "anfa superieur", "triangle d or"],
    "Californie": ["californie"],
    "Ain Diab": ["ain diab", "corniche"],
    "Racine": ["racine"],
    "Gauthier": ["gauthier"],
    "Bourgogne": ["bourgogne"],
    "Maârif": ["maarif"],
    "CIL": ["cil"],
    "Oasis": ["oasis"],
    "Polo": ["polo"],
    "Val Fleuri": ["val fleuri"],
    "Sidi Maarouf": ["sidi maarouf"],
    "Finance City": ["finance city", "casa finance city"],
    "Dar Bouazza": ["dar bouazza", "tamaris"],
    "Bouskoura": ["bouskoura", "ville verte"],
    # Rabat
    "Souissi": ["souissi"],
    "Hay Riad": ["hay riad"],
    "Les Orangers": ["orangers"],
    "Océan": ["ocean"],
    # Tanger
    "Malabata": ["malabata"],
    "Marshan": ["marshan"],
    "Boubana": ["boubana"],
    "Achakar": ["achakar"],
    "Cap Spartel": ["cap spartel"],
    # Agadir
    "Founty": ["founty"],
    "Taghazout": ["taghazout"],
    "Sonaba": ["sonaba"],
}

EQUIPEMENTS = {
    "piscine": ["piscine", "pool"],
    "piscine chauffée": ["piscine chauffee"],
    "piscine privée": ["piscine privee", "piscine privative"],
    "jardin": ["jardin", "verger", "arbore"],
    "vue Atlas": ["vue atlas", "vue sur l atlas", "vue montagne", "vue sur les montagnes"],
    "vue golf": ["vue golf", "vue sur le golf", "front de golf"],
    "vue mer": ["vue mer", "vue sur la mer", "vue sur mer", "front de mer", "pieds dans l eau"],
    "golf": ["golf"],
    "meublé": ["meuble", "meublee", "meubles", "furnished"],
    "cuisine équipée": ["cuisine equipee"],
    "terrasse": ["terrasse"],
    "rooftop": ["rooftop", "roof top", "toit terrasse"],
    "patio": ["patio"],
    "hammam": ["hammam"],
    "jacuzzi / spa": ["jacuzzi", "spa"],
    "salle de sport": ["salle de sport", "fitness", "gym"],
    "cheminée": ["cheminee"],
    "climatisation": ["climatisation", "climatise", "clim"],
    "chauffage": ["chauffage"],
    "ascenseur": ["ascenseur"],
    "garage": ["garage", "box"],
    "parking": ["parking", "stationnement"],
    "titré": ["titre", "titree", "titre foncier", "tf"],
    "VNA": ["vna"],
    "résidence sécurisée": ["residence securisee", "domaine securise", "securise", "gardiennage", "gardien"],
    "plain-pied": ["plain pied", "plainpied"],
    "neuf": ["neuf", "neuve", "jamais habite"],
    "rénové": ["renove", "renovee", "refait a neuf"],
    "suite parentale": ["suite parentale"],
    "dépendance / maison de gardien": ["dependance", "maison de gardien", "logement de gardien", "maison d amis"],
    "haut standing": ["haut standing", "grand standing", "luxe", "prestige", "d exception"],
    "calme / sans vis-à-vis": ["calme", "sans vis a vis", "aucun vis a vis"],
    "proche écoles": ["ecole", "lycee", "ecole americaine", "ecole francaise"],
    "duplex / penthouse": ["duplex", "penthouse", "triplex"],
    "écurie / chevaux": ["ecurie", "chevaux", "equestre"],
    "maison d'hôtes": ["maison d hotes", "guest house", "chambres d hotes"],
}

QUARTIERS_EXTRA = list(ZONES)
MOTS = list(EQUIPEMENTS)

_VIDES = {"un", "une", "des", "de", "du", "la", "le", "les", "et", "ou", "avec", "pour", "sur", "a", "au",
          "aux", "en", "si", "possible", "idealement", "bien", "beau", "belle", "tres", "grand", "grande",
          "petit", "petite", "client", "cherche", "recherche", "budget", "max", "maximum", "minimum", "min"}


def _t(s):
    """Texte comparable : sans accents, minuscules, ponctuation -> espaces, bordé d'espaces."""
    return " " + re.sub(r"[^a-z0-9]+", " ", norm(s)).strip() + " "


def _present(variantes, texte_t):
    return any(_t(v) in texte_t for v in variantes)


_parser_regex_base = parser_regex


def parser_regex(texte):
    c = _parser_regex_base(texte)
    t = _t(texte)
    # zones (avec variantes), la plus précise d'abord
    zones = [z for z, vs in ZONES.items() if _present(vs, t)]
    if "Golf" in zones and any(z in zones for z in ("Amelkis", "Al Maaden", "Royal Palm", "Assoufid", "Prestigia", "Noria")):
        zones.remove("Golf")
    c["quartiers"] = zones
    # équipements (avec variantes) ; « golf » seul est une zone, pas un équipement
    mots = [m for m, vs in EQUIPEMENTS.items() if _present(vs, t)]
    if "piscine chauffée" in mots or "piscine privée" in mots:
        mots = [m for m in mots if m != "piscine"]
    if "vue golf" in mots and "golf" in mots:
        mots.remove("golf")
    c["mots"] = mots
    # critères obligatoires
    oblig = []
    for m in re.finditer(r"(absolument|obligatoire(?:ment)?|imperati(?:f|vement)|indispensable|exige)\s*:?\s*([a-z0-9 ]{3,40})", norm(texte)):
        frag = _t(m.group(2))
        for mot, vs in EQUIPEMENTS.items():
            if _present(vs, frag) and mot in mots and mot not in oblig:
                oblig.append(mot)
    for m in re.finditer(r"([a-z0-9 ]{3,30})\s+(obligatoire|indispensable|imperatif|exige)", norm(texte)):
        frag = _t(" ".join(m.group(1).split()[-3:]))
        for mot, vs in EQUIPEMENTS.items():
            if _present(vs, frag) and mot in mots and mot not in oblig:
                oblig.append(mot)
    c["obligatoires"] = oblig
    # mots libres : ce qui suit « avec » / « + », hors critères déjà compris
    connus = set()
    for vs in list(EQUIPEMENTS.values()) + list(ZONES.values()):
        connus.update(_t(v).strip() for v in vs)
    libres = []
    for seg in re.findall(r"(?:\bavec\b|\+)([^.;\n]+)", norm(texte)):
        for morceau in re.split(r",|\bet\b|\bou\b|/|\+", seg):
            mots_m = [w for w in re.sub(r"[^a-z0-9 ]", " ", morceau).split() if w not in _VIDES and not w.isdigit()]
            phrase = " ".join(mots_m[:4]).strip()
            if len(phrase) >= 4 and phrase not in connus and not any(phrase in k or k in phrase for k in connus if len(k) > 3):
                if not re.search(r"\b(ch|chambres?|m2|dh|mad|millions?|budget)\b", phrase) and phrase not in libres:
                    libres.append(phrase)
    c["libres"] = libres[:6]
    return c


def resume_criteres(c):
    p = []
    p.append(("Location" if c["transaction"] == "location" else "Achat") + " " +
             (" / ".join(c["types"]) if c["types"] else "tout type"))
    if c.get("villes") or c.get("quartiers"):
        p.append("📍 " + ", ".join(c.get("quartiers", []) + c.get("villes", [])))
    if c.get("budget_min") or c.get("budget_max"):
        a = fmt_prix(c["budget_min"], c["transaction"]) if c.get("budget_min") else "…"
        b = fmt_prix(c["budget_max"], c["transaction"]) if c.get("budget_max") else "…"
        p.append(f"💰 {a} → {b}")
    if c.get("chambres_min"):
        p.append(f"🛏 {c['chambres_min']} ch. min")
    if c.get("surface_min"):
        p.append(f"📐 {c['surface_min']} m² min")
    ob = c.get("obligatoires") or []
    if c.get("mots"):
        p.append("✨ " + ", ".join((m + " (obligatoire)") if m in ob else m for m in c["mots"]))
    if c.get("libres"):
        p.append("🔎 " + ", ".join(f"« {x} »" for x in c["libres"]))
    return "\n".join(p)


def correspond(c, b):
    """b = bien normalisé. Retourne (ok, score, raisons) ; les raisons « à vérifier » commencent ainsi."""
    if b.get("transaction") != c["transaction"]:
        return False, 0, []
    if c.get("types") and b.get("type") not in c["types"]:
        return False, 0, []
    texte = _t(" ".join(str(b.get(k) or "") for k in ("titre", "ville", "lieu", "texte")))
    zones_ok = [z for z in c.get("quartiers", []) if _present(ZONES.get(z, [z]), texte)]
    if c.get("villes"):
        ville_ok = any(_t(v) in texte for v in c["villes"])
        if not ville_ok and not zones_ok:
            return False, 0, []
    raisons, score = [], 50
    if c.get("quartiers"):
        if not zones_ok:
            return False, 0, []
        score += 15
        raisons.append("📍 " + ", ".join(zones_ok))
    prix = b.get("prix")
    if prix:
        if c.get("budget_max") and prix > c["budget_max"] * 1.10:
            return False, 0, []
        if c.get("budget_min") and prix < c["budget_min"] * 0.85:
            return False, 0, []
        if c.get("budget_max"):
            if prix <= c["budget_max"]:
                score += 10
                ecart = round((c["budget_max"] - prix) * 100 / c["budget_max"])
                raisons.append("dans le budget" + (f" (−{ecart} %)" if ecart >= 5 else ""))
            else:
                raisons.append("à vérifier : légèrement au-dessus du budget")
    elif b.get("source") != "exigence":
        return False, 0, []          # annonce en ligne sans prix : ignorée
    if c.get("chambres_min") and b.get("chambres"):
        if b["chambres"] < c["chambres_min"]:
            return False, 0, []
        score += 5
        raisons.append(f"{b['chambres']} ch.")
    elif c.get("chambres_min"):
        raisons.append("à vérifier : nombre de chambres")
    if c.get("surface_min") and b.get("surface"):
        if b["surface"] < c["surface_min"] * 0.9:
            return False, 0, []
        score += 5
        raisons.append(f"{b['surface']} m²")
    trouves = [m for m in c.get("mots", []) if _present(EQUIPEMENTS.get(m, [m]), texte)]
    manque = [m for m in c.get("mots", []) if m not in trouves]
    if any(m in manque for m in c.get("obligatoires", [])):
        return False, 0, []
    score += 8 * len(trouves) - 8 * len(manque)
    raisons += trouves
    libres_ok = [x for x in c.get("libres", []) if _t(x) in texte]
    libres_manque = [x for x in c.get("libres", []) if x not in libres_ok]
    score += 6 * len(libres_ok) - 3 * len(libres_manque)
    raisons += [f"« {x} »" for x in libres_ok]
    if manque or libres_manque:
        raisons.append("à vérifier : " + ", ".join(manque + libres_manque))
    return score >= 40, max(0, min(score, 100)), raisons

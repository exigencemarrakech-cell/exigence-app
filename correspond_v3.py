def correspond(c, b):
    """b = bien normalisé. Retourne (ok, score, raisons) ; les raisons « à vérifier » commencent ainsi.
    Score : % des points possibles pour cette demande (zone, budget, chambres, surface, équipements, mots libres)."""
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
    raisons, score = [], 35
    if c.get("quartiers"):
        if not zones_ok:
            return False, 0, []
        score += 15
        raisons.append("📍 " + ", ".join(zones_ok))
    prix = b.get("prix")
    if prix:
        bmax, bmin = c.get("budget_max"), c.get("budget_min")
        if bmax and prix > bmax * 1.10:
            return False, 0, []
        if bmin and prix < bmin * 0.85:
            return False, 0, []
        if bmax:
            r = prix / bmax
            if r > 1:
                score -= 5
                raisons.append("à vérifier : " + f"{round((r - 1) * 100)} % au-dessus du budget")
            else:
                # un bien proche du haut du budget correspond mieux qu'un bien beaucoup moins cher
                score += 15 if r >= 0.75 else 9 if r >= 0.55 else 3
                ecart = round((1 - r) * 100)
                raisons.append("dans le budget" + (f" (−{ecart} %)" if ecart >= 5 else ""))
        else:
            score += 5
    elif b.get("source") != "exigence":
        return False, 0, []          # annonce en ligne sans prix : ignorée
    if c.get("chambres_min"):
        ch = b.get("chambres")
        if ch:
            if ch < c["chambres_min"]:
                return False, 0, []
            score += 10 if ch <= c["chambres_min"] + 1 else 5
            raisons.append(f"{ch} ch.")
        else:
            score -= 4
            raisons.append("à vérifier : nombre de chambres")
    if c.get("surface_min"):
        sf = b.get("surface")
        if sf:
            if sf < c["surface_min"] * 0.9:
                return False, 0, []
            score += 8 if sf <= c["surface_min"] * 1.5 else 4
            raisons.append(f"{sf} m²")
        else:
            score -= 3
            raisons.append("à vérifier : surface")
    trouves = [m for m in c.get("mots", []) if _present(EQUIPEMENTS.get(m, [m]), texte)]
    manque = [m for m in c.get("mots", []) if m not in trouves]
    if any(m in manque for m in c.get("obligatoires", [])):
        return False, 0, []
    score += 8 * len(trouves) - 6 * len(manque)
    raisons += trouves
    libres_ok = [x for x in c.get("libres", []) if _t(x) in texte]
    libres_manque = [x for x in c.get("libres", []) if x not in libres_ok]
    score += 6 * len(libres_ok) - 3 * len(libres_manque)
    raisons += [f"« {x} »" for x in libres_ok]
    # fiche pauvre en informations : un peu moins sûr
    if not b.get("surface") and not b.get("chambres") and b.get("source") != "exigence":
        score -= 4
    if manque or libres_manque:
        raisons.append("à vérifier : " + ", ".join(manque + libres_manque))
    # pourcentage de compatibilité = points obtenus / points possibles pour CETTE demande
    maxi = 35 + (15 if c.get("quartiers") else 0) + (15 if c.get("budget_max") else 5) \
        + (10 if c.get("chambres_min") else 0) + (8 if c.get("surface_min") else 0) \
        + 8 * len(c.get("mots", [])) + 6 * len(c.get("libres", []))
    pct = max(0, min(100, round(score * 100 / maxi)))
    return pct >= 50, pct, raisons

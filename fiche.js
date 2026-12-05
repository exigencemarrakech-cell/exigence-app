/* Fiche logement Exigence Groupe — export PDF (A4) depuis l'admin et l'app.
   Usage : exporterFiche(bien)  (bien = ligne de la table « properties »)
   Le propriétaire n'est JAMAIS écrit : la ligne « Propriétaire » reste vide, à remplir à la main. */
(function () {
  var WHATSAPP = '+212 634 326 321';
  var SITE = 'https://exigencegroupe.com/';
  var LIBS = [
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'
  ];
  var C = { brun: '#4A3020', encre: '#1C1512', gris: '#6B6058', ligne: '#E4D8CA', sable: '#F5EFE8' };
  var SERIF = "'Times New Roman', Times, serif", SANS = 'Helvetica, Arial, sans-serif';

  function charger(src) {
    return new Promise(function (ok, ko) {
      if (document.querySelector('script[src="' + src + '"]')) return ok();
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('chargement ' + src)); };
      document.head.appendChild(s);
    });
  }
  var LOGO = null;
  function preparerLogo() {   // le logo a un fond gris : on le rend transparent
    if (LOGO) return Promise.resolve();
    return new Promise(function (ok) {
      var i = new Image(); i.crossOrigin = 'anonymous';
      i.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = c.height = 160;
          var x = c.getContext('2d'); x.drawImage(i, 0, 0, 160, 160);
          var d = x.getImageData(0, 0, 160, 160), p = d.data;
          for (var k = 0; k < p.length; k += 4) { var l = (p[k] + p[k + 1] + p[k + 2]) / 3; p[k + 3] = l > 170 ? 0 : p[k + 3]; p[k] = p[k + 1] = p[k + 2] = 20; }
          x.putImageData(d, 0, 0); LOGO = c.toDataURL('image/png');
        } catch (e) {}
        ok();
      };
      i.onerror = ok; i.src = SITE + 'images/logo-icon.png';
    });
  }
  function libs() { return LIBS.reduce(function (p, s) { return p.then(function () { return charger(s); }); }, Promise.resolve()); }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cap(t) { t = String(t || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : ''; }
  function nombre(n) { n = String(n == null ? '' : n).replace(/[^\d]/g, ''); return n ? n.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ''; }
  function titreBien(n) {
    n = String(n || '').trim();
    if (n && n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|\s|-)([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); });
    return n;
  }

  // ---------------------------------------------------------------- lecture de la description
  function lignes(desc) { return String(desc || '').replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); }); }
  function quartier(b) {
    if (b.residence_name) return b.residence_name;
    if (b.address) return b.address;
    var l = lignes(b.description).filter(Boolean)[0] || '';
    var m = l.match(/^([^—–\-·]{3,40})\s*[—–]/);
    return m ? m[1].trim() : '';
  }
  function texteBien(b) {
    // description entière, paragraphes conservés (lignes vides multiples réduites)
    return String(b.description || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  function prestations(b) {
    var f = (b.features || []).filter(function (x) { return x && String(x).trim(); }).map(String);
    if (!f.length) {
      var l = lignes(b.description).find(function (x) { return (x.match(/·/g) || []).length >= 2; }) || '';
      f = l.split('·').map(function (x) { return x.trim(); }).filter(function (x) {
        return x && !/^(route|rte|avenue|av\.|rue|boulevard|bd|quartier|r[ée]sidence)\b/i.test(x);
      });
    }
    return f.slice(0, 8).map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); });
  }
  function conditions(b) {
    var t = [b.conditions, b.description].filter(Boolean).join('\n');
    function mois(re) { var m = t.match(re); return m ? m[1] + ' mois' : ''; }
    var c = [
      { v: mois(/(\d+)\s*mois\s*(?:de\s*)?caution/i), l: 'Caution' },
      { v: mois(/(\d+)\s*mois\s*(?:de\s*)?loyer\s*d.?\s*avance/i) || mois(/(\d+)\s*mois\s*d.?\s*avance/i), l: 'Loyer d’avance' },
      { v: mois(/(\d+)\s*mois\s*(?:de\s*)?frais\s*d.?\s*agence/i), l: 'Frais d’agence' }
    ].filter(function (x) { return x.v; });
    return c;
  }
  function lienAnnonce(b) {
    var page = /^vente/.test(b.type) ? 'ventes.html' : /^projet/.test(b.type) ? 'projets.html' : 'locations.html';
    return SITE + page + '?id=' + encodeURIComponent(b.id);
  }

  // ---------------------------------------------------------------- PDF vectoriel (même mise en page que vos fiches)
  // Mesures en points, relevées sur vos fiches d'origine (A4 = 595,3 x 841,9).
  var K = { brun: [74, 48, 32], encre: [33, 24, 19], gris: [101, 88, 77], ligne: [220, 208, 195], sable: [245, 239, 232] };
  var G = 38, D = 557.3, LARG = D - G;

  function chargerImage(url) {
    return new Promise(function (ok) {
      if (!url) return ok(null);
      var i = new Image(); i.crossOrigin = 'anonymous';
      var fini = false, t = setTimeout(function () { if (!fini) { fini = true; ok(null); } }, 15000);
      i.onload = function () { if (!fini) { fini = true; clearTimeout(t); ok(i); } };
      i.onerror = function () { if (!fini) { fini = true; clearTimeout(t); ok(null); } };
      i.src = url;
    });
  }
  // recadrage « cover » à la taille de la case, en haute définition (3 px par point)
  function recadrer(img, w, h) {
    var px = 3, cw = Math.round(w * px), ch = Math.round(h * px);
    var k = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    if (k > 1) { cw = Math.round(cw / k); ch = Math.round(ch / k); k = 1; }   // jamais d'agrandissement flou
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var sw = cw / k, sh = ch / k, sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    return c.toDataURL('image/jpeg', 0.9);
  }

  // les polices PDF standard ne connaissent que l'alphabet latin : on retire les émojis et symboles exotiques
  var WIN = /[^\u0020-\u007e\u00a0-\u00ff\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u02c6\u02dc\u2013\u2014\u2018\u2019\u201a\u201c\u201d\u201e\u2020\u2021\u2022\u2026\u2030\u2039\u203a\u20ac\u2122\n]/g;
  function propre(t) { return String(t == null ? '' : t).replace(/\u202f|\u2009/g, ' ').replace(/[\u2212\u2010\u2011]/g, '-').replace(WIN, ''); }
  function dessiner(b0, imgs, reglage) {
    var b = Object.assign({}, b0, { name: propre(b0.name), description: propre(b0.description), city: propre(b0.city),
      features: (b0.features || []).map(propre), residence_name: propre(b0.residence_name), address: propre(b0.address) });
    var pdf = new window.jspdf.jsPDF({ orientation: 'p', unit: 'pt', format: 'a4', compress: true });
    function couleur(c) { pdf.setTextColor(c[0], c[1], c[2]); }
    function fond(c) { pdf.setFillColor(c[0], c[1], c[2]); }
    function trait(c) { pdf.setDrawColor(c[0], c[1], c[2]); }
    function police(f, s, taille) { pdf.setFont(f, s); pdf.setFontSize(taille); }
    function texte(t, x, y, o) { pdf.text(String(t), x, y, o || {}); }

    var loc = /^location/.test(b.type), vente = b.type === 'vente', projet = /^projet/.test(b.type);
    var cat = cap(b.category) || (projet ? 'Projet' : 'Bien');
    var nature = projet ? (b.type === 'projet_villa' ? 'Projet de villas' : 'Projet résidentiel')
      : cat + (loc ? ' à louer' + (b.type === 'location_courte' ? ' (courte durée)' : '') : ' à vendre');
    var brut = String(b.price == null ? '' : b.price).trim(), prix = '';
    if (/^[\d\s.,  ]+$/.test(brut) && /\d/.test(brut)) prix = nombre(brut);
    else if (/\d/.test(brut)) prix = brut;
    var unite = String(b.price_unit || 'MAD').replace(/\s*\/\s*mois/i, '');
    var prixTxt = prix ? prix + (/^[\d\s]+$/.test(prix) ? ' ' + unite : '') : 'Prix sur demande';
    var sous = (prix && b.type === 'location_longue' ? 'par mois · ' : '') + nature;

    // ---- en-tête
    if (LOGO) pdf.addImage(LOGO, 'PNG', G, 36, 32, 32);
    police('times', 'bold', 13); couleur(K.brun); texte('EXIGENCE GROUPE', 78, 50);
    police('helvetica', 'bold', 7); couleur(K.gris); texte('IMMOBILIER', 78, 63);
    police('helvetica', 'bold', 8); couleur(K.brun);
    texte(projet ? 'FICHE PROJET' : vente ? 'FICHE DE VENTE' : 'FICHE DE LOCATION', D, 56, { align: 'right' });
    fond(K.ligne); pdf.rect(G, 81, LARG, 0.7, 'F');

    // ---- lieu, nom, prix
    var lieu = (String(b.city || 'Marrakech') + '  /  ' + String(quartier(b) || 'Maroc')).toUpperCase();
    police('helvetica', 'bold', 8); couleur(K.brun); texte(lieu, G, 104, { charSpace: 1.6 });
    police('times', 'normal', 27); couleur(K.brun);
    var tp = 27; while (pdf.getTextWidth(prixTxt) > 210 && tp > 16) { tp--; pdf.setFontSize(tp); }
    texte(prixTxt, D, 137, { align: 'right' });
    var largPrix = pdf.getTextWidth(prixTxt);
    var nom = titreBien(b.name), tn = 41; police('times', 'normal', tn); couleur(K.encre);
    while (pdf.getTextWidth(nom) > LARG - largPrix - 24 && tn > 22) { tn--; pdf.setFontSize(tn); }
    texte(nom, G, 144);
    police('helvetica', 'normal', 9); couleur(K.gris); texte(sous, D, 155, { align: 'right' });
    police('helvetica', 'bold', 9); couleur(K.brun); texte('Propriétaire', G, 166);
    fond(K.ligne); pdf.rect(100, 168, 184, 0.7, 'F');     // laissé vide : le nom du propriétaire n'est jamais écrit

    // ---- photos
    var y = 187;
    var hP = reglage.hPhoto, hV = reglage.vignettes ? reglage.hVign : 0;
    if (imgs[0]) { pdf.addImage(recadrer(imgs[0], LARG, hP), 'JPEG', G, y, LARG, hP); y += hP + 7; }
    else y += 0;
    var vs = imgs.slice(1, 4).filter(Boolean);
    if (hV && vs.length) {
      var lv = (LARG - 14) / 3;
      vs.forEach(function (im, i) { pdf.addImage(recadrer(im, lv, hV), 'JPEG', G + i * (lv + 7), y, lv, hV); });
      y += hV;
    }
    y += 17;

    // ---- chiffres
    var stats = [
      [b.surface && nombre(b.surface) + ' m²', 'Surface habitable'],
      [b.surface_terrain && nombre(b.surface_terrain) + ' m²', 'Terrain'],
      [b.bedrooms, 'Chambres'], [b.bathrooms, 'Salles de bains'], [b.facades, 'Façades']
    ].filter(function (s) { return s[0] !== null && s[0] !== undefined && s[0] !== '' && s[0] !== 0; });
    if (stats.length) {
      fond(K.sable); pdf.rect(G, y, LARG, 58, 'F');
      var pas = LARG / stats.length;
      stats.forEach(function (s, i) {
        var x0 = G + i * pas;
        if (i) { fond(K.ligne); pdf.rect(x0 - 0.3, y + 12, 0.65, 34, 'F'); }
        police('times', 'bold', 17); couleur(K.brun); texte(s[0], x0 + 12, y + 25);
        police('helvetica', 'normal', 8.3); couleur(K.gris); texte(s[1], x0 + 12, y + 43);
      });
      y += 58 + 9;
    }

    // ---- conditions de location
    if (loc) {
      var cond = conditions(b);
      trait(K.ligne); pdf.setLineWidth(0.7); pdf.rect(G, y, LARG, 38, 'S');
      police('helvetica', 'bold', 7.5); couleur(K.brun);
      texte('CONDITIONS', G + 12, y + 16, { charSpace: 1.2 }); texte('DE LOCATION', G + 12, y + 28, { charSpace: 1.2 });
      if (cond.length) {
        var pc = (D - 148) / 3;
        cond.forEach(function (c, i) {
          var x0 = 148 + i * pc; fond(K.ligne); pdf.rect(x0, y + 7, 0.65, 24, 'F');
          police('times', 'bold', 12); couleur(K.brun); texte(c.v, x0 + 10, y + 16);
          police('helvetica', 'normal', 8); couleur(K.gris); texte(c.l, x0 + 10, y + 28);
        });
      } else { police('times', 'bold', 12); couleur(K.brun); texte('Conditions sur demande', 158, y + 22); }
      y += 38 + 15;
    } else y += 11;

    // ---- le bien (description entière) + prestations ; ce qui ne tient pas continue sur une page 2
    var limite = 712, page = 1;
    function pageSuivante() {
      pdf.addPage(); page++;
      if (LOGO) pdf.addImage(LOGO, 'PNG', G, 36, 24, 24);
      police('times', 'bold', 11); couleur(K.brun); texte('EXIGENCE GROUPE', 70, 47);
      police('helvetica', 'bold', 8); couleur(K.brun); texte(nomFiche.toUpperCase() + '  ·  SUITE', D, 47, { align: 'right', charSpace: 1 });
      fond(K.ligne); pdf.rect(G, 70, LARG, 0.7, 'F');
      fond(K.ligne); pdf.rect(G, 800, LARG, 0.7, 'F');
      police('helvetica', 'normal', 8.5); couleur(K.gris); texte('exigencegroupe.com  ·  WhatsApp  ' + (b.whatsapp || WHATSAPP), G, 815);
      texte('Page ' + page, D, 815, { align: 'right' });
      limite = 785; return 100;
    }
    var nomFiche = titreBien(b.name);
    var prest = prestations(b);
    var desc = texteBien(b);
    police('helvetica', 'bold', 8); couleur(K.brun); texte('LE BIEN', G, y, { charSpace: 1.6 });
    y += 19;
    var tl = reglage.taille, il = tl * 1.43;
    police('helvetica', 'normal', tl);
    var lignesDesc = [];
    desc.split('\n').forEach(function (p) {
      if (!p.trim()) { lignesDesc.push(''); return; }
      pdf.splitTextToSize(p.trim(), LARG).forEach(function (l) { lignesDesc.push(l); });
    });
    var suite = false;
    lignesDesc.forEach(function (l) {
      if (y > limite) { y = pageSuivante(); suite = true; police('helvetica', 'normal', tl); }
      if (l) { couleur(K.encre); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(tl); texte(l, G, y); }
      y += l ? il : il * 0.45;
    });
    if (prest.length) {
      var hPrest = 18 + Math.ceil(prest.length / 2) * 13;
      y += 22 - il;
      if (y + hPrest > limite) { y = pageSuivante(); }
      police('helvetica', 'bold', 8); couleur(K.brun); texte('PRESTATIONS', G, y, { charSpace: 1.6 });
      y += 18;
      police('helvetica', 'normal', 9.5); couleur(K.encre);
      prest.forEach(function (p, i) {
        var col = i % 2, x0 = col ? 313 : G, yy = y + Math.floor(i / 2) * 13;
        fond(K.brun); pdf.rect(x0, yy - 4, 2.6, 2.6, 'F');
        var t = pdf.splitTextToSize(p, 230)[0]; texte(t, x0 + 9, yy);
      });
    }
    var deborde = page > 1;
    if (page > 1) pdf.setPage(1);

    // ---- pied de page
    fond(K.ligne); pdf.rect(G, 725, LARG, 0.7, 'F');
    police('times', 'bold', 16); couleur(K.brun); texte('Organiser une visite', G, 755);
    police('helvetica', 'normal', 10); couleur(K.encre); texte('WhatsApp  ' + (b.whatsapp || WHATSAPP), G, 773);
    police('helvetica', 'normal', 9); couleur(K.gris); texte('exigencegroupe.com', G, 789);
    police('helvetica', 'bold', 8.5); couleur(K.brun); texte('Tampon de la société', 256, 742);
    trait(K.ligne); pdf.setLineWidth(0.7); pdf.rect(256, 749, 155, 61, 'S');
    var qr = qrcode(0, 'M'); qr.addData(lienAnnonce(b)); qr.make();
    var n = qr.getModuleCount(), cote = 47, m = cote / n, qx = 552.2 - cote, qy = 742;
    pdf.setFillColor(0, 0, 0);
    for (var r = 0; r < n; r++) for (var c2 = 0; c2 < n; c2++) if (qr.isDark(r, c2)) pdf.rect(qx + c2 * m, qy + r * m, m + 0.05, m + 0.05, 'F');
    police('helvetica', 'bold', 8.5); couleur(K.brun); texte('Voir l’annonce', 552.2, 804, { align: 'right' });

    pdf.setProperties({ title: 'Fiche ' + nom, author: 'Exigence Groupe', creator: 'exigencegroupe.com' });
    return { pdf: pdf, deborde: deborde };
  }

  // essaie des réglages de plus en plus compacts jusqu'à ce que tout tienne sur la page
  function construirePDF(b, imgs) {
    var loc = /^location/.test(b.type);
    var base = { hPhoto: loc ? 175 : 205, hVign: 93, vignettes: true };
    var r = dessiner(b, imgs, Object.assign({ taille: 10.5 }, base));
    if (!r.deborde) return r.pdf;
    var r2 = dessiner(b, imgs, Object.assign({ taille: 9.5 }, base));   // un peu plus petit : tient peut-être sur une page
    if (!r2.deborde) return r2.pdf;
    return r.pdf;                                                         // sinon : taille normale + page 2
  }

  function toast(t) {
    var e = document.getElementById('ficheToast');
    if (!e) { e = document.createElement('div'); e.id = 'ficheToast'; e.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#4A3020;color:#F7F2EC;padding:11px 18px;border-radius:12px;font:500 13px Inter,Helvetica,sans-serif;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.2)'; document.body.appendChild(e); }
    e.textContent = t; e.style.display = t ? 'block' : 'none';
  }

  function fabriquer(b) {
    return libs().then(preparerLogo).then(function () {
      var photos = (b.photos || []).filter(Boolean).slice(0, 4);
      return Promise.all(photos.map(chargerImage));
    }).then(function (imgs) { return construirePDF(b, imgs); });
  }
  window.ficheBlob = function (b) { return fabriquer(b).then(function (pdf) { return pdf.output('blob'); }); };

  window.exporterFiche = function (b) {
    if (!b) return;
    toast('Préparation de la fiche…');
    var delai = new Promise(function (ok, ko) { setTimeout(function () { ko(new Error('trop long (vérifiez la connexion)')); }, 45000); });
    return Promise.race([fabriquer(b), delai]).then(function (pdf) {
      var nom = 'Fiche_' + titreBien(b.name).replace(/[^\wÀ-ÿ-]+/g, '_') + '.pdf';
      if (/iPhone|iPad|Android/i.test(navigator.userAgent)) {
        var url = URL.createObjectURL(pdf.output('blob'));
        toast('');
        var e = document.getElementById('ficheToast'); e.innerHTML = '';
        var lien = document.createElement('a'); lien.href = url; lien.download = nom; lien.target = '_blank';
        lien.textContent = 'Ouvrir la fiche PDF'; lien.style.cssText = 'color:#F7F2EC;font-weight:600;text-decoration:underline;';
        var x = document.createElement('span'); x.textContent = '  ✕'; x.style.cssText = 'margin-left:10px;cursor:pointer;opacity:.8;';
        x.onclick = function () { e.style.display = 'none'; };
        lien.onclick = function () { setTimeout(function () { e.style.display = 'none'; }, 800); };
        e.appendChild(lien); e.appendChild(x); e.style.display = 'block';
      } else { pdf.save(nom); toast(''); }
    }).catch(function (e) { toast(''); alert('La fiche n’a pas pu être créée : ' + (e && e.message ? e.message : e)); });
  };
})();

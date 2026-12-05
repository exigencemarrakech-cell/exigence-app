/* Fiche logement Exigence Groupe — export PDF (A4) depuis l'admin et l'app.
   Usage : exporterFiche(bien)  (bien = ligne de la table « properties »)
   Le propriétaire n'est JAMAIS écrit : la ligne « Propriétaire » reste vide, à remplir à la main. */
(function () {
  var WHATSAPP = '+212 634 326 321';
  var SITE = 'https://exigencegroupe.com/';
  var LIBS = [
    'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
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

  // ---------------------------------------------------------------- mise en page (A4 = 794 x 1123 px)
  function construire(b) {
    var loc = /^location/.test(b.type), vente = b.type === 'vente', projet = /^projet/.test(b.type);
    var cat = cap(b.category) || (projet ? 'Projet' : 'Bien');
    var nature = projet ? (b.type === 'projet_villa' ? 'Projet de villas' : 'Projet résidentiel')
      : cat + (loc ? ' à louer' + (b.type === 'location_courte' ? ' (courte durée)' : '') : ' à vendre');
    var brut = String(b.price == null ? '' : b.price).trim(), prix = '';
    if (/^[\d\s.,\u00a0\u202f]+$/.test(brut) && /\d/.test(brut)) prix = nombre(brut);
    else if (/\d/.test(brut)) prix = brut;                     // ex. « 16 Mdhs » : affiché tel quel
    var unite = String(b.price_unit || 'MAD').replace(/\s*\/\s*mois/i, '');
    var sousPrix = (prix && b.type === 'location_longue' ? 'par mois · ' : '') + nature;
    var photos = (b.photos || []).filter(Boolean);
    var stats = [
      [b.surface && nombre(b.surface) + ' m²', 'Surface habitable'],
      [b.surface_terrain && nombre(b.surface_terrain) + ' m²', 'Terrain'],
      [b.bedrooms, 'Chambres'], [b.bathrooms, 'Salles de bains'], [b.facades, 'Façades']
    ].filter(function (s) { return s[0] !== null && s[0] !== undefined && s[0] !== '' && s[0] !== 0; });
    var cond = conditions(b), texte = texteBien(b), prest = prestations(b);
    var lieu = [b.city || 'Marrakech', quartier(b) || 'Maroc'].map(function (x) { return esc(String(x).toUpperCase()); }).join('&nbsp;&nbsp;/&nbsp;&nbsp;');
    var titreFiche = projet ? 'FICHE PROJET' : vente ? 'FICHE DE VENTE' : 'FICHE DE LOCATION';

    var qr = qrcode(0, 'M'); qr.addData(lienAnnonce(b)); qr.make();
    var qrImg = qr.createDataURL(4, 0);

    function photo(url, h) {
      return '<div class="fPhoto" data-h="' + h + '" style="height:' + h + 'px;background:#EEE8E0 url(\'' + esc(url) + '\') center/cover no-repeat;"></div>';
    }
    var vignettes = photos.slice(1, 4);
    var html = '' +
      '<div style="width:794px;height:1123px;box-sizing:border-box;padding:46px 52px 0;background:#fff;font-family:' + SANS + ';color:' + C.encre + ';position:relative;">' +
      // en-tête
      '<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:16px;border-bottom:1px solid ' + C.ligne + ';">' +
        '<div style="display:flex;align-items:center;gap:14px;">' +
          (LOGO ? '<img src="' + LOGO + '" style="width:42px;height:42px;">' : '<div style="font-family:' + SERIF + ';font-size:30px;">EG</div>') +
          '<div><div style="font-family:' + SERIF + ';font-weight:bold;font-size:16px;color:' + C.brun + ';letter-spacing:.3px;">EXIGENCE GROUPE</div>' +
          '<div style="font-weight:bold;font-size:7.5px;color:' + C.gris + ';margin-top:3px;letter-spacing:.3px;">IMMOBILIER</div></div>' +
        '</div>' +
        '<div style="font-weight:bold;font-size:9px;color:' + C.brun + ';letter-spacing:.3px;">' + titreFiche + '</div>' +
      '</div>' +
      // lieu, nom, prix
      '<div style="margin-top:18px;font-weight:bold;font-size:8.5px;letter-spacing:2.2px;color:' + C.brun + ';">' + lieu + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:4px;">' +
        '<div style="max-width:470px;">' +
          '<div style="font-family:' + SERIF + ';font-size:40px;line-height:1.08;color:' + C.encre + ';">' + esc(titreBien(b.name)) + '</div>' +
          '<div style="display:flex;align-items:flex-end;gap:12px;margin-top:8px;"><span style="font-weight:bold;font-size:9.5px;color:' + C.brun + ';">Propriétaire</span>' +
          '<span style="display:inline-block;width:215px;border-bottom:1px solid #D6C8B8;margin-bottom:2px;"></span></div>' +
        '</div>' +
        '<div style="text-align:right;">' +
          '<div style="font-family:' + SERIF + ';font-size:' + (prix ? 32 : 26) + 'px;line-height:1.1;color:' + C.brun + ';margin-top:2px;">' + (prix ? esc(prix) + (/^[\d\s]+$/.test(prix) ? ' ' + esc(unite) : '') : 'Prix sur demande') + '</div>' +
          '<div style="font-size:9.5px;color:' + C.gris + ';margin-top:5px;">' + esc(sousPrix) + '</div>' +
        '</div>' +
      '</div>' +
      // photos
      (photos.length ? '<div style="margin-top:22px;">' + photo(photos[0], vignettes.length ? 232 : 330) + '</div>' : '') +
      (vignettes.length ? '<div class="fVign" style="display:flex;gap:9px;margin-top:9px;">' + vignettes.map(function (u) { return '<div style="flex:1;">' + photo(u, 122) + '</div>'; }).join('') + '</div>' : '') +
      // chiffres
      (stats.length ? '<div style="display:flex;background:' + C.sable + ';margin-top:16px;padding:14px 0;">' + stats.map(function (s, i) {
        return '<div style="flex:1;padding:0 20px;' + (i ? 'border-left:1px solid ' + C.ligne + ';' : '') + '">' +
          '<div style="font-family:' + SERIF + ';font-weight:bold;font-size:20px;color:' + C.brun + ';">' + esc(s[0]) + '</div>' +
          '<div style="font-size:9px;color:' + C.gris + ';margin-top:6px;">' + s[1] + '</div></div>';
      }).join('') + '</div>' : '') +
      // conditions
      (loc ? '<div style="display:flex;align-items:center;border:1px solid ' + C.ligne + ';margin-top:10px;padding:10px 0;">' +
        '<div style="width:178px;padding:0 20px;font-weight:bold;font-size:8.5px;letter-spacing:1.8px;line-height:1.75;color:' + C.brun + ';">CONDITIONS<br>DE LOCATION</div>' +
        (cond.length ? cond.map(function (c) {
          return '<div style="flex:1;padding:0 16px;border-left:1px solid ' + C.ligne + ';"><div style="font-family:' + SERIF + ';font-weight:bold;font-size:15px;color:' + C.brun + ';">' + esc(c.v) + '</div>' +
            '<div style="font-size:9px;color:' + C.gris + ';margin-top:3px;">' + c.l + '</div></div>';
        }).join('') : '<div style="flex:1;padding:0 16px;font-family:' + SERIF + ';font-weight:bold;font-size:14px;color:' + C.brun + ';">Conditions sur demande</div>') +
      '</div>' : '') +
      // le bien
      (texte ? '<div style="margin-top:14px;font-weight:bold;font-size:8.5px;letter-spacing:2px;color:' + C.brun + ';">LE BIEN</div>' +
        '<div class="fDesc" style="font-size:11px;line-height:1.5;color:#2A2420;margin-top:5px;white-space:pre-line;">' + esc(texte) + '</div>' : '') +
      // prestations
      (prest.length ? '<div class="fPrest" style="margin-top:14px;font-weight:bold;font-size:8.5px;letter-spacing:2px;color:' + C.brun + ';">PRESTATIONS</div>' +
        '<div class="fPrest" style="display:flex;flex-wrap:wrap;margin-top:6px;">' + prest.map(function (p) {
          return '<div style="width:50%;font-size:10px;line-height:1.85;color:#2A2420;"><span style="display:inline-block;width:3px;height:3px;background:' + C.brun + ';margin:0 8px 2px 2px;"></span>' + esc(p) + '</div>';
        }).join('') + '</div>' : '') +
      // pied de page
      '<div class="fPied" style="position:absolute;left:52px;right:52px;bottom:42px;border-top:1px solid ' + C.ligne + ';padding-top:16px;display:flex;justify-content:space-between;align-items:flex-start;">' +
        '<div style="width:230px;"><div style="font-family:' + SERIF + ';font-weight:bold;font-size:19px;color:' + C.brun + ';">Organiser une visite</div>' +
        '<div style="font-size:10.5px;color:' + C.encre + ';margin-top:7px;">WhatsApp&nbsp; ' + esc(b.whatsapp || WHATSAPP) + '</div>' +
        '<div style="font-size:9.5px;color:' + C.gris + ';margin-top:6px;">exigencegroupe.com</div></div>' +
        '<div style="width:220px;"><div style="font-weight:bold;font-size:9px;color:' + C.brun + ';">Tampon de la société</div>' +
        '<div style="height:84px;border:1px solid ' + C.ligne + ';margin-top:7px;"></div></div>' +
        '<div style="width:110px;text-align:right;"><img src="' + qrImg + '" style="width:70px;height:70px;display:inline-block;image-rendering:pixelated;">' +
        '<div style="font-weight:bold;font-size:9px;color:' + C.brun + ';margin-top:6px;">Voir l’annonce</div></div>' +
      '</div>' +
      '</div>';
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-10000px;top:0;z-index:-1;';
    box.innerHTML = html;
    document.body.appendChild(box);
    ajuster(box.firstChild);
    return box;
  }

  // Tout doit tenir sur la page A4 : on réduit progressivement texte, photos puis vignettes.
  function ajuster(page) {
    var pied = page.querySelector('.fPied');
    function deborde() {
      var limite = pied.getBoundingClientRect().top - 12, bas = 0;
      Array.prototype.forEach.call(page.children, function (e) { if (e !== pied) bas = Math.max(bas, e.getBoundingClientRect().bottom); });
      return bas > limite;
    }
    var d = page.querySelector('.fDesc'), taille = 11;
    while (deborde() && d && taille > 8.5) { taille -= 0.5; d.style.fontSize = taille + 'px'; d.style.lineHeight = taille < 10 ? '1.4' : '1.5'; }
    var ph = page.querySelectorAll('.fPhoto'), k = 1;
    while (deborde() && k > 0.55) { k -= 0.05; Array.prototype.forEach.call(ph, function (p) { p.style.height = Math.round(p.getAttribute('data-h') * k) + 'px'; }); }
    var v = page.querySelector('.fVign');
    if (deborde() && v) v.style.display = 'none';
    page.querySelectorAll('.fPrest').forEach(function (p) { if (deborde()) p.style.display = 'none'; });
    while (deborde() && d && taille > 7) { taille -= 0.5; d.style.fontSize = taille + 'px'; d.style.lineHeight = '1.35'; }
  }

  function attendreImages(node) {
    var urls = [];
    node.querySelectorAll('[style*="url("]').forEach(function (e) {
      var m = e.getAttribute('style').match(/url\('([^']+)'\)/); if (m) urls.push(m[1].replace(/&amp;/g, '&'));
    });
    return Promise.all(urls.map(function (u) {
      return new Promise(function (ok) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = i.onerror = ok; i.src = u; });
    }));
  }

  function toast(t) {
    var e = document.getElementById('ficheToast');
    if (!e) { e = document.createElement('div'); e.id = 'ficheToast'; e.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#4A3020;color:#F7F2EC;padding:11px 18px;border-radius:12px;font:500 13px Inter,Helvetica,sans-serif;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.2)'; document.body.appendChild(e); }
    e.textContent = t; e.style.display = t ? 'block' : 'none';
  }

  window.ficheApercu = function (b) { return libs().then(preparerLogo).then(function () { var x = construire(b); x.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;transform:scale(.62);transform-origin:0 0;box-shadow:0 0 0 2000px rgba(0,0,0,.5)'; return x; }); };
  window.exporterFiche = function (b) {
    if (!b) return;
    toast('Préparation de la fiche…');
    var box;
    return libs().then(preparerLogo).then(function () {
      box = construire(b);
      return attendreImages(box);
    }).then(function () {
      return window.html2canvas(box.firstChild, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
    }).then(function (canvas) {
      var pdf = new window.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297);
      pdf.setProperties({ title: 'Fiche ' + titreBien(b.name), author: 'Exigence Groupe' });
      pdf.save('Fiche_' + titreBien(b.name).replace(/[^\wÀ-ÿ-]+/g, '_') + '.pdf');
      toast('');
    }).catch(function (e) {
      toast('');
      alert('La fiche n’a pas pu être créée : ' + (e && e.message ? e.message : e));
    }).then(function () { if (box) box.remove(); });
  };
})();

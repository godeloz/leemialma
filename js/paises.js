/* Indicativos telefónicos. Los nombres los pone el navegador en español. */
(function () {
  const L = window.LMA;
  const C = 'CO57 AF93 AL355 DE49 AD376 AO244 AG1 SA966 DZ213 AR54 AM374 AW297 AU61 AT43 AZ994 BS1 BD880 BB1 BH973 BE32 BZ501 BJ229 BY375 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 BT975 CV238 KH855 CM237 CA1 QA974 TD235 CL56 CN86 CY357 KM269 CG242 CD243 KP850 KR82 CI225 CR506 HR385 CU53 CW599 DK45 DM1 EC593 EG20 SV503 AE971 ER291 SK421 SI386 ES34 US1 EE372 SZ268 ET251 PH63 FI358 FJ679 FR33 GA241 GM220 GE995 GH233 GI350 GD1 GR30 GL299 GP590 GT502 GF594 GN224 GQ240 GW245 GY592 HT509 HN504 HK852 HU36 IN91 ID62 IQ964 IR98 IE353 IS354 IL972 IT39 JM1 JP81 JO962 KZ7 KE254 KG996 KI686 KW965 LA856 LS266 LV371 LB961 LR231 LY218 LI423 LT370 LU352 MO853 MK389 MG261 MY60 MW265 MV960 ML223 MT356 MA212 MQ596 MU230 MR222 MX52 FM691 MD373 MC377 MN976 ME382 MZ258 MM95 NA264 NR674 NP977 NI505 NE227 NG234 NO47 NZ64 OM968 NL31 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PL48 PT351 PR1 GB44 CF236 CZ420 DO1 RW250 RO40 RU7 WS685 KN1 SM378 VC1 LC1 ST239 SN221 RS381 SC248 SL232 SG65 SX1 SY963 SO252 LK94 ZA27 SD249 SS211 SE46 CH41 SR597 TH66 TW886 TZ255 TJ992 TL670 TG228 TO676 TT1 TN216 TM993 TR90 TV688 UA380 UG256 UY598 UZ998 VU678 VA39 VE58 VN84 YE967 DJ253 ZM260 ZW263'.split(' ').map((x) => [x.slice(0, 2), x.slice(2)]);
  const nombre = (() => { try { const d = new Intl.DisplayNames(['es'], { type: 'region' }); return (c) => d.of(c); } catch (e) { return (c) => c; } })();
  L.PAISES = C.map(([id, codigo]) => ({ id, codigo, nombre: nombre(id) })).sort((a, b) => (a.id === 'CO' ? -1 : b.id === 'CO' ? 1 : a.nombre.localeCompare(b.nombre, 'es')));
  /* «+57 3001112233» → país y número. Lo guardado sin indicativo se toma como de Colombia. */
  L.partirCelular = (t) => {
    const m = /^\+(\d{1,4}) (\d+)$/.exec(String(t || '').trim());
    if (!m) return { pais: 'CO', numero: String(t || '').replace(/\D/g, '') };
    const p = m[1] === '1' ? 'US' : m[1] === '7' ? 'RU' : m[1] === '39' ? 'IT' : (L.PAISES.find((x) => x.codigo === m[1]) || {}).id;
    return { pais: p || 'CO', numero: m[2] };
  };
  L.campoCelular = (valor) => {
    const v = L.partirCelular(valor);
    return `<div class="campo"><label for="in-t">Celular</label><div class="tel"><select name="pais" aria-label="Indicativo del país" autocomplete="off">${L.PAISES.map((p) => `<option value="${p.id}"${p.id === v.pais ? ' selected' : ''}>${L.esc(p.nombre)} (+${p.codigo})</option>`).join('')}</select><input id="in-t" name="celular" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" value="${L.esc(v.numero)}"></div></div>`;
  };
  /* Devuelve «+57 3001112233», o vacío si el número no parece bueno */
  L.leerCelular = (f) => {
    const p = L.PAISES.find((x) => x.id === f.elements.pais.value), t = f.elements.celular.value.trim(); let n = t.replace(/\D/g, '');
    if (/^(\+|00)/.test(t)) { n = n.replace(/^00/, ''); if (!n.startsWith(p.codigo)) return ''; n = n.slice(p.codigo.length); }
    else if (p.id === 'CO' && n.length === 12 && n.startsWith('57')) n = n.slice(2);
    if (n.length < 5 || n.length > 14 || (p.id === 'CO' && !/^3\d{9}$/.test(n))) return '';
    return `+${p.codigo} ${n}`;
  };
})();

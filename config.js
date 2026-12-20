// Naslov strežnika (Cloudflare Worker). Prazno = isti strežnik kot aplikacija. (self = deluje v strani in v service workerju)
// Če je aplikacija na GitHub Pages, vpiši npr. 'https://promet-obala-javno.tvoje-ime.workers.dev'.
self.PROMET_API = 'https://promet-obala-javno.jrado87.workers.dev';

// Uradni vključek prometne karte promet.si (regija Primorska in Notranjska, širina 720 px).
// Zgeneriran 19. 12. 2026 za domeno jrado87.github.io na https://www.promet.si/sl/vkljucki-spletne-strani
// Deluje samo na tej domeni. Za drugo domeno ga zgeneriraj znova in sem prepiši id in eq.
self.PROMET_SI_EMBED = {
  domain: 'jrado87.github.io',
  id: 'ad939bf4-a6ed-47e5-b779-66de2e706e03',
  w: 720, h: 450,
  eq: 'B1DA654B5B5DB2F003FA45B20970B373851BFDEA8AE8E4D9F937D50DF5A7C4CD1DE1A4B78C136410CBB037102553CEFBFAD9F2D77E46E7071CA4DD76E2ADCF3844FC355B3A693861B30E3B16C4C77E5793A07D9A',
};

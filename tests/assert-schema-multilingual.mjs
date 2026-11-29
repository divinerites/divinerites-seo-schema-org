// Tests v3.1.0 : fixture bilingue fr + de (testdata-multilingual). Node natif, sans dépendance.
// Appelé par assert-schema.mjs quand un second dossier public est passé.
import fs from 'node:fs';
import path from 'node:path';

export function assertMultilingual(publicDir) {
const fail = (file, msg) => { throw new Error(`[multilingual] ${file}: ${msg}`); };
const graphOf = (file) => {
  const html = fs.readFileSync(path.join(publicDir, file), 'utf8');
  const scripts = [...html.matchAll(/<script\s+type=(?:"application\/ld\+json"|application\/ld\+json)>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1) fail(file, `expected one JSON-LD script, got ${scripts.length}`);
  const schema = JSON.parse(scripts[0][1]);
  if (schema['@context'] !== 'https://schema.org') fail(file, 'invalid context');
  const graph = schema['@graph'];
  const ids = graph.map((e) => e['@id']).filter(Boolean);
  if (new Set(ids).size !== ids.length) fail(file, 'duplicate entity IDs');
  if (JSON.stringify(graph).includes('@')  && /"[^"]+@[^"]+\.[a-z]+"/.test(JSON.stringify(graph))) fail(file, 'email emitted');
  return graph;
};
const byType = (graph, type) => graph.filter((e) => [].concat(e['@type']).includes(type));
const one = (file, graph, type) => {
  const found = byType(graph, type);
  if (found.length !== 1) fail(file, `expected one ${type}, got ${found.length}`);
  return found[0];
};

const ORG = 'https://example.org/#organization';
const pages = {
  fr: { home: 'index.html', food: 'food-truck/index.html', lang: 'fr-CH', homeLabel: 'Accueil' },
  de: { home: 'de/index.html', food: 'de/food-truck/index.html', lang: 'de-CH', homeLabel: 'Startseite' },
};

for (const [lang, p] of Object.entries(pages)) {
  // Organization : type configurable, @id stable entre langues, champs d'organisation.
  const g = graphOf(p.home);
  const org = one(p.home, g, 'Organization');
  if (JSON.stringify(org['@type']) !== '["Organization","LocalBusiness"]') fail(p.home, `organizationType ${org['@type']}`);
  if (org['@id'] !== ORG) fail(p.home, `organization @id not stable: ${org['@id']}`);
  if (org.legalName !== 'Example Sàrl' || org.alternateName !== 'Example by A & B') fail(p.home, 'legalName/alternateName');
  if (org.identifier?.['@type'] !== 'PropertyValue' || org.identifier.propertyID !== 'UID' || org.identifier.value !== 'CHE-000.000.000') fail(p.home, 'identifier');
  if (org.vatID !== 'CHE-000.000.000 TVA') fail(p.home, 'vatID');
  if (org.sameAs?.length !== 2) fail(p.home, 'generic sameAs');
  if (org.areaServed?.['@type'] !== 'AdministrativeArea') fail(p.home, 'areaServed');
  if (org.contactPoint?.['@type'] !== 'ContactPoint' || org.contactPoint.url !== 'https://example.org/contact/') fail(p.home, 'contactPoint');
  if (!/\.png$/.test(org.logo)) fail(p.home, 'PNG logo');
  if ('email' in org) fail(p.home, 'email must not be emitted by default');
  if (JSON.stringify(org.founder) !== JSON.stringify([{ '@id': 'https://example.org/#person' }, { '@id': 'https://example.org/#person-2' }])) fail(p.home, 'founders');
  // Personnes multiples.
  const persons = byType(g, 'Person');
  if (persons.map((x) => x['@id']).join() !== 'https://example.org/#person,https://example.org/#person-2') fail(p.home, 'person ids');
  if (persons.some((x) => x.worksFor?.['@id'] !== ORG)) fail(p.home, 'person worksFor');
  // inLanguage = locale BCP 47.
  for (const t of ['WebSite', 'WebPage']) if (one(p.home, g, t).inLanguage !== p.lang) fail(p.home, `${t} inLanguage`);

  // FoodEstablishment sans adresse + FAQPage.
  const fg = graphOf(p.food);
  const food = one(p.food, fg, 'FoodEstablishment');
  if (food['@id'] !== 'https://example.org/#foodestablishment') fail(p.food, 'food @id');
  if ('address' in food) fail(p.food, 'food truck must not get an address');
  if (food.parentOrganization?.['@id'] !== ORG || food.servesCuisine !== 'Cuisine de saison' || food.areaServed !== 'Valais') fail(p.food, 'food fields');
  const faq = one(p.food, fg, 'FAQPage');
  if (faq.mainEntity?.length !== 2 || faq.mainEntity[0]['@type'] !== 'Question' || faq.mainEntity[0].acceptedAnswer?.['@type'] !== 'Answer') fail(p.food, 'faq');
  if (faq.inLanguage !== p.lang) fail(p.food, 'faq inLanguage');
  const crumb = one(p.food, fg, 'BreadcrumbList');
  if (crumb.itemListElement[0].name !== p.homeLabel) fail(p.food, `i18n breadcrumb_home ${crumb.itemListElement[0].name}`);
}

// Event complet, organisateur relié.
{
  const file = 'evenements/soiree/index.html';
  const g = graphOf(file);
  const ev = one(file, g, 'Event');
  for (const k of ['name', 'startDate', 'endDate', 'location', 'offers', 'performer', 'image', 'description']) if (!(k in ev)) fail(file, `event ${k}`);
  if (ev.eventStatus !== 'https://schema.org/EventScheduled') fail(file, 'eventStatus');
  if (ev.eventAttendanceMode !== 'https://schema.org/OfflineEventAttendanceMode') fail(file, 'eventAttendanceMode');
  if (ev.location['@type'] !== 'Place' || ev.location.address?.addressLocality !== 'Sierre') fail(file, 'location');
  if (ev.offers.availability !== 'https://schema.org/InStock' || ev.offers.priceCurrency !== 'CHF') fail(file, 'offers');
  if (ev.organizer?.['@id'] !== ORG) fail(file, 'organizer');
  if (ev.image?.['@type'] !== 'ImageObject' || ev.image.width !== 256 || ev.image.height !== 256) fail(file, 'ImageObject width/height');
  if (!one(file, g, 'WebPage').mainEntity.some((m) => m['@id'] === ev['@id'])) fail(file, 'event in mainEntity');
  // Fil d'Ariane imbriqué sur 3 niveaux.
  const items = one(file, g, 'BreadcrumbList').itemListElement;
  if (items.map((i) => i.name).join('|') !== 'Accueil|Événements|Soirée') fail(file, `nested breadcrumb ${items.map((i) => i.name)}`);
  if (items.map((i) => i.position).join() !== '1,2,3') fail(file, 'breadcrumb positions');
}

// Liste d'événements vide : aucun Event.
{
  const file = 'agenda/index.html';
  if (byType(graphOf(file), 'Event').length !== 0) fail(file, 'empty events list must emit no Event');
}

console.log('Schema.org multilingual tests passed');
}

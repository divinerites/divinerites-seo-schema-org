# seo-schema-org

## About

Put schema.org on Web pages and business/location pages based on local variables from `config.toml`.

This library keeps a generic mapping layer between:
- the schema.org fields expected by the partials;
- the real variable names used by each Hugo site.

## Changelog

### v3.1.0 - 29 novembre 2026

Tested with Hugo 0.170.1 (`bash tests/test.sh`). All additions are opt-in: with the
3.0.x configuration, the JSON-LD output is byte-identical (only nested-page breadcrumbs change).

- New `typeseo` values: `organization` (type set by `organizationType`, e.g. `["Organization", "LocalBusiness"]`),
  `foodestablishment` (own `food*` mappings, address optional), `event` (one `Event` per item of a list,
  nothing when the list is empty) and `faqpage` (`{question, answer}` list)
- Organization fields, all optional and mapped: `legalName`, `alternateName`, `identifier` + `identifierPropertyID`
  (emitted as `PropertyValue`), `vatID`, `taxID`, `foundingDate`, `areaServed` (+ `areaServedType`), `contactPoint`
  (`contactTelephone`, `contactType`, `contactUrl`, `contactLanguage`), `parentOrganization` / `subOrganization` /
  `department` (`"#anchor"` or URL), `hasMap`, `slogan`, `founder` from `persons` (`foundersFromPersons`)
- Generic `sameAs` mapping (any URL list), merged with the historical facebook/twitter/youtube links, without duplicates
- `BreadcrumbList` built from `.Ancestors`: one item per level; home label from `params.home`, then the i18n key
  `breadcrumb_home` (en, fr, de, it provided), then the site title
- `params.seo_schema.entity_id_base = true` (or a language code): business entities keep the same `@id` in every language
- `inLanguage` uses the BCP 47 locale (`languages.<lang>.locale`, e.g. `fr-CH`) and falls back to the language code
- Several persons: `persons` mapping (list of `{givenName, familyName, name, jobTitle, image, sameAs}`), with
  `@id` `#person`, `#person-2`…; the 3.0.x `personName` fields still work
- `params.seo_schema.image_object = true`: images become `ImageObject` with `width` / `height`; page resources are looked up first
- Warning when the logo is an SVG (Google expects a raster logo)
- No `email` is emitted unless the `email` mapping is set
- `legacy/` partials are kept in 3.1.0 and will be removed in v4
- New fixture `testdata-multilingual/` (fr-CH + de-CH) with its assertions in `tests/assert-schema-multilingual.mjs`,
  called by `tests/assert-schema.mjs` (native Node, no dependency)

### v3.0.2 - 10 septembre 2026

- Keep business entity names and descriptions stable across pages, with optional `businessName` and `businessDescription` mappings
- Use the page title for `WebPage.name` and allow a concise `breadcrumbTitle` in breadcrumbs

### v3.0.1 - 10 septembre 2026

- Declare the Go/Hugo module path as `github.com/divinerites/divinerites-seo-schema-org/v3`

### v3.0.0 - 10 septembre 2026

- Generate one JSON-LD script and one `@graph` per page
- Link `WebSite`, `WebPage`, business entities, optional `Person`, and optional `BreadcrumbList` with stable `@id` values
- Accept `typeseo` as either a string or an array
- Use the page publication and modification dates instead of build time
- Support multiple phone numbers, separate weekday/weekend opening hours, and optional `priceRange`
- Treat unmapped optional fields as absent instead of failing the Hugo build
- Resolve mappings from Hugo parameters or language data files with `data.*`; arrays of mappings are combined into a list
- Build `priceRange` from separate amount/symbol fields and `Person.name` from given/family names when needed
- Breaking change for custom `seo_metadata_js_<type>.html` partials: they must return an entity `dict`; the entry point owns JSON serialization

### v2.1 - 26 juillet 2026

- Add support for `Restaurant`
- Add support for `VacationRental`
- Add support for `EventVenue`
- Document new `params.seo_json` mappings for restaurant, chalet rental and private events pages

### v2.0 - 26 juillet 2026

- **Performance**: invariant SEO variables (social, logo, geo, address, phone, opening hours, priceRange) are cached with `partialCached`, split by language for multilingual sites
- **Robustness**: JSON-LD is generated with `jsonify` from Go template `dict` objects instead of manual string concatenation
- **Simplification**: common variable initialization shared by `LocalBusiness`, `LodgingBusiness`, etc. is now factorized in `seo_common_vars.html`
- **Build safety**: a missing `typeseo` partial no longer breaks the Hugo build; a clear warning is emitted instead with `templates.Exists`
- The main image fingerprint is no longer computed twice for `image` and `photo`

### v1.2 - 22 juillet 2020

- Tout en Asset

### v1.1 - 12 juillet 2020

- Ajoute js_campground SPECIFIQUE

## Usage

1 - Define the mapping for the relevant `params.seo_json` fields.
2 - Add `typeseo = "localbusiness"` or `typeseo = ["localbusiness", "restaurant"]` in Params and/or front matter.
3 - The library loads each matching `seo_metadata_js_<type>.html` partial and includes its entity in the page graph.

Example:

```toml
[params.seo_json]
  officeAddress       = "addresse.addresse"
  officeAddressVille  = "addresse.ville"
  officeAddressRegion = "addresse.region"
  officeAddressCP     = "addresse.cp"
  officeAddressPays   = "addresse.pays"

[params.seo_schema]
  breadcrumb = true

[params.addresse]
  addresse = "202, avenue de Colmar (Neudorf-Meinau)"
  cp = "67100"
  ville = "Strasbourg"
  pays = "France"
  region = "Alsace"
```

### `config.toml`

File: `config.toml`

```toml
[params.seo_json]
  # basic used by website
  social_facebook   = "my real variable name"
  social_twitter    = "my real variable name"
  social_instagram  = "my real variable name"
  image             = "my real variable name"
  defaultKeywords   = "my real variable name"
  businessName      = "my real variable name"
  businessDescription = "my real variable name"

  # used by localbusiness / lodgingbusiness / restaurant / vacationrental / eventvenue
  logo              = "my real variable name"
  geo_type          = "my real variable name"
  geo_latitude      = "my real variable name"
  geo_longitude     = "my real variable name"

  officeAddress       = "my real variable name"
  officeAddressName   = "my real variable name"
  officeAddressVille  = "my real variable name"
  officeAddressRegion = "my real variable name"
  officeAddressCP     = "my real variable name"
  officeAddressPays   = "my real variable name"

  # officePhones takes precedence; officePhone remains supported.
  officePhone = "my real variable name"
  officePhones = "my real variable name"

  # should be a dictionary / array like:
  # ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]
  officeHorairesJours = "my real variable name"
  officeHorairesOpen  = "my real variable name"
  officeHorairesClose = "my real variable name"
  officeHorairesJoursWE = "my real variable name"
  officeHorairesOpenWE  = "my real variable name"
  officeHorairesCloseWE = "my real variable name"

  priceRange = "my real variable name"
  # alternative for a centralized amount and display symbol
  priceAmount         = "data.contact.tarifMontant"
  priceCurrencySymbol = "data.contact.tarifSymbole"

  # optional Person entity
  personName     = "my real variable name"
  personGivenName  = "data.contact.first_name"
  personFamilyName = "data.contact.last_name"
  personJobTitle = "my real variable name"
  personImage    = "my real variable name"

  # used by lodgingbusiness
  checkinTime   = "my real variable name"
  checkoutTime  = "my real variable name"
  numberOfRooms = "my real variable name"
  petsAllowed   = "my real variable name"

  # used by restaurant
  servesCuisine       = "TODO"
  acceptsReservations = "TODO"
  hasMenu             = "TODO"

  # used by vacationrental
  numberOfBedrooms = "TODO"
  occupancy        = "TODO"
  amenityFeature   = "TODO"
  # numberOfRooms and petsAllowed can be reused from lodgingbusiness

  # used by eventvenue
  maximumAttendeeCapacity = "TODO"
  smokingAllowed          = "TODO"
  # amenityFeature can be reused here too
```

### HTML template usage

Inside your `<head>` section:

```go-html-template
{{ partial "seo_metadata.html" . }}
```

### Frontmatter examples

#### Restaurant page

```toml
typeseo = ["restaurant"]
```

#### Chalet or room rental page

```toml
typeseo = ["vacationrental"]
```

#### Private events / weddings / seminars page

```toml
typeseo = ["eventvenue"]
```

#### Multiple types on the same page

```toml
typeseo = ["localbusiness", "restaurant"]
```

## Supported types

| `typeseo` value | schema.org type | Typical usage |
|---|---|---|
| `localbusiness` | `LocalBusiness` | Main business page |
| `lodgingbusiness` | `LodgingBusiness` | Hotel / guest house / lodging page |
| `restaurant` | `Restaurant` | Restaurant or food service page |
| `vacationrental` | `VacationRental` | Chalet, lodge, rental unit, room rental page |
| `eventvenue` | `EventVenue` | Weddings, seminars, private events, receptions |
| `organization` | `Organization` (or `organizationType`) | Company identity, `@id` `#organization` |
| `foodestablishment` | `FoodEstablishment` | Food truck, stand, catering, `@id` `#foodestablishment` |
| `event` | `Event` (list) | Dated public events listed in front matter or data |
| `faqpage` | `FAQPage` | Page with a visible FAQ |
| `web` | `WebPage` | Base schema generated on all pages |

`WebSite` and `WebPage` are always generated. The `web` value is accepted for
backward compatibility but is not required. Set
`params.seo_schema.breadcrumb = true` to add a `BreadcrumbList` to non-home
pages. A `Person` is added when `personName` resolves to a non-empty value.
Set `params.seo_schema.inherit_site_types = true` when site-level `typeseo`
must also apply to every page that does not define its own value.

## Architecture internals

| File | Role |
|---|---|
| `seo_metadata.html` | Entry point. Builds and serializes the single JSON-LD `@graph` |
| `seo_common_vars.html` | Combines shared SEO variables for a page |
| `seo_common_vars_site.html` | Resolves and caches invariant site-level SEO variables, with multilingual cache isolation |
| `seo_find_param.html` | Maps generic library field names to the actual site variable names defined in `[params.seo_json]` |
| `seo_metadata_js_website.html` / `seo_metadata_js_web.html` | Base `WebSite` and `WebPage` entities |
| `seo_metadata_js_person.html` / `seo_metadata_js_breadcrumb.html` | Optional `Person` and `BreadcrumbList` entities |
| `seo_metadata_js_localbusiness.html` | `LocalBusiness` schema |
| `seo_metadata_js_lodgingbusiness.html` | `LodgingBusiness` schema |
| `seo_metadata_js_restaurant.html` | `Restaurant` schema |
| `seo_metadata_js_vacationrental.html` | `VacationRental` schema |
| `seo_metadata_js_eventvenue.html` | `EventVenue` schema |
| `seo_metadata_js_organization.html` / `seo_metadata_js_foodestablishment.html` | `Organization` and `FoodEstablishment` (v3.1.0) |
| `seo_metadata_js_event.html` / `seo_metadata_js_faqpage.html` | `Event` list and `FAQPage` (v3.1.0) |
| `seo_common_vars_org.html` | Optional organization fields, cached per language (v3.1.0) |
| `seo_entity_base.html` / `seo_ref.html` | `@id` base of business entities and `"#anchor"` references (v3.1.0) |
| `seo_language.html` / `seo_image_object.html` / `seo_postal_address.html` | BCP 47 language, `ImageObject`, `PostalAddress` helpers (v3.1.0) |
| `seo_metadata_title.html` / `seo_metadata_description.html` | Resolve SEO title and description with fallback logic |

## Add a new schema.org type

1. Create `layouts/partials/seo_metadata_js_<type>.html`
2. Reuse common variables:
   ```go-html-template
   {{- $seo := partial "seo_common_vars.html" . -}}
   ```
3. Add type-specific variables:
   ```go-html-template
   {{- $seo_myVar := partial "seo_find_param.html" (dict "context" . "var" "myVar") -}}
   ```
4. Add the mapping in `[params.seo_json]`
5. Return the entity `dict`:
   ```go-html-template
   {{ return $entity }}
   ```

Do not serialize the custom entity. `seo_metadata.html` serializes the complete
graph once.

### Mapping values from data files

A mapping normally resolves a Hugo parameter, preserving the historical API:

```toml
officeAddress = "global.seo.addresse.addresse"
```

Prefix the path with `data.` to resolve it below the current language in
`data/<language>/`. A mapping can also be an array when the schema property
expects multiple values:

```toml
officePhones = ["data.contact.phone1", "data.contact.phone2"]
```

Missing data paths are omitted without failing the build.

If `typeseo = ["mytype"]` is declared but `seo_metadata_js_mytype.html` does not exist, the build will emit a warning instead of crashing.

## Multilingual notes

Since v3.1.0, `inLanguage` uses the language `locale` (BCP 47) and `entity_id_base` keeps business `@id` values identical across languages. The breadcrumb home label is translated with the `breadcrumb_home` i18n key.

`seo_common_vars_site.html` uses `partialCached` with language isolation. This means multilingual sites can define different address, phone or opening hours values per language without cache collisions.

## Notes for the new types

### v3.1.0 mapping examples

```toml
[params]
  typeseo = ["organization"]

  [params.seo_schema]
    breadcrumb = true
    inherit_site_types = true
    entity_id_base = true   # same @id for the company in every language
    image_object = true     # ImageObject with width / height

  [params.seo_json]
    organizationType = "org.types"           # ["Organization", "LocalBusiness"]
    legalName = "org.legalName"
    identifier = "org.uid"                    # e.g. the Swiss UID
    identifierPropertyID = "org.uidProperty"  # "UID"
    vatID = "org.vat"
    sameAs = "org.sameAs"                     # list of profile / registry URLs
    areaServed = "org.area"
    persons = "org.persons"                   # [{ givenName, familyName, jobTitle }, …]
    foundersFromPersons = "org.foundersFromPersons"
    # FoodEstablishment: no address unless foodAddress* is mapped
    foodName = "truck.name"
    foodAreaServed = "truck.area"
    foodServesCuisine = "truck.cuisine"
    foodParentOrganization = "truck.parent"   # "#organization"
    # Event and FAQPage read lists from the page front matter (or data.*)
    events = "events"
    eventOrganizer = "org.ref"                # "#organization"
    faq = "faq"
```

Front matter of a page with events (an empty or missing list emits no `Event`):

```toml
typeseo = ["organization", "event"]
[[events]]
  name = "…"
  startDate = "2027-07-03T18:00:00+02:00"
  eventStatus = "EventScheduled"
  eventAttendanceMode = "OfflineEventAttendanceMode"
  [events.location]
    name = "…"
    [events.location.address]
      locality = "…"
      country = "CH"
```

Front matter of a page with a visible FAQ:

```toml
typeseo = ["organization", "faqpage"]
[[faq]]
  question = "…"
  answer = "…"
```

FAQ note: Google removed FAQ rich results on 7 May 2026, and the Rich Results Test no longer
checks this type since June 2026 (validate it on validator.schema.org). `FAQPage` stays valid
schema.org and is still read by Bing and AI answer engines; only mark up a FAQ that is visible on the page.

Full example: `testdata-multilingual/config.toml`.

### Restaurant

Recommended use:
- restaurant overview page
- menu page
- dining page for a hotel, chalet or lodge website

Specific fields:
- `servesCuisine`
- `acceptsReservations`
- `hasMenu`

### VacationRental

Recommended use:
- one page per chalet
- one page per rental unit
- one detailed room or suite page when treated like a rental unit

Specific fields:
- `numberOfRooms`
- `numberOfBedrooms`
- `occupancy`
- `amenityFeature`
- `petsAllowed`

### EventVenue

Recommended use:
- weddings page
- seminars page
- private hire / receptions page
- corporate events page

Specific fields:
- `maximumAttendeeCapacity`
- `amenityFeature`
- `smokingAllowed`

`Event` markup is intentionally not included here. It should be added later on dedicated agenda or event detail pages.

## Credits

- Copyright © 2020-2026, Didier Georgieff divinerites@gmail.com

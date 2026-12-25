# PHONEDATA

Portfolio data assets sorted out of the phone dump (`D:\phonme`, index of 2026-12-25) that were not yet on [FinalPortfolio](https://github.com/swappy-ops/FinalPortfolio). This repository is the staging area for content additions; nothing here is modified from the source files, only renamed to URL-safe kebab-case.

Every file's original path, byte size, and SHA-256 is recorded in `manifest.json`.

Browse the files at [swappy-ops.github.io/PHONEDATA](https://swappy-ops.github.io/PHONEDATA/).

This mirror (`csi-roomj`) serves the investigation-room build — evidence wall, examination bench, timeline, COGNITION v5 and catalogue — from <https://swappy-ops.github.io/csi-roomj/>.

## Canonical archive serving and deploy-time assembly

This build is a mirror: the sixteen archive artefacts themselves are not re-committed here. They stay canonical in the public archive repository ([swappy-ops/PHONEDATA](https://github.com/swappy-ops/PHONEDATA)), where every file is byte-identical to this build (git blob SHAs verified file-by-file at packaging time) and serves from `https://swappy-ops.github.io/PHONEDATA/`.

`assets/binserve.js` enforces the provenance chain at runtime:

- **Byte-level artefacts** (`academic/scratch-games-guide.pdf`, `experience/resume.pdf`, `experience/resume-internshala.pdf`, `web-artefacts/stars-and-pines/stars-and-pines-operations-pack.zip`) are fetched from the canonical host, SHA-256-checked against the manifest values recorded in `assets/evidence.js`, and served as Blob URLs — "Open original" links and the examination bench's original pane deliver the byte-identical artefact or nothing.
- **HTML artefacts** (protest protocol, Kasar, DigiDhaara, Stars & Pines, earlier builds) are linked and embedded straight from the canonical host, so exactly one serving copy of each exhibit exists.
- If the archive is unreachable, navigation falls back to the canonical URL itself. `manifest.json` (local) remains the identity document.

Large build outputs are committed as ordered parts and concatenated at deploy time (the workflow runs `cat`):

- `cat parts/transcripts/*.part > assets/transcripts.js` — transcript data re-serialised with short lines; the parsed object is asserted identical to the compact build (16 records, verified in Node).
- `cat parts/cognition-v5/*.part > cognition-v5/index.html` — byte-exact line chunks of the COGNITION v5 single-file build (concatenation rebuilds the file exactly).

The originals are never modified; `manifest.json` stays the identity document.

## Hosted build: COGNITION v5

[COGNITION v5](https://swappy-ops.github.io/PHONEDATA/cognition-v5/) is a new single-file build hosted in this repo at `cognition-v5/index.html`, separate from the 15 phone-dump files above and not listed in `manifest.json`. It evolves the earlier EVOLVED page (`web-artefacts/earlier/swapnil-evolved.html`) and COGNITION v4, merges the relational map, replaces the presentational metrics with counts from the journal export, and groups nine public repositories under the four sections they relate to. v5 also expands the archive from 6 excerpts to 30 full poem texts (23 from Collected Poems, 4 later EVOLVED sources, the jashn-e-mrityu stage text, the Semantic Observatory dataset poem and I - VII), adds a two-track timeline (the 6 relational phases and a dated milestone list with a 237-entry year chart), an interactive full-viewport orbit display with real entry links (drag, zoom, hover, click to open, pulse, speed, pause), full-text search (`/` or Ctrl+K), direct links for every person, poem, signal, journal entry, system and concept, language and year filters, expandable poems, repository notes, an index, a glossary and a colophon. Source: committed as ordered parts under `parts/cognition-v5/`, concatenated to `cognition-v5/index.html` at deploy time.

## Contents

### `academic/`
| File | Source | For |
| --- | --- | --- |
| `scratch-games-guide.pdf` | `01-AMITY\Download\Scratch_Games_Guide_Swapnil_Karki.pdf` | Scratch guide carrying your name (Oct 2025) |

### `experience/`
| File | Source | For |
| --- | --- | --- |
| `resume.pdf` | `01-AMITY\Download\RESUME.pdf` | Downloadable resume for the portfolio |
| `resume-internshala.pdf` | `01-AMITY\Download\SwapnilKarki_InternshalaResume.pdf` | Alternate resume |

### `protest/`
| File | Source | For |
| --- | --- | --- |
| `police-as-performers.html` | `03-PROJECTS\protest-sansad-marg\Police as Performers.html` | Research protocol artefact for the Sansad Marg protest thread |

### `web-artefacts/`
| File | Source | For |
| --- | --- | --- |
| `kasar/kasar-devi-atlas.html` | `03-PROJECTS\kasar\Download\kasar-devi-atlas.html` | Earlier Kasar build (Kasar Devi Atlas - Geographic Intelligence System) |
| `kasar/kasar-commons.html` | `03-PROJECTS\kasar\Download\kasar-commons.html` | Earlier Kasar build (Kasar Commons - Community Intelligence Platform) |
| `kasar/kasar-devi-commons.html` | `03-PROJECTS\kasar\Download\kasar-devi-commons.html` | Earlier Kasar build (Kasar Devi Commons) |
| `digidhaara/digidhaara-concept.html` | `03-PROJECTS\digidhaara\Download\digidhaara-concept.html` | DigiDhaara - Community Cloud |
| `digidhaara/digidhaara-proposal.html` | `03-PROJECTS\digidhaara\Download\digidhaara-proposal.html` | DigiDhaara project proposal |
| `digidhaara/digidhaara-quotation.html` | `03-PROJECTS\digidhaara\Download\digidhaara-quotation.html` | DigiDhaara quotation |
| `stars-and-pines/stars-and-pines-dashboard.html` | `03-PROJECTS\web-artifacts\Download\stars-and-pines-dashboard.html` | Stars & Pines operations dashboard |
| `stars-and-pines/stars-and-pines-operations-pack.zip` | `03-PROJECTS\stars-pines\Stars_Pines_Operations_Pack.zip` | Operations pack (install, nginx, firebase, checklist, recovery, flow audit) |
| `earlier/swapnil-evolved.html` | `03-PROJECTS\web-artifacts\Download\swapnil_EVOLVED.html` | Earlier "Architecture of a Mind" single-file iteration |
| `earlier/portfolio-earlier.html` | `03-PROJECTS\web-artifacts\Download\index.html` | Earlier single-file portfolio |
| `earlier/bhaichara-cafe-earlier.html` | `03-PROJECTS\web-artifacts\Download\index-1.html` | Earlier Bhai-Chara Cafe build |

## Deliberately not uploaded

- Private and third-party material: chats (`05-PEOPLE-CHATS`, `nihari`), the Android WhatsApp backup, offer letters, other students' files (Niharika NTCC, ayush and Shubham Nayak scratch assignments), library books, downloaded media, APKs, and ROMs.
- Files already in FinalPortfolio: `kasar-devi-digital-twin-5.html` (SHA-256 matches `public/artefacts/kasar-devi-digital-twin/index.html`), `stars-and-pines-v3.5(1).html` (matches `public/artefacts/stars-and-pines-site/index.html`), `campus-marketplace.html`, `menstrual-hygiene-station.html`, and `stars-and-pines-v2.html` (already covered by the site's Stars & Pines V2 entry).
- Not Swapnil's work or authorship unverified: `Game-Analysis-Assignment-8-Ball-Pool (1) copy.pdf` (PDF credits Ayush Verma A021142923009), `Graphic Desiging task 1.pdf` (scanned, no author), `IntelliDB Enterprise Internship Assignment - Graphics.pdf` (company assignment brief), `12 Internship Tasks - Kind Beings.pdf` (Team Kind Beings task brief), `How to Make a Jumping Game in Scratch` (an email forward, not a PDF), `_Scratch.pdf`, `Stigmas script.docx`, `cleaned_faithful_transcript.pdf`, `GD_Task.pdf`, `aaparna`.

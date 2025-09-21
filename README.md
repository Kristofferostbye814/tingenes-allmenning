# Tingenes Allmenning

Kybernetisk styringssystem for "Tingenes Allmenning". Et digitalt fellesgode for å akselerere overgangen til en sirkulær økonomi, drevet av prinsippet "Data Før Magefølelse" og katalysert av EUs Digitale Produktpass (DPP).

## Systemstatus: Direktiv KB-001 - FULLFØRT

Den primære kunnskapsbasen for systemet er etablert. En selvvedlikeholdende ETL-pipeline er implementert ved hjelp av en Firebase Cloud Function (`Sync Engine`).

- **Trigger:** Opplasting av Markdown-filer (`.md`) til `knowledge-documents/` Cloud Storage-bøtten.
- **Prosess:** Funksjonen slår sammen innholdet fra alle `.md`-filer.
- **Output:** En enkelt, konsolidert `gemini_knowledge_bundle.txt`-fil, klar for prosessering av AI-modeller.

Dette etablerer det "Institusjonelle Minnet" og sikrer at systemet kontinuerlig kan lære og oppdatere sin kunnskapsbase automatisk.

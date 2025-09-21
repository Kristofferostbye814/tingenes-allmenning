# Strategidokument: Styringsmotoren

Dette er en detaljert beskrivelse av hvordan algoritmen i "Styringsverktøyet" – spesifikt backend-funksjonen engineGenerateTasksNow – skal designes og operere. Denne motoren er designet for å systematisk omdanne visjonen for "Tingenes Allmenning" til en prioritert liste med arbeidsoppgaver.

## Overordnet Mål for Algoritmen
Algoritmens hovedmål er å bygge bro mellom strategi og utførelse. Den skal identifisere de mest kritiske strategiske manglene (sikre Fokus), og generere konkrete oppgaver for å lukke disse manglene, rangert etter hva som gir mest verdi for innsatsen (sikre datadrevet Prioritering), samtidig som koblingen til visjonen beholdes (sikre Sporbarhet).

## 1. Nødvendig Datagrunnlag (Input)
Algoritmen er avhengig av strukturert data som prosjektlederen vedlikeholder via task-engine.html. Følgende dataobjekter er nødvendige:

### Strategiske Mål (Visjon)
- **ID:** Unik identifikator.
- **Beskrivelse:** Overordnet målsetting.
- **Strategisk_Vekt:** (f.eks. 1-10). Angir målets relative viktighet i den overordnede visjonen.

### Brukerhistorier (Behov)
- **ID:** Unik identifikator.
- **Beskrivelse:** "Som en [bruker] ønsker jeg..."
- **Status:** (f.eks. Venter, I Arbeid, Fullført).
- **Estimert_Verdi (V):** (f.eks. 1-13, Fibonacci). Angir forventet verdi for brukerne/virksomheten.
- **Tilknyttede_Mål_IDer:** Liste over ID-er til Strategiske Mål denne historien støtter.

### Oppgavemaler (Dekomponeringsregler)
- Forhåndsdefinerte regler som beskriver hvordan en type brukerhistorie brytes ned til tekniske oppgaver.
- Inneholder basisestimater for Innsats (E) og Risiko (R).

## 2. Algoritmen: `engineGenerateTasksNow`
Når "Kjør selvanalyse nå" aktiveres, utfører motoren følgende steg:

### Steg 1: Datainnsamling
Hent all relevant data (Mål, Brukerhistorier, Oppgavemaler) fra databasen for å danne et øyeblikksbilde av prosjektet.

### Steg 2: Strategisk Gap-Analyse (Fokus)
Hensikten er å kvantifisere hvor mye som gjenstår på hvert strategiske mål, og hvor kritisk dette gapet er.

- **Kalkuler Oppfyllelsesgrad:** For hvert Strategiske Mål, beregn hvor stor andel av den totale verdien som er levert.
  - Summer `Estimert_Verdi` (V) for alle tilknyttede brukerhistorier (`Total_V`).
  - Summer `Estimert_Verdi` (V) kun for historier med `Status = Fullført` (`Fullført_V`).
  - `Oppfyllelsesgrad = Fullført_V / Total_V`

- **Kalkuler GapScore:** Vekt det gjenværende arbeidet mot målets strategiske viktighet.
  - `GapScore = (1.0 - Oppfyllelsesgrad) * Strategisk_Vekt`

- **Identifiser Fokusområder:** Målene med høyest `GapScore` er nå systemets fokusområder.

```python
# Pseudokode for Steg 2
GAP_SCORES = {}
for goal in AlleStrategiskeMål:
  tilknyttede_historier = hent_historier_for_mål(goal.ID)
  Total_V = sum(h.Estimert_Verdi for h in tilknyttede_historier)
  Fullført_V = sum(h.Estimert_Verdi for h in tilknyttede_historier if h.Status == 'Fullført')

  if Total_V > 0:
    Oppfyllelsesgrad = Fullført_V / Total_V
  else:
    Oppfyllelsesgrad = 0 # Eller 1.0 hvis ingen historier er definert ennå

  GapScore = (1.0 - Oppfyllelsesgrad) * goal.Strategisk_Vekt
  GAP_SCORES[goal.ID] = GapScore
```

### Steg 3: Utvelgelse og Scoring av Brukerhistorier
Hensikten er å finne de mest relevante, ugjorte brukerhistoriene som kan lukke de identifiserte gapene.

- **Filtrer Kandidater:** Hent alle brukerhistorier med `Status = Venter`.
- **Kalkuler RelevansScore:** Kalkuler en score for hver historie basert på dens egenverdi OG `GapScore` til målene den støtter.
  - `RelevansScore = Estimert_Verdi (V) * Høyeste_GapScore_For_Tilknyttede_Mål`
- **Sorter og Velg:** Sorter brukerhistoriene etter synkende `RelevansScore` og velg de Topp N (f.eks. 5-10).

```python
# Pseudokode for Steg 3
RELEVANTE_HISTORIER = []
VentendeHistorier = hent_historier_med_status('Venter')

for story in VentendeHistorier:
  # Finn den høyeste GapScore blant målene denne historien støtter
  Høyeste_GapScore = 0
  for mål_id in story.Tilknyttede_Mål_IDer:
    score = GAP_SCORES.get(mål_id, 0)
    if score > Høyeste_GapScore:
      Høyeste_GapScore = score

  if Høyeste_GapScore > 0:
    story.RelevansScore = story.Estimert_Verdi * Høyeste_GapScore
    RELEVANTE_HISTORIER.append(story)

# Sorter og velg Topp N
RELEVANTE_HISTORIER.sort(key=lambda x: x.RelevansScore, reverse=True)
Utvalgte_Historier = RELEVANTE_HISTORIER[:10]
```

### Steg 4: Dekomponering (Fra Historie til Oppgave)
Hensikten er å bryte ned de utvalgte brukerhistoriene til konkrete, tekniske oppgaver.

- **Match mot Maler:** For hver utvalgte historie, finn den relevante Oppgavemalen.
- **Generer Oppgaver:** Opprett nye oppgave-objekter basert på malen.
- **Tildel Parametere og Sporbarhet:**
  - Koble oppgavens ID til Brukerhistoriens ID.
  - Tildel Innsats (E) og Risiko (R) fra malen.
  - **Kritisk:** Oppgaven arver `RelevansScore` fra brukerhistorien.

### Steg 5: Automatisk Prioritering (Verdi vs. Kostnad)
Hensikten er å gi en objektiv rekkefølge. Vi bruker metodikken Weighted Shortest Job First (WSJF).

- **Kalkuler Prioritetsscore:**
  - `Prioritetsscore = (Arvet RelevansScore + Risiko (R)) / Innsats (E)`
- **Forklaring:**
  - Vi bruker `RelevansScore` som hoveddriver for verdi.
  - Vi legger til `Risiko` fordi det er verdifullt å redusere usikkerhet tidlig.
  - Vi deler på `Innsats` (kostnaden). Dette gjør at "quick wins" flyter til toppen.

```python
# Pseudokode for Steg 5
GENERERTE_OPPGAVER = []
# (Anta NyeOppgaver er listen opprettet i Steg 4)
for task in NyeOppgaver:
  if task.Innsats <= 0:
    task.PriorityScore = float('inf')
  else:
    task.PriorityScore = (task.ArvetRelevansScore + task.Risiko) / task.Innsats
  GENERERTE_OPPGAVER.append(task)

GENERERTE_OPPGAVER.sort(key=lambda x: x.PriorityScore, reverse=True)
```

### Steg 6: Output og Presentasjon
Lagre de nye oppgavene i databasen og send den ferdig sorterte listen tilbake til `task-engine.html` for visning.

## 3. Feedback-Loopen (Selvkorrigering)
Algoritmen er syklisk og selvkorrigerende.
- **Utførsel:** Teamet fullfører oppgaver.
- **Oppdatering:** `Status` på Brukerhistorier oppdateres.
- **Neste Syklus:** Neste gang motoren kjøres, vil `GapScore` for målene justeres automatisk, og systemet skifter fokus til det neste, mest kritiske området.

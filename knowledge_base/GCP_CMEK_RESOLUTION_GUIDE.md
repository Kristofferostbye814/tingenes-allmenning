# Steg-for-steg-guide: Deaktivering av CMEK Sikkerhetsregler

Dette er en guide for administratorer for å deaktivere de to sikkerhetsreglene (Organization Policies) i Google Cloud som kan forhindre opprettelsen av Firebase-tjenester som Firestore.

## Steg 1: Naviger til "Organization Policies"
Først må du komme deg til riktig side i Google Cloud Console.

1.  Åpne **Google Cloud Console** og sørg for at du har valgt riktig prosjekt, **skifter-dpp-pilot**, i prosjektvelgeren øverst på siden.
2.  Bruk **søkefeltet** øverst og søk etter **"Organization Policies"**. Klikk på resultatet for å gå til siden.
3.  *Alternativt:* Åpne navigasjonsmenyen (☰) til venstre, velg **"IAM & Admin"** og deretter **"Organization Policies"**.

## Steg 2: Finn den Første Regelen (restrictNonCmekServices)
Nå skal du finne den første regelen som blokkerer Firestore.

1.  På "Organization Policies"-siden ser du en liste med mange regler. Øverst i denne listen er det et **Filter-felt**.
2.  Kopier og lim inn ID-en til den første regelen i filter-feltet:
    `gcp.restrictNonCmekServices`
3.  Listen vil nå kun vise denne ene regelen. Klikk på navnet på regelen for å åpne detaljsiden for den.

## Steg 3: Deaktiver den Første Regelen
Inne på detaljsiden for regelen skal du slå den av.

1.  Du vil se at regelen er "Enforced" (Håndhevet). Klikk på knappen **"Edit policy"** (Rediger policy).
2.  På den nye siden velger du **"Customize"** (Tilpass).
3.  Under "Enforcement" (Håndhevelse) vil du se en regel. Klikk på **søppelbøtte-ikonet** (🗑️) ved siden av denne regelen for å fjerne den.
4.  Nå som ingen regel er satt, vil statusen for håndhevelse endres. Klikk på **"Save"** (Lagre).
5.  Systemet kan be deg bekrefte endringen. Godta dette. Regelen vil nå vises som "Not enforced" (Ikke håndhevet) eller "Off".

## Steg 4: Gjenta for den Andre Regelen
Nå gjør du nøyaktig det samme for den andre regelen.

1.  Gå tilbake til "Organization Policies"-siden.
2.  Lim inn ID-en til den andre regelen i **Filter-feltet**:
    `gcp.restrictCmekCryptoKeyProjects`
3.  Klikk på regelen for å åpne den, velg **"Edit policy"**, **"Customize"**, fjern regelen ved å klikke på **søppelbøtte-ikonet**, og **lagre**.

Når begge reglene er deaktivert, er blokkeringen borte. Vent et par minutter, og gi deretter signal om at jeg kan forsøke å initialisere Firestore på nytt.

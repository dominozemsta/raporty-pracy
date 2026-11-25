# Raporty Pracy

Aplikacja webowa do tworzenia, przeglądania i archiwizowania raportów z pracy wraz z załącznikami graficznymi. Projekt jest w pełni skonteneryzowany i wyposażony w wielopoziomowy system kopii zapasowych (lokalna rotacja plików CSV + replikacja bazy oraz zdjęć do S3 / LocalStack).

---

## Główne funkcjonalności

* **Zarządzanie raportami:** Tworzenie, edycja, przeglądanie i usuwanie raportów zapisywanych w relacyjnej bazie SQLite (`better-sqlite3`).
* **Obsługa załączników graficznych:** Przesyłanie zdjęć z walidacją po stronie serwera (`Multer`), zapis plików bezpośrednio na wolumenie dyskowym (`/data/uploads`) oraz serwowanie ich przez dedykowany endpoint API.
* **Eksport i import CSV (RFC 4180):** Pełny zrzut bazy raportów oraz metadanych zdjęć do pojedynczego pliku CSV i możliwość jego ponownego zaimportowania.
* **Automatyczne kopie zapasowe z rotacją:** Przy uruchomieniu serwera oraz po każdej operacji zapisu/usunięcia raportu lub zdjęcia tworzona jest migawka CSV w `/data/backups` z automatycznym utrzymaniem 15 najnowszych plików.
* **Replikacja i odzyskiwanie z S3 (LocalStack):** Każda migawka CSV (`backups/`) oraz każdy wgrany plik obrazu (`uploads/`) są automatycznie wysyłane do bucketa S3. W przypadku braku pliku zdjęcia na dysku lokalnym (np. po usunięciu raportu i ponownym imporcie z CSV), serwer automatycznie przywraca go z S3 na żądanie.

---

## Stos technologiczny

* **Backend:** Node.js 22, Express, `better-sqlite3`, `multer`, `@aws-sdk/client-s3`
* **Frontend:** SPA budowane w wieloetapowym obrazie Docker (`client/` -> `/app/dist`)
* **Infrastruktura i storage:** Docker, Docker Compose, LocalStack (emulacja AWS S3)

---

## Struktura projektu

```text
raport-pracy/
├── client/                  # Kod źródłowy aplikacji frontendowej
├── db/                      # Schemat i inicjalizacja bazy SQLite
├── src/
│   ├── config/              # Konfiguracja ścieżek (/data/reports.db, uploads, backups)
│   ├── constants/           # Komunikaty błędów i stałe aplikacji
│   ├── middleware/          # Konfiguracja Multer (upload zdjęć)
│   ├── routes/              # Endpointy API (raporty, obrazy, eksport/import CSV)
│   └── services/
│       ├── backupService.js # Generowanie migawek CSV i rotacja 15 plików lokalnych
│       └── s3Service.js     # Integracja z S3 (wysyłka CSV/zdjęć oraz auto-restore)
├── compose.yaml             # Orkiestracja kontenerów app oraz localstack
├── Dockerfile               # Wieloetapowy build aplikacji (frontend + backend)
└── package.json
```

---

## Szybki start (Docker Compose)

### Wymagania
* Docker oraz Docker Compose

### Uruchomienie środowiska

1. Sklonuj repozytorium i przejdź do katalogu projektu:
   ```bash
   git clone https://github.com/dominikb744/raporty-pracy.git
   cd raport-pracy
   ```

2. Zbuduj i uruchom kontenery w tle:
   ```bash
   docker compose up -d --build
   ```
   *(Na systemie Windows w powłoce Git Bash, jeśli napotkasz problem z Docker Buildx Bake, użyj: `COMPOSE_BAKE=false docker compose up -d --build`)*

3. Otwórz aplikację w przeglądarce pod adresem:
   ```text
   http://localhost:3000
   ```

---

## Zmienne środowiskowe

Konfiguracja kontenera `app` w pliku `compose.yaml`:

| Zmienna | Domyślna wartość | Opis |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port serwera HTTP Express |
| `DATABASE_PATH` | `/data/reports.db` | Ścieżka do pliku bazy SQLite na wolumenie |
| `UPLOAD_DIR` | `/data/uploads` | Katalog przechowywania przesłanych obrazów |
| `BACKUP_DIR` | `/data/backups` | Katalog lokalnych automatycznych kopii CSV |
| `S3_ENDPOINT` | `http://localstack:4566` | Adres endpointu S3 (LocalStack lub produkcyjne S3/R2) |
| `S3_REGION` | `eu-central-1` | Region bucketa S3 |
| `S3_BUCKET` | `raporty-pracy-backups` | Nazwa bucketa S3 na kopie CSV i zdjęcia |
| `AWS_ACCESS_KEY_ID` | `test` | Klucz dostępu S3 |
| `AWS_SECRET_ACCESS_KEY` | `test` | Tajny klucz dostępu S3 |

---

## Weryfikacja kopii zapasowych w LocalStack S3

Aby podejrzeć zreplikowane kopie bazy CSV oraz zarchiwizowane zdjęcia w lokalnym kontenerze S3:

```bash
# Lista automatycznych kopii CSV
docker exec raporty-pracy-localstack awslocal s3 ls s3://raporty-pracy-backups/backups/

# Lista zarchiwizowanych plików zdjęć
docker exec raporty-pracy-localstack awslocal s3 ls s3://raporty-pracy-backups/uploads/
```

### Przejście na produkcyjne AWS S3 / Cloudflare R2
Aby podłączyć zewnętrzny magazyn obiektowy zamiast LocalStacka, wystarczy podmienić zmienne `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `AWS_ACCESS_KEY_ID` oraz `AWS_SECRET_ACCESS_KEY` w `compose.yaml` (dla standardowego AWS S3 można pominąć `S3_ENDPOINT`).
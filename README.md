# AutoInsights

[![CI](https://github.com/Erenriquezp/AutoInsights/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Erenriquezp/AutoInsights/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**What is a used car worth, and what changes its price?** AutoInsights answers with 426,880 Craigslist listings. An Apache Spark job cleans them into eight small tables, a FastAPI service queries them with DuckDB, and a React dashboard opens every page with its finding written as a sentence. You can also ask in plain language and read the SQL behind the answer.

![The market overview: a 2016 car is listed for 42% less than a 2021, with both years marked on the price curve](docs/assets/dashboard.webp)

[Run it locally](#run-it-locally) · [Architecture](docs/architecture.md) · [Data model](docs/data-model.md) · [Security](docs/security.md) · [Evaluation](docs/evaluation.md) · [Decisions](docs/adr/)

## What you can do with it

| | |
|---|---|
| ![Two vehicles compared on the same price curve](docs/assets/vehicle.webp) | ![A map of the United States colored by number of listings](docs/assets/geography.webp) |
| **Compare two vehicles.** Drag two model years along the curve, or use the keyboard, and the headline follows. | **Explore by state.** Listings and average price on a map drawn as SVG, with no map service. |
| ![A question, its answer as bars and the SQL that produced it](docs/assets/ask.webp) | ![The four stages of the pipeline, with one listing being normalized](docs/assets/about.webp) |
| **Ask the data.** A language model writes the SQL, a guard checks it, and you see both the answer and the query. | **Follow one listing.** The pipeline explained with an example, from the raw file to a point on the curve. |

The interface is in English and Spanish and works from phones to large screens. Each view lives in its URL, so it can be shared.

## Engineering highlights

- **A small serving layer.** 1.4 GB of raw listings become 2.9 MB of Parquet, held in memory by DuckDB. There is no database server to run ([why](docs/adr/0001-parquet-duckdb-serving-layer.md)).
- **Model output is untrusted input.** SQL written by the language model runs only if it is a single `SELECT` over the published tables. It is rebuilt from its parse tree, capped at 100 rows and 3 seconds, and executed on a DuckDB with no file or network access ([threat model](docs/security.md)).
- **Measured, not assumed.** The default model answers 29 of 30 evaluation questions correctly. The questions, the scoring and every result are [in the repository](docs/evaluation.md).
- **Checked on every push.** CI tests the backend, the frontend, the ETL inside its Spark image, the Docker builds and the Terraform code. The SQL guard must keep 100 % branch coverage.
- **Designed to cost $0.** The AWS design uses only always-free allowances ([ADR 0003](docs/adr/0003-serverless-hosting.md)).

## Architecture

```mermaid
flowchart LR
    CSV[(vehicles.csv<br/>426,880 listings)] --> ETL
    subgraph Spark["Spark 3.5 cluster in Docker"]
        ETL[Read, clean,<br/>normalize, aggregate]
    end
    ETL -->|8 tables, 2.9 MB| GOLD[(Parquet)]
    GOLD --> API[FastAPI + DuckDB]
    API --> UI[React dashboard]
    UI -->|question| API
    API <-->|question and schema,<br/>SQL back| LLM[Language model<br/>Groq or Gemini]
```

| Layer | Technology | Code |
|---|---|---|
| Processing | Apache Spark 3.5 (PySpark), one master and two workers | [`backend/spark/jobs`](backend/spark/jobs) |
| Storage | Parquet, eight tables | [`docs/data-model.md`](docs/data-model.md) |
| API | Python 3.13, FastAPI, DuckDB, sqlglot | [`backend`](backend) |
| Interface | React 19, TypeScript, Vite, Recharts and hand-written SVG | [`frontend`](frontend) |
| Infrastructure | Terraform for AWS: CloudFront, S3 and Lambda | [`infra`](infra) |

**Status:** the whole product runs locally with Docker Compose. The AWS infrastructure is written and tested, but not deployed yet.

### From raw listings to tables

1. **Read** the CSV with an explicit 26-column schema. Descriptions contain line breaks, so it is parsed as multi-line.
2. **Clean:** keep listings priced between $500 and $1,000,000, from model years 1991 to 2025, that have a brand and a usable model. 354,649 remain.
3. **Normalize** the model names sellers type by hand: `f 150`, `F150 Super Crew` and `f-150 xlt supercrew 4x4` all become `f-150`.
4. **Aggregate** into the eight tables described in the [data model](docs/data-model.md).

## Run it locally

You need Docker with Docker Compose, and the dataset: download `vehicles.csv` (1.4 GB) from [Kaggle](https://www.kaggle.com/datasets/austinreese/craigslist-carstrucks-data) into `backend/data/`.

```bash
git clone https://github.com/Erenriquezp/AutoInsights.git
cd AutoInsights

# Spark cluster, API and dashboard
docker compose up -d --build

# Build the tables (about 2 minutes), then load them into the API
docker exec -it spark-master /opt/spark/bin/spark-submit /app/etl_job.py
docker compose restart backend
```

| Service | URL |
|---|---|
| Dashboard | http://localhost:5173 |
| API documentation | http://localhost:8000/docs |
| Spark master | http://localhost:8080 |

**Ask the data** answers its six example questions without any key. To ask anything else, copy `.env.example` to `.env` and add a free [Groq](https://console.groq.com) or [Gemini](https://aistudio.google.com) key.

## API

<details>
<summary>Endpoints</summary>

| Endpoint | Returns |
|---|---|
| `GET /api/brands` | Brands |
| `GET /api/models/{brand}` | Models of a brand |
| `GET /api/market/stats` | Market totals and averages |
| `GET /api/market/trend` | Average price and listings per model year |
| `GET /api/market/histogram` | Listings per price band |
| `GET /api/market/mileage` | Listings per mileage band |
| `GET /api/market/condition` | Listings per condition |
| `GET /api/market/geo` | Listings and average price per state |
| `GET /api/market/brands?limit=10` | Brands with the most listings |
| `GET /api/vehicles/depreciation?brand=&model=` | Average price by model year for one model |
| `GET /api/vehicles/mileage?brand=&model=` | Price and mileage sample for one model |
| `GET /api/ask/examples` | Example questions |
| `POST /api/ask` | Answer to a question, with its SQL |

</details>

## Contributing

Setup, tests and conventions are in [CONTRIBUTING.md](CONTRIBUTING.md). To report a vulnerability, follow the [security policy](SECURITY.md).

## Credits

Built by [Edison Enríquez](https://erenriquezp-portfolio.vercel.app). It started as a team project with Ariel Elizalde and Mariel Milán for the Big Data course at Universidad Central del Ecuador (2026); that version is tagged [`v1.0.0`](https://github.com/Erenriquezp/AutoInsights/tree/v1.0.0).

Data: [Used Cars Dataset](https://www.kaggle.com/datasets/austinreese/craigslist-carstrucks-data) by Austin Reese, public domain (CC0). Code: [MIT](LICENSE). The bundled fonts keep [their own licenses](frontend/public/fonts/README.md).

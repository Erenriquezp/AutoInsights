# Contributing

Issues and pull requests are welcome. For anything larger than a fix, open an issue first so the approach can be agreed on.

## Set up

Follow [Run it locally](README.md#run-it-locally) to get the stack running. The unit tests need neither the dataset nor a database.

## Run the checks

CI runs these on every pull request.

**Backend** (Python 3.13, from `backend/`):

```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
ruff check . && ruff format --check .
pytest --cov
```

**Frontend** (Node 24, from `frontend/`):

```bash
npm ci
npm run lint && npm test && npm run build
```

**ETL** (inside its Spark image, from the root):

```bash
docker compose run --rm spark-tests
```

**Infrastructure** (no AWS credentials needed, from the root):

```bash
bash infra/check.sh
```

## Conventions

- Branch from `main` and open the pull request against it.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), in English.
- Start bug fixes with a test that fails.
- The SQL guard (`backend/ask/guard.py`) is a security boundary: it keeps 100 % branch coverage and is never relaxed to make a question work.
- Interface text goes in both `frontend/src/i18n/en.ts` and `es.ts`; the build fails if one is missing.
- API response shapes are shared with `frontend/src/types/`: change both together.
- A decision that affects the architecture gets a [decision record](docs/adr/).
- Never commit the dataset, generated tables, `.env` files or keys.

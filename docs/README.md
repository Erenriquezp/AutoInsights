# AutoInsights documentation

| Document | What it covers |
|---|---|
| [Architecture](architecture.md) | How the system works, its AWS design and how version 1 was built |
| [Data model](data-model.md) | Gold tables: columns, cleaning rules, how to regenerate |
| [Security](security.md) | Threat model, the two layers around model-generated SQL, OWASP Top 10 for LLM apps |
| [Evaluation](evaluation.md) | How "Ask the data" is scored: 30 questions, execution accuracy, results |
| [ADRs](adr/) | Architecture decision records: context, decision, alternatives, consequences |
| [Infrastructure](../infra/README.md) | Terraform for AWS: checks, deployment steps, costs |

## Dataset

[Used Cars Dataset](https://www.kaggle.com/datasets/austinreese/craigslist-carstrucks-data) by
Austin Reese (Craigslist US vehicle listings), published on Kaggle under **CC0: Public Domain**.
The 1.4 GB CSV is not stored in this repository.

# Security Policy

## Reporting

Do not open a public issue for a vulnerability that could expose credentials,
phone numbers, transcripts, or call authorization. Use GitHub's private
security advisory flow for this repository.

## Credential handling

- Keep `SUPAFONE_LABS_API_KEY` in the server environment.
- Never add `.env`, API keys, customer phone numbers, or real transcripts to
  the repository.
- Browser configuration must never contain provider credentials.
- Use test numbers or agents you own during development.

## Call authorization

This project is only for agents you own or have explicit permission to call.
The API requires an affirmative authorization field before starting a race.
Production deployments should add user authentication, rate limiting, durable
audit logs, and an organization-level allowlist.

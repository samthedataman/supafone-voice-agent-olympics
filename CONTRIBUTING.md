# Contributing

1. Fork the repository and create a focused branch.
2. Keep provider credentials and real call data out of commits and fixtures.
3. Run `npm run check` and `npm test` before opening a pull request.
4. Explain whether a change affects demo mode, real phone calls, or both.
5. Include tests for new scoring fields, scenarios, or API behavior.

Provider additions must preserve the transport boundary: runtime and telephony
labels describe the target but must not silently change authorization or the
grader's outbound call path.

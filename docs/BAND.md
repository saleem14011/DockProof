# Band Desktop review task

The event requires participants to download and use Band AI Desktop. The app's Hindsight connection is a separate requirement.

1. Follow the [official Band Desktop setup](https://docs.band.ai/band-desktop/install). Install the Windows x64 version on your machine, sign in and select a coding agent you already use.
2. In Band, start a task in a private workspace using a clean copy of the repository without .env or .data. Do not share your API key or actual invoice data.
3. Give your coding agent the following review task.

> Review public/engine.js and test/review.test.mjs. Run node --test test/*.test.mjs. Add a regression test in a new test file for a 150-minute agreement effective 16 December 2026 at Hyderabad DC. Check that DF-2049 flags 450000 paise, DF-1980 keeps its November terms, SK-1182 has no exception and DF-2050 retains its Bengaluru terms. Run the suite again and explain the result. Use only local fixtures. Do not use the network, open secrets or publish changes.

4. Inspect the proposed test, run the suite locally and keep the change if correct. Save a record of the real Band task and outcome for your team's content. Follow the official guide when it arrives.

Only claim Band usage after doing this or another real development task.

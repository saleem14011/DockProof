# DockProof

## Animated edition

Charcoal and lime styling with a Day mode / Night mode switch, animated route lines, gentle truck motion, and button hover and press feedback. The theme is saved on this device. Animations respect your system's reduced-motion preference. No external fonts or animation libraries are required.

To upgrade safely, stop the old server with Ctrl+C and extract this ZIP into a new folder. If you have saved invoices, copy the old project's private `.data` folder into this project before starting it. Then run `Connect-Hindsight.cmd` and enter your existing key privately. Do not include `.data` or keys in your submission. The standalone HTML is for local practice; use the server for Hindsight.

**Would you pay ₹6,000 for a truck delay if the carrier had already waived one of those hours?**

DockProof helps a freight accounts payable reviewer check a waiting fee against earlier carrier agreements. It retrieves evidence, shows exactly which minutes are chargeable and prepares a dispute for a person to review. It never sends mail or moves money.

Built for [HackwithHyderabad 4.0](https://docs.google.com/document/d/1A4ezag02em823ZzYF34DiUVHUNLWI5ztm70QvWidWoQ/edit?tab=t.0), Operations & Support, Accounts Payable Agent. The INR examples are fictional. The Freight analysis view uses 50 real, anonymized order items from Olist. See [sources, licenses and file formats](docs/DATA.md).

## Upgrade from the first Windows ZIP

Stop the old server with Ctrl+C. Extract this ZIP to a separate folder. On first use, double-click Use-Previous-Data.cmd to copy your earlier records from Downloads/DockProof-Project/DockProof/.data and open the private Hindsight prompt. Use your existing key and account. This copies no .env file and leaves your earlier project intact. On future runs use Connect-Hindsight.cmd. If you moved the original, copy its .data folder manually into the new project before first launch. Keep .data private.

Open Review and choose Import CSV / PDF. The samples folder has a demonstration PDF and three CSV invoice rows. The Freight analysis tab opens real Brazilian freight data automatically. That tab analyzes shipping-cost ratios independently of the Indian demo. Read docs/DATA.md for provenance and limitations.

## Start on Windows

1. Extract the whole ZIP. Keep this folder together. Use [Node.js](https://nodejs.org/) 22.13 or newer. There are no npm packages to install.
2. Sign in to [Hindsight Cloud](https://ui.hindsight.ai/dashboard). Select **Connect** or **Get API Key**, create a short-lived key for this demo and keep it private. The key is only shown once. Avoid screen sharing during this step.
3. Close any other DockProof server. Double-click **Connect-Hindsight.cmd** and paste the key at the hidden prompt. Press Enter. The launcher keeps it in the server process and uses the cloud endpoint. Leave the terminal open. If the browser does not open, visit http://127.0.0.1:4173 in Chrome or Edge.
4. Open **Review**. Click **Load agreements** once. This sends three fictional agreements to a dedicated Hindsight bank and consumes credits. The default bank is **dockproof-demo-v1**. Wait for the review and check **View evidence** for the Hindsight bank and returned fact IDs. If the newest agreement is missing, wait for indexing, then click Retry.
5. Follow [the live demo](docs/DEMO.md). For the official recording use the connected desk, select **Record demo** in the footer, choose the DockProof tab only and optionally enable the microphone. Stop and save the recording. Check audio and readability before sharing. Close the terminal with Ctrl+C when finished.

**Local rehearsal.** Open the separately supplied DockProof.html or run Start-DockProof.cmd without cloud configuration. The practice mode uses exact carrier and hub matching and a template. It has no language model. A browser that blocks local storage keeps practice changes for the current tab only. Use Practice mode → New practice session to restore the samples. This affects practice data only.

## Command line

Use a terminal in the extracted folder. Run the tests before any cloud setup.

```sh
node --test test/*.test.mjs
node server.mjs
```

Open http://127.0.0.1:4173. Stop with Ctrl+C. To generate the offline HTML yourself, run `node build.mjs`.

For manual cloud setup, copy .env.example to .env privately and set HINDSIGHT_API_KEY. Start with `node server.mjs`. Never commit .env, .data, keys, a screen capture of the Connect page or customer evidence. To use your own local Hindsight server, set HINDSIGHT_BASE_URL to its API base (for example http://127.0.0.1:8888) and HINDSIGHT_SELF_HOSTED=1. Supply that server's key if it requires one. The Windows Connect launcher always targets the cloud.

**Optional real integration test.** After manual key setup, run `node check-live.mjs`. It calls Retain, Recall and Reflect on a separate bank whose name ends in -test. This uses real credits and leaves the three sample sources in that bank. An authorization error usually means the key needs access to this bank. If using a bank-restricted key, test directly in the app with an authorized bank. No key is required for the automated test suite.

## What the agent remembers

| Operation | Role in this project |
| --- | --- |
| Retain | Stores the human-confirmed excerpt and effective date with a source ID and a carrier and hub tag. Each amendment gets a new ID so earlier invoices remain reproducible. |
| Recall | Queries Hindsight with the carrier, hub and delivery date. The server links returned facts to confirmed sources. A missing latest source or conflicting terms pause the decision. |
| Reflect | Proposes structured free minutes and an effective date from a pasted email for review. It can also write the closing request for a dispute. Code supplies the actual amounts and references. |

The local evidence register is a second check against undated, unconfirmed or misapplied terms. A registered term requires a matching Hindsight result for a live memory review. When there is no applicable confirmed term, the app shows a standard-rate comparison and asks the operator to verify. Switching memory off bypasses retrieval. Live API failures stay visible.

```mermaid
flowchart TD
    A["Carrier excerpt"] --> B["Reflect proposes terms"]
    B --> C["Reviewer confirms"]
    C --> D["Retain in Hindsight"]
    C --> E["Local evidence register"]
    F["Invoice and gate time"] --> G["Recall matching facts"]
    D --> G
    G --> H{"Latest source confirmed?"}
    E --> H
    H -->|Yes| I["Calculate fee in paise"]
    H -->|Missing or conflicting| J["Ask for verification"]
    I --> K["Draft for human review"]
```

## Reproducible scenario

The sample rate is ₹3,000 per hour. Every sample bills ₹6,000 for 180 minutes at the gate. The standard allowance is 60 minutes. The calculator prorates per minute and rounds to paise. The amount flagged is the positive part of billed fee minus allowed fee.

| Case | Free minutes | Flagged |
| --- | ---: | ---: |
| DF-2048, memory off | 60 | ₹0 |
| DF-2048, December email DF-ADD-07 | 120 | ₹3,000 |
| DF-2048 and DF-2049 after a 180-minute term effective 16 Dec | 180 | ₹6,000 each |
| SK-1182, another carrier | 60 | ₹0 |
| DF-1980, before the December change | 60 | ₹0 |
| DF-2050, Bengaluru hub | 90 | ₹1,500 |

The figures are test results for illustrative fees. They do not represent cash recovered from a carrier. Multiple reviews of the same invoice must never be counted as additional savings.

## Project map

- public/engine.js contains the dated evidence rules, input checks, calculation, example data and draft.
- hindsight.mjs handles Hindsight HTTP requests and validates responses. See [Cloud API examples](https://docs.hindsight.ai/cloud/curl-examples/) and [API integration](https://docs.hindsight.ai/cloud/api-integration/).
- server.mjs serves the app on loopback and serializes writes to a local JSON file under .data. It separates practice and connected workspaces by API base and bank.
- public/app.js renders the desk, evidence history, invoice editor, draft editor, exports and browser recorder.
- test/ covers the calculation, provider contract with simulated responses, HTTP handler and portable app logic.
- docs/ contains the rehearsal script, submission drafts and Band Desktop review task.

## Scope and limitations

This is a single-operator prototype for synthetic data on a trusted machine. Keep the server on loopback. Each local evidence register belongs to one bank and one operator. A second laptop needs its own fresh bank or a securely transferred matching register. Do not reuse a bank across unrelated organizations. The bank and local register must be kept together. A fresh HINDSIGHT_BANK_ID starts a new demonstration.

The operator enters gate time, rate and fee. The current version assumes continuous terms until superseded, minute-based pricing and no tax or tiered rounding. It extracts fields from supported text PDFs and does not independently authenticate a pasted email. An operator must verify the source before saving. Same-day conflicts block the decision until resolved by a later confirmed term. A production pilot would need authentication, encrypted shared storage, signed source documents, entry corrections, tenant isolation, a retention policy and reconciliation with actual carrier credits.

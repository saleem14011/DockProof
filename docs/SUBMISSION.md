# HackwithHyderabad 4.0 submission kit

**Project** — DockProof

**Track** — Operations & Support · Accounts Payable Agent

**One line** — DockProof checks freight waiting fees against the agreements a carrier made earlier and gives the reviewer evidence for a dispute.

## Problem

The gate log says a truck waited three hours. The invoice charges for two. That looks right under a standard one-hour allowance. A carrier email from two weeks earlier granted a second free hour at this particular warehouse. A reviewer who never sees the email could miss a ₹3,000 discrepancy.

## Solution for the form

DockProof is a freight invoice review agent for accounts payable teams. A reviewer enters a truck's gate wait, hourly rate and billed fee. The agent retrieves earlier carrier agreements from Hindsight and checks which confirmed source applies at that location on the delivery date. A calculator shows the free time, billable minutes and amount to question. The reviewer can paste an updated agreement, check AI-proposed terms and retain them for future deliveries. The next invoice uses the revised agreement. An older invoice keeps its earlier terms. The agent prepares a draft with the source reference and calculation for a human to review. The waiting-fee examples are synthetic. A separate view analyzes 50 actual anonymized Olist items from Kaggle, ranking freight relative to item price. The two datasets are kept separate.

## Hindsight explanation

Retain stores each confirmed agreement as a distinct dated document. Recall retrieves evidence scoped to the carrier and receiving hub. The app links each fact to the local source register and checks dates before using it. Reflect proposes structured terms from new excerpts and helps phrase a request for correction. The live comparison switch makes retrieval's effect visible on the same invoice. If a known current source is missing or conflicting, the agent pauses the review.

## Innovation

The judge can change one agreement, then test a future delivery, another carrier and a past invoice. These three controls show where the agent should remember a concession and where it should leave the result alone.

## Technology

Node.js, browser JavaScript, local JSON evidence register, Hindsight Cloud HTTP API, HTML, CSS and SVG. No separate LLM key is required for the cloud workflow. Band AI Desktop is a required development tool for this event. Describe the actual work your team completes with it.

## Article draft

### The invoice was correct until we remembered the email

Would you approve a ₹6,000 truck waiting fee? In our fictional case, a truck spends three hours at a Hyderabad warehouse. The first hour is free, and the remaining two cost ₹3,000 each. The calculation looks fine.

Then someone finds an email. Earlier that month, the carrier agreed to give this warehouse two free hours. The same gate log now supports a charge of ₹3,000. The other ₹3,000 deserves a question.

We built DockProof around that moment. Its review screen lets the operator compare the standard calculation with an evidence-backed review. Hindsight stores and retrieves the dated carrier agreements. A local register records the terms the reviewer confirmed. DockProof checks the carrier, location and delivery date before a calculator works out the fee.

The interesting test comes when the carrier updates the agreement again. Give this hub three free hours from 16 December. The following day's delivery should use the new terms. An invoice from November should keep the old allowance, and another carrier should keep its own terms.

A reviewer can inspect the evidence and prepare a dispute. If sources conflict, the system asks for verification. That choice matters because a flag is only a question. A real measure of impact would be the value of corrections carriers actually issue and the time reviewers spend resolving them.

For a pilot, we would start at one receiving hub and compare DockProof against cases that accounts payable staff have already resolved.

## Social post draft

Would you approve a ₹6,000 waiting fee? A three-hour gate log supports it until you find the carrier email giving this warehouse an extra free hour.

For HackwithHyderabad 4.0 we built DockProof, a freight invoice review agent. In our fictional example, switching on agreement memory flags ₹3,000 for review. Change the terms and try tomorrow's invoice. Then try a different carrier.

The goal is simple. Give a reviewer the right agreement, the calculation and a question worth asking.

## Personal video script

“I worked on DockProof for HackwithHyderabad 4.0. Watch what happens when we switch on agreement memory. The invoice and gate log stay the same. The carrier's earlier email changes how much waiting time is free. Now I’ll confirm a new term and check the next delivery. The new allowance follows that carrier at this hub. A reviewer can inspect the source and decide whether to send the draft.”

## Before submitting

- Confirm the official content guide and form when the organizers share them. The problem statement references a separate guide without a working link in the supplied text. Verify required tags, formats, lengths and deadlines.
- Each participant should write their own article and post and record an individual video following that guide. Add a specific contribution, an actual observation and the verified demo link. Use the drafts above as starting material.
- Complete a real task in Band Desktop. Record what changed or what was verified.
- Verify Hindsight in the connected desk. Include a real fact ID on screen, hide the API key, and record the connected workflow. Keep the practice video as a backup.
- Create a GitHub repository with the clean project source and README. Check GitHub access from a signed-out browser if public access is required. Keep .env and .data private. Test the repository from an extracted or cloned copy.
- Include the GitHub URL, demo video link, each required content link, the Hindsight explanation and requested team details in the official form. Rehearse the live project.
- This package does not publish or submit anything. Only report actions your team actually completed.

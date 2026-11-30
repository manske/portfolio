# Design decisions (draft, not on the page)

Pulled from the LatchBio Console case study on request; put it back when you want it.
Each decision is visible in the demos. Check each describes what shipped, and add what changed because of it.

## Everything explains itself in the same place

A file in Data, a workflow and a pod each open the same panel on the right: what it is, its status, the facts that matter and what you can do next. Whether someone is looking at an h5ad file or a running pod, the answer to “what is this?” is always in the same spot, so moving between components never means learning a new screen.

TODO: what this replaced, if anything, and whether it cut questions to support.

## Files carry their history

Every file shows where it came from: the workflow run or pod that created it and what last changed it, each linked back to its source. In a lab a result is only as good as its trail, so the trail sits next to the file instead of in someone’s notes.

TODO: a customer or compliance story, if there is one (audits, reproducing a figure).

## Samples, not file paths

A pipeline needs a samplesheet: which files belong to which sample. Instead of typing paths, scientists import rows straight from the Registry, and each file’s read type is inferred from its name. Each row shows a sample’s two reads together under “Paired End”, so a missing or mismatched read is obvious before anything launches.

TODO: failed-run or time-to-launch numbers before and after, if you have them.

## The agent writes the notebook, not a chat

Latch Agent works inside Plots. It writes a short note saying what it’s about to do, then the code, and runs it. What it leaves behind is an ordinary notebook that anyone can read, edit and run again, not an answer that scrolls away in a chat window.

TODO: how much of Plots usage went through the agent, or what scientists did with it.

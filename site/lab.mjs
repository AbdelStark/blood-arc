// What the page says about each specimen. The rack follows the order of draw: light blue, red, gold, green, lavender.
// Things that change fast belong on the status page of the project, not here.
export const specimens = [
  {
    name: 'bloodline', does: 'Deterministic simulation testing', tagline: 'One seed. The whole history.',
    what: 'It runs a distributed protocol inside a simulator where crashes, lost messages and torn disk writes all come from one seed. The same seed gives the same run.',
    watch: 'Three nodes of a Raft cluster and the messages between them, from seed 118. One build answers clients before its disk has synced. The recordings come from the Lean model.',
    action: 'Repair the build', limit: 'The simulator in Blood is not built yet. Not for production clusters.',
  },
  {
    name: 'sanguine', does: 'Post-quantum cryptography', tagline: 'Post-quantum cryptography, typed like blood.',
    what: 'It is a clean-room library for the new standards ML-KEM, ML-DSA and SLH-DSA, with key types that the compiler tracks.',
    watch: 'Lattice schemes hide a secret in a point that sits a little off the lattice. The WebAssembly module asks for sixteen bytes of entropy, and two of them move the point.',
    action: 'Draw again', limit: 'No scheme is implemented in Blood yet. It must not protect real data.',
  },
  {
    name: 'bloodtorch', does: 'Tensors and model inference', tagline: 'Open weights, held to the light.',
    what: 'It is a tensor and neural network library, on its way to running open language models on a CPU and in the browser.',
    watch: 'What each token of a very small model looks at, computed here. Every row is a token, and it sees only the tokens before it. Change one, and the rows above cannot notice.',
    action: 'Change a token', limit: 'It does not generate text yet. Not affiliated with PyTorch.',
  },
  {
    name: 'hemoterm', does: 'Terminal interface and coding agent', tagline: 'Only the cells that changed.',
    what: 'It is a small coding agent for the terminal, designed around edits that you approve and can undo.',
    watch: 'A terminal of 24 by 7 cells. The renderer prototype compares two frames and sends bytes only for the cells that differ. This grid is drawn from those bytes.',
    action: 'Next frame', limit: 'A renderer prototype, with no program to install yet.',
  },
  {
    name: 'hematome', does: 'WebAssembly sandbox', tagline: 'Let it run. Keep it under the skin.',
    what: 'It runs WebAssembly modules on a fixed budget of fuel, memory and call depth, and gives them nothing that was not granted.',
    watch: 'A guest that tries to get out, run by the interpreter in your browser. The ticks are its instructions, and the live one is where it was stopped.',
    action: 'Next escape', limit: 'Not a security boundary. Do not isolate hostile code with it.',
  },
]

// Which project is meant to use which, with the design record that says so.
export const crossmatch = [
  ['bloodline', 'sanguine', 'Crashes the disk under the signing index, to show that no index is used twice.', 'bloodline', 'docs/rfcs/RFC-0010-vein-recovery.md'],
  ['bloodline', 'bloodtorch', 'Gives token sampling a seed, so that a generated text can be replayed.', 'bloodline', 'docs/spec/00-overview.md'],
  ['bloodline', 'hemoterm', 'Schedules crashes between an edit, its undo and the session log.', 'hemoterm', 'docs/spec/00-overview.md'],
  ['bloodline', 'hematome', 'Injects network and file faults under the policy of the sandbox.', 'hematome', 'docs/rfcs/RFC-0010-transcript-and-replay.md'],
  ['hemoterm', 'hematome', 'Runs extensions inside the sandbox.', 'hemoterm', 'docs/rfcs/RFC-0012-sandboxed-extensions.md'],
  ['hemoterm', 'bloodtorch', 'Uses a local model in place of a remote one.', 'hemoterm', 'docs/rfcs/RFC-0011-model-providers.md'],
  ['hemoterm', 'sanguine', 'Signs the log of a closed session.', 'hemoterm', 'docs/rfcs/RFC-0008-session-tree-and-log.md'],
  ['hematome', 'sanguine', 'Signs for a guest that never sees the key.', 'hematome', 'docs/rfcs/RFC-0008-secrets-and-signing.md'],
]

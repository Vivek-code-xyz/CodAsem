# CodeAsem 8085 Simulator Audit Report

Date: 2026-12-13  
Scope: all 77 source/test/configuration files, assembler/emulator execution path, stores, UI integration, and API route.

## Verification summary

- `npm test`: **5 files, 66 tests passed**.
- `npm run lint`: passed.
- `npm run build`: passed; production route generation includes `/api/assemble`.
- The architecture map found 378 code symbols and 1,038 relationships. The application builds and type-checks successfully, but that does not prove all processor semantics are implemented.

## Fixed defects

| Severity | File / function | Defect and correction |
| --- | --- | --- |
| High | `src/stores/cpuStore.ts` — `stepOnce` | Conditional `CALL`/`RET` variants were checked for stack underflow, overflow, and code collision *before* their condition was evaluated. An untaken `RZ` at `SP=FFFFH`, for example, halted incorrectly. `conditionalStackOperationWillExecute` now gates stack validation on the relevant flags. |
| High | `src/stores/cpuStore.ts` — `loadProgram` | Reassembling a shorter or relocated program left bytes from the old program in RAM, so execution could reach stale instructions. The store now clears only the previously loaded program range/chunks, preserving unrelated user data. |
| Medium | `src/lib/emulator/assembler/parser.ts` — pass-one `DB`/`DW` sizing | An empty `DB` or `DW` advanced the pass-one address by one byte while pass two emitted no byte. Labels after it therefore had a wrong address. Empty data directives now occupy zero bytes in both passes. |
| Medium | `src/lib/emulator/instructions/handlers/aluHandlers.ts` — `executeAluCore` | `ANA`/`ANI` computed auxiliary carry from operand bit 3. On an 8085 these operations set AC and clear CY; AC is now set consistently. |

Regression tests were added for every fixed defect in `assembler.test.ts`, `instructions.test.ts`, and `stores.test.ts`.

## Outstanding findings

| Severity | File / function | Finding | Impact / recommended action |
| --- | --- | --- | --- |
| High | `src/lib/emulator/instructions/handlers/controlHandlers.ts` — `handleMachineControl` | `RIM` and `SIM` are explicit no-ops. `CpuState` has no interrupt-mask, serial-input, or serial-output state. | The table advertises opcodes `20H` and `30H`, but programs using 8085 interrupt/serial functionality simulate incorrectly. Implement the mask/SOD/SID model or mark the opcodes unsupported in the UI and documentation. |
| High | `src/lib/emulator/core/types.ts`, `cpuStore.ts` | `EI`/`DI` only toggle a boolean. There is no interrupt request queue, trap/RST 5.5/6.5/7.5 state, priority, or delayed-EI behavior. | Interrupt-capable assembly cannot be accurately executed despite the instruction table accepting these instructions. Define an interrupt-controller state and an explicit external-interrupt API before claiming full 8085 support. |
| Medium | `src/lib/emulator/assembler/lexer.ts` (`DIRECTIVES`), `parser.ts`; `src/features/editor/monacoSetup.ts`; `README.md`; `src/app/page.tsx` | Documentation and syntax highlighting list `DS` (and Monaco also lists `SET`), but the assembler only recognizes `ORG`, `END`, `EQU`, `DB`, and `DW`. `DS`/`SET` source fails assembly. | User-visible language contract is inconsistent. Either implement `DS`/`SET` in both passes with tests, or remove them from README, landing page, and Monaco keywords. |
| Medium | `src/app/api/assemble/route.ts` — `POST`; `src/features/execution/ExecutionControls.tsx` — `assembleAndOpenSetup`; `src/features/editor/AssemblyEditor.tsx` — `runLiveValidation` | The API endpoint serializes `Uint8Array` correctly as number arrays, but no frontend code calls it. The UI imports and executes the assembler locally. | There is no active backend/frontend assembly contract to validate; the API is currently duplicate, unused surface area. Choose one owner: remove the route, or switch UI assembly to `POST /api/assemble` and define shared request/response types plus integration tests. |
| Medium | `src/features/memory/MemorySetupModal.tsx` — `renderRow`, `applyAndProceed` | The modal describes itself as data setup, but code and operand bytes are editable and all modal values are passed as `initialOverrides`. | A user can alter assembled opcode bytes after assembly, leaving source code, address map, and executed binary inconsistent. Disable edits for program rows, or make this an explicit machine-code patch feature and invalidate/update debug metadata. |
| Medium | `src/stores/cpuStore.ts` — `stepOnce` | The "ran off end" guard compares `PC` against the maximum address in `addressMap`, which records instruction/directive starts, not the final occupied byte. It also assumes linear address ordering. | Multi-`ORG` programs and directives can be stopped or allowed incorrectly when execution enters a gap. Build a program-byte address set from `placedChunks` and detect fetches outside that set instead. |
| Low | `src/lib/emulator/assembler/parser.ts` — `ORG` handling | Missing, malformed, or out-of-range `ORG` operands are silently ignored rather than reported as syntax errors. | Invalid source can assemble at an unintended address. Validate arity/range in both passes and add diagnostics. |
| Low | `src/lib/emulator/assembler/parser.ts` — `EQU` handling | `EQU` can reference only previously defined constants; forward constant references are rejected despite the claimed two-pass assembler design. | Limit should be documented or symbol resolution should defer/evaluate constants after collecting declarations. |
| Low | `src/lib/emulator/instructions/instructions.test.ts` | Existing tests cover representative instructions and families, but do not provide exhaustive reference-vector coverage for all opcode/flag/stack/interrupt semantics. The RIM/SIM test merely asserts that execution returns a state. | Add data-driven instruction conformance vectors, especially for DAA, AC/CY edge cases, conditionally taken stack instructions, interrupt instructions, and memory wraparound. |

## API and data-format assessment

The current API route accepts `{ source: string }` and returns a JSON-safe assembly result:

- `bytes` becomes `number[]` via `Array.from`.
- `placedChunks` is already JSON-safe (`{ address, bytes: number[] }`).
- `addressMap`, `symbols`, and `errors` are JSON-safe.

No wire-format mismatch was found *within the route*. The integration problem is architectural: the browser bypasses that route and uses the same assembler module directly. There is consequently no production consumer of the API response, and no frontend-to-backend contract test.

## Priority order

1. Implement or clearly exclude 8085 interrupts, `RIM`, and `SIM`.
2. Resolve the assembler-language mismatch for `DS` and `SET`.
3. Prevent post-assembly source/binary divergence in memory setup.
4. Replace the end-of-program heuristic with byte-accurate placement tracking.
5. Decide whether `/api/assemble` is a real API or dead code, then test the selected contract.

## Audit limits

This was a static and automated test/build audit. Browser interaction, real device timing, interrupt hardware, and all 256 opcode combinations were not exhaustively emulated against external silicon/reference traces.

- **Algorithms, pseudocode and flowcharts (L01, L02).** Rapid Router screenshots, RAPTOR files and
  hand-drawn flowcharts cannot be graded by running a C program. They are taught through lessons with
  knowledge checks (order the steps, name the symbol, trace the pseudocode). The L02 scenarios are
  reused as C problems, because the same plans are what students implement from L03 onward.
- **Trace problems.** These ask for a program's output. The answer is compared on the server with a
  stored answer; no code is executed, and the answer is never sent to the browser.
- **Printed addresses and pointer sizes (L09:5-6, L09:9).** Output changes per run and per machine,
  so these belong in lesson checks, not in hidden tests.
- **Memory stomping and dangling pointers (L09:11, L09:13).** The broken versions are undefined
  behaviour and have no reliable expected output. Students repair the code, and only the repaired
  behaviour is tested.
- **free() and leaks (L09:19).** A plain output test cannot see a missing `free()`. Until the runner
  offers a sanitizer build, this is covered by lesson checks and the editorial, and the problem says so.
- **C++ strings (L10:6-18).** The owner chose a C-only question bank. Lab 10's string tasks are kept as C
  problems on `char` arrays, using the C facts the manual itself gives (L10:6-7, L10:9). The C++-only
  parts (`cin`, `cout`, `getline`, the `string` type and its member functions, references, `stoi`,
  `stod`, `to_string`) are **not assessed**. If the exam includes them, this is a coverage gap.
- **Function-mode problems.** Students submit only the function; a server-side `main()` calls it. This
  is how "use recursion" or "use pointers" signatures are enforced. Rules that output cannot prove,
  such as "no loop inside the function", are stated honestly as guidance.

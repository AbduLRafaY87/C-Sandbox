# Manual index

Audit of the ten PDFs in `docs/lab-manuals/`, carried out on 20 December 2026. All **195 pages** were
read from extracted text. Pages whose content is graphical (all of L01's exercises, L02:3, L05:11,
L05:14, L06:17, L06:19, L08:2, L08:6, L08:11, L08:18) were also checked as rendered images. No page is missing or
unreadable.

Page references are `manual:page` in **PDF page numbers**, counting the file's first page as 1.
Printed page numbers differ in most manuals.

## Findings that affect the product

1. **Lab 03 is not missing.** `PSPF Lab 02 Manual Fall 2026.pdf` is titled "Lab Manual 03" on its
   cover (L03:1) and in every page header. Only its filename says Lab 02.
2. **The two "Lab 02" files are different manuals**, not versions of each other. `pspf_lab02.pdf` is
   Lab 02 (17 pages, pseudocode and flowcharts). The other is Lab 03 (34 pages, introduction to C).
   Both are used.
3. **Lab 10 changes language.** L10:6 moves to procedural **C++**, and L10:18 says tasks 4–10 *must* use
   the C++ `string` type. The owner decided on a C-only question bank, so those tasks become C problems on
   `char` arrays. See decision D4 in [decisions.md](../architecture/decisions.md).
4. **C-string functions are referenced but not supplied.** L08:14 and L10:6 say Lab 07 taught
   `'\0'`-terminated strings with `strcpy`, `strcat` and `strcmp`. The supplied Lab 07 covers only
   one-dimensional arrays. A different Lab 07 revision may exist. Until the owner confirms, C strings are
   limited to what L03:13-14 and L10:6 teach (`char name[50]`, `%s`, `fgets`, looping to `'\0'`), and no problem requires `<string.h>`.
5. **No manual names a C standard.** See "Compiler and standard" below.
6. **Structures, file handling, linked lists and classes are not taught.** L09:5 only mentions linked
   lists and trees as uses of pointers. They stay out of scope.

## Intake manifest

| ID | Exact filename | Bytes | Pages | Printed date | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| L01 | `PF_LabManual_01_Fall-2026.pdf` | 1894985 | 8 | none | `94a409e2ab42188c21f9272221ecae7db8c56ab136a8c3239488e2c0a3060b01` |
| L02 | `pspf_lab02.pdf` | 134247 | 17 | none | `cf78bce22dd6d3a4fb66e2a080b14004d8e88b62f88082a3667b85415605038b` |
| L03 | `PSPF Lab 02 Manual Fall 2026.pdf` | 293066 | 34 | 2026-10-05 | `9baa1f7fdba0b8c507bdfc6e3eb19171d9f5250266c856a2a8fd6ed4f0333b77` |
| L04 | `PSPF Lab 04 - Fall 2026.pdf` | 168782 | 11 | 2026-10-11 | `1647e080ba22e89ed77a2be9bc0fdae70d232ace19698fea5d4d6dee7f3f5716` |
| L05 | `PSPF Lab 05 Manual Fall 2026 (1).pdf` | 230932 | 16 | 2026-10-19 | `53ca763d66d2603431e570a57b736246e8c372f29093453440178a7e63964607` |
| L06 | `PSPF Lab 06 - Fall 2026 (1).pdf` | 260917 | 20 | 2026-10-26 | `f14a8ca2230111ef76dafb947473d0d75554a87a206e2b28218ee13d3f5ab158` |
| L07 | `PSPF Lab 07 - Fall 2026.pdf` | 270642 | 16 | 2026-11-16 | `0097dc4131f66b6e2620f02c2d029959e63372aa688d2cf20bb53e636c0aa7ae` |
| L08 | `PSPF Lab 08 Fall 2026 (1).pdf` | 261923 | 32 | none | `f32406680ab15d98b9e6832c3b3038f0f984051ebf52e96fc0e3cc7280fef02b` |
| L09 | `PSPF Lab 09 Manual Fall 2026 (1).pdf` | 229494 | 21 | 2026-12-04 | `38586e6cfe380f3f261324f59d1316ad016135dda7632a9bcc34874bebea1c9d` |
| L10 | `PSPF Lab 10 Fall 2026.pdf` | 248063 | 20 | none | `469c443887e9bbb7f5455e543d4612f203fabb9fad3eebd4da2cecb2d2e70bef` |

L01's embedded PDF title says `Fall-2025`, so it may be carried over from the previous year. L02's cover
says "Fall 2026" without a day.

## Compiler and standard

| Statement | Source |
| --- | --- |
| Dev-C++ 5.11 with bundled TDM-GCC, shown as 4.9.2 64-bit Release | L03:4, L03:5 |
| Save as `.c`; a `.cpp` file is compiled as C++ | L03:5, L03:6 |
| Linux/macOS: `gcc hello.c -o hello` | L03:6 |
| `for (int i = 0; ...)` and `//` comments are used, which need C99 or later | L04:3, L03:8 |
| C++ files use `.cpp` and `g++`; `stoi` and `to_string` need C++11 or later | L10:7, L10:15 |

Chosen default: **C17** for C and **C++17** for C++, because the manuals specify neither.

## Manual by manual

### L01: Problem Solving using Rapid Router

Cover title: "CL-101 Problem Solving and Programming Fundamentals, LAB - 01".

| Pages | Content |
| --- | --- |
| 2 | Rapid Router interface: map, workspace, Run, Reset, Step |
| 3 | Sequencing with `move_forwards()`, `turn_left()`, `turn_right()` (Example 1) |
| 4 | Optimization: time complexity, space complexity, code efficiency, algorithmic efficiency; un-optimized (15 commands) vs optimized (11) route |
| 5 | Delivering to several houses; the idea of a `for` loop: iteration, counter, efficiency |
| 6 | Thinking in loops: find the pattern, count repeats, write one iteration, wrap it |
| 7 | Nested loops: block Option A rewritten as Option B |
| 8 | Tasks: game levels 2, 5, 8, 11, 12, 14, 15, 18, 19, 23, 24, 25 (bonus: 23 and 25 with nested loops) |

- **Objectives implied:** order instructions, compare solutions by cost, replace repetition with a loop.
- **Language:** block code and Python-style `range`; no C syntax.

### L02: Pseudocode and Flowcharts

| Pages | Content |
| --- | --- |
| 1 | Outcomes: analyze, design, write pseudocode, draw flowcharts, use RAPTOR, verify with test cases |
| 2 | Algorithm definition and qualities (clear, finite, correct, efficient, easy to understand); keywords START/END, INPUT, DISPLAY, IF/ELSE, WHILE, FOR |
| 3 | Symbols: oval (terminator), rectangle (process), parallelogram (input/output), diamond (decision), arrow (flow line); solved rectangle area |
| 4-9 | Problems 1–11: sequence and selection, with explicit boundary rules |
| 9-11 | Problems 12–15: sentinel `-1`, counters, averages with a zero-count guard, highest and lowest from the first reading |
| 12 | Problem 16 (challenge): lunch demand with a capped one-level increase |
| 13-16 | Problems 17–20: convert pseudocode to flowcharts (bill, grades, attendance, ATM) |
| 16-17 | Submission rules; viva questions, including sentinel-controlled loops and decomposition |

- **Terminology to keep:** terminator, process, decision, flow line, sentinel-controlled loop.

### L03: Introduction to C, Conditional Statements & Operators

| Pages | Content |
| --- | --- |
| 4-7 | Uses of C, installing Dev-C++, Hello World, shortcuts, troubleshooting; writing, compiling, linking, running |
| 7-8 | Program structure: `#include`, `main`, braces, `printf`, `return 0`, comments |
| 8-9 | Declaration, initialization, assignment; garbage values; naming rules; `const` and `#define` |
| 10-11 | `int`, `float`, `double`, `char` and their sizes; `short`, `long`, `long long`, `unsigned`; ASCII; 0 is false; `sizeof`; integer division and casting |
| 11-14 | `printf`, `scanf`, why `&` is needed; `%d %f %lf %c %s`, `%.2f`, `%8.2f`, `%%`; escape sequences; `%s` words and `fgets` lines; leftover-newline mistakes |
| 15-18 | Arithmetic, relational, assignment and logical operators; truth tables; `=` vs `==` |
| 18-21 | `if`, `if-else`, `else-if` ladder, nested `if`; parking fee example |
| 22-25 | `switch`, `break`, `default`, fall-through, nested `switch` |
| 26-28 | In-lab tasks 1–10 |
| 28-34 | Weekly tasks 11–20, with test tables for the vending machine and restaurant; leap years; `<math.h>` `sqrt` and `fabs` |

- **Restriction:** only if/else, switch, operators and input/output are needed (L03:26). Tasks 15 and 16
  say to use only if-else.

### L04: Looping Structures in C

| Pages | Content |
| --- | --- |
| 3-4 | `for` syntax; counting; multiplication table; `while` syntax and counting |
| 4-5 | PIN check with `while`: initial input, condition, termination |
| 5-6 | `do while`: guaranteed execution, post-condition, `y`/`Y` confirmation |
| 6-7 | `break` (advised sparingly) and `continue` |
| 8-9 | In-lab tasks 1–5: class average, savings years, inventory menu, maximum with sentinel, gym assistant (no arrays or nested loops) |
| 9-11 | Weekly tasks 1–6: trip log, savings tracker, prime, perfect number, Armstrong number, infection growth table |

### L05: Nested Loops

| Pages | Content |
| --- | --- |
| 4-8 | Review of `for`, `while`, `do while`; `%02d` alignment; a loop inside a `while` menu |
| 9 | Nested loops: 10 × 10 star block |
| 10 | `break` and `continue` |
| 11-12 | Diamond: spaces, stars, spaces per row; code for the upper half with the lower half left as a task |
| 13 | Style rules: one space around binary operators, indentation, file naming |
| 13-16 | Tasks 0–7: factorial table (and why `int` fails at 20!), Fibonacci, exactly three divisors, canteen sales, quiz marks, product pairs within a budget, infection growth, full diamond (even `n` becomes `n + 1`) |

### L06: Functions in C

| Pages | Content |
| --- | --- |
| 3 | Why functions: reusability, modularity, debugging, maintainability, readability |
| 3-5 | Prototype, definition, call; arguments vs parameters |
| 6-8 | Four categories: with or without arguments, with or without a return value |
| 9-10 | Local and global scope and lifetime |
| 11-13 | ATM and grade calculator decomposed into functions |
| 14-15 | `isPrime` with `i * i <= n`; `maxOfThree` |
| 16-20 | Tasks 1–10: classification, digit sum, reverse and palindrome, GCD/LCM, Fibonacci, Armstrong range, combinations (`n` ≤ 12, check `scanf`), triangles, bank menu, tariff |

### L07: One-Dimensional Arrays in C

| Pages | Content |
| --- | --- |
| 3-4 | Why arrays; indexes `0` to `size - 1`; declaring and initialising; out-of-range warning; updating |
| 4-5 | Reading and displaying with `for` |
| 5-8 | Passing arrays with a size; display, sum, doubling; array-to-pointer decay |
| 8-12 | Display, sum and average, largest and smallest, even/odd count, linear search with a flag |
| 13-16 | Tasks 1–6: display, replace negatives, count occurrences, attendance, electricity (no sorting), sum in a function |

### L08: Recursion, Arrays & Functions, 2D Arrays

| Pages | Content |
| --- | --- |
| 2 | Contents page is blank in the PDF (not an extraction fault) |
| 3-5 | Base case and recursive case; countdown; factorial |
| 6 | Call stack, frames, winding and unwinding (diagram) |
| 7-11 | Digit sum trace, power, GCD, Fibonacci and its call tree |
| 11-13 | Work before vs after the call; stack overflow; checklist; recursion vs iteration |
| 14-17 | Array parameters, length, arrays are not copied, `const` parameters, `sizeof` pitfall |
| 18-20 | 2D declaration, initialization, printing, row-major order |
| 20-23 | Row and column sums; passing 2D arrays; `#define` sizes; transpose |
| 24-29 | Recursive sum, printing, maximum, linear search, palindrome |
| 30-32 | Tasks 1–15, including binary search as a bonus. Where a task says "recursive", the function must not use a loop |

### L09: Pointers, Arrays, and Dynamic Memory Allocation

| Pages | Content |
| --- | --- |
| 4 | Objectives |
| 5-6 | Addresses, `&`, `*`, `%p`; pointer sizes; pass by value |
| 7-8 | Pass by reference, `swap`, double pointers |
| 9-10 | Memory layout, decay, `arr[i]` = `*(arr + i)`, pointer arithmetic |
| 10-13 | Passing and returning arrays; dangling pointers; heap-allocated results |
| 13 | Memory stomping as undefined behaviour |
| 13-16 | 2D arrays on the stack (`int m[3][3]`) and on the heap (`int**`) |
| 17-19 | `malloc`, `calloc`, NULL checks, `free`, freeing a matrix, leaks, double free |
| 20-21 | Tasks 0–14 |

### L10: Pointers & Strings

| Pages | Content |
| --- | --- |
| 3 | Objectives; no dynamic memory in this lab |
| 3-6 | Pointer review: `swap`, returning several values, walking an array |
| 6-8 | C to C++ table; `string` with `=`, `+`, `+=`, `==`, `<`; `.length()` |
| 8-9 | `cin >>` vs `getline`; `cin.ignore` |
| 9-11 | `<cctype>`; counting characters; `const string&` and `string&` |
| 12-13 | `substr`, `find`, `rfind`, `insert`, `erase`, `replace`, `string::npos` |
| 13-15 | Passing by value, pointer and reference; `->` |
| 15 | `stoi`, `stod`, `to_string` |
| 16-17 | Arrays of strings, splitting a sentence, bubble sort of names |
| 18 | Common mistakes |
| 19-20 | Tasks 1–10, credited by the manual to *Problem Solving with C*, *Let Us C* and *C How to Program* |

Several L05 and L10 tasks come from published textbooks. Our statements must be written in our own words
with new data, not copied.

## Errata found in the manuals

These were checked by recomputing the manual's own numbers. Content will use the corrected value and
say so where a student may compare the two.

| Where | Printed | Correct | Why |
| --- | --- | --- | --- |
| L06:19, expected output 2 | 350 units = PKR 8800.00 | **PKR 7550.00** | 1500 + 100×18 + 100×25 + 50×35. The 250-unit example (4550) does follow the tariff |
| L05:14, divisor table | Divisors of 6: 1, 2, 3, 4 | 1, 2, 3, **6** | 4 does not divide 6; the count of 4 is right |
| L05:15, model description | "new infections on day n" = 3ⁿ | 3ⁿ is the **total** | The sample table and L04:10 both use 3ⁿ as the total |

## Topics that recur or appear once

- **Reinforced across manuals:** loops (L01, L02, L04, L05), array parameters (L07, L08, L09), 2D arrays
  (L08, L09), pointers (L09, L10), Fibonacci, GCD, prime, factorial and palindrome in both loop and recursive form.
- **Taught once:** switch (L03), scope (L06), recursion (L08), dynamic memory and memory safety (L09), C++ strings (L10).

Repeated exercises are merged: for example, the infection table appears in L04 and L05 but becomes one problem (C048).

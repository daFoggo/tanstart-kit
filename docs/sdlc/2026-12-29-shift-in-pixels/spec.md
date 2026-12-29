# Spec: the test for pages that jump counts pixels

Status: lane M. Source: the shop built on the kit, 2026-12-29, whose copy of the test missed a jump. Record: none. Base: the commit of `2026-12-29-drawer-faults`. Budget: R1 and at most two scoped reviews.
Different from what the owner asked: the limit to the side is 16 px and not the 10 of the shop, because a healthy page of the kit moves 10.4 px on Linux.

## Requirements

1. A small thing that jumps turns `apps/web/e2e/layout-shift.spec.ts` red. The score of the browser weighs a move by the size of what moves: a thing of 40 x 20 px that jumps 100 px scores 0.0006 at 390 px and 0.0001 at 1440 px, under the old limit of 0.001.
2. A small thing counts beside five large ones. The browser names at most five elements for each shift, so the test compares the place of every element itself.
3. Small jumps add up, and so does one there and back.
4. An element that is replaced while the page starts is named.
5. A large block that moves less than the limits in pixels still counts: the score of the browser keeps its limit of 0.001. Added after R1.

Proved by: the five tests at the end of that file, and the two that open the pages.

## Areas of concern

- The sum of a shift in steps comes from the browser, so it holds only the five elements it names. The way from the first place to the last is measured for all.
- On a page in the middle of the window, a push of 24 px to the side moves 12 px and stays under the limit.

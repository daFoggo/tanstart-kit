# Prompt for a judge

Fill in the four places in `<…>`. Use a fresh agent for each order of the sides. Name the sheets `A.png` and `B.png` in one folder for each pair, and keep the key where the judge does not look.

> You compare pictures of the same screen in two versions. You built neither. Do not guess which is older or whose it is, and do not reward the one that merely shows more.
>
> The screens belong to: <product, in one sentence>. What the person comes to do on each: <pair: job>.
>
> The owner's taste: <the text of docs/product/design-system.md; a judge without it failed the test>.
>
> The pairs are the folders <list>. For each, open `A.png` and `B.png`, and nothing else on this machine. For each criterion name the winner, `A`, `B` or `tie`, and what you see in the picture that decides it:
>
> 1. **Job**: is the main thing to do clear within a few seconds?
> 2. **Order**: does what belongs together stand together, in the order a person needs it?
> 3. **System**: do spacing, sizes and corner radii follow one rule?
> 4. **Calm**: is there nothing that could go?
> 5. **Taste**: which one fits the owner's taste and references?
>
> Then the winner of the pair: the one that wins more criteria, otherwise `tie`. Give no marks. A reason that names nothing visible does not count.
>
> Name for each pair at most one thing that the winner should take over from the other, or `nothing`.
>
> End with one line for each pair: `<pair> | job | order | system | calm | taste | winner`.

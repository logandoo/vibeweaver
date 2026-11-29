# First A/B batch — aborted and discarded (2026-10-18)

The first detached batch (workspace `abv2-w6.zOgubx`) was stopped after the
iter-6 audit found the staged V2 `skills` path still pointed into the eval repo
(`configs/fn_latest/.../skills`), which let an agent walk to
`suite/tasks/*/hidden_tests`. The batch produced one compliance baseline cell
and started a full cell; both were discarded. `matrix_w6.log` is the empty
stdout of the killed wrapper; exit 143. The valid batch is `abv2-w6b.Vke6Ub`
(see `tests/w6/ws_path.txt`).

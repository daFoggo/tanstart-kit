import { mutationOptions } from "@tanstack/react-query"

import { resetSample } from "./functions"

export const resetSampleMutation = mutationOptions({
  mutationFn: () => resetSample(),
  onSuccess: (_data, _input, _onMutateResult, { client }) =>
    client.invalidateQueries(),
})

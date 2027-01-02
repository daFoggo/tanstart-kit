import { mutationOptions } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

import { resetSample } from "./functions"

export const resetSampleMutation = mutationOptions({
  mutationFn: () => resetSample(),
  onSettled: (_data, error, _input, _onMutateResult, { client }) =>
    isRedirect(error) ? undefined : client.invalidateQueries(),
})

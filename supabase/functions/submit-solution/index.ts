import { createDependencies } from '../_shared/dependencies.ts'
import { createSubmitHandler } from '../_shared/handlers.ts'

Deno.serve(createSubmitHandler(createDependencies()))

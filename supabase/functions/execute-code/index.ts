import { createDependencies } from '../_shared/dependencies.ts'
import { createRunHandler } from '../_shared/handlers.ts'

Deno.serve(createRunHandler(createDependencies()))

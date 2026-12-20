import { createChatHandler } from '../_shared/ai-handlers.ts'
import { createAiDependencies } from '../_shared/dependencies.ts'

Deno.serve(createChatHandler(createAiDependencies()))

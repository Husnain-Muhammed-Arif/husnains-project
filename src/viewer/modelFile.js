import { MODELS_HOST } from '../config.js'

// Where a file with shapes is, such as back/bones.glb: next to the app, or on the host in config.js.
export const modelFile = (path) => `${MODELS_HOST || import.meta.env.BASE_URL}models/${path}`

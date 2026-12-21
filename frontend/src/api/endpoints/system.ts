import { apiRequest, type ApiCallOptions } from '../http'
import { healthResponseSchema } from '../schemas/system'

export function checkHealth(options: ApiCallOptions = {}) {
  return apiRequest(healthResponseSchema, '/health', { ...options, token: null })
}

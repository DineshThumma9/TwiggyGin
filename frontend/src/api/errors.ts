import { z } from 'zod'

export const fieldValidationIssueSchema = z.object({
  type: z.string().optional(),
  loc: z.array(z.union([z.string(), z.number()])),
  msg: z.string(),
  input: z.unknown().optional(),
  ctx: z.record(z.string(), z.unknown()).optional(),
})

export const validationErrorBodySchema = z.object({
  detail: z.array(fieldValidationIssueSchema),
})

export const apiErrorBodySchema = z.object({
  detail: z.string(),
  code: z.string().optional(),
})

export type FieldValidationIssue = z.infer<typeof fieldValidationIssueSchema>

export interface ApiErrorInit {
  message: string
  status: number
  code: string
  issues?: FieldValidationIssue[]
  payload?: unknown
  cause?: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly issues: FieldValidationIssue[]
  readonly payload?: unknown

  constructor(init: ApiErrorInit) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause })
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.issues = init.issues ?? []
    this.payload = init.payload
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

export function parseApiError(response: Response, payload: unknown): ApiError {
  const apiError = apiErrorBodySchema.safeParse(payload)
  if (apiError.success) {
    return new ApiError({
      message: apiError.data.detail,
      code: apiError.data.code ?? defaultErrorCode(response.status),
      status: response.status,
      payload,
    })
  }

  const validationError = validationErrorBodySchema.safeParse(payload)
  if (validationError.success) {
    const issues = validationError.data.detail
    return new ApiError({
      message: summarizeValidationIssues(issues),
      code: 'validation_error',
      status: response.status,
      issues,
      payload,
    })
  }

  return new ApiError({
    message: `Request failed with status ${response.status}.`,
    code: defaultErrorCode(response.status),
    status: response.status,
    payload,
  })
}

function summarizeValidationIssues(issues: FieldValidationIssue[]): string {
  const messages = issues.map((issue) => issue.msg).filter(Boolean)
  return messages.length > 0 ? messages.join('; ') : 'The request was invalid.'
}

function defaultErrorCode(status: number): string {
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 409) return 'conflict'
  if (status === 422) return 'validation_error'
  if (status >= 500) return 'server_error'
  return 'request_failed'
}

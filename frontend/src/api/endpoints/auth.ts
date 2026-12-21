import { apiRequest, type ApiCallOptions } from '../http'
import {
  evalTokenRequestSchema,
  evalTokenResponseSchema,
  loginRequestSchema,
  signupRequestSchema,
  tokenResponseSchema,
  updateProfileRequestSchema,
  userSchema,
  type EvalTokenRequest,
  type LoginRequest,
  type SignupRequest,
  type UpdateProfileRequest,
} from '../schemas/auth'

export function signup(payload: SignupRequest, options: ApiCallOptions = {}) {
  const body = signupRequestSchema.parse(payload)
  return apiRequest(tokenResponseSchema, '/api/auth/signup', {
    ...options,
    method: 'POST',
    body,
  })
}

export function login(payload: LoginRequest, options: ApiCallOptions = {}) {
  const body = loginRequestSchema.parse(payload)
  return apiRequest(tokenResponseSchema, '/api/auth/login', {
    ...options,
    method: 'POST',
    body,
  })
}

export function getMe(options: ApiCallOptions = {}) {
  return apiRequest(userSchema, '/api/auth/me', options)
}

export function updateMe(payload: UpdateProfileRequest, options: ApiCallOptions = {}) {
  const body = updateProfileRequestSchema.parse(payload)
  return apiRequest(userSchema, '/api/auth/me', {
    ...options,
    method: 'PATCH',
    body,
  })
}

export function issueEvalToken(payload: EvalTokenRequest, options: ApiCallOptions = {}) {
  const body = evalTokenRequestSchema.parse(payload)
  return apiRequest(evalTokenResponseSchema, '/api/eval/token', {
    ...options,
    method: 'POST',
    body,
    token: null,
  })
}

/**
 * dsh-text-editor Host half: text read/write operations on Session workspace files.
 * The Client half registers the matching wire contribution and mounts it; the
 * Gateway discovers these @Remote methods through the Service's source-mode
 * markers (namespace = service key `textEditor`).
 */
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

/** A first-version editing ceiling; above it the Host refuses rather than shipping megabytes over the RPC. */
const MAX_EDIT_LINES = 20000

/** Remote method marker key read by the Gateway's source-mode discovery. */
const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'

export class TextEditorService extends TypertRemoteService {
  constructor(ctx) {
    super(ctx, 'textEditor')
    this.ctx = ctx
  }

  /** Verify the Session exists and the path resolves to a file inside its workspace. */
  async _verify(sessionId, absolutePath) {
    if (typeof sessionId !== 'string' || sessionId === '') {
      return { code: 'text-editor/bad-request', message: 'sessionId must be a non-empty string' }
    }
    if (typeof absolutePath !== 'string' || absolutePath === '') {
      return { code: 'text-editor/bad-request', message: 'absolutePath must be a non-empty string' }
    }
    const scope = await this.ctx.workspaceFiles.scopeOf(sessionId)
    if (scope === undefined) {
      return { code: 'text-editor/no-session', message: `session "${sessionId}" is not available on this Host` }
    }
    try {
      const stat = await this.ctx.workspaceFiles.stat(scope, absolutePath)
      return { stat }
    } catch (error) {
      const code = typeof error?.code === 'string' ? error.code : 'text-editor/read-failed'
      return { code, message: String(error?.message ?? error) }
    }
  }

  /** Read the complete text of one workspace file with its current version token. */
  async openFile(sessionId, absolutePath) {
    const verified = await this._verify(sessionId, absolutePath)
    if (verified.code !== undefined) return { status: 'error', code: verified.code, message: verified.message }
    const target = await this.ctx.fs.resolve(verified.stat.absolutePath)
    const info = await this.ctx.fs.stat(target)
    if (info === undefined || info.type !== 'file') {
      return { status: 'error', code: 'text-editor/not-regular-file', message: 'the path is not a regular file' }
    }
    try {
      const text = await this.ctx.fs.readText(target)
      const lines = text === '' ? 0 : text.split('\n').length
      if (lines > MAX_EDIT_LINES) {
        return {
          status: 'too-large',
          code: 'text-editor/too-many-lines',
          message: `the file holds ${lines} lines; editing is limited to ${MAX_EDIT_LINES}`,
        }
      }
      return { status: 'open', text, version: String(info.version), lines }
    } catch (error) {
      const code = typeof error?.code === 'string' ? error.code : 'text-editor/read-failed'
      return { status: 'error', code, message: String(error?.message ?? error) }
    }
  }

  /** Write the complete text back; a stale version token reports a conflict instead of overwriting. */
  async saveFile(sessionId, absolutePath, content, version) {
    if (typeof content !== 'string') {
      return { status: 'error', code: 'text-editor/bad-request', message: 'content must be a string' }
    }
    const verified = await this._verify(sessionId, absolutePath)
    if (verified.code !== undefined) return { status: 'error', code: verified.code, message: verified.message }
    const target = await this.ctx.fs.resolve(verified.stat.absolutePath)
    const expected = typeof version === 'string' && version !== ''
      ? { kind: 'replaceIfVersion', version }
      : undefined
    try {
      const outcome = await this.ctx.fs.writeText(target, content, expected)
      return { status: 'saved', version: String(outcome.version) }
    } catch (error) {
      if (error?.code === 'FS_STALE_VERSION') return { status: 'conflict' }
      const code = typeof error?.code === 'string' ? error.code : 'text-editor/write-failed'
      return { status: 'error', code, message: String(error?.message ?? error) }
    }
  }
}

/** Mark the two public methods as direct Remote endpoints, exactly as the @Remote decorator would. */
Object.defineProperty(TextEditorService.prototype, REMOTE_METHOD_DESCRIPTOR, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      Object.freeze({ method: 'openFile', invocation: Object.freeze({ kind: 'direct' }) }),
      Object.freeze({ method: 'saveFile', invocation: Object.freeze({ kind: 'direct' }) }),
    ]),
  }),
})

export const inject = ['fs', 'workspaceFiles']

export function apply(ctx) {
  new TextEditorService(ctx)
}

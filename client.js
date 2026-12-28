/**
 * dsh-text-editor Client half: an "Edit as text" action in the workspace file preview
 * header. The editor opens in a document portal over the preview, reads and
 * saves the file through the plugin's Host Remote (`remote.textEditor`).
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-text-editor',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = '@local/dsh-text-editor'

    const DICT_EN = {
      'action.edit': 'Edit as text',
      'dialog.title': 'Edit file',
      'button.save': 'Save',
      'button.cancel': 'Cancel',
      'button.discard': 'Discard changes',
      'button.keep': 'Continue editing',
      'button.overwrite': 'Save anyway',
      'button.reload': 'Reload',
      'status.loading': 'Loading…',
      'status.saving': 'Saving…',
      'note.loadFailed': 'Failed to load the file: ',
      'note.saveFailed': 'Failed to save the file: ',
      'note.conflict': 'The file changed on disk since it was opened. Reload and reapply your edits, or save over it.',
      'note.unsaved': 'You have unsaved changes.',
      'hint.shortcut': 'Ctrl/Cmd+S to save, Esc to close',
    }

    const DICT_ZH = {
      'action.edit': '以文本编辑',
      'dialog.title': '编辑文件',
      'button.save': '保存',
      'button.cancel': '取消',
      'button.discard': '放弃修改',
      'button.keep': '继续编辑',
      'button.overwrite': '仍然保存',
      'button.reload': '重新加载',
      'status.loading': '正在加载…',
      'status.saving': '正在保存…',
      'note.loadFailed': '加载文件失败：',
      'note.saveFailed': '保存文件失败：',
      'note.conflict': '文件在打开后已被其他方修改。可重新加载后重新修改，或直接保存覆盖。',
      'note.unsaved': '有未保存的修改。',
      'hint.shortcut': 'Ctrl/Cmd+S 保存，Esc 关闭',
    }

    /** Suffixes the Host text reader cannot show; the action stays hidden for them. */
    const BINARY_SUFFIXES = new Set([
      'png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'webp', 'avif', 'heic',
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
      'zip', 'gz', 'tgz', 'bz2', 'xz', 'rar', '7z', 'jar', 'war',
      'mp3', 'mp4', 'wav', 'ogg', 'oga', 'flac', 'aac', 'avi', 'mov', 'webm', 'mkv',
      'exe', 'dll', 'so', 'dylib', 'bin', 'class', 'pyc', 'wasm',
      'woff', 'woff2', 'ttf', 'otf', 'eot', 'ttc',
    ])

    function suffixOf(path) {
      const name = path.slice(path.lastIndexOf('/') + 1)
      const dot = name.lastIndexOf('.')
      return dot < 0 ? '' : name.slice(dot + 1).toLowerCase()
    }

    const STYLE = `
.dte-edit-button { display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; padding:0; border:none; border-radius:6px; background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.dte-edit-button:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.dte-edit-button:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.dte-backdrop { position:fixed; inset:0; z-index:1000; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.35); padding:24px; }
.dte-card { display:flex; flex-direction:column; width:min(860px,100%); height:min(680px,100%); background:var(--dsw-alias-bg-overlay); border:1px solid var(--dsw-alias-border-l2); border-radius:12px; box-shadow:0 16px 48px rgba(0,0,0,0.25); overflow:hidden; }
.dte-card-header { display:flex; align-items:center; gap:8px; padding:10px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.dte-card-title { font-size:13px; font-weight:600; color:var(--dsw-alias-label-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dte-card-path { font-size:12px; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; direction:rtl; text-align:left; flex:1; min-width:0; }
.dte-editor { flex:1; margin:0; padding:12px 14px; border:none; resize:none; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:13px; line-height:1.55; tab-size:2; }
.dte-editor:focus { outline:none; }
.dte-status { padding:8px 14px; font-size:12px; color:var(--dsw-alias-label-secondary); border-top:1px solid var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:6px; }
.dte-status.error { color:var(--dsw-alias-state-error-primary); }
.dte-status.conflict { color:var(--dsw-alias-state-warn-primary); }
.dte-status .dte-status-actions { display:flex; gap:8px; }
.dte-card-footer { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 14px; border-top:1px solid var(--dsw-alias-border-l1); }
.dte-hint { font-size:11px; color:var(--dsw-alias-label-secondary); }
.dte-footer-actions { display:flex; gap:8px; }
.dte-button { font-size:13px; padding:5px 14px; border-radius:7px; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); cursor:pointer; }
.dte-button:hover { background:var(--dsw-alias-interactive-bg-hover); }
.dte-button:disabled { opacity:0.55; cursor:default; }
.dte-button.primary { background:var(--dsw-alias-button-primary-fill); border-color:transparent; color:var(--dsw-alias-label-primary-foreground); }
.dte-button.primary:hover { background:var(--dsw-alias-button-primary-hover); }
`

    function PencilIcon() {
      return h(
        'svg',
        { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M11.4 2.1l2.5 2.5a1.1 1.1 0 0 1 0 1.55L6.15 13.9 2.5 15l1.1-3.65L11.32 3.63a.8.8 0 0 1 .08-.08Z',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinejoin: 'round',
        }),
        h('path', { d: 'M9.6 3.9l2.5 2.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
      )
    }

    function Button(label, onClick, kind, disabled) {
      return h(
        'button',
        {
          type: 'button',
          className: kind === 'primary' ? 'dte-button primary' : 'dte-button',
          onClick,
          disabled: disabled === true,
        },
        label,
      )
    }

    /** One previewed file's editor card; owns draft, save state, and conflict handling. */
    function EditorCard(props) {
      const { t, absolutePath, doc, saving, note, onDraft, onSave, onClose, areaRef } = props
      return h(
        'div',
        { className: 'dte-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('dialog.title'), onMouseDown: e => e.stopPropagation() },
        h(
          'div',
          { className: 'dte-card-header' },
          h('span', { className: 'dte-card-title' }, t('dialog.title')),
          h('span', { className: 'dte-card-path', title: absolutePath }, absolutePath),
        ),
        h('textarea', {
          ref: areaRef,
          className: 'dte-editor',
          spellCheck: false,
          wrap: 'off',
          value: doc.text,
          disabled: saving,
          onChange: e => onDraft(e.target.value),
          'aria-label': absolutePath,
        }),
        note === null ? null : h(
          'div',
          { className: `dte-status ${note.kind === 'error' ? 'error' : note.kind === 'conflict' ? 'conflict' : ''}` },
          h('div', null, note.text),
          note.actions === undefined ? null : h('div', { className: 'dte-status-actions' }, ...note.actions),
        ),
        h(
          'div',
          { className: 'dte-card-footer' },
          h('span', { className: 'dte-hint' }, saving ? t('status.saving') : t('hint.shortcut')),
          h(
            'div',
            { className: 'dte-footer-actions' },
            Button(t('button.cancel'), onClose),
            Button(t('button.save'), () => onSave(false), 'primary', saving),
          ),
        ),
      )
    }

    /** The header contribution: a pencil button that opens the text editor over the preview. */
    function EditAction(props, deps) {
      const { t, openFile, saveFile } = deps
      const [phase, setPhase] = React.useState('closed') // closed | loading | editing
      const [doc, setDoc] = React.useState(null)
      const [original, setOriginal] = React.useState('')
      const [version, setVersion] = React.useState(null)
      const [saving, setSaving] = React.useState(false)
      const [note, setNote] = React.useState(null) // { kind, text, actions? }
      const [confirming, setConfirming] = React.useState(false)
      const areaRef = React.useRef(null)

      const sessionId = props.sessionId
      const absolutePath = props.absolutePath

      const load = React.useCallback(async () => {
        setPhase('loading')
        setNote(null)
        setConfirming(false)
        try {
          const value = await openFile(sessionId, absolutePath)
          if (value === undefined || value.status !== 'open') {
            setNote({ kind: 'error', text: t('note.loadFailed') + String(value === undefined ? 'no response' : value.message ?? value.code ?? value.status) })
            setPhase('editing')
            return
          }
          setDoc(value)
          setOriginal(value.text)
          setVersion(value.version)
          setPhase('editing')
        } catch (error) {
          setNote({ kind: 'error', text: t('note.loadFailed') + String(error?.message ?? error) })
          setPhase('editing')
        }
      }, [openFile, sessionId, absolutePath, t])

      const save = React.useCallback(async overwrite => {
        if (doc === null || saving) return
        setSaving(true)
        setNote(null)
        try {
          const value = await saveFile(sessionId, absolutePath, doc.text, overwrite ? null : version)
          if (value !== undefined && value.status === 'saved') {
            setPhase('closed')
            setDoc(null)
            setOriginal('')
            setVersion(null)
            return
          }
          if (value !== undefined && value.status === 'conflict') {
            setNote({
              kind: 'conflict',
              text: t('note.conflict'),
              actions: [
                Button(t('button.reload'), () => { void load() }),
                Button(t('button.overwrite'), () => { void save(true) }),
              ],
            })
            return
          }
          setNote({ kind: 'error', text: t('note.saveFailed') + String(value === undefined ? 'no response' : value.message ?? value.code ?? value.status) })
        } catch (error) {
          setNote({ kind: 'error', text: t('note.saveFailed') + String(error?.message ?? error) })
        } finally {
          setSaving(false)
        }
      }, [doc, saving, saveFile, sessionId, absolutePath, version, t, load])

      const close = React.useCallback(() => {
        if (saving) return
        if (!confirming && doc !== null && doc.text !== original) {
          setConfirming(true)
          setNote({
            kind: 'conflict',
            text: t('note.unsaved'),
            actions: [
              Button(t('button.discard'), () => {
                setPhase('closed')
                setDoc(null)
                setOriginal('')
                setVersion(null)
                setNote(null)
                setConfirming(false)
              }),
              Button(t('button.keep'), () => {
                setConfirming(false)
                setNote(null)
              }),
            ],
          })
          return
        }
        setPhase('closed')
        setDoc(null)
        setOriginal('')
        setVersion(null)
        setNote(null)
        setConfirming(false)
      }, [saving, confirming, doc, original, t])

      const onKeyDownCapture = React.useCallback(event => {
        if (phase === 'closed') return
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          close()
        } else if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && (event.key === 's' || event.key === 'S')) {
          event.preventDefault()
          void save(false)
        }
      }, [phase, close, save])

      React.useEffect(() => {
        if (phase === 'editing') areaRef.current?.focus()
      }, [phase])

      if (BINARY_SUFFIXES.has(suffixOf(absolutePath ?? ''))) return null

      const Portal = props.useDocumentPortal()

      return h(
        React.Fragment,
        null,
        h('style', null, STYLE),
        h(
          'button',
          {
            type: 'button',
            className: 'dte-edit-button',
            title: t('action.edit'),
            'aria-label': t('action.edit'),
            onClick: () => { void load() },
          },
          h(PencilIcon),
        ),
        phase === 'closed' ? null : h(
          Portal,
          { onKeyDownCapture },
          h(
            'div',
            { className: 'dte-backdrop', onMouseDown: close },
            phase === 'loading'
              ? h('div', { className: 'dte-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('dialog.title') },
                  h('div', { className: 'dte-card-header' },
                    h('span', { className: 'dte-card-title' }, t('dialog.title')),
                    h('span', { className: 'dte-card-path', title: absolutePath }, absolutePath)),
                  h('div', { className: 'dte-status' }, h('div', null, t('status.loading'))))
              : h(EditorCard, {
                  t,
                  absolutePath,
                  doc: doc === null ? { text: '' } : doc,
                  saving,
                  note,
                  areaRef,
                  onDraft: text => setDoc(current => (current === null ? current : { ...current, text })),
                  onSave: save,
                  onClose: close,
                }),
          ),
        ),
      )
    }

    /** Invoke one Host Remote method and unwrap the RemoteResult. */
    async function call(ctx, method, args, mount) {
      const service = ctx.get('remote.textEditor') ?? ctx.remote?.textEditor
      if (service === undefined) {
        throw new Error(mount.error === null
          ? 'text-editor: the Remote namespace is still mounting, please retry'
          : `text-editor: the Remote namespace failed to mount — ${String(mount.error?.message ?? mount.error)}`)
      }
      const result = await service[method](...args)
      if (result === undefined || result === null) throw new Error(`text-editor: ${method} returned no result`)
      if (!result.ok) {
        const failure = result.error
        const error = new Error(String(failure?.message ?? `${method} failed`))
        error.code = failure?.code
        throw error
      }
      return result.value
    }

    /**
     * Strict codecs only need to pass registry validation on this path: the client maps
     * arguments positionally by wire name and never parses them, so create() stays a
     * labeled stub; the Host validates real values in its own source-mode dispatch.
     */
    const JSON_CODEC = { mode: 'strict', typeSymbol: 'json', create: () => { throw new Error('text-editor: codecs are never parsed on the Client path') } }
    const SRC_RESULT = { mode: 'src-json' }

    /** Client descriptors for the Host's two Remote methods; wire names match the Host parameter names. */
    const CONTRIBUTION = {
      package: 'local-dsh-text-editor',
      descriptors: [
        {
          id: 'local-dsh-text-editor#textEditor/openFile',
          namespace: 'textEditor',
          method: 'openFile',
          service: 'textEditor',
          implementation: 'openFile',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: JSON_CODEC },
            { name: 'absolutePath', wire: 'absolutePath', source: 'json', codec: JSON_CODEC },
          ],
          result: SRC_RESULT,
        },
        {
          id: 'local-dsh-text-editor#textEditor/saveFile',
          namespace: 'textEditor',
          method: 'saveFile',
          service: 'textEditor',
          implementation: 'saveFile',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: JSON_CODEC },
            { name: 'absolutePath', wire: 'absolutePath', source: 'json', codec: JSON_CODEC },
            { name: 'content', wire: 'content', source: 'json', codec: JSON_CODEC },
            { name: 'version', wire: 'version', source: 'json', codec: JSON_CODEC },
          ],
          result: SRC_RESULT,
        },
      ],
    }

    return {
      inject: ['slots', 'locale', 'remote'],
      apply(ctx) {
        ctx.locale.register(NS, 'en', DICT_EN)
        ctx.locale.register(NS, 'zh', DICT_ZH)
        const t = ctx.locale.bind(NS)

        // Surface a failed mount in the editor instead of a silent "not ready".
        const mount = { error: null }
        let disposeMount = null
        const mounting = ctx.remote.$mount(CONTRIBUTION).then(
          dispose => { disposeMount = dispose },
          error => { mount.error = error },
        )
        ctx.effect(() => {
          return async () => {
            await mounting
            await disposeMount?.()
          }
        }, 'text-editor: remote mount')

        const deps = {
          t,
          openFile: (sessionId, absolutePath) => call(ctx, 'openFile', [sessionId, absolutePath], mount),
          saveFile: (sessionId, absolutePath, content, version) => call(ctx, 'saveFile', [sessionId, absolutePath, content, version], mount),
        }

        ctx.slots.inject('sidebar.right.tab.document.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.actions',
          id: 'text-editor.edit',
          order: 20,
          label: () => t('action.edit'),
        }, props => EditAction(props, deps)))
      },
    }
  },
})

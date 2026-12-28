# dsh-text-editor

[DeepSeek Harness](https://github.com/deepseek-ai)（DSH）插件 bundle：在右侧栏「工作区文件」的文件预览头部注入一个**铅笔（编辑）按钮**，点击后以文本方式编辑当前预览的文件，保存后预览自动刷新。

## 功能

- 文件预览头部新增「以文本编辑」操作，与宿主预览控件并排
- 弹窗式文本编辑器：等宽字体、加载态、保存状态提示
- 通过插件自身的 Host Remote（`textEditor/openFile`、`textEditor/saveFile`）读写会话工作区文件，写入前经 `workspaceFiles` 校验文件归属
- 基于版本号的乐观并发控制：外部修改过文件后再保存会提示冲突，避免盲目覆盖
- `Ctrl/Cmd + S` 快捷保存；深浅色主题均使用宿主设计 token

## 安装

在 DSH 的插件管理中安装本 bundle（本地目录即可）：

```
install_bundle  /path/to/dsh-text-editor
```

或在 profile 中以 link 方式引入后，在 `cordis.patch.yml` 中启用 `dsh-text-editor` 行。安装后打开任意会话，在右侧「工作区文件」面板预览一个文本文件即可看到编辑按钮。

## 结构

```
index.js            Host 侧：TypertRemoteService（textEditor），文件读写 + 版本冲突检测
client.js           Client 侧：预览头部动作 + 编辑器弹窗（$mount 声明 Remote 调用面）
cordis.patch.yml    bundle 的 profile patch 声明（include 行）
locale/en.json      插件管理器展示文案（英文）
locale/zh.json      插件管理器展示文案（中文）
icon.svg            插件图标
docs/DETAIL.md      插件详情页正文
package.json        dsh.bundle / dsh.client 清单
```

## 开发提示

- `client.js` 的改动经 Client HMR 直达已打开的页面；新增/改名包需要刷新页面重新进入 boot graph
- 修改后用插件管理对行 `dsh-text-editor` 执行一次 `set_plugin enabled:true` 即可重装配，无需重启

## License

[GPL-3.0](LICENSE)

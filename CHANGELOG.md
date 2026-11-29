# Changelog

## 0.1.4 — 2026-11-29

- Support DSH `0.2.2-rc.5` and `0.2.3-alpha.3`, including React 19 and the new authenticated Web route for persistent eye-care settings. Generate CSS modules with paths relative to the checkout root.
- 支持 DSH `0.2.2-rc.5` 和 `0.2.3-alpha.3`，适配 React 19 和新版 Web 设置持久化的鉴权接口。CSS 模块构建改用仓库相对路径。

## 0.1.3 — 2026-10-18

- Support DSH `0.2.1-rc.2` through explicit peer ranges and compatibility declarations.
- 支持 DSH `0.2.1-rc.2`，补齐 peer 版本范围及兼容性声明。

## 0.1.2 — 2026-10-01

- Adapt Settings Config projection, authenticated loopback RPC, client store bundling, and theme token layers for DSH `0.2.0-rc.2`. Keep the legacy Settings path and preserve the original Appearance preference across reloads.
- 适配新版 Settings 投影、带认证的本机 RPC、客户端状态库及主题 token 层；保留旧版 Settings 路径，并在刷新后保留原始外观恢复值。
- Verification: unit tests plus real packed Web installation, settings persistence, and a DSH `0.1.5-rc.1` regression profile. No stable DSH release existed at the 2026-10-01 verification time.
- 验证包含单元测试、真实压缩包 Web 安装和设置持久化，以及旧版 Profile 回归。2026-10-01 核实时官方尚无正式稳定版。

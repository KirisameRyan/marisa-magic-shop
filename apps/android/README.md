# Android 客户端源码

从原 `android-app/` 迁移，包名和 WebView 实现不变。在 Android Studio 中打开此目录，按本机 SDK 设置 `local.properties`，签名信息只放本机。

从仓库根执行 `python scripts/release.py android` 生成新的 `app/src/main/assets/www.zip`。该文件由公开资源白名单生成，不能提交；旧包曾包含数据库，已移至根目录的忽略区隔离，不能再使用。

APK/AAB 是发布产物，应放 Releases 或独立分发服务，不放网站源码目录。当前离线壳的部分在线功能仍依赖正式网站 API。

1.2 保留原包名和 WebView 来源，使用原签名覆盖安装可以保留 WebView 中的账户和存档。安装后优先使用新版 APK 自带的离线内容。

网站内容更新随 `version.json` 一起部署。App 启动后从正式网站检查清单，下载变动文件并校验，全部完成后在下次退出并重新打开 App 时生效。下载中断时继续使用当前内容。可用 `python scripts/release.py web` 生成同一份资源对应的网页与更新清单。

幻想乡交易所通过网站 PHP 网关访问 Node 服务。部署 1.2 时同时更新交易所服务。如果生产环境自定义了 `MMS_ALLOWED_ORIGINS`，在网站和交易所服务的配置里保留 `https://appassets.androidapp.net`。

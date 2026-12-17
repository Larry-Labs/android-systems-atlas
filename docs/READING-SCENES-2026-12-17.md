# 专题首个场景与交互验收

2026-12-17

## 覆盖范围

首页的启动图追踪系统服务和原生服务注册。16 个原目录页各展开一个入门场景。音频增加共享缓冲、策略选路、麦克风采集三幅图，另列经典蓝牙、低延迟和压缩卸载的变化。高通页补充 FastRPC 调用示意。虚拟化保留原专题，改进术语图与缩写匹配。

| 场景 | 阅读重点 | 首选核对入口 |
| --- | --- | --- |
| process | 谁启动进程，谁发布服务？ | [init.zygote64.rc · main](https://android.googlesource.com/platform/system/core/+/refs/heads/main/rootdir/init.zygote64.rc) · [ZygoteInit.java · main](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/com/android/internal/os/ZygoteInit.java) |
| ipc | 拿到服务引用后，一次同步调用怎样往返？ | [Binder overview](https://source.android.com/docs/core/architecture/ipc/binder-overview) · [Handle threads](https://source.android.com/docs/core/architecture/ipc/binder-threading) |
| framework | 冷启动时，应用进程从哪里来？ | [App startup time](https://developer.android.com/topic/performance/vitals/launch-time) · [ActivityTaskSupervisor.java · android-17.0.0_r1](https://android.googlesource.com/platform/frameworks/base/+/android-17.0.0_r1/services/core/java/com/android/server/wm/ActivityTaskSupervisor.java) |
| runtime | 为什么第二次执行同一段代码可能更快？ | [About the Zygote processes](https://source.android.com/docs/core/runtime/zygote) · [Configure ART](https://source.android.com/docs/core/runtime/configure) |
| hal | 框架怎么连到厂商实现？ | [Hardware abstraction layer (HAL) overview](https://source.android.com/docs/core/architecture/hal) · [AIDL for HALs](https://source.android.com/docs/core/architecture/aidl/aidl-hals) |
| kernel | 通用内核如何接上板级驱动？ | [Generic Kernel Image (GKI) project](https://source.android.com/docs/core/architecture/kernel/generic-kernel-image) · [Maintain a stable kernel module interface](https://source.android.com/docs/core/architecture/kernel/stable-kmi) |
| trackBuffer | write() 返回时，声音到哪了？ | [AudioTrack.cpp · master](https://android.googlesource.com/platform/frameworks/av/+/master/media/libaudioclient/AudioTrack.cpp) · [AudioTrackShared.cpp · master](https://android.googlesource.com/platform/frameworks/av/+/master/media/libaudioclient/AudioTrackShared.cpp) |
| routePath | 从扬声器切到耳机，谁决定去向？ | [AudioFlinger.cpp · main](https://android.googlesource.com/platform/frameworks/av/+/refs/heads/main/services/audioflinger/AudioFlinger.cpp) · [AudioPolicyInterfaceImpl.cpp · main](https://android.googlesource.com/platform/frameworks/av/+/refs/heads/main/services/audiopolicy/service/AudioPolicyInterfaceImpl.cpp) |
| capture | 录音时，样本朝哪个方向走？ | [AudioRecord](https://developer.android.com/reference/android/media/AudioRecord) · [Concurrent capture](https://source.android.com/docs/core/audio/concurrent) |
| graphics | 一帧画面怎样出现在屏幕上？ | [Graphics](https://source.android.com/docs/core/graphics) · [BufferQueue and Gralloc](https://source.android.com/docs/core/graphics/arch-bq-gralloc) |
| camera | 拍一帧，为什么会有两种结果？ | [android.hardware.camera2](https://developer.android.com/reference/android/hardware/camera2/package-summary) · [Camera HAL](https://source.android.com/docs/core/camera/camera3) |
| media | 从一个 MP4 文件到一帧画面 | [MediaCodec](https://developer.android.com/reference/android/media/MediaCodec) · [MediaExtractor](https://developer.android.com/reference/android/media/MediaExtractor) |
| input | 触摸屏幕之后，哪个窗口收到事件？ | [Input](https://source.android.com/docs/core/interaction/input) · [Touch devices](https://source.android.com/docs/core/interaction/input/touch-devices) |
| connectivity | 连上 Wi-Fi，为什么还不能联网？ | [Read network state](https://developer.android.com/develop/connectivity/network-ops/reading-network-state) · [NetworkCapabilities](https://developer.android.com/reference/android/net/NetworkCapabilities) |
| telephony | 有蜂窝信号，就能拿到位置吗？ | [TelephonyManager](https://developer.android.com/reference/android/telephony/TelephonyManager) · [SubscriptionManager](https://developer.android.com/reference/android/telephony/SubscriptionManager) |
| power | 熄屏之后，系统何时能挂起？ | [SystemSuspend service](https://source.android.com/docs/core/power/systemsuspend) · [Optimize for Doze and App Standby](https://developer.android.com/training/monitoring-device-state/doze-standby) |
| storage | 重启后，为什么闹钟可以先响？ | [Support Direct Boot mode](https://developer.android.com/privacy-and-security/direct-boot) · [File-based encryption](https://source.android.com/docs/security/features/encryption/file-based) |
| security | 开机时，谁验证系统镜像？ | [Android Verified Boot 2.0](https://android.googlesource.com/platform/external/avb/+/refs/heads/main/README.md) · [Verified Boot](https://source.android.com/docs/security/features/verifiedboot) |
| build | 升级包安装完，为什么还要重启？ | [Build overview](https://source.android.com/docs/setup/build) · [Partitions overview](https://source.android.com/docs/core/architecture/partitions) |
| debug | 一次卡顿，线程在跑还是在等？ | [Service-based model - Perfetto Tracing Docs](https://perfetto.dev/docs/concepts/service-model) · [Overview of system tracing](https://developer.android.com/topic/performance/tracing) |
| fastRpc | 从 CPU 调用一次 DSP 函数 | [FastRPC architecture](https://github.com/qualcomm/fastrpc/blob/master/README.md) · [Qualcomm FastRPC](https://github.com/qualcomm/fastrpc) |

完整对照见 [场景定义](../site/reading-scenes.js) 和 [来源索引](../site/reading-sources.js)。新增章节区分数据、控制、反馈和关联，只有数据方向使用动态光点。术语图沿用该场景的节点和关系。两条关联代码路径不代表全部产品的固定时序。

## 证据范围

- Android 17 是阅读基线。ActivityTaskSupervisor 对照 android-17.0.0_r1，启动与音轨内部实现使用能打开的 main 或 master 源码，页面分别标注分支。部分固定标签文件未能重读，不能推定开发分支与固定版本逐行一致。
- FastRPC 依据高通公开用户库和 Linux v6.12 驱动。具体设备的固件以及私有 BSP 需单独核对。
- 录音、路由和性能追踪讲解各自的代表路径。新场景未覆盖完整策略状态机、所有编解码器或厂商驱动。

## 浏览器检查

- 运行 `node tests/reading-scenes-check.mjs`、`node tests/term-content-check.mjs` 和 `node tests/audio-explanation-content-check.mjs`。检查 21 幅新增场景、84 个双语词条以及原音频主图和局部图。来源检查涵盖索引和网址格式，未对所有外链执行连通性测试。
- 运行 `python3 tests/browser-smoke.py`，61 项断言通过。
- 使用 Playwright 在 Chromium 检查首页、16 个新增专题、音频及高通页，1440、1024、768、390 像素各中英文一遍，共 152 组。检查页面溢出、图中文字边界和重叠，另在桌面和窄屏抽查每幅图的全屏、节点、连线、键盘打开和退出。
- 按词条渲染检查的几何规则核对 84 个词条的中英文桌面和窄屏布局，共 336 组。核对虚拟化页中 pVM 与 PVM 打开不同词条。
- 模拟触摸和减少动画设置已检查。真实手机触摸、系统性能和硬件路径仍需设备验证。

# v0.2.0 系统基础专题

从[架构全景](https://larry-labs.github.io/android-systems-atlas/#/home)的进程图进入四章。先问应用打开前谁已在运行，再问客户端得到的是什么，最后跟随一条订阅和一组读数。四章的序号表示阅读顺序。系统开机和应用冷启动有各自的触发条件。

## 场景与证据

| 图 | 能从图中读出什么 | 核对依据与边界 |
| --- | --- | --- |
| 开机与服务发布 | Bootloader 交给内核，内核启动 init。主 Zygote 派生 system_server。默认配置在其中启动并发布原生传感器服务。 | [Bootloader overview](https://source.android.com/docs/core/architecture/bootloader)、[Optimize boot times](https://source.android.com/docs/core/perf/boot-times)、[SystemServer.java](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/java/com/android/server/SystemServer.java)、[原生服务启动与 addService](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/jni/com_android_server_sensor_SensorService.cpp)。保留启动属性和配置差异。 |
| 传感器服务查找 | 按名称查到服务引用，再调用 createSensorEventConnection 得到连接引用。后续经连接提交采样要求。 | [SensorManager.cpp](https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/libs/sensor/SensorManager.cpp)、[ISensorServer.cpp](https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/libs/sensor/ISensorServer.cpp)、[ISensorEventConnection.cpp](https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/libs/sensor/ISensorEventConnection.cpp)。普通应用绑定服务另见 [Bound services overview](https://developer.android.com/develop/background-work/services/bound-services)。 |
| 单向通知 | 与同步查询对照，提交请求、业务完成、确认状态是三个不同事件。 | [Handle threads](https://source.android.com/docs/core/architecture/ipc/binder-threading)、[AIDL](https://developer.android.com/develop/background-work/services/aidl)。任务 42 和取消接口是教学假设，独立于传感器场景。 |
| 加速度采集 | 首次启用先 batch 再 activate。HAL 用 Event FMQ 向系统发送事件。应用另有事件通道，最后由监听器收到回调。 | [Sensors AIDL HAL](https://source.android.com/docs/core/interaction/sensors/sensors-aidl-hal)、[SensorEventConnection.cpp](https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/services/sensorservice/SensorEventConnection.cpp)、[SensorEventQueue.cpp](https://android.googlesource.com/platform/frameworks/native/+/refs/heads/main/libs/sensor/SensorEventQueue.cpp)、[SystemSensorManager.java](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/hardware/SystemSensorManager.java)、[Motion sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion)。限定普通监听器。 |
| 驱动取样 | 数据就绪中断触发读取，驱动从寄存器取回三轴数据并写入 IIO 扫描缓冲区，用户空间通过字符设备读取。 | [Linux v6.12 bma400_core.c](https://github.com/torvalds/linux/blob/v6.12/drivers/iio/accel/bma400_core.c#L1440-L1605)、[IIO 触发缓冲](https://docs.kernel.org/driver-api/iio/triggered-buffers.html)、[IIO 用户空间接口](https://docs.kernel.org/iio/iio_devbuf.html)。具体产品也可能有[传感器中枢](https://source.android.com/docs/core/interaction/sensors/sensor-stack)。 |

Android 17 沿用项目阅读基线。上表 AOSP main 是开发分支示例，源码定位以类、接口和函数为准。BMA400 用来解释一条可选的内核路径，未指定搭载它的手机或高通平台。图中的动态点只标出持续数据传送方向。

## 术语与验证

新增 Bootloader、SensorManager、SensorService、ISensorServer、SensorEventQueue、onSensorChanged、IIO、BMA400。词条、连线说明和对应图共用来源。页面通过全站搜索与领域筛选支持按任务 42、加速度计和 BMA400 定位。

- 结构检查通过。运行 `node tests/reading-scenes-check.mjs`、`node tests/term-content-check.mjs`、`node tests/audio-explanation-content-check.mjs`。检查了服务发布与查找的方向、单向请求、独立事件通道、中断与样本的区别。
- 浏览器回归通过。`python3 tests/glossary-smoke.py` 检查 65 项站点行为和 24 项词典行为。`python3 tests/term-detail-smoke.py` 在桌面与手机宽度以两种语言渲染 94 个词条，共 376 次。
- Playwright 走查 24 条路由、中英文、390 / 768 / 1024 / 1440 像素共 192 种组合。另以这四档及 360 像素检查 26 张双列场景图的连线与非本线标签。修复首页及驱动图的交叉后未再发现重叠。
- 新图逐章验证首页返回定位、筛线、动画开关、减少动画、键盘打开节点与连线、查看来源、退出全屏及焦点恢复。手机检查放大细节，桌面检查全屏。以上为浏览器验证，未在真机测试触摸或采集传感器数据。

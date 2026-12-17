// Additional maps in reading order. One-time setup and transactions stay static.
export const foundationScenes = {
  startup: {
    label: ["开机与服务发布", "Boot & registration"],
    title: ["点开应用前，哪些进程已经在运行？", "What is running before you open an app?"],
    summary: ["手机开机时，系统就会准备常用服务。以 AOSP 主 Zygote 和默认传感器服务为例，沿箭头走到 system_server。", "At boot, Android prepares shared services. Follow the primary Zygote to system_server and the default AOSP sensor service."],
    refs: ["activity", "bootloader", "verify", "bootTime", "initRead", "init", "zyg", "rcsm", "server", "sensorStart", "sensorJni", "sensorH"],
    flow: false,
    rows: [
      [["引导", "Boot"],
        {id: "loader",title: "Bootloader",sub: ["校验并加载镜像", "Verify and load images"],detail: ["引导程序在 Linux 之前运行，按设备的启动策略检查并加载内核等镜像，再交出控制权。", "The bootloader runs before Linux. It checks and loads images according to the device boot policy, then transfers control."],refs: ["bootloader", "verify"]},
        {id: "linux",title: ["Linux 内核", "Linux kernel"],sub: ["建立运行环境", "Initialize the kernel"],detail: ["内核初始化内存管理、调度等基础能力，然后启动第一个用户空间进程。", "The kernel initializes memory management and scheduling, then starts the first userspace process."],refs: ["bootTime", "initRead"]}
      ],
      [["用户空间", "Userspace"],
        {id: "zyg",title: "Zygote",sub: ["主进程派生器", "Primary process spawner"],detail: ["主 Zygote 预加载常用类和资源，按启动参数派生 system_server，之后还可以响应应用进程请求。", "The primary Zygote preloads classes and resources, forks system_server when configured and later accepts app process requests."],refs: ["init", "zyg"]},
        {id: "init",title: "init",sub: ["PID 1 · 读取 rc 配置", "PID 1 · read rc files"],detail: ["init 在用户空间准备挂载和安全环境，按配置和触发条件启动服务。服务目录进程也由 init 单独启动。", "Android init prepares mounts and security policy, then starts services according to configuration and triggers. It starts the service registry separately."],refs: ["initRead", "rcsm"]}
      ],
      [["系统进程", "System"],
        {id: "system",title: "system_server",sub: ["承载多个系统服务", "Hosts system services"],detail: ["主 Zygote 派生的子进程执行 SystemServer 的启动逻辑。多个框架服务共享这个进程。", "The child of the primary Zygote runs SystemServer startup code. Several framework services share this process."],refs: ["zyg", "server"]},
        {id: "sensor",title: "SensorService",sub: ["在同一进程内发布", "Published in this process"],detail: ["AOSP 默认配置在 system_server 内启动原生传感器服务。它以 sensorservice 为名注册 Binder 对象，供客户端查找。", "In the default AOSP configuration, system_server starts the native sensor service and publishes its Binder object as sensorservice for client lookup."],refs: ["sensorStart", "sensorJni", "sensorH"]}
      ]
    ],
    edges: [
      {from: "loader",to: "linux",kind: "control",title: ["移交执行", "Enter Linux"],detail: ["引导程序把执行权交给内核。此时还没有 Android 应用进程。", "Control passes to the kernel before any Android app process exists."],refs: ["bootloader"]},
      {from: "linux",to: "init",kind: "control",title: ["启动 init", "Start init"],detail: ["内核进入用户空间。Android 的早期 init 要准备挂载和 SELinux 策略，随后继续第二阶段初始化。", "The kernel starts userspace. Early Android init prepares mounts and SELinux policy before second-stage initialization."],refs: ["bootTime", "initRead"]},
      {from: "init",to: "zyg",kind: "control",title: ["启动进程", "Start process"],detail: ["以 init.zygote64.rc 为例，init 启动 app_process64，传入 --zygote 和 --start-system-server。", "In init.zygote64.rc, init launches app_process64 with --zygote and --start-system-server."],refs: ["init"]},
      {from: "zyg",to: "system",kind: "control",title: ["派生", "Fork"],detail: ["Zygote 创建独立子进程并配置身份。system_server 和以后派生的普通应用分别拥有自己的进程空间。", "Zygote forks a child and configures its identity. The system server and later apps have separate process spaces."],refs: ["zyg"]},
      {from: "system",to: "sensor",kind: "control",title: ["启动服务", "Start service"],detail: ["SystemServer 通过系统服务管理器启动 Java 服务。它经 JNI 启动原生实现，后者调用 addService 注册引用。", "SystemServer starts the Java service through its service manager. JNI starts the native implementation, which registers a reference with addService."],refs: ["server", "sensorStart", "sensorJni"]}
    ],
    notes: [
      [["应用冷启动会重做这些步骤吗？", "Does a cold app launch repeat this work?"],["系统已经在运行。用户点开应用时，如果目标进程还不存在，系统才需要为它准备进程。下一张图从这次点击开始。", "Android is already running. When the user opens an app, Android needs a process for it only if one is missing. The next map starts at that tap."]]
    ]
  },
  lookup: {
    label: ["找到传感器服务", "Find the service"],
    title: ["知道服务名后，下一次调用发给谁？", "Once you know the name, who gets the call?"],
    summary: ["应用进程里的 SensorManager 先找到系统服务，再请求创建一条连接。这里有两个 Binder 引用，一个指向服务，另一个指向这条连接。", "In the app process, SensorManager finds the system service and asks it for a connection. One Binder reference points to the service and a second one points to this connection."],
    refs: ["bound", "aidl", "sensors", "nativeManager", "appManager", "rcsm", "manager", "sensorServer", "sensorService", "sensorJni", "eventQueue", "eventConnection", "sensorH", "binder", "sensorConnection"],
    flow: false,
    rows: [
      [["按名查找", "Lookup"],
        {id: "client",title: "SensorManager",sub: ["应用进程 · 框架客户端", "App · framework client"],detail: ["应用通过 SensorManager 访问传感器。客户端框架代码在应用进程里运行，原生部分负责取得系统传感器服务的引用。", "SensorManager gives an app access to sensors. Its framework client runs in the app process. Native code obtains a reference to the system sensor service."],refs: ["sensors", "nativeManager", "appManager"]},
        {id: "registry",title: "servicemanager",sub: ["独立进程 · 服务目录", "Registry process"],detail: ["服务目录保存名称和 Binder 引用的对应关系，检查调用者是否有权查找服务。", "The registry associates each published name with a Binder reference and checks access to the service."],refs: ["rcsm", "manager"]}
      ],
      [["服务调用", "Service call"],
        {id: "proxy",title: "ISensorServer",sub: ["应用进程 · 远程代理", "App · remote proxy"],detail: ["客户端通过本地代理向 system_server 内的服务发送请求。服务接口允许它为传感器事件创建连接。", "A local proxy sends requests to the service in system_server. Its interface can create a connection for sensor events."],refs: ["sensorServer", "nativeManager"]},
        {id: "server",title: "SensorService",sub: ["system_server · 服务端", "system_server · service"],detail: ["原生传感器服务接收连接请求，并为成功的请求创建连接对象。后续可以用连接管理订阅。", "The native service accepts connection requests and creates a connection object on success. Clients use that connection to manage subscriptions."],refs: ["sensorService", "sensorJni"]}
      ],
      [["订阅", "Subscribe"],
        {id: "queue",title: "SensorEventQueue",sub: ["应用进程 · 使用连接", "App · uses connection"],detail: ["应用侧的原生事件队列持有连接接口，借它启用传感器。它还从事件通道读取样本。", "The native event queue holds the connection interface and uses it to enable a sensor. It reads samples from the event channel."],refs: ["eventQueue"]},
        {id: "connection",title: ["事件连接", "Event connection"],sub: ["system_server · 按连接管理", "system_server · per client"],detail: ["服务端连接记录本连接启用的传感器，并向对应的事件通道发送数据。同一传感器可以有多个订阅者。", "The server tracks enabled sensors for each connection and writes events to its channel. Several clients can subscribe to the same sensor."],refs: ["eventConnection", "sensorService"]}
      ]
    ],
    edges: [
      {from: "server",to: "registry",kind: "control",title: ["注册", "Publish"],detail: ["系统启动服务时，原生实现用 addService 发布名称 sensorservice 和 Binder 对象。", "At service startup, the native implementation uses addService to publish a Binder object under sensorservice."],refs: ["sensorJni", "sensorH"]},
      {from: "client",to: "registry",kind: "control",title: ["按名查找", "Look up"],detail: ["客户端首次需要服务时按名称请求引用。已有可用引用时可以复用。", "The client looks up the service by name when needed and can reuse a valid reference."],refs: ["nativeManager", "manager"]},
      {from: "registry",to: "client",kind: "reply",title: ["服务引用", "Service ref"],detail: ["查找成功后客户端能向该 Binder 对象发起事务。目录不转发后续的传感器请求。", "A successful lookup lets the client transact with the Binder object. Later sensor requests bypass the registry."],refs: ["manager", "binder"]},
      {from: "client",to: "proxy",kind: "relation",title: ["持有代理", "Holds proxy"],detail: ["代理和调用者都在应用进程。跨进程的部分从代理提交 Binder 事务开始。", "The proxy lives in the calling app. The remote part begins when the proxy submits a Binder transaction."],refs: ["nativeManager", "sensorServer"]},
      {from: "proxy",to: "server",kind: "control",title: ["申请连接", "Connect"],detail: ["createSensorEventConnection 把包名、模式等参数交给服务，调用线程等待答复。", "createSensorEventConnection sends the package name, mode and other arguments to the service. The calling thread waits for a reply."],refs: ["sensorServer"]},
      {from: "server",to: "proxy",kind: "reply",title: ["连接引用", "New ref"],detail: ["成功时回复里有指向事件连接的 Binder 引用。此时还没有三轴读数。", "On success the reply contains a Binder reference to the event connection. Acceleration readings come later."],refs: ["sensorServer"]},
      {from: "server",to: "connection",kind: "relation",title: ["创建对象", "Creates"],detail: ["连接对象和传感器服务都在 system_server 内，具有各自的 Binder 身份。", "Both objects live in system_server and each has its own Binder identity."],refs: ["sensorService", "eventConnection"]},
      {from: "proxy",to: "queue",kind: "relation",title: ["交给队列", "Pass ref"],detail: ["应用侧原生 SensorManager 使用返回的连接构造 SensorEventQueue。", "The native manager in the app constructs a SensorEventQueue using the returned connection."],refs: ["nativeManager", "eventQueue"]},
      {from: "queue",to: "connection",kind: "control",title: ["启用请求", "Enable"],detail: ["应用侧通过连接的 enableDisable 提交传感器标识和采样参数，系统按权限和各连接的需求处理。", "Through enableDisable the client sends a sensor handle and sampling parameters. The service checks access and coordinates subscriptions."],refs: ["sensorConnection", "eventQueue", "sensorService"]}
    ],
    notes: [
      [["普通应用绑定自己的服务时呢？", "How does an app bind its own service?"],["应用通常调用 bindService()。绑定成功后，系统通过 onServiceConnected() 交付 IBinder。下面的任务查询从拿到接口开始。", "An app normally calls bindService(). On a successful bind the system supplies an IBinder through onServiceConnected(). The task query below starts with this interface."]]
    ]
  },
  oneWay: {
    label: ["单向通知", "One-way call"],
    title: ["提交取消请求后，任务 42 停了吗？", "Is task 42 stopped when the call returns?"],
    summary: ["沿用任务 42，假设另有一个跨进程的 oneway 取消接口。调用方可以继续工作。任务是否真的停止，要看服务端处理的结果。", "Suppose the same service also accepts a remote oneway cancellation request. The caller can continue. Whether task 42 stops depends on how the server handles the request."],
    refs: ["aidl", "thread"],
    flow: false,
    rows: [
      [["发起请求", "Request"],
        {id: "app",title: ["应用线程", "App thread"],sub: ["提交任务编号 42", "Submit task ID 42"],detail: ["应用通过远程代理请求取消任务。这个示例接口没有同步业务返回值。", "The app asks a remote proxy to cancel a task. This example method has no synchronous result."],refs: ["aidl"]},
        {id: "kernel",title: ["Binder 驱动", "Binder driver"],sub: ["接收单向事务", "Accept the transaction"],detail: ["内核接收事务后负责向目标进程投递。调用方无需等待目标方法执行结束。", "The kernel accepts the transaction for delivery to the target process. The caller need not wait for the target method to finish."],refs: ["thread"]}
      ],
      [["分别执行", "Execution"],
        {id: "progress",title: ["应用继续", "App continues"],sub: ["任务状态仍待确认", "Outcome unknown"],detail: ["客户端可以继续处理其他工作。如需确定任务状态，接口可以另外定义完成回调或查询方法。", "The app can keep working. A separate callback or status query can report the outcome if the interface provides one."],refs: ["thread", "aidl"]},
        {id: "worker",title: ["服务端线程", "Server thread"],sub: ["处理取消请求", "Handle cancellation"],detail: ["服务进程中的 Binder 线程收到请求后执行方法。对同一个目标 Binder 节点的异步事务由 Binder 串行分发。", "A Binder thread in the service process handles the request. Binder serializes asynchronous transactions targeting the same Binder node."],refs: ["thread"]}
      ]
    ],
    edges: [
      {from: "app",to: "kernel",kind: "control",title: ["单向提交", "oneway"],detail: ["跨进程调用传入任务编号。oneway 改变调用者的等待方式，任务的取消逻辑仍由服务实现。", "The remote call carries the task ID. The oneway modifier changes how the caller waits. The service still implements cancellation."],refs: ["aidl", "thread"]},
      {from: "app",to: "progress",kind: "relation",title: ["继续执行", "Continue"],detail: ["事务成功提交给内核后，调用线程即可继续。下排两项没有固定先后顺序。", "Once submission to the kernel succeeds, the caller can proceed. The lower row has no fixed execution order."],refs: ["thread"]},
      {from: "kernel",to: "worker",kind: "control",title: ["投递", "Dispatch"],detail: ["Binder 唤醒可用线程处理异步事务。服务处理完毕时，不会为这次单向调用发送同步业务答复。", "Binder dispatches the transaction to an available thread. The service sends no synchronous result for this one-way call."],refs: ["thread"]}
    ],
    notes: [
      [["同进程调用", "In the same process"],["如果拿到的是同一进程内的本地 AIDL 实现，调用会同步执行，oneway 不会把它自动移到后台线程。", "A call to a local AIDL implementation runs synchronously. The oneway modifier does not move local work onto a background thread."]]
    ]
  },
  acceleration: {
    label: ["加速度事件", "Accelerometer"],
    title: ["倾斜手机，应用怎样拿到三轴读数？", "How does an app read acceleration?"],
    summary: ["以首次启用加速度计为例。左侧向下传采样要求，右侧向上传读数。应用通过 SensorManager 订阅，最后在监听器里收到包含重力影响的三轴加速度。", "Follow the first request to enable the accelerometer. Settings travel down the left. Samples return up the right. The app subscribes through SensorManager and receives acceleration on three axes, including gravity."],
    refs: ["sensorsAidl", "sensor", "sensors", "appManager", "motion", "sensorService", "sensorDevice", "eventConnection", "iioBuf", "sensorConnection", "eventQueue", "bma"],
    flow: true,
    rows: [
      [["应用进程", "App process"],
        {id: "manager",title: "SensorManager",sub: ["注册监听器", "Register a listener"],detail: ["应用选中 TYPE_ACCELEROMETER，通过 registerListener() 传入监听器和采样间隔。框架客户端在应用进程中执行。", "The app selects TYPE_ACCELEROMETER and calls registerListener() with a listener and sampling interval. The framework client runs in the app process."],refs: ["sensors", "appManager", "motion"]},
        {id: "listener",title: "onSensorChanged",sub: ["收到 x、y、z", "Receive x, y and z"],detail: ["应用侧的事件队列把传感器事件派发给监听器。values 的前三项是沿设备三个坐标轴的加速度，单位为 m/s²。", "The app event queue dispatches the event to its listener. The first three entries in values give acceleration along the device axes in m/s²."],refs: ["appManager", "motion"]}
      ],
      ["system_server",
        {id: "service",title: "SensorService",sub: ["协调各客户端请求", "Combine client requests"],detail: ["系统传感器服务管理订阅和访问权限。框架根据多个客户端的需要决定提供给 HAL 的采样配置。", "The system sensor service manages subscriptions and access. The framework combines client requirements into a sampling configuration for the HAL."],refs: ["sensorService", "sensorDevice"]},
        {id: "dispatch",title: ["事件分发", "Event dispatch"],sub: ["按订阅发送", "Route to subscribers"],detail: ["SensorService 从硬件接口取得事件，筛选接收者，按连接向应用写入事件。左右两侧运行在同一个系统进程。", "SensorService gets events through the HAL, selects recipients and writes events to their connections. Both boxes share the same system process."],refs: ["sensorService", "eventConnection"]}
      ],
      [["厂商进程", "Vendor"],
        {id: "hal",title: "Sensors HAL",sub: ["配置并启用传感器", "Configure and enable"],detail: ["这里选用独立进程的 AIDL 传感器 HAL。它把框架请求落实到产品的驱动或传感器中枢。", "This example uses a separate AIDL Sensors HAL process. It applies framework requests through the product driver or sensor hub."],refs: ["sensorsAidl", "sensor"]},
        {id: "writer",title: ["HAL 事件写入端", "HAL event writer"],sub: ["整理样本和时间戳", "Prepare timed samples"],detail: ["厂商实现在这里把采集结果组织成 Android 传感器事件，按约定的单位、坐标和时间戳写到框架提供的共享队列。", "The vendor implementation formats device readings as Android sensor events using the expected units, coordinates and timestamps, then writes them to a shared queue."],refs: ["sensorsAidl", "motion", "sensor"]}
      ],
      [["采集", "Acquisition"],
        {id: "driver",title: ["驱动或传感器中枢", "Driver or sensor hub"],sub: ["应用设备配置", "Apply device settings"],detail: ["驱动或传感器中枢把采样条件落实到设备。采用 Linux IIO 的一种实现见内核专题。", "A driver or sensor hub applies the sampling settings. The kernel chapter examines one implementation using Linux IIO."],refs: ["sensor", "iioBuf"]},
        {id: "chip",title: ["加速度计", "Accelerometer"],sub: ["测量三个轴", "Measure three axes"],detail: ["传感器测量各轴加速度。板级驱动或中枢取回样本，HAL 再按 Android 的接口约定上报。", "The sensor measures acceleration on each axis. A board driver or hub collects readings for the HAL to report through the Android interface."],refs: ["sensor", "motion"]}
      ]
    ],
    edges: [
      {from: "manager",to: "service",kind: "control",title: ["订阅请求", "Subscribe"],detail: ["客户端经 Binder 连接指定传感器标识、采样周期和允许的最大上报延迟。请求中还没有传感器读数。", "The client uses its Binder connection to specify the sensor handle, sampling period and maximum reporting latency. Readings come later."],refs: ["sensorConnection", "eventQueue"]},
      {from: "service",to: "hal",kind: "control",title: ["配置与启用", "Enable"],detail: ["首次启用时，框架先调用 batch() 设置周期和最大上报延迟，再调用 activate()。已有其他订阅时，框架可以只调整配置。", "For first activation the framework calls batch() to set the period and maximum latency, then activate(). Existing subscriptions can require only a configuration change."],refs: ["sensorsAidl", "sensorDevice"]},
      {from: "hal",to: "driver",kind: "control",title: ["采样参数", "Settings"],detail: ["HAL 将采样需求转换成设备能接受的配置。硬件接口取决于板级实现。", "The HAL translates sampling requirements into device settings. The driver interface depends on the board design."],refs: ["sensor"]},
      {from: "driver",to: "chip",kind: "control",title: ["开始采集", "Start"],detail: ["设备按配置采集。在内核专题的 Linux 驱动实例中，驱动还会启用数据就绪中断。", "The device samples according to its settings. In the Linux example the driver also enables data-ready interrupts."],refs: ["sensor", "bma"]},
      {from: "chip",to: "driver",kind: "data",title: ["三轴样本", "Raw axes"],detail: ["传感器提供各轴读数，驱动或中枢负责读取。", "The driver or hub reads axis values from the device."],refs: ["sensor", "bma"]},
      {from: "driver",to: "hal",kind: "data",title: ["读取样本", "Read data"],detail: ["样本经驱动或传感器中枢交回厂商实现。绿色线概括这段数据路径，具体读法取决于设备。", "Samples reach the vendor implementation through a driver or sensor hub. This line summarizes the device-specific read path."],refs: ["sensor"]},
      {from: "hal",to: "writer",kind: "data",title: ["整理事件", "Format"],detail: ["在本例中，HAL 将驱动读数整理成包含三个轴值和时间戳的事件。", "In this example the HAL formats the readings as a timestamped event with three axis values."],refs: ["sensorsAidl", "motion"]},
      {from: "writer",to: "dispatch",kind: "data",title: ["事件 FMQ", "Event FMQ"],detail: ["框架初始化 HAL 时交付队列描述符。运行时 HAL 向 Event FMQ 写事件，框架读取。另一条 Wake Lock FMQ 用于唤醒类事件的锁管理。", "The framework supplies queue descriptors during HAL initialization. The HAL writes events to the Event FMQ for the framework to read. A separate Wake Lock FMQ coordinates wake-up events."],refs: ["sensorsAidl"]},
      {from: "dispatch",to: "listener",kind: "data",title: ["事件通道", "App events"],detail: ["服务经 SensorEventConnection 写入事件通道。应用侧 SensorEventQueue 通过 BitTube 读取，框架再回调监听器。这一步已经离开 HAL 的 Event FMQ。", "SensorEventConnection writes to the client channel. SensorEventQueue uses BitTube to read events in the app before local listener dispatch. This channel is separate from the HAL Event FMQ."],refs: ["eventConnection", "eventQueue", "appManager"]}
    ],
    notes: [
      [["为什么会一次收到多条读数？", "Why can readings arrive together?"],["允许延迟上报时，设备可以先积攒样本再成批交付。观察采样节奏要看事件时间戳，回调间隔还受批处理和线程调度影响。", "With a positive reporting latency, a device can collect samples and deliver them in a batch. Use event timestamps to study sampling. Callback spacing also reflects batching and scheduling."]],
      [["接口与设备", "Interface and device"],["Android 13 起支持 Sensors AIDL HAL。这里跟踪普通监听器路径。手表或手机可让低功耗传感器中枢承担采集，具体选择要看硬件。", "Android 13 introduced support for the Sensors AIDL HAL. This map follows a normal listener. A watch or phone can use a low-power sensor hub for acquisition, depending on the hardware."]]
    ]
  },
  iioSampling: {
    label: ["驱动取样", "Driver sampling"],
    title: ["数据就绪中断里有三轴读数吗？", "Does the interrupt carry the readings?"],
    summary: ["以 Linux 6.12 的 BMA400 加速度计驱动为例。中断只通知数据就绪，驱动还要从芯片读出样本，写入 IIO 缓冲区。这里假设厂商采用这种内核接口。", "In the Linux 6.12 BMA400 driver, an interrupt signals data readiness. The driver still has to read the accelerometer and fill an IIO buffer. This example assumes a vendor using that interface."],
    refs: ["bma", "sensor", "motion", "iioBuf", "iioTrig", "iioHandler", "sensorsAidl"],
    flow: true,
    rows: [
      [["用户空间", "Userspace"],
        {id: "setup",title: ["采集端配置", "Capture setup"],sub: ["选择通道、启用缓冲", "Select axes and enable"],detail: ["用户空间为支持缓冲采集的 IIO 设备选择可用的扫描通道、触发源和缓冲长度，最后启用缓冲。", "Userspace selects supported scan channels, a trigger and a buffer length on a buffered IIO device, then enables capture."],refs: ["iioBuf", "iioTrig"]},
        {id: "reader",title: ["厂商读取端", "Vendor reader"],sub: "/dev/iio:deviceX",detail: ["读取端按实际启用的通道顺序、位宽、字节序和对齐解析记录。设备号 X 由系统分配。", "The reader uses the active channels, scan indices, bit widths, byte order and alignment to decode records. X is the assigned device number."],refs: ["iioBuf"]}
      ],
      [["Linux 内核", "Kernel"],
        {id: "trigger",title: ["触发器", "IIO trigger"],sub: ["驱动处理中断", "Handle data ready"],detail: ["IIO 触发器决定何时采集。这里采用芯片的数据就绪信号。驱动检查状态后触发采集处理函数。", "An IIO trigger determines when to capture data. Here the driver checks device status and triggers capture on the data-ready signal."],refs: ["iioTrig", "bma"]},
        {id: "buffer",title: ["IIO 缓冲区", "IIO buffer"],sub: ["保存扫描记录", "Queue scan records"],detail: ["Linux 的 Industrial I/O 子系统为传感器等设备提供通道和缓冲接口。缓冲区保存按扫描布局组织的数据，供用户空间读取。", "The Linux Industrial I/O subsystem provides channel and buffer interfaces for devices such as sensors. Its buffer stores scan records for userspace."],refs: ["iioBuf", "iioHandler"]}
      ],
      [["芯片与驱动", "Chip & driver"],
        {id: "chip",title: "BMA400",sub: ["硬件 · 加速度寄存器", "Chip · axis registers"],detail: ["本例中的三轴加速度计把测量值放进寄存器。启用数据就绪中断后，芯片通过中断引脚通知主机。", "This three-axis accelerometer exposes measurements in registers. With data-ready interrupts enabled, it signals the host through an interrupt pin."],refs: ["bma"]},
        {id: "handler",title: ["取样函数", "Sample handler"],sub: ["内核 · 读取寄存器", "Kernel · read registers"],detail: ["bma400_trigger_handler 从 X 轴低字节开始连续读取 6 个寄存器，成功后提交扫描记录。若启用了温度通道，还要读取温度。", "bma400_trigger_handler reads six registers starting at the low byte of the X axis. It also reads temperature if selected and submits a scan after successful reads."],refs: ["bma"]}
      ]
    ],
    edges: [
      {from: "setup",to: "trigger",kind: "control",title: ["启用触发", "Enable"],detail: ["用户空间选择芯片触发器并启用缓冲采集。IIO 通过驱动提供的操作启用触发源。", "Userspace selects the device trigger and enables buffered acquisition. IIO enables the trigger through driver operations."],refs: ["iioTrig", "iioBuf", "bma"]},
      {from: "trigger",to: "chip",kind: "control",title: ["配置中断", "Arm IRQ"],detail: ["驱动设置数据就绪中断的映射和使能位。这里画的是配置动作。", "The driver configures data-ready interrupt routing and enable bits. This is setup work."],refs: ["bma"]},
      {from: "chip",to: "trigger",kind: "reply",title: ["就绪", "Ready"],detail: ["驱动收到中断后读取状态寄存器。确认数据就绪后，调用 iio_trigger_poll_nested 触发取样。", "The driver checks interrupt status and calls iio_trigger_poll_nested on data readiness. The notification carries no axis samples."],refs: ["bma"]},
      {from: "trigger",to: "handler",kind: "control",title: ["触发取样", "Sample"],detail: ["触发器调度已关联的采集处理函数。读完并提交数据后，驱动通知 IIO 本次处理结束。", "The trigger invokes the associated handler. After a successful read and push the driver signals completion to IIO."],refs: ["bma", "iioHandler"]},
      {from: "handler",to: "chip",kind: "control",title: ["读寄存器", "Read axes"],detail: ["驱动通过 regmap_bulk_read 发起连续寄存器读取，具体总线由设备接入方式决定。", "The handler uses regmap_bulk_read to request consecutive registers over the device bus."],refs: ["bma"]},
      {from: "chip",to: "handler",kind: "data",title: ["轴数据", "Axis data"],detail: ["一次成功的三轴读取取回六个字节。用户空间最终看到的记录还可能包含其他通道、填充和时间戳。", "A successful read returns six bytes for the three axes. A userspace scan may also contain other channels, padding and a timestamp."],refs: ["bma", "iioBuf"]},
      {from: "handler",to: "buffer",kind: "data",title: ["提交记录", "Push scan"],detail: ["这个版本通过 iio_push_to_buffers_with_timestamp 提交扫描记录。时间戳通道启用时，记录还包含驱动取得的时间。", "This version uses iio_push_to_buffers_with_timestamp to submit the scan. When enabled, the timestamp channel carries the time obtained by the driver."],refs: ["bma", "iioHandler"]},
      {from: "buffer",to: "reader",kind: "data",title: ["读取记录", "Read scans"],detail: ["用户空间可从字符设备一次读取多条记录。这里的 IIO 缓冲区与传感器 HAL 向框架写入的事件队列各有用途。", "Userspace can read several scans at once through the character device. The IIO buffer and the HAL event queue serve different boundaries."],refs: ["iioBuf", "sensorsAidl"]}
    ],
    notes: [
      [["读到的数值能直接交给应用吗？", "Are these app-ready values?"],["驱动提供的是按设备布局排列的读数。Android 应用需要沿设备坐标轴、单位为 m/s² 的加速度。厂商实现要处理二者之间的格式和单位差异。", "The driver exposes device-specific records. Android apps expect acceleration in m/s² along device axes. The vendor path must account for format and unit differences."]],
      [["这条路径适用于哪些设备？", "Which devices use this path?"],["图中使用 BMA400 自带的触发源。其他设备可能经传感器中枢批量上传。Android 版本和手机型号都不足以证明采用了图中的驱动。", "This map uses the BMA400 hardware trigger. Other devices may deliver batches through a sensor hub. Check the board configuration and driver for a specific product."]]
    ]
  }
};

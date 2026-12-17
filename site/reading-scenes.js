export const scenes = {
  process: {
    title: ["谁启动进程，谁发布服务？", "Who starts processes and publishes services?"],
    summary: ["从 init 出发，沿两条启动路径找到服务所在的进程。两边的服务都能向 servicemanager 注册。", "Follow two startup paths from init. Both branches publish services to servicemanager."],
    refs: ["init", "zyg", "server", "as", "rc", "main", "rcsm", "manager", "service"],
    flow: false,
    rows: [
      [["启动", "Startup"],
        {id: "zyg",title: "Zygote",sub: ["预加载运行环境", "Preload the runtime"],detail: ["Zygote 预加载常用类和资源。主 Zygote 在指定启动参数下派生 system_server。", "Zygote preloads classes and resources. The primary Zygote forks system_server when requested at startup."],refs: ["init", "zyg"]},
        {id: "init",title: "init",sub: ["读取服务配置", "Read service definitions"],detail: ["用户空间的第一个进程根据 rc 文件和触发条件启动服务。图中省略其他启动任务。", "The first userspace process starts services using rc definitions and triggers. Other boot tasks are omitted."],refs: ["init", "rc", "rcsm"]}
      ],
      [["服务进程", "Processes"],
        {id: "system",title: "system_server",sub: ["AudioService · 系统策略", "AudioService · policy"],detail: ["SystemServer 启动多个框架服务。AudioService 管理音量等系统音频行为，同一进程还承载其他服务。", "SystemServer starts many framework services. AudioService manages system audio behavior such as volume alongside other services in this process."],refs: ["server", "as"]},
        {id: "native",title: "audioserver",sub: "AudioFlinger · AudioPolicyService",detail: ["这两个原生服务共享进程，分别负责音频流处理和策略管理。服务对象和进程并非一一对应。", "These native services share a process. One handles streams and the other manages policy. Several service objects can live in one process."],refs: ["rc", "main"]}
      ],
      [["服务发现", "Discovery"],
        {id: "directory",title: "servicemanager",sub: ["名称与 Binder 引用", "Names and Binder references"],detail: ["init 单独启动服务目录进程。它检查调用方权限，保存已发布的服务引用，并响应查找。", "init starts the registry separately. It checks caller access, stores published references and handles lookups."],refs: ["rcsm", "manager"]},
        {id: "client",title: ["平台客户端", "Platform client"],sub: ["持有目标服务代理", "Holds the service proxy"],detail: ["以有权限的平台代码为例。普通应用一般从框架 API 进入，服务查找可以由框架完成并缓存。", "This example uses an authorized platform client. An app usually enters through a framework API, which may cache the result of lookup."],refs: ["service", "binder"]}
      ]
    ],
    edges: [
      {from: "init",to: "zyg",kind: "control",title: ["启动 Zygote", "Start Zygote"],detail: ["64 位配置用 app_process64 启动 Zygote，并传入 --start-system-server。", "The 64-bit rc example runs app_process64 with the Zygote and system-server options."],refs: ["init"]},
      {from: "zyg",to: "system",kind: "control",title: ["派生进程", "Fork process"],detail: ["ZygoteInit 调用 forkSystemServer。子进程进入系统服务启动流程。", "ZygoteInit calls forkSystemServer. The child enters system service startup."],refs: ["zyg", "server"]},
      {from: "init",to: "native",kind: "control",title: ["启动进程", "Start process"],detail: ["audioserver.rc 指定可执行文件和服务类，init 按配置启动原生进程。", "The rc entry supplies the native executable and service class to init."],refs: ["rc"]},
      {from: "system",to: "directory",kind: "control",title: ["发布 audio", "Publish audio"],detail: ["AudioService 的生命周期对象调用 publishBinderService，以 Context.AUDIO_SERVICE 发布 Binder 服务。", "The AudioService lifecycle publishes its Binder endpoint using Context.AUDIO_SERVICE."],refs: ["as"]},
      {from: "native",to: "client",kind: "reply",title: ["结果", "Result"],detail: ["客户端拿到引用后可直接向服务发起事务。图中蓝线表示一次同步请求的返回。", "With the reference, the client addresses the service directly. The blue line carries the synchronous reply."],refs: ["binder"]},
      {from: "client",to: "native",kind: "control",title: ["按引用调用", "Call proxy"],detail: ["Binder 驱动把请求送到对应的原生服务进程。目录不参与转发。", "The Binder driver delivers the call to the native service process. The registry is outside this transaction."],refs: ["binder"]},
      {from: "client",to: "directory",kind: "control",title: ["按名称查找", "Look up name"],detail: ["平台客户端按服务名发起 Binder 查询，权限和服务是否就绪都会影响结果。", "Platform code queries the registry over Binder. Access and service readiness affect the result."],refs: ["manager", "service"]},
      {from: "directory",to: "client",kind: "reply",title: ["服务引用", "Reference"],detail: ["查找成功时返回 Binder 引用，客户端据此构造接口代理。", "A successful lookup returns a Binder reference from which the client can obtain a typed proxy."],refs: ["service"]},
      {from: "native",to: "directory",kind: "control",title: ["注册原生服务", "Register services"],detail: ["audioserver 在创建两个服务后，分别调用 addService 注册各自的 Binder 端点。", "After creating the two services, audioserver calls addService for each Binder endpoint."],refs: ["main"]}
    ]
  },
  ipc: {
    title: ["拿到服务引用后，一次同步调用怎样往返？", "How does a synchronous Binder call return?"],
    summary: ["以两个进程中的 AIDL 接口为例。沿琥珀线读请求，再沿蓝线读返回。", "Follow a remote AIDL request in amber and the reply in blue."],
    refs: ["binder", "thread", "service", "manager", "aidl", "carhal"],
    flow: false,
    rows: [
      [["用户空间", "User space"],
        {id: "caller",title: ["调用代码", "Caller"],sub: ["传入参数，等待结果", "Pass arguments and wait"],detail: ["客户端从接口方法进入代理。同步调用会占用发起调用的线程，慢服务可能拖住界面。", "The caller enters through an interface method. A synchronous call blocks its thread, so a slow service can stall the UI."]},
        {id: "impl",title: ["服务实现", "Service method"],sub: ["执行方法", "Run the method"],detail: ["服务进程在接收线程执行方法，访问本地对象或继续调用别的服务。多线程访问共享状态需要同步。", "The receiving thread runs the method and may make further calls. Shared state requires synchronization."]}
      ],
      [["接口两端", "Endpoints"],
        {id: "proxy",title: "Proxy",sub: ["客户端进程 · 编码", "Client process · marshal"],detail: ["AIDL 生成的代理把参数写入 Parcel，并使用目标引用及事务码发起调用。", "The generated proxy writes arguments into a Parcel and issues the call using the target reference and transaction code."]},
        {id: "stub",title: "Stub",sub: ["服务进程 · 分发", "Service process · dispatch"],detail: ["服务侧的 Stub 根据事务码读出参数并调用实现，再编码同步结果。", "The service stub dispatches by transaction code, unpacks arguments and encodes the result."]}
      ],
      [["内核传输", "Kernel"],
        {id: "send",title: ["Binder 驱动", "Binder driver"],sub: ["识别目标对象", "Resolve the target"],detail: ["驱动在调用进程的引用表中解析目标。左右两格展示同一驱动的两项工作。", "The driver resolves the target in the caller's reference table. Both boxes describe work by the same driver."]},
        {id: "receive",title: ["事务投递", "Delivery"],sub: ["目标进程的接收缓冲", "Target receive buffer"],detail: ["驱动复制事务数据到目标可访问的缓冲，并让接收线程处理请求。", "The driver copies transaction data into a buffer accessible to the target and arranges for a receiving thread to handle it."]}
      ]
    ],
    edges: [
      {from: "caller",to: "proxy",kind: "control",title: ["接口方法", "Method"],detail: ["同进程方法调用进入代理，参数仍是调用方的本地值。", "A local method call enters the proxy with the caller’s local values."]},
      {from: "proxy",to: "send",kind: "control",title: ["提交事务", "Transact"],detail: ["代理通过 Binder 运行库提交目标引用、方法编号和序列化参数。", "The runtime submits the target reference, method code and marshalled arguments."]},
      {from: "send",to: "receive",kind: "control",title: ["投递参数", "Deliver arguments"],detail: ["驱动定位目标并复制事务内容。传递文件描述符时，接收方获得的是相应的描述符。", "The driver routes and copies the transaction. A transferred file descriptor becomes a descriptor in the receiving process."]},
      {from: "receive",to: "stub",kind: "control",title: ["唤醒并分发", "Dispatch"],detail: ["接收线程在用户态读出事务并进入 Stub。", "A receiving thread reads the transaction in userspace and dispatches it to the stub."]},
      {from: "stub",to: "impl",kind: "control",title: ["调用实现", "Invoke"],detail: ["Stub 解码参数并在服务进程内调用具体方法。", "The stub decodes parameters and invokes the method locally in the service."]},
      {from: "impl",to: "stub",kind: "reply",title: ["返回值", "Result"],detail: ["方法的结果先回到服务端的接口代码。", "The method returns to the service-side interface code."]},
      {from: "stub",to: "receive",kind: "reply",title: ["写回复", "Reply"],detail: ["同步方法把结果编码为回复事务交回驱动。", "For a synchronous method, the stub serializes a reply transaction for the driver."]},
      {from: "receive",to: "send",kind: "reply",title: ["交还结果", "Route reply"],detail: ["驱动把回复路由到等待本次调用的线程。", "The driver routes this reply to the waiting caller thread."]},
      {from: "send",to: "proxy",kind: "reply",title: ["唤醒调用者", "Wake caller"],detail: ["调用线程恢复，运行库取回回复缓冲。", "The calling thread resumes and the runtime receives the reply buffer."]},
      {from: "proxy",to: "caller",kind: "reply",title: ["解码结果", "Decode"],detail: ["代理读出返回值或异常，调用方继续执行。", "The proxy decodes the result or exception and the caller continues."]}
    ],
    notes: [
      [["调用前", "Before the call"],["服务先向 servicemanager 注册。平台客户端按名称获得引用，后续事务按引用投递。普通应用绑定自定义服务通常通过 bindService() 取得接口。", "Services register with servicemanager. Platform clients look up a reference once and address later calls to it. Apps typically obtain a bound service interface via bindService()."]],
      ["oneway",["跨进程 oneway 调用提交后即可返回。同一个 Binder 节点的异步事务串行处理。调用方若要知道业务完成，需要另行约定回调。", "Remote oneway calls return after submission. Asynchronous calls to the same Binder node are serialized. Completion needs an explicit mechanism such as a callback."]],
      [["同进程", "Local calls"],["相同进程、相同接口后端可直接调用本地对象，oneway 在本地调用时仍同步执行。", "A matching local implementation can be called directly. A local oneway method still executes synchronously."]],
      [["Android 版本", "Android versions"],["Android 10 增加 NDK 后端，Android 12 增加 Rust 后端。接口语言选择和是否跨进程是两个问题。", "The NDK backend arrived in Android 10 and Rust in 12. Backend choice alone does not imply a process crossing."]],
      [["设备形态", "Device forms"],["车载系统可以通过 VHAL 暴露车速等车辆属性。这里变化的是服务及权限，跨进程请求仍可沿上图阅读。", "A vehicle can expose properties such as speed via the VHAL. Service availability and access change while the same Binder model applies to AIDL calls."]]
    ]
  },
  framework: {
    title: ["冷启动时，应用进程从哪里来？", "Where does an app process come from?"],
    summary: ["以启动普通 Activity 且目标进程尚未创建为例。左侧发起启动，右侧把页面交给新进程。", "An Activity launch with no existing target process. Follow the request on the left and the new process on the right."],
    refs: ["activity", "atms", "proc", "boot", "fold", "headless", "splash", "attach"],
    flow: false,
    rows: [
      [["应用端", "Apps"],
        {id: "caller",title: ["桌面", "Launcher"],sub: ["启动目标 Activity", "Launch an activity"],detail: ["桌面根据选中的入口构造 Intent，交给系统解析目标和启动条件。", "The launcher builds an Intent for the selected entry and asks Android to resolve and start it."]},
        {id: "app",title: ["应用主线程", "App main thread"],sub: ["初始化并绘制首帧", "Initialize and draw"],detail: ["新进程向系统报到后接收应用绑定和 Activity 启动任务，执行生命周期回调并请求绘制。", "After attaching, the process receives application binding and activity launch work. Lifecycle callbacks prepare the first frame."]}
      ],
      ["system_server",
        {id: "task",title: ["任务管理 · ATMS", "Task manager · ATMS"],sub: ["选择任务和目标页面", "Select task and activity"],detail: ["ActivityTaskManagerService 负责 Activity 与任务。ActivityTaskSupervisor 检查承载目标的进程是否可用。", "ActivityTaskManagerService manages activities and tasks. ActivityTaskSupervisor checks whether a process is ready."]},
        {id: "process",title: ["进程管理 · AMS", "Process manager · AMS"],sub: ["分配应用进程", "Arrange app startup"],detail: ["ActivityManagerService 与 ProcessList 管理应用进程记录，并协调新进程启动和绑定。", "ActivityManagerService and ProcessList track processes and coordinate startup and binding."]}
      ],
      [["派生", "Fork"],
        {id: "zyg",title: "Zygote",sub: ["已有运行环境", "Preloaded runtime"],detail: ["在这条常见路径中，Zygote 等待进程请求，派生并配置应用进程。", "In this path Zygote accepts a process request, forks and specializes the child."]},
        {id: "child",title: ["应用进程", "App process"],sub: ["新身份与应用入口", "App identity and entry"],detail: ["子进程以应用身份进入应用运行环境。这里和右上角描述同一个进程。", "The child enters the runtime under the app identity. The upper-right box shows its main thread."]}
      ]
    ],
    edges: [
      {from: "caller",to: "task",kind: "control",title: ["启动请求", "Launch request"],detail: ["框架经 Binder 传递 Intent 及调用上下文，系统决定如何启动。", "The framework sends the Intent and caller context over Binder for the system to evaluate."]},
      {from: "task",to: "process",kind: "control",title: ["请求进程", "Request process"],detail: ["目标进程不存在时，任务管理侧异步请求创建进程，避免在原调用栈内等待创建。", "If no target process exists, the task side requests process startup asynchronously."],refs: ["atms", "proc"]},
      {from: "process",to: "zyg",kind: "control",title: ["启动参数", "Startup args"],detail: ["进程管理侧通过 Zygote 套接字发送进程启动参数。图示按需派生的路径。", "The process manager sends launch arguments over a Zygote socket for on-demand spawning."],refs: ["proc", "boot"]},
      {from: "zyg",to: "child",kind: "control",title: ["fork 与特化", "Fork and specialize"],detail: ["Zygote 通过 fork 创建子进程并配置身份和运行参数。", "Zygote forks a child and configures its credentials and runtime arguments."]},
      {from: "process",to: "app",kind: "control",title: ["绑定应用", "Bind app"],detail: ["进程可用后，系统把绑定工作交给应用线程，随后调度 Activity。", "Once attached, the system schedules binding and then activity launch in the app."]},
      {from: "child",to: "process",kind: "reply",title: ["进程报到", "Attach"],detail: ["新进程的应用线程向系统提供 Binder 接口，供后续调度。", "The app thread attaches its Binder interface to the system for subsequent scheduling."]}
    ],
    notes: [
      [["进程就绪后还要做什么？", "What follows process creation?"],["系统可以通过应用线程接口调度工作。应用主线程执行初始化、创建页面、布局和绘制，用户才能看到首帧。", "The system can now schedule work via the app thread. Initialization, activity creation, layout and drawing still separate process creation from the first frame."]],
      [["热启动", "Hot start"],["若目标 Activity 仍可恢复，系统可以把现有页面带回前台，省去新建进程的开销。", "When the activity can resume, Android can bring it forward and reuse the process."]],
      [["源码入口", "Source entry"],["从 Android 17 r1 的 ActivityTaskSupervisor.startSpecificActivity 追到 startProcessAsync。ProcessList 的链接用于对照开发分支。", "In Android 17 r1 follow ActivityTaskSupervisor.startSpecificActivity to startProcessAsync. The ProcessList link is a development-branch comparison."]],
      [["Android 版本", "Android versions"],["Android 12 起，系统在冷启动与温启动时提供统一启动画面，启动画面可见时应用首帧仍可能在准备。", "Android 12 introduced a system splash screen for cold and warm starts. The first app frame may still be in progress."]],
      [["设备形态", "Device forms"],["折叠屏展开可能触发配置变化和 Activity 重建。观察到 onCreate() 时还要看进程是否已存在。", "Unfolding can cause configuration changes and activity recreation. Check whether the process already existed when onCreate() ran."]]
    ]
  },
  runtime: {
    title: ["为什么第二次执行同一段代码可能更快？", "Why can the same code run faster later?"],
    summary: ["以刚安装的应用为例，跟踪尚未预编译的方法如何变成机器码。", "Follow a method that has no precompiled code when an app first runs."],
    refs: ["boot", "art", "jit", "modular"],
    flow: false,
    rows: [
      [["应用进程", "App process"],
        {id: "dex",title: "DEX",sub: ["方法字节码", "Method bytecode"],detail: ["DEX 文件保存运行时可识别的类和方法。运行时可直接解释方法或使用已有编译结果。", "DEX stores classes and methods that ART can interpret or execute using compiled code."]},
        {id: "art",title: "ART",sub: ["解释执行与计数", "Interpret and count"],detail: ["ART 执行方法，记录调用和热点信息，并在适当条件下触发编译。", "ART executes methods and collects runtime information to guide compilation."]}
      ],
      [["运行时", "Runtime"],
        {id: "cache",title: ["代码缓存", "Code cache"],sub: ["本进程内的机器码", "Process-local machine code"],detail: ["JIT 生成的机器码可在当前进程复用。进程结束会丢失这份内存缓存。", "Machine code produced by JIT is reused in the running process. The in-memory cache dies with it."]},
        {id: "jit",title: "JIT",sub: ["编译热点方法", "Compile hot methods"],detail: ["即时编译器根据运行时信息把选中的方法编译为目标处理器指令。", "The just-in-time compiler uses runtime information to generate native instructions for selected methods."]}
      ]
    ],
    edges: [
      {from: "dex",to: "art",kind: "data",title: ["读取字节码", "Read bytecode"],detail: ["运行时从加载的 DEX 获取目标方法的指令。", "The runtime reads method instructions from the loaded DEX file."]},
      {from: "art",to: "jit",kind: "control",title: ["请求编译", "Compile"],detail: ["热点达到运行时条件时，ART 可调度即时编译。触发条件依版本和配置而定。", "ART can schedule compilation when a method becomes hot. Thresholds depend on runtime policy."]},
      {from: "jit",to: "cache",kind: "data",title: ["写入机器码", "Store code"],detail: ["编译结果进入当前进程的代码缓存，后续调用可复用。", "Compiled instructions enter the process code cache for subsequent calls."]},
      {from: "cache",to: "dex",kind: "relation",title: ["对应方法", "Same method"],detail: ["缓存里的机器码与 DEX 中的同一方法相对应。原始 DEX 仍可用于其他执行方式。", "Cached instructions correspond to the original DEX method. The DEX remains available for other execution modes."]}
    ],
    notes: [
      [["跨进程重启能保留什么？", "What survives a restart?"],["ART 可以把热点记录保存为配置文件，供后台 dex2oat 提前编译常用方法。下次进程启动可使用这些持久化产物。", "ART can persist a profile of hot methods. Background dex2oat compilation can then produce artifacts for a later launch."]],
      [["JIT 与 AOT", "JIT and AOT"],["JIT 利用本次执行信息，AOT 提前生成可加载的代码。两者可与解释执行并存。", "JIT uses observations from this run. Ahead-of-time compilation produces loadable code earlier. Both can coexist with interpretation."]],
      [["Android 版本", "Android versions"],["Android 7 起 ART 结合解释、即时编译和基于配置文件的提前编译。", "From Android 7 ART combines interpretation, JIT and profile-guided ahead-of-time compilation."]],
      [["设备形态", "Device forms"],["设备的处理器指令集影响编译目标。即使都运行平板系统，ARM 与 x86 设备也要使用对应的机器码。", "The processor instruction set determines the compilation target. ARM and x86 tablets require different native instructions."]]
    ]
  },
  hal: {
    title: ["框架怎么连到厂商实现？", "How does the framework reach vendor code?"],
    summary: ["以跨 system/vendor 的稳定 AIDL 服务为例。上排核对兼容性，下排跟踪运行时调用。", "A stable AIDL HAL crossing system and vendor. Compare declarations above with runtime calls below."],
    refs: ["treble", "hal", "vintf", "hidl", "service", "cam", "carhal"],
    flow: false,
    rows: [
      [["兼容声明", "Compatibility"],
        {id: "matrix",title: ["框架兼容性矩阵", "Framework matrix"],sub: ["需要哪些接口", "Required interfaces"],detail: ["框架兼容性矩阵列出可接受的 HAL 版本与实例要求。", "The framework compatibility matrix lists acceptable HAL versions and required instances."]},
        {id: "manifest",title: ["设备清单", "Device manifest"],sub: ["提供哪些实例", "Provided instances"],detail: ["设备清单向 VINTF 声明设备提供的 HAL 和实例。实际运行时还需要服务进程注册。", "The device manifest declares HAL instances to VINTF. The running service must also register."]}
      ],
      [["运行时", "Runtime"],
        {id: "client",title: "Framework",sub: ["获取接口代理", "Obtain a proxy"],detail: ["平台客户端按接口与实例名查询服务目录，使用生成的接口代理。", "A platform client looks up the interface and instance and uses a generated proxy."]},
        {id: "impl",title: "AIDL HAL",sub: ["厂商服务处理请求", "Vendor service handles calls"],detail: ["服务端解码参数并调用设备实现。它可以访问驱动，也可以协调固件或其他组件。", "The service decodes arguments and invokes device code. It may use a driver or coordinate firmware."]}
      ]
    ],
    edges: [
      {from: "matrix",to: "manifest",kind: "relation",title: ["VINTF 匹配", "VINTF match"],detail: ["兼容性检查比对要求与供给，判断框架和设备软件能否组合。", "Compatibility checks compare requirements against provided capabilities for a framework and device pair."]},
      {from: "matrix",to: "client",kind: "relation",title: ["接口要求", "Requirements"],detail: ["框架代码使用的接口要符合已声明的兼容性要求。", "The framework client relies on an interface covered by compatibility requirements."]},
      {from: "manifest",to: "impl",kind: "relation",title: ["实例声明", "Instance"],detail: ["清单给出实例身份。运行时可达性还取决于启动、注册与权限。", "The manifest names an instance. Startup, registration and permissions determine runtime access."]},
      {from: "client",to: "impl",kind: "control",title: ["Binder 请求", "Binder call"],detail: ["代理通过 Binder 发送方法编号与序列化参数，由厂商服务分发。", "The proxy sends a method code and marshalled parameters via Binder for vendor dispatch."]},
      {from: "impl",to: "client",kind: "reply",title: ["状态或结果", "Status or result"],detail: ["同步方法通过 Binder 回复状态或返回对象。连续大数据可另用共享缓冲。", "A synchronous method replies with status or an object. Streaming payloads can use separate shared buffers."]}
    ],
    notes: [
      [["声明了，为什么还要注册？", "Why register a declared instance?"],["VINTF 描述设备承诺提供什么。服务进程启动后把实际 Binder 对象交给 servicemanager，客户端才能取得可调用的引用。", "VINTF describes what the device promises. The running service publishes its Binder object to servicemanager so clients can obtain a callable reference."]],
      [["接口升级", "Interface evolution"],["跨分区接口采用稳定 AIDL 时要管理冻结版本及兼容性。接口实现仍可按硬件变化。", "Stable cross-partition AIDL requires frozen versions and compatibility management. Implementations can vary by hardware."]],
      [["Android 版本", "Android versions"],["Android 8 的 Treble 明确了框架与厂商边界。Android 10 弃用 HIDL，11 引入 AIDL HAL 支持，各子系统分步迁移。", "Treble defined the framework/vendor boundary in 8. HIDL was deprecated in 10. Android 11 introduced AIDL HAL support, with migrations per subsystem."]],
      [["设备形态", "Device forms"],["车载 VHAL 暴露车辆属性。相机 HAL 暴露拍摄能力。设备清单会随所需硬件和产品能力变化。", "Automotive VHAL exposes vehicle properties. Camera HAL exposes capture capabilities. Device manifests follow product requirements and hardware."]]
    ]
  },
  kernel: {
    title: ["通用内核如何接上板级驱动？", "How does a generic kernel work with board drivers?"],
    summary: ["以 GKI 设备上的模块化输入驱动为例。先看模块依赖，再从右下角跟踪一次触摸。", "A modular input driver on a GKI device. Start at the lower right to trace a touch event."],
    refs: ["gki", "kmi", "input", "cameraDevice"],
    rows: [
      [["用户空间", "User space"],
        {id: "reader",title: "EventHub",sub: ["读取输入事件", "Read input events"],detail: ["EventHub 打开输入设备节点，从内核读取 Linux 输入事件。", "EventHub opens input device nodes and reads Linux input events."]},
        {id: "input",title: "InputReader",sub: ["解析触摸信息", "Interpret touches"],detail: ["InputReader 根据设备类型、轴和映射配置生成 Android 输入事件。", "InputReader interprets axes and device configuration to produce Android input events."]}
      ],
      [["内核", "Kernel"],
        {id: "core",title: ["GKI · 输入子系统", "GKI · input core"],sub: ["evdev 设备接口", "evdev interface"],detail: ["通用内核的输入框架将驱动报告的事件提供给 evdev 等处理程序。", "The common kernel input core supplies events to handlers such as evdev."]},
        {id: "driver",title: ["厂商驱动模块", "Vendor module"],sub: ["通过 KMI 使用内核符号", "Use exported KMI symbols"],detail: ["本例触摸控制器驱动以模块加载，通过稳定范围内的内核符号注册输入设备并上报事件。", "This example loads a touch controller driver as a module using supported kernel symbols to register a device and report input."]}
      ]
    ],
    edges: [
      {from: "driver",to: "core",kind: "data",title: ["输入事件", "Input events"],detail: ["驱动上报触点坐标和同步事件，输入子系统按设备分发。", "The driver reports contact coordinates and synchronization events to the input core."]},
      {from: "core",to: "reader",kind: "data",title: ["evdev 读取", "evdev read"],detail: ["用户空间从设备文件读取 input_event 记录。", "Userspace reads input_event records from a device file."]},
      {from: "reader",to: "input",kind: "data",title: ["原始事件", "Raw events"],detail: ["框架输入读取逻辑取走按设备区分的事件批次。", "Input processing receives raw events identified by device."]}
    ],
    notes: [
      [["KMI 约束什么？", "What does the KMI cover?"],["内核模块接口限定厂商模块可以依赖的内核符号及相应类型。图中输入事件是运行时数据，KMI 描述模块和内核如何保持二进制兼容。", "The Kernel Module Interface defines kernel symbols and types available to vendor modules. The event stream is runtime data. KMI governs binary compatibility."]],
      [["升级内核", "Kernel updates"],["稳定性有分支范围，不能把为一个内核分支编译的模块直接假定为跨版本可用。", "Stability is branch-specific. A module built for one branch needs separate compatibility checks on another."]],
      [["Android 版本", "Android versions"],["从 Android 12 起，首发且使用 5.10 或更高内核的设备须采用 GKI。核对设备还要看首发版本和内核分支。", "Starting with Android 12, devices launching with kernel 5.10 or higher must ship GKI. Check launch version and kernel branch."]],
      [["设备形态", "Device forms"],["板载触控器与外接 USB 相机需要不同的驱动和用户态接口。GKI 允许产品把硬件差异留在模块中。", "An integrated touch controller and a USB camera require different drivers and userspace interfaces. GKI allows product-specific support in modules."]]
    ]
  }
};
